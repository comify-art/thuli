import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, Mic, Square, Volume2, Edit2, Check, X, Link2, Loader2 } from 'lucide-react';
import { AudioService } from '../services/audioService';
import { BookService } from '../services/bookService';
import { VerseService } from '../services/verseService';
import { PaginationFooter } from '../../../ui/primitives/PaginationFooter';
import { useCursorPagination } from '../../../ui/primitives/useCursorPagination';
import type { AudioItem, Book } from '../types';

export interface AudioLibraryProps {
    audioService: AudioService;
    bookService: BookService;
    verseService?: VerseService;
    /** Optional pre-selected book slug. */
    defaultBookId?: string;
    /** When provided, renders a "Select" button on each row (picker mode). */
    onSelect?: (item: AudioItem) => void;
}

/**
 * Resolves common legacy audio filenames to a verseId:
 * - `thirumandhiram-1-16.mp3` -> `thirumandhiram-1-16`
 * - `1-16.mp3` or `1_16.mp3` -> `${bookId}-1-16`
 * - `16.mp3` or `verse-16.mp3` -> `${bookId}-1-16` (assumes chapter 1)
 */
export function resolveVerseIdFromFilename(bookId: string, filename: string): string | null {
    const stem = filename.replace(/\.[^/.]+$/, '').trim();
    if (!stem) return null;
    if (stem.startsWith(`${bookId}-`)) {
        const rest = stem.slice(bookId.length + 1);
        const parts = rest.split('-');
        if (parts.length === 2 && parts.every((p) => /^\d+$/.test(p))) {
            return `${bookId}-${Number(parts[0])}-${Number(parts[1])}`;
        }
    }
    const chVerse = stem.match(/(\d+)[-_](\d+)$/);
    if (chVerse) {
        return `${bookId}-${Number(chVerse[1])}-${Number(chVerse[2])}`;
    }
    const single = stem.match(/(\d+)$/);
    if (single) {
        return `${bookId}-1-${Number(single[1])}`;
    }
    return null;
}

/**
 * Admin audio catalog for Verse Books: book-scoped pagination, bulk MP3/WebM
 * upload with optional filename-to-verse auto-attach, in-browser MediaRecorder
 * capture, inline rename, and manual verse attachment.
 */
export const AudioLibrary: React.FC<AudioLibraryProps> = ({
    audioService,
    bookService,
    verseService,
    defaultBookId,
    onSelect,
}) => {
    const [books, setBooks] = useState<Book[]>([]);
    const [bookId, setBookId] = useState<string>(defaultBookId ?? '');
    const [autoAttach, setAutoAttach] = useState(true);
    const [attribution, setAttribution] = useState('');
    const [uploading, setUploading] = useState(false);
    const [uploadMessage, setUploadMessage] = useState<string | null>(null);

    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingName, setEditingName] = useState('');

    const [attachingId, setAttachingId] = useState<string | null>(null);
    const [attachVerseInput, setAttachVerseInput] = useState('');

    // Recording modal state
    const [recording, setRecording] = useState(false);
    const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
    const [recordName, setRecordName] = useState('');
    const [recordOpen, setRecordOpen] = useState(false);
    const recorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const list = await bookService.listBooks();
                if (cancelled) return;
                setBooks(list);
                if (!defaultBookId && list.length > 0) {
                    setBookId(list[0].slug);
                }
            } catch (e) {
                console.error('Failed to load books:', e);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [bookService, defaultBookId]);

    const fetchPage = useCallback(
        (cursor: unknown) =>
            audioService.listAudioPage({
                bookId: bookId || undefined,
                limit: 25,
                cursor: cursor as never,
            }),
        [audioService, bookId]
    );

    const { items, pageIndex, hasNext, hasPrev, loading, next, prev, reload } =
        useCursorPagination<AudioItem>({ fetchPage, deps: [bookId] });

    const handleFiles = async (files: FileList | null) => {
        if (!files || files.length === 0 || !bookId) return;
        setUploading(true);
        setUploadMessage(null);
        try {
            const result = await audioService.bulkUpload(Array.from(files), {
                bookId,
                attribution: attribution.trim() || undefined,
                resolveVerseId: autoAttach
                    ? (name) => resolveVerseIdFromFilename(bookId, name)
                    : undefined,
            });
            if (autoAttach) verseService?.clearCache();
            setUploadMessage(
                `Uploaded ${result.uploaded.length} file(s)` +
                    (result.failures.length > 0 ? `, ${result.failures.length} failed` : '')
            );
            reload();
        } catch (e) {
            setUploadMessage(`Upload failed: ${(e as Error).message}`);
        } finally {
            setUploading(false);
        }
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            chunksRef.current = [];
            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunksRef.current.push(e.data);
            };
            recorder.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
                setRecordedBlob(blob);
                stream.getTracks().forEach((t) => t.stop());
            };
            recorderRef.current = recorder;
            recorder.start();
            setRecordedBlob(null);
            setRecording(true);
        } catch (e) {
            alert(`Microphone access failed: ${(e as Error).message}`);
        }
    };

    const stopRecording = () => {
        recorderRef.current?.stop();
        setRecording(false);
    };

    const saveRecording = async () => {
        if (!recordedBlob || !bookId) return;
        const name = recordName.trim() || `recording-${Date.now()}`;
        setUploading(true);
        try {
            await audioService.uploadAudio(recordedBlob, {
                bookId,
                name,
                attribution: attribution.trim() || undefined,
            });
            setRecordOpen(false);
            setRecordedBlob(null);
            setRecordName('');
            reload();
        } catch (e) {
            alert(`Failed to save recording: ${(e as Error).message}`);
        } finally {
            setUploading(false);
        }
    };

    const commitRename = async (id: string) => {
        if (!editingName.trim()) return;
        await audioService.renameItem(id, editingName.trim());
        setEditingId(null);
        reload();
    };

    const commitAttach = async (audioId: string) => {
        const target = attachVerseInput.trim();
        if (!target) return;
        const verseId = target.includes('-') ? target : `${bookId}-${target.replace('.', '-')}`;
        await audioService.attachToVerse(verseId, audioId);
        verseService?.clearCache();
        setAttachingId(null);
        setAttachVerseInput('');
        reload();
    };

    return (
        <div className="space-y-6">
            <div className="admin-card p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold admin-text-strong flex items-center gap-2">
                            <Volume2 className="w-5 h-5" />
                            Audio Library
                        </h2>
                        <p className="text-sm admin-text-muted">
                            Upload MP3/WebM recordings or capture audio directly and attach to verses.
                        </p>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                        <select
                            value={bookId}
                            onChange={(e) => setBookId(e.target.value)}
                            className="px-3 py-2 rounded-md border border-gray-300 dark:border-gray-700 bg-transparent text-sm"
                            aria-label="Filter by book"
                        >
                            {books.map((b) => (
                                <option key={b.slug} value={b.slug}>
                                    {b.title} ({b.slug})
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={() => setRecordOpen(true)}
                            disabled={!bookId}
                            className="admin-btn-secondary inline-flex items-center gap-1.5"
                        >
                            <Mic className="w-4 h-4" />
                            Record
                        </button>
                        <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 text-white text-sm hover:bg-blue-700 transition cursor-pointer">
                            {uploading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Upload className="w-4 h-4" />
                            )}
                            <span>{uploading ? 'Uploading...' : 'Bulk Upload'}</span>
                            <input
                                type="file"
                                accept="audio/*"
                                multiple
                                className="hidden"
                                disabled={uploading || !bookId}
                                onChange={(e) => handleFiles(e.target.files)}
                            />
                        </label>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-sm">
                    <label className="inline-flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={autoAttach}
                            onChange={(e) => setAutoAttach(e.target.checked)}
                        />
                        <span>Auto-attach by verse number in filename (e.g. 1-16.mp3 or 16.mp3)</span>
                    </label>
                    <input
                        type="text"
                        value={attribution}
                        onChange={(e) => setAttribution(e.target.value)}
                        placeholder="Optional attribution (e.g. Recited by...)"
                        className="px-3 py-1.5 rounded-md border border-gray-300 dark:border-gray-700 bg-transparent text-sm flex-1 min-w-[220px]"
                    />
                </div>

                {uploadMessage && (
                    <div className="p-3 rounded-md bg-blue-500/10 border border-blue-500/30 text-sm">
                        {uploadMessage}
                    </div>
                )}
            </div>

            {recordOpen && (
                <div className="admin-card p-6 space-y-4 border-2 border-blue-500/40">
                    <div className="flex items-center justify-between">
                        <h3 className="font-semibold admin-text-strong">Record Audio Clip</h3>
                        <button
                            type="button"
                            onClick={() => {
                                if (recording) stopRecording();
                                setRecordOpen(false);
                            }}
                            className="p-1 text-gray-400 hover:text-white"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <input
                            type="text"
                            value={recordName}
                            onChange={(e) => setRecordName(e.target.value)}
                            placeholder="Clip name (e.g. thirumandhiram-1-1)"
                            className="px-3 py-2 rounded-md border border-gray-300 dark:border-gray-700 bg-transparent text-sm flex-1 min-w-[220px]"
                        />
                        {!recording ? (
                            <button
                                type="button"
                                onClick={startRecording}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-red-600 text-white text-sm hover:bg-red-700"
                            >
                                <Mic className="w-4 h-4" />
                                Start Recording
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={stopRecording}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-gray-700 text-white text-sm hover:bg-gray-600"
                            >
                                <Square className="w-4 h-4" />
                                Stop
                            </button>
                        )}
                        {recordedBlob && (
                            <button
                                type="button"
                                onClick={saveRecording}
                                disabled={uploading}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 text-white text-sm hover:bg-blue-700"
                            >
                                Save to Library
                            </button>
                        )}
                    </div>
                </div>
            )}

            <div className="admin-card overflow-hidden">
                <div className="divide-y divide-gray-200 dark:divide-gray-800">
                    {loading && items.length === 0 ? (
                        <div className="p-8 text-center admin-text-muted">Loading audio items...</div>
                    ) : items.length === 0 ? (
                        <div className="p-8 text-center admin-text-muted">
                            No audio items yet for this book.
                        </div>
                    ) : (
                        items.map((item) => (
                            <div
                                key={item.id}
                                className="p-4 flex flex-wrap items-center justify-between gap-4 admin-row-hover"
                            >
                                <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex items-center gap-2">
                                        {editingId === item.id ? (
                                            <span className="inline-flex items-center gap-1">
                                                <input
                                                    value={editingName}
                                                    onChange={(e) => setEditingName(e.target.value)}
                                                    className="px-2 py-1 text-sm border rounded bg-transparent"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => commitRename(item.id)}
                                                    className="p-1 text-green-500"
                                                >
                                                    <Check className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingId(null)}
                                                    className="p-1 text-gray-400"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </span>
                                        ) : (
                                            <>
                                                <span className="font-medium admin-text-strong truncate">
                                                    {item.name}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingId(item.id);
                                                        setEditingName(item.name);
                                                    }}
                                                    className="p-1 text-gray-400 hover:text-gray-200"
                                                    title="Rename"
                                                >
                                                    <Edit2 className="w-3.5 h-3.5" />
                                                </button>
                                            </>
                                        )}
                                        {item.verseId && (
                                            <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                                                {item.verseId}
                                            </span>
                                        )}
                                        {item.durationSeconds !== undefined && (
                                            <span className="text-xs font-mono admin-text-muted">
                                                {item.durationSeconds}s
                                            </span>
                                        )}
                                    </div>
                                    <audio controls preload="none" src={item.url} className="h-8 max-w-md w-full" />
                                </div>

                                <div className="flex items-center gap-2">
                                    {attachingId === item.id ? (
                                        <span className="inline-flex items-center gap-1">
                                            <input
                                                value={attachVerseInput}
                                                onChange={(e) => setAttachVerseInput(e.target.value)}
                                                placeholder="1.16 or full verseId"
                                                className="px-2 py-1 text-xs border rounded bg-transparent w-36"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => commitAttach(item.id)}
                                                className="px-2 py-1 text-xs rounded bg-blue-600 text-white"
                                            >
                                                Link
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setAttachingId(null)}
                                                className="p-1 text-gray-400"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setAttachingId(item.id);
                                                setAttachVerseInput(item.verseId ?? '');
                                            }}
                                            className="admin-btn-secondary text-xs inline-flex items-center gap-1"
                                        >
                                            <Link2 className="w-3.5 h-3.5" />
                                            Attach
                                        </button>
                                    )}

                                    {onSelect && (
                                        <button
                                            type="button"
                                            onClick={() => onSelect(item)}
                                            className="px-3 py-1.5 text-xs rounded-md bg-blue-600 text-white hover:bg-blue-700"
                                        >
                                            Select
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <PaginationFooter
                    pageIndex={pageIndex}
                    hasPrev={hasPrev}
                    hasNext={hasNext}
                    loading={loading}
                    itemsOnPage={items.length}
                    itemNoun="audio item"
                    onPrev={prev}
                    onNext={next}
                />
            </div>
        </div>
    );
};
