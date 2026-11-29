import { useCallback, useEffect, useRef, useState } from 'react';
import type {
    AudioTrackMeta,
    ChandaFlowChunk,
    ChandaFlowDataSource,
    ChandaFlowManifest,
    ChandaFlowVerse,
} from '../types/chandaflow';

export interface ChandaFlowDataState {
    manifest: ChandaFlowManifest | null;
    activeChunk: ChandaFlowChunk | null;
    activeVerse: ChandaFlowVerse | null;
    activeAudioTrack: AudioTrackMeta | null;
    allVerses: ChandaFlowVerse[];
    loading: boolean;
    error: string | null;
    loadFullBook: () => Promise<void>;
}

/**
 * Loads `book-manifest.json`, fetches the chunk containing `activeVerseIndex`,
 * prefetches `chunkIndex - 1` and `chunkIndex + 1`, and supports optional
 * `full-book.json` bulk loading for the searchable index drawer.
 */
export function useChandaFlowData(
    dataSource: ChandaFlowDataSource,
    activeVerseIndex: number
): ChandaFlowDataState {
    const [manifest, setManifest] = useState<ChandaFlowManifest | null>(null);
    const [activeChunk, setActiveChunk] = useState<ChandaFlowChunk | null>(null);
    const [allVerses, setAllVerses] = useState<ChandaFlowVerse[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const chunkCacheRef = useRef<Map<number, ChandaFlowChunk>>(new Map());
    const inFlightRef = useRef<Map<number, Promise<ChandaFlowChunk>>>(new Map());

    const ensureChunk = useCallback(
        async (chunkIndex: number): Promise<ChandaFlowChunk> => {
            const cached = chunkCacheRef.current.get(chunkIndex);
            if (cached) return cached;

            const existing = inFlightRef.current.get(chunkIndex);
            if (existing) return existing;

            const promise = dataSource
                .loadChunk(chunkIndex)
                .then((chunk) => {
                    chunkCacheRef.current.set(chunkIndex, chunk);
                    inFlightRef.current.delete(chunkIndex);
                    return chunk;
                })
                .catch((err) => {
                    inFlightRef.current.delete(chunkIndex);
                    throw err;
                });

            inFlightRef.current.set(chunkIndex, promise);
            return promise;
        },
        [dataSource]
    );

    useEffect(() => {
        let cancelled = false;
        chunkCacheRef.current.clear();
        inFlightRef.current.clear();
        setManifest(null);
        setActiveChunk(null);
        setAllVerses([]);
        setLoading(true);
        setError(null);

        (async () => {
            try {
                const m = await dataSource.loadManifest();
                if (cancelled) return;
                setManifest(m);
            } catch (e) {
                if (!cancelled) {
                    setError((e as Error).message);
                    setLoading(false);
                }
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [dataSource]);

    useEffect(() => {
        if (!manifest) return;
        let cancelled = false;

        const targetRef =
            manifest.chunks.find(
                (c) => activeVerseIndex >= c.startVerse && activeVerseIndex <= c.endVerse
            ) ?? manifest.chunks[0];

        if (!targetRef) {
            setLoading(false);
            return;
        }

        (async () => {
            try {
                const chunk = await ensureChunk(targetRef.chunkIndex);
                if (cancelled) return;
                setActiveChunk(chunk);
                setError(null);

                // Merge loaded chunk verses into index cache when fullBook hasn't loaded yet.
                setAllVerses((prev) => {
                    const byIdx = new Map<number, ChandaFlowVerse>();
                    for (const v of prev) byIdx.set(v.index, v);
                    for (const v of chunk.verses) byIdx.set(v.index, v);
                    return Array.from(byIdx.values()).sort((a, b) => a.index - b.index);
                });

                // Prefetch neighboring chunks in the background.
                const neighbors = [targetRef.chunkIndex - 1, targetRef.chunkIndex + 1];
                for (const idx of neighbors) {
                    if (manifest.chunks.some((c) => c.chunkIndex === idx)) {
                        ensureChunk(idx).catch(() => {});
                    }
                }
            } catch (e) {
                if (!cancelled) setError((e as Error).message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [manifest, activeVerseIndex, ensureChunk]);

    const loadFullBook = useCallback(async () => {
        if (!dataSource.loadFullBook) return;
        try {
            const verses = await dataSource.loadFullBook();
            setAllVerses(verses);
        } catch (e) {
            console.warn('ChandaFlow loadFullBook failed:', e);
        }
    }, [dataSource]);

    const activeVerse =
        activeChunk?.verses.find((v) => v.index === activeVerseIndex) ??
        allVerses.find((v) => v.index === activeVerseIndex) ??
        null;

    const trackId = activeVerse?.performance?.audio?.trackId;
    const activeAudioTrack =
        (trackId && manifest?.audioTracks?.[trackId]) || activeChunk?.audioTrack || null;

    return {
        manifest,
        activeChunk,
        activeVerse,
        activeAudioTrack,
        allVerses,
        loading,
        error,
        loadFullBook,
    };
}
