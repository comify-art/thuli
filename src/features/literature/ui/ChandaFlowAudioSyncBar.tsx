import React from 'react';
import { Play, Pause } from 'lucide-react';
import { formatDuration } from '../utils/time';
import type { AudioTrackMeta, ChandaFlowVerse } from '../types/chandaflow';
import type { AudioLineSyncState } from '../hooks/useAudioLineSync';

export interface ChandaFlowAudioSyncBarProps {
    verse: ChandaFlowVerse;
    track: AudioTrackMeta | null;
    sync: AudioLineSyncState;
    resolvedTheme: 'dark' | 'light';
}

/**
 * Minimal audio sync bar for ChandaFlow.
 * Gracefully renders nothing when `verse.performance?.audio` or `track` is omitted.
 */
export const ChandaFlowAudioSyncBar: React.FC<ChandaFlowAudioSyncBarProps> = ({
    verse,
    track,
    sync,
    resolvedTheme,
}) => {
    const verseAudio = verse.performance?.audio;
    if (!verseAudio || !track) return null;

    const startSec = verseAudio.startSec ?? 0;
    const endSec = verseAudio.endSec ?? (sync.duration || 100);
    const span = Math.max(0.1, endSec - startSec);
    const relTime = Math.max(0, Math.min(span, sync.currentTime - startSec));
    const isDark = resolvedTheme === 'dark';

    return (
        <div className="w-full max-w-2xl mx-auto px-5 sm:px-8 py-2">
            <audio ref={sync.audioRef} src={track.url} preload="metadata" />
            <div
                className={`flex items-center gap-3 rounded-lg px-3 py-2 ${
                    isDark ? 'bg-[#1A1C21] text-neutral-200' : 'bg-neutral-100 text-neutral-800'
                }`}
            >
                <button
                    type="button"
                    onClick={sync.togglePlay}
                    aria-label={sync.playing ? 'Pause chanting audio' : 'Play chanting audio'}
                    className="w-8 h-8 rounded-full flex items-center justify-center bg-amber-400/20 text-amber-300 hover:bg-amber-400/30 transition shrink-0"
                >
                    {sync.playing ? (
                        <Pause className="w-3.5 h-3.5" />
                    ) : (
                        <Play className="w-3.5 h-3.5 ml-0.5" />
                    )}
                </button>

                <input
                    type="range"
                    min={startSec}
                    max={endSec}
                    step={0.1}
                    value={Math.min(endSec, Math.max(startSec, sync.currentTime))}
                    onChange={(e) => sync.seekTo(Number(e.target.value))}
                    aria-label="Seek chanting audio"
                    className="flex-1 accent-amber-400 cursor-pointer h-1.5"
                />

                <span className="text-[11px] font-mono opacity-70 shrink-0">
                    {formatDuration(relTime)} / {formatDuration(span)}
                </span>
            </div>
        </div>
    );
};
