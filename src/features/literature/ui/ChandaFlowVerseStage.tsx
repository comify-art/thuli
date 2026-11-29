import React from 'react';
import type { ChandaFlowFontScale, ChandaFlowVerse } from '../types/chandaflow';

export interface ChandaFlowVerseStageProps {
    verse: ChandaFlowVerse;
    fontScale: ChandaFlowFontScale;
    showWordSplit: boolean;
    highlightSyncedLine: boolean;
    activeLineIndex: number | null;
    resolvedTheme: 'dark' | 'light';
}

const SCALE_FACTOR: Record<ChandaFlowFontScale, number> = {
    S: 0.88,
    M: 1,
    L: 1.15,
    XL: 1.32,
};

/**
 * Borderless single-column reading and chanting stage.
 * Separates layers strictly via typography scale, color hierarchy, and spacing.
 */
export const ChandaFlowVerseStage: React.FC<ChandaFlowVerseStageProps> = ({
    verse,
    fontScale,
    showWordSplit,
    highlightSyncedLine,
    activeLineIndex,
    resolvedTheme,
}) => {
    const k = SCALE_FACTOR[fontScale];
    const isDark = resolvedTheme === 'dark';

    const primarySize = `min(${(1.55 * k).toFixed(2)}rem, ${(4.2 * k).toFixed(2)}vw)`;
    const wordSplitSize = `min(${(1.55 * k).toFixed(2)}rem, ${(5.0 * k).toFixed(2)}vw)`;
    const secondarySize = `min(${(1.125 * k).toFixed(2)}rem, ${(3.5 * k).toFixed(2)}vw)`;
    const chantSize = `min(${(1.0 * k).toFixed(2)}rem, ${(3.8 * k).toFixed(2)}vw)`;
    const meaningSize = `${(0.95 * k).toFixed(3)}rem`;

    const primaryColor = isDark ? 'text-neutral-50' : 'text-neutral-900';
    const secondaryColor = isDark ? 'text-neutral-400' : 'text-neutral-500';
    const chantColor = isDark ? 'text-amber-300/90' : 'text-amber-800';
    const meaningColor = isDark ? 'text-slate-200/90' : 'text-slate-700';
    const mutedColor = isDark ? 'text-neutral-500' : 'text-neutral-500';

    const lineClass = (idx: number, baseClass: string) => {
        if (!highlightSyncedLine || activeLineIndex === null) return baseClass;
        if (idx === activeLineIndex) {
            return `${baseClass} ${isDark ? 'text-amber-200' : 'text-amber-950'} transition-colors duration-200`;
        }
        return `${baseClass} opacity-45 transition-opacity duration-200`;
    };

    const wordSplitLines = verse.devanagari.wordSplit ?? [];
    const chantLines = verse.transliteration?.chantLines ?? [];
    const poeticLines = verse.meaning?.poeticLines ?? [];
    const hasWordSplit = showWordSplit && wordSplitLines.length > 0;
    const samhitaIsPrimary = !hasWordSplit;
    const melody = verse.performance?.melody;
    const rhythm = verse.performance?.rhythm;

    return (
        <article className="w-full max-w-2xl mx-auto px-4 sm:px-8 py-3 sm:py-5 space-y-5 select-text">
            {verse.title && (
                <h1
                    className={`text-xs font-medium tracking-wide ${mutedColor}`}
                >
                    {verse.title}
                </h1>
            )}

            {/* Devanagari layers */}
            <div className="space-y-3">
                {verse.devanagari.samhita.length > 0 && (
                    <div
                        style={{ fontSize: samhitaIsPrimary ? primarySize : secondarySize }}
                        className={`leading-[1.55] font-serif overflow-x-auto ${
                            samhitaIsPrimary ? `${primaryColor} font-medium` : secondaryColor
                        }`}
                    >
                        {verse.devanagari.samhita.map((line, i) => (
                            <p
                                key={i}
                                className={`whitespace-nowrap ${samhitaIsPrimary ? lineClass(i, '') : ''}`}
                            >
                                {line}
                            </p>
                        ))}
                    </div>
                )}

                {hasWordSplit && (
                    <div
                        style={{ fontSize: wordSplitSize }}
                        className={`leading-[1.6] font-serif font-medium overflow-x-auto ${primaryColor}`}
                    >
                        {wordSplitLines.map((line, i) => (
                            <p key={i} className={`whitespace-nowrap ${lineClass(i, '')}`}>
                                {line}
                            </p>
                        ))}
                    </div>
                )}
            </div>

            {/* Singable transliteration */}
            {chantLines.length > 0 && (
                <div
                    style={{ fontSize: chantSize }}
                    className={`leading-[1.55] font-normal tracking-wide space-y-0.5 overflow-x-auto ${chantColor}`}
                >
                    {chantLines.map((line, i) => (
                        <p key={i} className={`whitespace-nowrap ${lineClass(i, '')}`}>
                            {line}
                        </p>
                    ))}
                </div>
            )}

            {/* Poetic English meaning */}
            {poeticLines.length > 0 && (
                <div
                    style={{ fontSize: meaningSize }}
                    className={`leading-[1.6] space-y-0.5 ${meaningColor}`}
                >
                    {poeticLines.map((line, i) => (
                        <p key={i} className={lineClass(i, '')}>
                            {line}
                        </p>
                    ))}
                </div>
            )}

            {/* Brief context & optional performance notes */}
            {(verse.context || melody?.raga || melody?.swaraNotes || rhythm) && (
                <div className={`pt-1 space-y-1 text-xs leading-relaxed ${mutedColor}`}>
                    {verse.context && <p>{verse.context}</p>}
                    {(melody?.raga || melody?.swaraNotes || rhythm) && (
                        <p className="text-xs opacity-80">
                            {[
                                melody?.raga ? `Raga: ${melody.raga}` : null,
                                melody?.swaraNotes ? `Swaras: ${melody.swaraNotes}` : null,
                                rhythm ? `Rhythm: ${rhythm}` : null,
                            ]
                                .filter(Boolean)
                                .join(' · ')}
                        </p>
                    )}
                </div>
            )}
        </article>
    );
};
