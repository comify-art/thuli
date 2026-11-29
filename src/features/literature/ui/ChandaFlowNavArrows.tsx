import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface ChandaFlowNavArrowsProps {
    canPrev: boolean;
    canNext: boolean;
    onPrev: () => void;
    onNext: () => void;
    resolvedTheme?: 'dark' | 'light';
}

/**
 * Minimal icon-only `‹` / `›` navigation controls, sticky at the bottom of the
 * viewport, with `ArrowLeft` / `ArrowRight` keyboard support.
 */
export const ChandaFlowNavArrows: React.FC<ChandaFlowNavArrowsProps> = ({
    canPrev,
    canNext,
    onPrev,
    onNext,
    resolvedTheme = 'dark',
}) => {
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement | null)?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            if (e.key === 'ArrowLeft' && canPrev) {
                onPrev();
            } else if (e.key === 'ArrowRight' && canNext) {
                onNext();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [canPrev, canNext, onPrev, onNext]);

    const stickyBg =
        resolvedTheme === 'dark'
            ? 'bg-[#121316]/90 backdrop-blur-sm'
            : 'bg-[#FAF9F6]/90 backdrop-blur-sm';

    return (
        <div className={`sticky bottom-11 z-30 w-full ${stickyBg}`}>
            <div className="w-full max-w-2xl mx-auto px-5 sm:px-8 py-2 flex items-center justify-between">
                <button
                    type="button"
                    onClick={onPrev}
                    disabled={!canPrev}
                    aria-label="Previous verse"
                    className="p-2 rounded-full opacity-70 hover:opacity-100 hover:bg-white/10 transition disabled:opacity-20 disabled:cursor-not-allowed"
                >
                    <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                    type="button"
                    onClick={onNext}
                    disabled={!canNext}
                    aria-label="Next verse"
                    className="p-2 rounded-full opacity-70 hover:opacity-100 hover:bg-white/10 transition disabled:opacity-20 disabled:cursor-not-allowed"
                >
                    <ChevronRight className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
};
