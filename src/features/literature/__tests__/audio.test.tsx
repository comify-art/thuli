import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Timestamp } from 'firebase/firestore';
import { VerseAudioPlayer } from '../ui/VerseAudioPlayer';
import { audioLinkResolver } from '../linkResolvers';
import { resolveVerseIdFromFilename } from '../admin/AudioLibrary';
import type { AudioItem } from '../types';

describe('audioLinkResolver', () => {
    it('resolves audio:<slug> references', () => {
        const resolve = audioLinkResolver({ basePath: '/p/verse' });
        expect(resolve('audio:thirumandhiram-1-16')).toEqual({
            href: '/p/verse?audio=thirumandhiram-1-16',
            external: false,
        });
    });

    it('returns null for non-audio links', () => {
        const resolve = audioLinkResolver();
        expect(resolve('verse:thirumandhiram/1/16')).toBeNull();
        expect(resolve('https://example.com')).toBeNull();
    });
});

describe('resolveVerseIdFromFilename', () => {
    it('maps full verseId filenames', () => {
        expect(resolveVerseIdFromFilename('thirumandhiram', 'thirumandhiram-1-16.mp3')).toBe(
            'thirumandhiram-1-16'
        );
    });

    it('maps chapter-verse filenames', () => {
        expect(resolveVerseIdFromFilename('thirumandhiram', '1-16.mp3')).toBe(
            'thirumandhiram-1-16'
        );
        expect(resolveVerseIdFromFilename('thirumandhiram', '2_05.webm')).toBe(
            'thirumandhiram-2-5'
        );
    });

    it('maps single-number filenames to chapter 1', () => {
        expect(resolveVerseIdFromFilename('thirumandhiram', '01.mp3')).toBe('thirumandhiram-1-1');
        expect(resolveVerseIdFromFilename('thirumandhiram', 'verse-67.mp3')).toBe(
            'thirumandhiram-1-67'
        );
    });
});

describe('VerseAudioPlayer', () => {
    const sampleAudio: AudioItem = {
        id: 'thirumandhiram-1-1-123',
        slug: 'thirumandhiram-1-1',
        bookId: 'thirumandhiram',
        verseId: 'thirumandhiram-1-1',
        name: 'Thirumandhiram 1.1',
        url: 'https://example.com/1-1.mp3',
        durationSeconds: 42,
        attribution: 'Murali Krishnan',
        mimeType: 'audio/mpeg',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
    };

    it('renders audio name, attribution, and play button', () => {
        render(<VerseAudioPlayer audio={sampleAudio} />);
        expect(screen.getByText('Thirumandhiram 1.1')).toBeTruthy();
        expect(screen.getByText(/Murali Krishnan/)).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Play audio' })).toBeTruthy();
        expect(screen.getByText('0:00 / 0:42')).toBeTruthy();
    });
});
