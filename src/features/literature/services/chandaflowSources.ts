import type {
    ChandaFlowChunk,
    ChandaFlowDataSource,
    ChandaFlowManifest,
    ChandaFlowVerse,
} from '../types/chandaflow';
import { BookService } from './bookService';
import { VerseService } from './verseService';
import { AudioService } from './audioService';

/**
 * Creates a `ChandaFlowDataSource` backed by static `v1.1.0` JSON files
 * (`book-manifest.json`, `chunks/verses-XXX-YYY.json`, and optional `full-book.json`).
 */
export function createChandaFlowJsonSource(
    baseUrl: string,
    fetcher: typeof fetch = fetch
): ChandaFlowDataSource {
    const normalizedBase = baseUrl.replace(/\/+$/, '');
    let cachedManifest: ChandaFlowManifest | null = null;

    const fetchJson = async <T>(path: string): Promise<T> => {
        const cleanPath = path.replace(/^\/+/, '');
        const res = await fetcher(`${normalizedBase}/${cleanPath}`);
        if (!res.ok) {
            throw new Error(`Failed to fetch ${cleanPath}: ${res.status} ${res.statusText}`);
        }
        return (await res.json()) as T;
    };

    const loadManifest = async (): Promise<ChandaFlowManifest> => {
        if (!cachedManifest) {
            cachedManifest = await fetchJson<ChandaFlowManifest>('book-manifest.json');
        }
        return cachedManifest;
    };

    const loadChunk = async (chunkIndex: number): Promise<ChandaFlowChunk> => {
        const manifest = await loadManifest();
        const ref = manifest.chunks.find((c) => c.chunkIndex === chunkIndex);
        if (!ref) {
            throw new Error(`ChandaFlow chunk ${chunkIndex} not found in manifest`);
        }
        return fetchJson<ChandaFlowChunk>(ref.path);
    };

    const loadFullBook = async (): Promise<ChandaFlowVerse[]> => {
        const manifest = await loadManifest();
        if (!manifest.fullBookPath) {
            const chunks = await Promise.all(
                manifest.chunks.map((c) => fetchJson<ChandaFlowChunk>(c.path))
            );
            return chunks.flatMap((c) => c.verses).sort((a, b) => a.index - b.index);
        }
        return fetchJson<ChandaFlowVerse[]>(manifest.fullBookPath);
    };

    return { loadManifest, loadChunk, loadFullBook };
}

/**
 * Adapts existing Firestore `BookService`, `VerseService`, and optional `AudioService`
 * into a `ChandaFlowDataSource` without modifying any upstream services.
 */
export function createChandaFlowFirestoreSource(opts: {
    bookService: BookService;
    verseService: VerseService;
    audioService?: AudioService;
    bookSlug: string;
    chunkSize?: number;
}): ChandaFlowDataSource {
    const { bookService, verseService, audioService, bookSlug, chunkSize = 12 } = opts;
    let cachedVerses: ChandaFlowVerse[] | null = null;

    const loadAllFromFirestore = async (): Promise<ChandaFlowVerse[]> => {
        if (cachedVerses) return cachedVerses;

        const allMeta = [];
        let cursor: unknown = undefined;
        while (true) {
            const page = await verseService.listVersesPage({
                bookId: bookSlug,
                status: 'published',
                limit: 100,
                cursor: cursor as never,
            });
            allMeta.push(...page.items);
            if (!page.nextCursor) break;
            cursor = page.nextCursor;
        }

        const verses: ChandaFlowVerse[] = [];
        for (const meta of allMeta) {
            const joined = await verseService.getVerseWithContent(meta.id);
            const originalLines = (joined?.content?.original ?? '')
                .split(/\r?\n/)
                .map((l) => l.trim())
                .filter(Boolean);
            const translit = joined?.content?.translations.find(
                (t) => t.variant === 'transliteration' || t.language === 'sa-Latn'
            );
            const meaning = joined?.content?.translations.find(
                (t) => t.language === 'en' || t.variant === 'meaning'
            );

            let audioTrackId: string | undefined;
            if (audioService && meta.audioId) {
                const audioItem = await audioService.getById(meta.audioId);
                audioTrackId = audioItem?.id;
            }

            verses.push({
                index: meta.verseIndex,
                title: meta.title,
                devanagari: {
                    samhita: originalLines,
                    wordSplit: originalLines,
                },
                transliteration: {
                    chantLines: translit
                        ? translit.body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
                        : [],
                },
                meaning: {
                    poeticLines: meaning
                        ? meaning.body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
                        : [],
                },
                ...(audioTrackId ? { performance: { audio: { trackId: audioTrackId } } } : {}),
            });
        }

        verses.sort((a, b) => a.index - b.index);
        cachedVerses = verses;
        return verses;
    };

    const loadManifest = async (): Promise<ChandaFlowManifest> => {
        const [book, verses] = await Promise.all([
            bookService.getBookBySlug(bookSlug),
            loadAllFromFirestore(),
        ]);
        if (!book) {
            throw new Error(`Book "${bookSlug}" not found`);
        }

        const chunks = [];
        for (let i = 0; i < verses.length; i += chunkSize) {
            const slice = verses.slice(i, i + chunkSize);
            chunks.push({
                chunkIndex: Math.floor(i / chunkSize),
                startVerse: slice[0].index,
                endVerse: slice[slice.length - 1].index,
                path: `firestore://chunk/${Math.floor(i / chunkSize)}`,
            });
        }

        return {
            schemaVersion: '1.1.0',
            bookId: book.slug,
            title: book.title,
            subtitle: book.subtitle,
            totalVerses: verses.filter((v) => v.index > 0).length,
            hasInvocation: verses.some((v) => v.index === 0),
            chunks,
        };
    };

    const loadChunk = async (chunkIndex: number): Promise<ChandaFlowChunk> => {
        const verses = await loadAllFromFirestore();
        const start = chunkIndex * chunkSize;
        return {
            chunkIndex,
            verses: verses.slice(start, start + chunkSize),
        };
    };

    return {
        loadManifest,
        loadChunk,
        loadFullBook: loadAllFromFirestore,
    };
}
