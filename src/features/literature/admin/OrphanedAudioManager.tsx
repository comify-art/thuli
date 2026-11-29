import React, { useCallback, useEffect, useState } from 'react';
import { Trash2, Loader2, AlertTriangle, Volume2, RefreshCw } from 'lucide-react';
import { AudioService } from '../services/audioService';
import type { OrphanedBlob } from '../../publishing/services/mediaService';
import { ConfirmationModal } from '../../../ui/primitives/ConfirmationModal';

export interface OrphanedAudioManagerProps {
    service: AudioService;
    bookId?: string;
}

/**
 * Lists Firebase Storage blobs under `audio/` that no `audio_items` document
 * references via `url`, `sourceUrl`, or `waveformUrl`. Pure UI over
 * `AudioService.listOrphanedAudioBlobs()` / `deleteStorageBlob()`.
 */
export const OrphanedAudioManager: React.FC<OrphanedAudioManagerProps> = ({
    service,
    bookId,
}) => {
    const [orphans, setOrphans] = useState<OrphanedBlob[]>([]);
    const [loading, setLoading] = useState(true);
    const [scanError, setScanError] = useState<string | null>(null);
    const [deletingPath, setDeletingPath] = useState<string | null>(null);
    const [pendingDelete, setPendingDelete] = useState<OrphanedBlob | null>(null);

    const scan = useCallback(async () => {
        setLoading(true);
        setScanError(null);
        try {
            const items = await service.listOrphanedAudioBlobs(bookId);
            setOrphans(items);
        } catch (e) {
            console.error('Failed to scan orphaned audio:', e);
            setScanError((e as Error).message);
        } finally {
            setLoading(false);
        }
    }, [service, bookId]);

    useEffect(() => {
        scan();
    }, [scan]);

    const handleDelete = async () => {
        if (!pendingDelete) return;
        setDeletingPath(pendingDelete.fullPath);
        try {
            await service.deleteStorageBlob(pendingDelete.fullPath);
            setOrphans((prev) => prev.filter((o) => o.fullPath !== pendingDelete.fullPath));
            setPendingDelete(null);
        } catch (e) {
            console.error('Failed to delete audio blob:', e);
            alert(`Failed to delete ${pendingDelete.fullPath}: ${(e as Error).message}`);
        } finally {
            setDeletingPath(null);
        }
    };

    const rootLabel = bookId ? `audio/${bookId}/` : 'audio/';

    return (
        <div className="admin-card p-6">
            <div className="flex justify-between items-start mb-6 gap-4">
                <div>
                    <h2 className="text-2xl font-bold admin-text-strong flex items-center gap-2">
                        <AlertTriangle className="w-6 h-6 text-amber-500" />
                        Orphaned Audio
                    </h2>
                    <p className="admin-text-muted mt-1">
                        Storage blobs under <code className="font-mono text-xs">{rootLabel}</code>{' '}
                        that no audio item references.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={scan}
                    disabled={loading}
                    className="admin-btn-secondary"
                >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    {loading ? 'Scanning...' : 'Re-scan'}
                </button>
            </div>

            {scanError && (
                <div className="mb-4 p-3 rounded border border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
                    Scan failed: {scanError}
                </div>
            )}

            {loading && orphans.length === 0 ? (
                <div className="flex justify-center items-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                </div>
            ) : orphans.length === 0 && !scanError ? (
                <div className="text-center py-12 admin-text-muted flex flex-col items-center gap-2">
                    <Volume2 className="w-8 h-8 opacity-50" />
                    <p>No orphaned audio blobs found.</p>
                </div>
            ) : (
                <div className="divide-y divide-gray-200 dark:divide-gray-800">
                    {orphans.map((o) => (
                        <div key={o.fullPath} className="py-3 flex items-center justify-between gap-4">
                            <div className="min-w-0">
                                <p className="font-mono text-sm admin-text-strong truncate">{o.fullPath}</p>
                                <p className="text-xs admin-text-muted">
                                    {o.size !== undefined ? `${(o.size / 1024).toFixed(1)} KB` : 'Unknown size'}
                                    {o.updated ? ` · ${o.updated}` : ''}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPendingDelete(o)}
                                disabled={deletingPath === o.fullPath}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded text-xs bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <ConfirmationModal
                isOpen={!!pendingDelete}
                title="Delete orphaned audio blob?"
                message={`Permanently delete ${pendingDelete?.fullPath ?? ''}?`}
                confirmLabel="Delete"
                isDangerous
                onConfirm={handleDelete}
                onCancel={() => setPendingDelete(null)}
            />
        </div>
    );
};
