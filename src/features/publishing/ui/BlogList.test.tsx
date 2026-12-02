import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BlogList } from './BlogList';
import type { BlogAdminService } from '../services/blogService';

const MOCK_POSTS = [
    {
        id: 'post-1',
        title: 'Building Distributed Systems',
        description: 'Lessons from scaling backend services.',
        date: '2025-02-01T00:00:00.000Z',
        author: 'Murali',
        markdownUrl: '',
        category: 'Engineering',
        tags: ['architecture', 'cloud'],
    },
    {
        id: 'post-2',
        title: 'Seed Pitching Guide',
        description: 'How to frame your startup story for angels.',
        date: '2025-01-15T00:00:00.000Z',
        author: 'Murali',
        markdownUrl: '',
        category: 'Startups',
        tags: ['fundraising'],
    },
];

function createMockBlogService(): BlogAdminService {
    return {
        listPublishedPostsPage: vi.fn().mockResolvedValue({
            items: MOCK_POSTS,
            nextCursor: null,
        }),
    } as unknown as BlogAdminService;
}

describe('BlogList', () => {
    it('filters posts by search query and tag pill, and switches between Card and List views', async () => {
        const blogService = createMockBlogService();
        render(
            <MemoryRouter>
                <BlogList
                    title="Blog"
                    subtitle="Articles and notes"
                    basePath="/blog"
                    blogService={blogService}
                />
            </MemoryRouter>
        );

        await waitFor(() => {
            expect(screen.getByText('Building Distributed Systems')).toBeTruthy();
            expect(screen.getByText('Seed Pitching Guide')).toBeTruthy();
        });

        // Search filter
        const searchInput = screen.getByPlaceholderText('Search articles...');
        fireEvent.change(searchInput, { target: { value: 'Distributed' } });
        expect(screen.getByText('Building Distributed Systems')).toBeTruthy();
        expect(screen.queryByText('Seed Pitching Guide')).toBeNull();

        // Clear search
        fireEvent.click(screen.getByLabelText('Clear search'));
        expect(screen.getByText('Seed Pitching Guide')).toBeTruthy();

        // Category/tag filter
        fireEvent.click(screen.getByRole('button', { name: 'Startups' }));
        expect(screen.queryByText('Building Distributed Systems')).toBeNull();
        expect(screen.getByText('Seed Pitching Guide')).toBeTruthy();

        // Reset to All and toggle to List view
        fireEvent.click(screen.getByRole('button', { name: /All \(2\)/i }));
        expect(screen.getByLabelText('Share Building Distributed Systems')).toBeTruthy();
        const listBtn = screen.getByRole('button', { name: 'List' });
        fireEvent.click(listBtn);
        expect(listBtn.getAttribute('aria-pressed')).toBe('true');
        expect(screen.getByText('Building Distributed Systems')).toBeTruthy();
        expect(screen.getByText('Seed Pitching Guide')).toBeTruthy();
        expect(screen.getByLabelText('Share Seed Pitching Guide')).toBeTruthy();
    });
});
