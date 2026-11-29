/**
 * ChandaFlow v1.1.0 schema & UI configuration types.
 * Canonical spec: docs/chandaflow-prd.md
 */

export type ChandaFlowThemeMode = 'dark' | 'light' | 'system';
export type ChandaFlowFontScale = 'S' | 'M' | 'L' | 'XL';

export interface ChandaFlowSettings {
    theme: ChandaFlowThemeMode;
    fontScale: ChandaFlowFontScale;
    showWordSplit: boolean;
    highlightSyncedLine: boolean;
}

export interface AudioTrackMeta {
    id: string;
    url: string;
    title?: string;
    reciter?: string;
    durationSeconds?: number;
}

export interface ChandaFlowChunkRef {
    chunkIndex: number;
    startVerse: number;
    endVerse: number;
    path: string;
}

export interface ChandaFlowManifest {
    schemaVersion: '1.1.0';
    bookId: string;
    title: string;
    subtitle?: string;
    totalVerses: number;
    hasInvocation?: boolean;
    chunks: ChandaFlowChunkRef[];
    fullBookPath?: string;
    audioTracks?: Record<string, AudioTrackMeta>;
}

export interface ChandaFlowVersePerformance {
    rhythm?: string;
    melody?: {
        raga?: string;
        swaraNotes?: string;
    };
    audio?: {
        trackId?: string;
        startSec?: number;
        endSec?: number;
        lineTimestampsSec?: number[];
    };
}

export interface ChandaFlowVerse {
    /** 0 = Invocation, 1..N = verses. */
    index: number;
    title?: string;
    devanagari: {
        samhita: string[];
        wordSplit?: string[];
    };
    transliteration?: {
        chantLines: string[];
    };
    meaning?: {
        poeticLines: string[];
    };
    context?: string;
    performance?: ChandaFlowVersePerformance;
}

export interface ChandaFlowChunk {
    chunkIndex: number;
    audioTrack?: AudioTrackMeta;
    verses: ChandaFlowVerse[];
}

export interface ChandaFlowDataSource {
    loadManifest(): Promise<ChandaFlowManifest>;
    loadChunk(chunkIndex: number): Promise<ChandaFlowChunk>;
    loadFullBook?(): Promise<ChandaFlowVerse[]>;
}
