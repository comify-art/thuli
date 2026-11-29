import React from 'react';
import { X } from 'lucide-react';
import type {
    ChandaFlowFontScale,
    ChandaFlowSettings,
    ChandaFlowThemeMode,
} from '../types/chandaflow';

export interface ChandaFlowSettingsPopoverProps {
    isOpen: boolean;
    onClose: () => void;
    settings: ChandaFlowSettings;
    onUpdate: (patch: Partial<ChandaFlowSettings>) => void;
    resolvedTheme: 'dark' | 'light';
}

const THEMES: Array<{ value: ChandaFlowThemeMode; label: string }> = [
    { value: 'dark', label: 'Dark' },
    { value: 'light', label: 'Light' },
    { value: 'system', label: 'System' },
];

const SCALES: ChandaFlowFontScale[] = ['S', 'M', 'L', 'XL'];

export const ChandaFlowSettingsPopover: React.FC<ChandaFlowSettingsPopoverProps> = ({
    isOpen,
    onClose,
    settings,
    onUpdate,
    resolvedTheme,
}) => {
    if (!isOpen) return null;

    const isDark = resolvedTheme === 'dark';
    const surfaceClass = isDark
        ? 'bg-[#1A1C21] border-white/10 text-neutral-100'
        : 'bg-white border-neutral-200 text-neutral-900';

    return (
        <div
            role="dialog"
            aria-label="Reader settings"
            className={`absolute right-4 top-14 z-40 w-72 rounded-xl border p-4 shadow-xl space-y-4 ${surfaceClass}`}
        >
            <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-70">
                    Reading Settings
                </span>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close settings"
                    className="p-1 rounded opacity-60 hover:opacity-100"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            {/* Theme */}
            <div className="space-y-1.5">
                <span className="text-xs opacity-70">Theme</span>
                <div className="grid grid-cols-3 gap-1.5">
                    {THEMES.map((t) => (
                        <button
                            key={t.value}
                            type="button"
                            onClick={() => onUpdate({ theme: t.value })}
                            className={`px-2 py-1.5 rounded-md text-xs font-medium transition ${
                                settings.theme === t.value
                                    ? 'bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/50'
                                    : 'bg-white/5 opacity-70 hover:opacity-100'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Font scale */}
            <div className="space-y-1.5">
                <span className="text-xs opacity-70">Font Size</span>
                <div className="grid grid-cols-4 gap-1.5">
                    {SCALES.map((s) => (
                        <button
                            key={s}
                            type="button"
                            onClick={() => onUpdate({ fontScale: s })}
                            className={`px-2 py-1.5 rounded-md text-xs font-medium transition ${
                                settings.fontScale === s
                                    ? 'bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/50'
                                    : 'bg-white/5 opacity-70 hover:opacity-100'
                            }`}
                        >
                            {s}
                        </button>
                    ))}
                </div>
            </div>

            {/* Toggles */}
            <div className="space-y-2.5 pt-1">
                <label className="flex items-center justify-between text-xs cursor-pointer">
                    <span>Word-split Devanagari</span>
                    <input
                        type="checkbox"
                        checked={settings.showWordSplit}
                        onChange={(e) => onUpdate({ showWordSplit: e.target.checked })}
                    />
                </label>
                <label className="flex items-center justify-between text-xs cursor-pointer">
                    <span>Audio line highlight</span>
                    <input
                        type="checkbox"
                        checked={settings.highlightSyncedLine}
                        onChange={(e) => onUpdate({ highlightSyncedLine: e.target.checked })}
                    />
                </label>
            </div>
        </div>
    );
};
