import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2 } from 'lucide-react';
import { formatDuration } from '../utils/time';
import type { AudioItem } from '../types';

export interface VerseAudioPlayerProps {
    audio: AudioItem;
    className?: string;
}

/**
 * Compact, accessible inline audio player for a single verse recording.
 * Displays play/pause, scrubbable progress bar (with optional waveform
 * background), elapsed/total duration, and optional attribution.
 */
export const VerseAudioPlayer: React.FC<VerseAudioPlayerProps> = ({ audio, className = '' }) => {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [playing, setPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState<number>(audio.durationSeconds ?? 0);

    // Reset playback state whenever the verse / audio track changes.
    useEffect(() => {
        const el = audioRef.current;
        if (el) {
            el.pause();
            el.currentTime = 0;
        }
        setPlaying(false);
        setCurrentTime(0);
        setDuration(audio.durationSeconds ?? 0);
    }, [audio.id, audio.url, audio.durationSeconds]);

    const togglePlay = async () => {
        const el = audioRef.current;
        if (!el) return;
        if (playing) {
            el.pause();
            setPlaying(false);
        } else {
            try {
                await el.play();
                setPlaying(true);
            } catch (e) {
                console.warn('Audio playback failed:', e);
                setPlaying(false);
            }
        }
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        const next = Number(e.target.value);
        const el = audioRef.current;
        if (el && Number.isFinite(next)) {
            el.currentTime = next;
        }
        setCurrentTime(next);
    };

    const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

    return (
        <div
            className={`rounded-lg border border-white/10 bg-white/5 px-4 py-3 flex items-center gap-3 ${className}`}
            role="region"
            aria-label={`Audio player: ${audio.name}`}
        >
            <audio
                ref={audioRef}
                src={audio.url}
                preload="metadata"
                onLoadedMetadata={(e) => {
                    const d = e.currentTarget.duration;
                    if (Number.isFinite(d) && d > 0) setDuration(d);
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onEnded={() => {
                    setPlaying(false);
                    setCurrentTime(0);
                }}
            />

            <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? 'Pause audio' : 'Play audio'}
                className="shrink-0 w-9 h-9 rounded-full bg-[var(--accent-color)]/20 border border-[var(--accent-color)]/60 text-white flex items-center justify-center hover:bg-[var(--accent-color)]/35 transition"
            >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs text-gray-300 mb-1">
                    <span className="inline-flex items-center gap-1.5 truncate">
                        <Volume2 className="w-3.5 h-3.5 text-[var(--accent-color)] shrink-0" />
                        <span className="truncate font-medium">{audio.name}</span>
                        {audio.attribution && (
                            <span className="text-gray-500 truncate">· {audio.attribution}</span>
                        )}
                    </span>
                    <span className="font-mono text-[11px] text-gray-400 shrink-0">
                        {formatDuration(currentTime)} / {formatDuration(duration)}
                    </span>
                </div>

                <div className="relative h-6 flex items-center">
                    {audio.waveformUrl && (
                        <div
                            aria-hidden
                            className="absolute inset-0 bg-contain bg-left bg-no-repeat opacity-40 pointer-events-none"
                            style={{ backgroundImage: `url(${audio.waveformUrl})` }}
                        />
                    )}
                    <div
                        aria-hidden
                        className="absolute left-0 right-0 h-1.5 rounded-full bg-white/10 overflow-hidden pointer-events-none"
                    >
                        <div
                            className="h-full bg-[var(--accent-color)] transition-[width] duration-100"
                            style={{ width: `${pct}%` }}
                        />
                    </div>
                    <input
                        type="range"
                        min={0}
                        max={duration > 0 ? duration : 100}
                        step={0.1}
                        value={currentTime}
                        onChange={handleSeek}
                        aria-label="Seek audio position"
                        className="relative z-10 w-full h-6 opacity-0 cursor-pointer"
                    />
                </div>
            </div>
        </div>
    );
};
