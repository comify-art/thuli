import React, { useCallback, useRef, useState } from 'react';
import { Menu, Settings } from 'lucide-react';
import type { ChandaFlowDataSource } from '../types/chandaflow';
import { useChandaFlowSettings } from '../hooks/useChandaFlowSettings';
import { useChandaFlowData } from '../hooks/useChandaFlowData';
import { useAudioLineSync } from '../hooks/useAudioLineSync';
import { ChandaFlowVerseStage } from './ChandaFlowVerseStage';
import { ChandaFlowIndexDrawer } from './ChandaFlowIndexDrawer';
import { ChandaFlowSettingsPopover } from './ChandaFlowSettingsPopover';
import { ChandaFlowAudioSyncBar } from './ChandaFlowAudioSyncBar';
import { ChandaFlowNavArrows } from './ChandaFlowNavArrows';

export interface ChandaFlowReaderProps {
    dataSource: ChandaFlowDataSource;
    /** Optional controlled verse index (`0` = Invocation, `1..N` = verses). */
    verseIndex?: number;
    /** Initial verse index when uncontrolled. Defaults to `0` (or `1` if no Invocation). */
    initialVerseIndex?: number;
    onVerseChange?: (nextIndex: number) => void;
}

/**
 * Minimal, low-glare single-column reading and chanting reader for Sanskrit
 * stotras and metered texts (e.g. Vishnu Sahasranamam).
 */
export const ChandaFlowReader: React.FC<ChandaFlowReaderProps> = ({
    dataSource,
    verseIndex: controlledIndex,
    initialVerseIndex = 0,
    onVerseChange,
}) => {
    const [uncontrolledIndex, setUncontrolledIndex] = useState(initialVerseIndex);
    const activeIndex = controlledIndex ?? uncontrolledIndex;

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);

    const touchStartX = useRef<number | null>(null);

    const { settings, updateSettings, resolvedTheme } = useChandaFlowSettings();
    const {
        manifest,
        activeVerse,
        activeAudioTrack,
        allVerses,
        loading,
        error,
        loadFullBook,
    } = useChandaFlowData(dataSource, activeIndex);

    const sync = useAudioLineSync(activeVerse, activeAudioTrack);

    const minIndex = manifest?.hasInvocation === false ? 1 : 0;
    const maxIndex = manifest?.totalVerses ?? activeIndex;

    const goToVerse = useCallback(
        (next: number) => {
            const clamped = Math.max(minIndex, Math.min(maxIndex, next));
            if (controlledIndex === undefined) {
                setUncontrolledIndex(clamped);
            }
            onVerseChange?.(clamped);
        },
        [minIndex, maxIndex, controlledIndex, onVerseChange]
    );

    const openDrawer = () => {
        setDrawerOpen(true);
        loadFullBook();
    };

    const isDark = resolvedTheme === 'dark';
    const rootBg = isDark ? 'bg-[#121316] text-neutral-100' : 'bg-[#FAF9F6] text-neutral-900';

    const indicatorLabel =
        activeIndex === 0
            ? 'Invocation'
            : `Verse ${activeIndex}${manifest ? ` / ${manifest.totalVerses}` : ''}`;

    return (
        <div
            className={`min-h-[calc(100vh-4rem)] pb-12 flex flex-col relative transition-colors duration-200 ${rootBg}`}
            onTouchStart={(e) => {
                touchStartX.current = e.changedTouches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
                if (touchStartX.current === null) return;
                const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
                touchStartX.current = null;
                if (Math.abs(dx) < 50) return;
                if (dx < 0 && activeIndex < maxIndex) goToVerse(activeIndex + 1);
                if (dx > 0 && activeIndex > minIndex) goToVerse(activeIndex - 1);
            }}
        >
            {/* Minimal top bar */}
            <header className="w-full max-w-3xl mx-auto px-4 sm:px-6 h-12 flex items-center justify-between">
                <button
                    type="button"
                    onClick={openDrawer}
                    aria-label="Open verse index"
                    className="p-2 rounded-lg opacity-70 hover:opacity-100 hover:bg-white/5 transition"
                >
                    <Menu className="w-5 h-5" />
                </button>

                <button
                    type="button"
                    onClick={openDrawer}
                    className="text-xs font-mono tracking-wider opacity-60 hover:opacity-100 transition px-3 py-1 rounded-md"
                >
                    {indicatorLabel}
                </button>

                <button
                    type="button"
                    onClick={() => setSettingsOpen((o) => !o)}
                    aria-label="Open reading settings"
                    className="p-2 rounded-lg opacity-70 hover:opacity-100 hover:bg-white/5 transition"
                >
                    <Settings className="w-5 h-5" />
                </button>
            </header>

            <ChandaFlowSettingsPopover
                isOpen={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                settings={settings}
                onUpdate={updateSettings}
                resolvedTheme={resolvedTheme}
            />

            {/* Main reading stage */}
            <main className="flex-1 flex flex-col justify-center">
                {loading && !activeVerse ? (
                    <div className="flex items-center justify-center py-24 opacity-50 text-sm">
                        Loading verse…
                    </div>
                ) : error ? (
                    <div className="flex items-center justify-center py-24 text-sm text-red-400 px-6 text-center">
                        {error}
                    </div>
                ) : activeVerse ? (
                    <>
                        <ChandaFlowVerseStage
                            verse={activeVerse}
                            fontScale={settings.fontScale}
                            showWordSplit={settings.showWordSplit}
                            highlightSyncedLine={settings.highlightSyncedLine}
                            activeLineIndex={sync.activeLineIndex}
                            resolvedTheme={resolvedTheme}
                        />
                        <ChandaFlowAudioSyncBar
                            verse={activeVerse}
                            track={activeAudioTrack}
                            sync={sync}
                            resolvedTheme={resolvedTheme}
                        />
                    </>
                ) : (
                    <div className="flex items-center justify-center py-24 opacity-50 text-sm">
                        Verse not found.
                    </div>
                )}
            </main>

            <ChandaFlowNavArrows
                canPrev={activeIndex > minIndex}
                canNext={activeIndex < maxIndex}
                onPrev={() => goToVerse(activeIndex - 1)}
                onNext={() => goToVerse(activeIndex + 1)}
                resolvedTheme={resolvedTheme}
            />

            <ChandaFlowIndexDrawer
                isOpen={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                bookTitle={manifest?.title ?? 'ChandaFlow'}
                totalVerses={manifest?.totalVerses ?? 0}
                hasInvocation={manifest?.hasInvocation ?? true}
                verses={allVerses}
                activeIndex={activeIndex}
                onSelectVerse={goToVerse}
            />
        </div>
    );
};
