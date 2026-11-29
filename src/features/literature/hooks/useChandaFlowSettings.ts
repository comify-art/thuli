import { useCallback, useEffect, useState } from 'react';
import type { ChandaFlowSettings } from '../types/chandaflow';

const STORAGE_KEY = 'chandaflow.settings.v1';

export const DEFAULT_CHANDAFLOW_SETTINGS: ChandaFlowSettings = {
    theme: 'dark',
    fontScale: 'M',
    showWordSplit: true,
    highlightSyncedLine: true,
};

function readStoredSettings(): ChandaFlowSettings {
    if (typeof window === 'undefined') return DEFAULT_CHANDAFLOW_SETTINGS;
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return DEFAULT_CHANDAFLOW_SETTINGS;
        return { ...DEFAULT_CHANDAFLOW_SETTINGS, ...JSON.parse(raw) };
    } catch {
        return DEFAULT_CHANDAFLOW_SETTINGS;
    }
}

export function useChandaFlowSettings() {
    const [settings, setSettings] = useState<ChandaFlowSettings>(readStoredSettings);
    const [systemDark, setSystemDark] = useState<boolean>(() =>
        typeof window !== 'undefined' && window.matchMedia
            ? window.matchMedia('(prefers-color-scheme: dark)').matches
            : true
    );

    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return;
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);

    const updateSettings = useCallback((patch: Partial<ChandaFlowSettings>) => {
        setSettings((prev) => {
            const next = { ...prev, ...patch };
            if (typeof window !== 'undefined') {
                try {
                    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
                } catch {
                    // Ignore storage quota / privacy mode errors.
                }
            }
            return next;
        });
    }, []);

    const resolvedTheme: 'dark' | 'light' =
        settings.theme === 'system' ? (systemDark ? 'dark' : 'light') : settings.theme;

    return {
        settings,
        updateSettings,
        resolvedTheme,
    };
}
