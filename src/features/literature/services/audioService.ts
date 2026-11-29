import {
    Firestore,
    Timestamp,
    doc,
    orderBy,
    updateDoc,
    where,
    deleteField,
    QueryConstraint,
} from 'firebase/firestore';
import {
    FirebaseStorage,
    ref,
    uploadBytes,
    getDownloadURL,
    listAll,
    deleteObject,
    getMetadata,
    StorageReference,
} from 'firebase/storage';
import { BaseAdminService, Page, PageCursor } from '../../../integrations/firebase/baseService';
import type { OrphanedBlob } from '../../publishing/services/mediaService';
import type { AudioItem } from '../types';

export interface UploadAudioOptions {
    bookId: string;
    name: string;
    slug?: string;
    verseId?: string;
    attribution?: string;
    generateWaveform?: boolean;
}

export interface AudioBulkUploadResult {
    uploaded: AudioItem[];
    failures: Array<{ file: string; error: string }>;
}

function slugify(value: string): string {
    return value
        .replace(/\.[^/.]+$/, '')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase();
}

function fileExtension(name: string, mimeType: string): string {
    const match = name.match(/\.([a-zA-Z0-9]+)$/);
    if (match) return match[1].toLowerCase();
    if (mimeType.includes('webm')) return 'webm';
    if (mimeType.includes('ogg')) return 'ogg';
    if (mimeType.includes('wav')) return 'wav';
    return 'mp3';
}

/**
 * Best-effort client-side audio decode + waveform PNG generation.
 * Returns `{ durationSeconds, waveformBlob }` where either may be undefined
 * if Web Audio / Canvas APIs are unavailable (e.g. in Node/Vitest).
 */
async function extractDurationAndWaveform(
    file: Blob,
    generateWaveform: boolean
): Promise<{ durationSeconds?: number; waveformBlob?: Blob }> {
    if (typeof window === 'undefined') return {};
    const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return {};

    let ctx: AudioContext | undefined;
    try {
        ctx = new AudioCtx();
        const arrayBuf = await file.arrayBuffer();
        const audioBuffer = await ctx.decodeAudioData(arrayBuf);
        const durationSeconds = Math.round(audioBuffer.duration * 10) / 10;

        if (!generateWaveform || typeof document === 'undefined') {
            return { durationSeconds };
        }

        const width = 480;
        const height = 64;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const g = canvas.getContext('2d');
        if (!g) return { durationSeconds };

        const channel = audioBuffer.getChannelData(0);
        const barCount = 80;
        const step = Math.max(1, Math.floor(channel.length / barCount));
        const barWidth = width / barCount;
        const mid = height / 2;

        g.clearRect(0, 0, width, height);
        g.fillStyle = 'rgba(255, 255, 255, 0.85)';

        for (let i = 0; i < barCount; i++) {
            let peak = 0;
            const start = i * step;
            const end = Math.min(channel.length, start + step);
            for (let j = start; j < end; j++) {
                const abs = Math.abs(channel[j]);
                if (abs > peak) peak = abs;
            }
            const barHeight = Math.max(3, peak * (height - 8));
            g.fillRect(
                i * barWidth + 1,
                mid - barHeight / 2,
                Math.max(2, barWidth - 2),
                barHeight
            );
        }

        const waveformBlob = await new Promise<Blob | undefined>((resolve) =>
            canvas.toBlob((blob) => resolve(blob ?? undefined), 'image/png')
        );
        return { durationSeconds, waveformBlob };
    } catch {
        return {};
    } finally {
        if (ctx && typeof ctx.close === 'function') {
            ctx.close().catch(() => {});
        }
    }
}

/**
 * Manages `audio_items` Firestore metadata, `audio/<bookId>/...` Storage blobs,
 * client-side waveform PNG generation, and `Verse.audioId` attachment.
 */
export class AudioService extends BaseAdminService<AudioItem> {
    private storage?: FirebaseStorage;
    private slugCache: Map<string, AudioItem> = new Map();

    constructor(
        db: Firestore,
        storage?: FirebaseStorage,
        collectionName: string = 'audio_items'
    ) {
        super(db, collectionName);
        this.storage = storage;
    }

    async listAudioPage(opts: {
        bookId?: string;
        limit: number;
        cursor?: PageCursor;
    }): Promise<Page<AudioItem>> {
        const constraints: QueryConstraint[] = [];
        if (opts.bookId) {
            constraints.push(where('bookId', '==', opts.bookId));
        }
        constraints.push(orderBy('createdAt', 'desc'));
        return this.getAllPage(constraints, opts.limit, opts.cursor);
    }

    async getBySlug(slug: string): Promise<AudioItem | null> {
        if (this.slugCache.has(slug)) {
            return this.slugCache.get(slug)!;
        }
        const results = await this.getAll([where('slug', '==', slug)]);
        const item = results.length > 0 ? results[0] : null;
        if (item) {
            this.slugCache.set(slug, item);
        }
        return item;
    }

    async uploadAudio(file: File | Blob, opts: UploadAudioOptions): Promise<AudioItem> {
        if (!this.storage) throw new Error('Storage not initialized');

        const rawName = file instanceof File ? file.name : `${opts.name}.webm`;
        const mimeType = file.type || 'audio/mpeg';
        const ext = fileExtension(rawName, mimeType);
        const baseSlug = opts.slug?.trim() || slugify(opts.name || rawName) || `audio-${Date.now()}`;
        const id = `${baseSlug}-${Date.now()}`;
        const storagePath = `audio/${opts.bookId}/${id}.${ext}`;

        const storageRef = ref(this.storage, storagePath);
        const snapshot = await uploadBytes(storageRef, file, { contentType: mimeType });
        const url = await getDownloadURL(snapshot.ref);

        const { durationSeconds, waveformBlob } = await extractDurationAndWaveform(
            file,
            opts.generateWaveform ?? true
        );

        let waveformUrl: string | undefined;
        if (waveformBlob) {
            try {
                const wfRef = ref(this.storage, `audio/${opts.bookId}/waveforms/${id}.png`);
                const wfSnap = await uploadBytes(wfRef, waveformBlob, { contentType: 'image/png' });
                waveformUrl = await getDownloadURL(wfSnap.ref);
            } catch (e) {
                console.warn('Failed to upload waveform PNG:', e);
            }
        }

        const now = Timestamp.now();
        const item: AudioItem = {
            id,
            slug: baseSlug,
            bookId: opts.bookId,
            ...(opts.verseId ? { verseId: opts.verseId } : {}),
            name: opts.name,
            url,
            ...(waveformUrl ? { waveformUrl } : {}),
            ...(durationSeconds !== undefined ? { durationSeconds } : {}),
            ...(opts.attribution ? { attribution: opts.attribution } : {}),
            mimeType,
            sizeBytes: file.size,
            createdAt: now,
            updatedAt: now,
        };

        await this.create(item);
        this.slugCache.set(item.slug, item);

        if (opts.verseId) {
            await this.attachToVerse(opts.verseId, item.id);
        }

        return item;
    }

    async bulkUpload(
        files: File[],
        opts: {
            bookId: string;
            attribution?: string;
            resolveVerseId?: (filename: string) => string | null;
        }
    ): Promise<AudioBulkUploadResult> {
        const uploaded: AudioItem[] = [];
        const failures: Array<{ file: string; error: string }> = [];

        for (const file of files) {
            try {
                const verseId = opts.resolveVerseId?.(file.name) ?? undefined;
                const displayName = file.name.replace(/\.[^/.]+$/, '');
                const slug = verseId ?? slugify(displayName);
                const item = await this.uploadAudio(file, {
                    bookId: opts.bookId,
                    name: displayName,
                    slug,
                    verseId,
                    attribution: opts.attribution,
                });
                uploaded.push(item);
            } catch (e) {
                failures.push({ file: file.name, error: (e as Error).message });
            }
        }

        return { uploaded, failures };
    }

    async renameItem(id: string, name: string, slug?: string): Promise<void> {
        const existing = await this.getById(id);
        if (existing) {
            this.slugCache.delete(existing.slug);
        }
        const patch: Partial<AudioItem> = {
            name,
            updatedAt: Timestamp.now(),
            ...(slug ? { slug } : {}),
        };
        await this.update(id, patch);
    }

    async attachToVerse(verseId: string, audioId: string): Promise<void> {
        const now = Timestamp.now();
        await Promise.all([
            updateDoc(doc(this.db, 'verses', verseId), {
                audioId,
                updatedAt: now,
            }),
            this.update(audioId, {
                verseId,
                updatedAt: now,
            }),
        ]);
    }

    async detachFromVerse(verseId: string): Promise<void> {
        await updateDoc(doc(this.db, 'verses', verseId), {
            audioId: deleteField(),
            updatedAt: Timestamp.now(),
        });
    }

    async listOrphanedAudioBlobs(bookId?: string): Promise<OrphanedBlob[]> {
        if (!this.storage) throw new Error('Storage not initialized');

        const rootPath = bookId ? `audio/${bookId}` : 'audio';
        const items = await this.getAll(bookId ? [where('bookId', '==', bookId)] : []);
        const referencedUrls = new Set<string>();
        for (const item of items) {
            if (item.url) referencedUrls.add(item.url);
            if (item.sourceUrl) referencedUrls.add(item.sourceUrl);
            if (item.waveformUrl) referencedUrls.add(item.waveformUrl);
        }

        const refs: StorageReference[] = [];
        const walk = async (prefixRef: StorageReference) => {
            const res = await listAll(prefixRef);
            refs.push(...res.items);
            for (const sub of res.prefixes) {
                await walk(sub);
            }
        };
        await walk(ref(this.storage, rootPath));

        const orphans: OrphanedBlob[] = [];
        for (const itemRef of refs) {
            const encodedPath = encodeURIComponent(itemRef.fullPath);
            const isReferenced = Array.from(referencedUrls).some((u) => u.includes(encodedPath));
            if (!isReferenced) {
                let size: number | undefined;
                let updated: string | undefined;
                try {
                    const meta = await getMetadata(itemRef);
                    size = meta.size;
                    updated = meta.updated;
                } catch {
                    // Metadata lookup is best-effort.
                }
                orphans.push({
                    fullPath: itemRef.fullPath,
                    name: itemRef.name,
                    size,
                    updated,
                });
            }
        }
        return orphans;
    }

    async deleteStorageBlob(fullPath: string): Promise<void> {
        if (!this.storage) throw new Error('Storage not initialized');
        await deleteObject(ref(this.storage, fullPath));
    }
}
