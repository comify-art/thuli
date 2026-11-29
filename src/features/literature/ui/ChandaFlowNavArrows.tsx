import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface ChandaFlowNavArrowsProps {
    canPrev: boolean;
    canNext: boolean;
    onPrev: () => void;
    onNext: () => void;
}

/**
 * Minimal icon-only `‹` / `›` navigation controls with `ArrowLeft` / `ArrowRight`
 * keyboard support.
 */
export const ChandaFlowNavArrows: React.FC<ChandaFlowNavArrowsProps> = ({
    canPrev,
    canNext,
    onPrev,
    onNext,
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

    return (
        <div className="w-full max-w-2xl mx-auto px-5 sm:px-8 py-6 flex items-center justify-between">
            <button
                type="button"
                onClick={onPrev}
                disabled={!canPrev}
                aria-label="Previous verse"
                className="p-2.5 rounded-full opacity-60 hover:opacity-100 hover:bg-white/5 transition disabled:opacity-20 disabled:cursor-not-allowed"
            >
                <ChevronLeft className="w-5 h-5" />
            </button>
            <button
                type="button"
                onClick={onNext}
                disabled={!canNext}
                aria-label="Next verse"
                className="p-2.5 rounded-full opacity-60 hover:opacity-100 hover:bg-white/5 transition disabled:opacity-20 disabled:cursor-not-allowed"
            >
                <ChevronRight className="w-5 h-5" />
            </button>
        </div>
    );
};
