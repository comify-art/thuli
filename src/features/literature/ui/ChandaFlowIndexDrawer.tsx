import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Drawer } from '../../../ui/primitives/Drawer';
import type { ChandaFlowVerse } from '../types/chandaflow';

export interface ChandaFlowIndexDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    bookTitle: string;
    totalVerses: number;
    hasInvocation?: boolean;
    verses: ChandaFlowVerse[];
    activeIndex: number;
    onSelectVerse: (index: number) => void;
}

/**
 * Slide-over left index drawer for searching and jumping to any verse (`0..N`).
 */
export const ChandaFlowIndexDrawer: React.FC<ChandaFlowIndexDrawerProps> = ({
    isOpen,
    onClose,
    bookTitle,
    totalVerses,
    hasInvocation = true,
    verses,
    activeIndex,
    onSelectVerse,
}) => {
    const [query, setQuery] = useState('');

    const entries = useMemo(() => {
        const byIndex = new Map<number, ChandaFlowVerse>();
        for (const v of verses) byIndex.set(v.index, v);

        const start = hasInvocation ? 0 : 1;
        const list: Array<{ index: number; label: string; preview: string }> = [];
        for (let i = start; i <= totalVerses; i++) {
            const v = byIndex.get(i);
            const label = i === 0 ? 'Invocation' : `Verse ${i}`;
            const titlePart = v?.title ? ` — ${v.title}` : '';
            const preview =
                v?.devanagari.samhita[0] ??
                v?.transliteration?.chantLines?.[0] ??
                v?.meaning?.poeticLines?.[0] ??
                '';
            list.push({ index: i, label: `${label}${titlePart}`, preview });
        }
        return list;
    }, [verses, totalVerses, hasInvocation]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return entries;
        return entries.filter(
            (e) =>
                String(e.index) === q ||
                e.label.toLowerCase().includes(q) ||
                e.preview.toLowerCase().includes(q)
        );
    }, [entries, query]);

    return (
        <Drawer
            isOpen={isOpen}
            onClose={onClose}
            position="left"
            size="md"
            title={bookTitle}
            subtitle={hasInvocation ? `Invocation + ${totalVerses} verses` : `${totalVerses} verses`}
        >
            <div className="space-y-4">
                <div className="relative">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Jump by number or search text..."
                        aria-label="Search verses"
                        className="w-full pl-9 pr-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400/50"
                    />
                </div>

                <div className="divide-y divide-white/5">
                    {filtered.map((entry) => {
                        const isActive = entry.index === activeIndex;
                        return (
                            <button
                                key={entry.index}
                                type="button"
                                onClick={() => {
                                    onSelectVerse(entry.index);
                                    onClose();
                                }}
                                className={`w-full text-left px-3 py-2.5 rounded-md transition ${
                                    isActive
                                        ? 'bg-amber-400/15 text-amber-200'
                                        : 'hover:bg-white/5 text-neutral-200'
                                }`}
                            >
                                <div className="text-sm font-medium">{entry.label}</div>
                                {entry.preview && (
                                    <div className="text-xs text-neutral-400 truncate mt-0.5">
                                        {entry.preview}
                                    </div>
                                )}
                            </button>
                        );
                    })}
                    {filtered.length === 0 && (
                        <p className="text-sm text-neutral-500 py-6 text-center">
                            No matching verses.
                        </p>
                    )}
                </div>
            </div>
        </Drawer>
    );
};
