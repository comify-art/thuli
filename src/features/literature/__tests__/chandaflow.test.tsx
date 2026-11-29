import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ChandaFlowReader } from '../ui/ChandaFlowReader';
import { ChandaFlowVerseStage } from '../ui/ChandaFlowVerseStage';
import { createChandaFlowJsonSource } from '../services/chandaflowSources';
import type {
    ChandaFlowChunk,
    ChandaFlowDataSource,
    ChandaFlowManifest,
    ChandaFlowVerse,
} from '../types/chandaflow';

const sampleVerses: ChandaFlowVerse[] = [
    {
        index: 0,
        title: 'Invocation',
        devanagari: {
            samhita: ['शुक्लाम्बरधरं विष्णुम्'],
            wordSplit: ['शुक्ल-अम्बर-धरं विष्णुम्'],
        },
        transliteration: {
            chantLines: ['śuklāmbaradharaṁ viṣṇum'],
        },
        meaning: {
            poeticLines: ['Clad in white, all-pervading Vishnu'],
        },
    },
    {
        index: 1,
        title: 'Verse 1',
        devanagari: {
            samhita: ['विश्वं विष्णुर्वषट्कारः'],
            wordSplit: ['विश्वं विष्णुः वषट्-कारः'],
        },
        transliteration: {
            chantLines: ['viśvaṁ viṣṇur vaṣaṭkāraḥ'],
        },
        meaning: {
            poeticLines: ['The Universe, the All-Pervading, the Sacred Utterance'],
        },
        context: 'Opening names of the Sahasranamam.',
        performance: {
            rhythm: 'Anushtup',
            melody: { raga: 'Mohanam', swaraNotes: 'S R2 G3 P D2 S' },
        },
    },
];

function createMockSource(): ChandaFlowDataSource {
    const manifest: ChandaFlowManifest = {
        schemaVersion: '1.1.0',
        bookId: 'vishnu-sahasranamam',
        title: 'Vishnu Sahasranamam',
        totalVerses: 1,
        hasInvocation: true,
        chunks: [{ chunkIndex: 0, startVerse: 0, endVerse: 1, path: 'chunks/0.json' }],
    };
    const chunk: ChandaFlowChunk = {
        chunkIndex: 0,
        verses: sampleVerses,
    };
    return {
        loadManifest: vi.fn().mockResolvedValue(manifest),
        loadChunk: vi.fn().mockResolvedValue(chunk),
        loadFullBook: vi.fn().mockResolvedValue(sampleVerses),
    };
}

describe('ChandaFlowVerseStage', () => {
    it('renders wordSplit when showWordSplit is true and hides it when false', () => {
        const { rerender } = render(
            <ChandaFlowVerseStage
                verse={sampleVerses[0]}
                fontScale="M"
                showWordSplit={true}
                highlightSyncedLine={true}
                activeLineIndex={null}
                resolvedTheme="dark"
            />
        );
        expect(screen.getByText('शुक्ल-अम्बर-धरं विष्णुम्')).toBeTruthy();
        expect(screen.getByText('शुक्लाम्बरधरं विष्णुम्')).toBeTruthy();

        rerender(
            <ChandaFlowVerseStage
                verse={sampleVerses[0]}
                fontScale="M"
                showWordSplit={false}
                highlightSyncedLine={true}
                activeLineIndex={null}
                resolvedTheme="dark"
            />
        );
        expect(screen.queryByText('शुक्ल-अम्बर-धरं विष्णुम्')).toBeNull();
        expect(screen.getByText('शुक्लाम्बरधरं विष्णुम्')).toBeTruthy();
    });

    it('renders optional melody and rhythm notes when present', () => {
        render(
            <ChandaFlowVerseStage
                verse={sampleVerses[1]}
                fontScale="M"
                showWordSplit={true}
                highlightSyncedLine={true}
                activeLineIndex={0}
                resolvedTheme="dark"
            />
        );
        expect(screen.getByText(/Raga: Mohanam/)).toBeTruthy();
        expect(screen.getByText(/Rhythm: Anushtup/)).toBeTruthy();
    });

    it('tolerates a samhita-only verse with no wordSplit, transliteration, or meaning', () => {
        const samhitaOnly: ChandaFlowVerse = {
            index: 2,
            devanagari: {
                samhita: ['भूतभव्यभवन्नाथः पवनः पावनोऽनलः'],
            },
        };
        render(
            <ChandaFlowVerseStage
                verse={samhitaOnly}
                fontScale="M"
                showWordSplit={true}
                highlightSyncedLine={true}
                activeLineIndex={null}
                resolvedTheme="dark"
            />
        );
        const line = screen.getByText('भूतभव्यभवन्नाथः पवनः पावनोऽनलः');
        expect(line).toBeTruthy();
        // Promoted to primary scale when wordSplit is absent
        expect(line.parentElement?.getAttribute('style')).toContain('1.85rem');
    });
});

describe('ChandaFlowReader', () => {
    it('loads manifest + chunk and navigates between Invocation and Verse 1', async () => {
        const source = createMockSource();
        render(<ChandaFlowReader dataSource={source} />);

        await waitFor(() => {
            expect(screen.getByText('शुक्ल-अम्बर-धरं विष्णुम्')).toBeTruthy();
        });
        // No audio bar when verse omits performance.audio
        expect(screen.queryByLabelText('Play chanting audio')).toBeNull();

        fireEvent.click(screen.getByLabelText('Next verse'));
        await waitFor(() => {
            expect(screen.getByText('विश्वं विष्णुः वषट्-कारः')).toBeTruthy();
        });
        expect(screen.getByText('Verse 1 / 1')).toBeTruthy();
    });

    it('supports keyboard ArrowRight / ArrowLeft navigation', async () => {
        const source = createMockSource();
        render(<ChandaFlowReader dataSource={source} />);

        await waitFor(() => {
            expect(screen.getByText('शुक्ल-अम्बर-धरं विष्णुम्')).toBeTruthy();
        });

        fireEvent.keyDown(window, { key: 'ArrowRight' });
        await waitFor(() => {
            expect(screen.getByText('विश्वं विष्णुः वषट्-कारः')).toBeTruthy();
        });

        fireEvent.keyDown(window, { key: 'ArrowLeft' });
        await waitFor(() => {
            expect(screen.getByText('शुक्ल-अम्बर-धरं विष्णुम्')).toBeTruthy();
        });
    });
});

describe('createChandaFlowJsonSource', () => {
    it('fetches book-manifest.json and chunks relative to baseUrl', async () => {
        const fetcher = vi.fn().mockImplementation((url: string) => {
            if (url.endsWith('book-manifest.json')) {
                return Promise.resolve({
                    ok: true,
                    json: () =>
                        Promise.resolve({
                            schemaVersion: '1.1.0',
                            bookId: 'test',
                            title: 'Test',
                            totalVerses: 1,
                            chunks: [{ chunkIndex: 0, startVerse: 1, endVerse: 1, path: 'chunks/0.json' }],
                        }),
                });
            }
            return Promise.resolve({
                ok: true,
                json: () => Promise.resolve({ chunkIndex: 0, verses: [sampleVerses[1]] }),
            });
        });

        const src = createChandaFlowJsonSource('/data/test/', fetcher as unknown as typeof fetch);
        const m = await src.loadManifest();
        expect(m.bookId).toBe('test');
        const c = await src.loadChunk(0);
        expect(c.verses).toHaveLength(1);
        expect(fetcher).toHaveBeenCalledWith('/data/test/book-manifest.json');
        expect(fetcher).toHaveBeenCalledWith('/data/test/chunks/0.json');
    });
});
