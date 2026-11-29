import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioTrackMeta, ChandaFlowVerse } from '../types/chandaflow';

export interface AudioLineSyncState {
    audioRef: React.RefObject<HTMLAudioElement>;
    playing: boolean;
    currentTime: number;
    duration: number;
    activeLineIndex: number | null;
    togglePlay: () => Promise<void>;
    seekTo: (seconds: number) => void;
}

function computeActiveLine(
    timeSec: number,
    timestamps: number[] | undefined,
    startSec: number,
    endSec?: number
): number | null {
    if (!timestamps || timestamps.length === 0) return null;
    if (timeSec < startSec) return null;
    if (endSec !== undefined && timeSec > endSec) return null;

    let active: number | null = null;
    for (let i = 0; i < timestamps.length; i++) {
        if (timeSec >= timestamps[i]) {
            active = i;
        } else {
            break;
        }
    }
    return active;
}

/**
 * Manages `<audio>` playback and high-frequency (`requestAnimationFrame` + `timeupdate`)
 * line-sync highlighting against `verse.performance.audio.lineTimestampsSec`.
 */
export function useAudioLineSync(
    verse: ChandaFlowVerse | null,
    track: AudioTrackMeta | null
): AudioLineSyncState {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const rafRef = useRef<number | null>(null);

    const verseAudio = verse?.performance?.audio;
    const startSec = verseAudio?.startSec ?? 0;
    const endSec = verseAudio?.endSec;
    const timestamps = verseAudio?.lineTimestampsSec;

    const [playing, setPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(startSec);
    const [duration, setDuration] = useState<number>(
        endSec ?? track?.durationSeconds ?? 0
    );

    const stopRaf = useCallback(() => {
        if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
    }, []);

    // Reset/seek when active verse or track changes.
    useEffect(() => {
        stopRaf();
        const el = audioRef.current;
        if (el) {
            el.pause();
            el.currentTime = startSec;
        }
        setPlaying(false);
        setCurrentTime(startSec);
        setDuration(endSec ?? track?.durationSeconds ?? 0);
    }, [verse?.index, track?.id, track?.url, startSec, endSec, track?.durationSeconds, stopRaf]);

    // High-frequency sync loop while playing.
    useEffect(() => {
        if (!playing) {
            stopRaf();
            return;
        }

        const tick = () => {
            const el = audioRef.current;
            if (el) {
                setCurrentTime(el.currentTime);
                if (endSec !== undefined && el.currentTime >= endSec) {
                    el.pause();
                    setPlaying(false);
                    return;
                }
            }
            if (typeof requestAnimationFrame === 'function') {
                rafRef.current = requestAnimationFrame(tick);
            }
        };

        if (typeof requestAnimationFrame === 'function') {
            rafRef.current = requestAnimationFrame(tick);
        }
        return stopRaf;
    }, [playing, endSec, stopRaf]);

    const togglePlay = useCallback(async () => {
        const el = audioRef.current;
        if (!el) return;
        if (playing) {
            el.pause();
            setPlaying(false);
        } else {
            if (endSec !== undefined && el.currentTime >= endSec) {
                el.currentTime = startSec;
            }
            try {
                await el.play();
                setPlaying(true);
            } catch (e) {
                console.warn('ChandaFlow audio play failed:', e);
                setPlaying(false);
            }
        }
    }, [playing, startSec, endSec]);

    const seekTo = useCallback((seconds: number) => {
        const el = audioRef.current;
        if (el && Number.isFinite(seconds)) {
            el.currentTime = seconds;
        }
        setCurrentTime(seconds);
    }, []);

    const activeLineIndex = playing
        ? computeActiveLine(currentTime, timestamps, startSec, endSec)
        : null;

    return {
        audioRef,
        playing,
        currentTime,
        duration,
        activeLineIndex,
        togglePlay,
        seekTo,
    };
}
