import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, LayoutGrid, List, Loader2, Search, Share2, X } from "lucide-react";
import { shareContent } from "../../../core/utils/share";
import { BlogAdminService } from "../services/blogService";
import { MediaService } from "../services/mediaService";
import type { PageCursor } from "../../../integrations/firebase/baseService";

export type BlogViewMode = 'card' | 'list';

interface BlogListProps {
    title: string;
    subtitle: string;
    basePath: string;
    blogService?: BlogAdminService;
    mediaService?: MediaService;
    pageSize?: number;
    defaultView?: BlogViewMode;
    showSearch?: boolean;
    showViewToggle?: boolean;
    /**
     * Optional override for the card renderer. Defaults to the built-in
     * `BlogCard`. Other modules (e.g. verse-books `BookListPublic`) reuse
     * this grid + load-more machinery with their own card shape.
     */
    renderCard?: (item: ListedPost, basePath: string) => React.ReactNode;
}

export type ListedPost = {
    id: string;
    title: string;
    description: string;
    date: string;
    author: string;
    thumbnail?: string;
    markdownUrl: string;
    tags?: string[];
    category?: string;
};

const formatBlogDate = (value: string): string => {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
};

const SharePostButton: React.FC<{ post: ListedPost; basePath: string }> = ({ post, basePath }) => {
    const [shared, setShared] = useState(false);

    const handleShare = async () => {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const url = `${origin}${basePath}/${post.id}`;
        await shareContent({
            title: post.title,
            text: post.description || post.title,
            url,
        });
        setShared(true);
        setTimeout(() => setShared(false), 2000);
    };

    return (
        <button
            type="button"
            onClick={handleShare}
            aria-label={`Share ${post.title}`}
            title={shared ? 'Shared' : 'Share'}
            className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer p-1"
        >
            {shared ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Share2 className="w-3.5 h-3.5" />}
        </button>
    );
};

const BlogCard: React.FC<{ post: ListedPost, basePath: string }> = ({ post, basePath }) => {
    // `thumbnail` is pre-resolved by BlogList via `resolvePostThumbnails` —
    // either a full URL, or the original `slug:...` reference if resolution
    // failed (in which case we just skip rendering the image).
    const imageUrl = post.thumbnail && !post.thumbnail.startsWith('slug:') ? post.thumbnail : undefined;

    return (
        <div
            className="flex flex-col rounded-lg shadow-lg overflow-hidden bg-[var(--card-bg)] border border-[var(--border-color)] hover:border-[var(--card-border-hover)] transition-all duration-300 hover:-translate-y-1"
        >
            {imageUrl && (
                <div className="flex-shrink-0 h-48 w-full overflow-hidden bg-gray-900">
                    <img
                        className="h-full w-full object-cover opacity-80 hover:opacity-100 transition-opacity duration-300"
                        src={imageUrl}
                        alt={post.title}
                        loading="lazy"
                    />
                </div>
            )}
            <div className="flex-1 p-6 flex flex-col justify-between">
                <div className="flex-1">
                    <p className="text-sm font-medium text-[var(--accent-color)]">
                        {formatBlogDate(post.date)}
                    </p>
                    <Link to={`${basePath}/${post.id}`} state={{ post }} className="block mt-2">
                        <p className="text-xl font-semibold text-white hover:text-[var(--accent-color)] transition-colors">
                            {post.title}
                        </p>
                        <p className="mt-3 text-base text-gray-400">
                            {post.description.length > 100
                                ? `${post.description.substring(0, 100)}...`
                                : post.description}
                        </p>
                    </Link>
                </div>
                <div className="mt-6 flex items-center">
                    <div className="flex-shrink-0">
                        <span className="sr-only">{post.author}</span>
                    </div>
                    <div className="">
                        <p className="text-sm font-medium text-gray-300">
                            By {post.author}
                        </p>
                    </div>
                    <div className="ml-auto flex items-center gap-3">
                        <SharePostButton post={post} basePath={basePath} />
                        <Link to={`${basePath}/${post.id}`} state={{ post }} className="flex items-center text-[var(--accent-color)] hover:text-white transition-colors text-sm font-medium">
                            Read more <ArrowRight className="ml-1 w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

const BlogListRow: React.FC<{ post: ListedPost; basePath: string }> = ({ post, basePath }) => {
    const labels = [
        ...(post.category ? [post.category] : []),
        ...(post.tags ?? []),
    ].slice(0, 3);

    return (
        <article className="py-5 px-5 rounded-lg bg-[var(--card-bg)] border border-[var(--border-color)] hover:border-[var(--card-border-hover)] transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <Link
                    to={`${basePath}/${post.id}`}
                    state={{ post }}
                    className="text-lg font-semibold text-white hover:text-[var(--accent-color)] transition-colors"
                >
                    {post.title}
                </Link>
                <time
                    dateTime={post.date}
                    className="text-xs font-medium text-[var(--accent-color)] shrink-0"
                >
                    {formatBlogDate(post.date)}
                </time>
            </div>
            {post.description && (
                <p className="mt-2 text-sm text-gray-400 line-clamp-2">
                    {post.description}
                </p>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                    {labels.map((label) => (
                        <span
                            key={label}
                            className="px-2 py-0.5 rounded text-xs bg-white/5 border border-[var(--border-color)] text-gray-300"
                        >
                            {label}
                        </span>
                    ))}
                </div>
                <div className="ml-auto flex items-center gap-3">
                    <SharePostButton post={post} basePath={basePath} />
                    <Link
                        to={`${basePath}/${post.id}`}
                        state={{ post }}
                        className="inline-flex items-center text-xs font-medium text-[var(--accent-color)] hover:text-white transition-colors"
                    >
                        Read more <ArrowRight className="ml-1 w-3.5 h-3.5" />
                    </Link>
                </div>
            </div>
        </article>
    );
};

export const BlogList: React.FC<BlogListProps> = ({
    title,
    subtitle,
    basePath,
    blogService,
    mediaService,
    pageSize = 12,
    defaultView = 'card',
    showSearch = true,
    showViewToggle = true,
    renderCard,
}) => {
    const [posts, setPosts] = useState<ListedPost[]>([]);
    const [cursor, setCursor] = useState<PageCursor | null>(null);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [initialLoaded, setInitialLoaded] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedFilter, setSelectedFilter] = useState<string>('all');
    const [viewMode, setViewMode] = useState<BlogViewMode>(defaultView);

    // Keep cursor/hasMore in a ref so loadMore sees the latest value even
    // when called rapid-fire (React state updates are batched).
    const cursorRef = useRef<PageCursor | null>(null);

    useEffect(() => {
        cursorRef.current = cursor;
    }, [cursor]);

    const loadMore = async (reset: boolean = false) => {
        if (!blogService) return;
        setLoading(true);
        try {
            const startCursor = reset ? null : cursorRef.current;
            const page = await blogService.listPublishedPostsPage({
                limit: pageSize,
                cursor: startCursor,
            });
            let items: ListedPost[] = page.items;
            if (mediaService) {
                items = await mediaService.resolvePostThumbnails(items);
            }
            setPosts((prev) => (reset ? items : [...prev, ...items]));
            cursorRef.current = page.nextCursor;
            setCursor(page.nextCursor);
            setHasMore(!!page.nextCursor);
        } catch (error) {
            console.error("Error loading blog list", error);
        } finally {
            setLoading(false);
            setInitialLoaded(true);
        }
    };

    useEffect(() => {
        // Fresh load when the service (or pageSize) changes.
        setPosts([]);
        cursorRef.current = null;
        setCursor(null);
        setHasMore(false);
        setInitialLoaded(false);
        loadMore(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [blogService, pageSize]);

    const availableFilters = useMemo(() => {
        const counts = new Map<string, number>();
        for (const post of posts) {
            const terms = new Set<string>([
                ...(post.category ? [post.category.trim()] : []),
                ...(post.tags ?? []).map((t) => t.trim()),
            ]);
            for (const term of terms) {
                if (!term) continue;
                counts.set(term, (counts.get(term) ?? 0) + 1);
            }
        }
        return Array.from(counts.entries())
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
            .slice(0, 12)
            .map(([name]) => name);
    }, [posts]);

    const filteredPosts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return posts.filter((post) => {
            if (selectedFilter !== 'all') {
                const postTerms = [
                    ...(post.category ? [post.category] : []),
                    ...(post.tags ?? []),
                ];
                if (!postTerms.includes(selectedFilter)) return false;
            }
            if (!q) return true;
            const haystack = [
                post.title,
                post.description,
                post.author,
                post.category ?? '',
                ...(post.tags ?? []),
            ]
                .join(' ')
                .toLowerCase();
            return haystack.includes(q);
        });
    }, [posts, searchQuery, selectedFilter]);

    if (!initialLoaded && loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[var(--accent-color)]"></div>
            </div>
        );
    }

    const effectiveView: BlogViewMode = renderCard ? 'card' : viewMode;

    return (
        <div className="min-h-screen bg-transparent px-4 sm:px-6 lg:px-8 pb-24">
            <div className="max-w-7xl mx-auto">
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-extrabold text-white sm:text-5xl sm:tracking-tight lg:text-6xl">
                        {title}
                    </h1>
                    <p className="mt-5 max-w-xl mx-auto text-xl text-gray-400">
                        {subtitle}
                    </p>
                </div>

                {posts.length > 0 && (showSearch || (showViewToggle && !renderCard)) && (
                    <div className="mb-8 space-y-4">
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                            {showSearch && (
                                <search className="relative flex-1 max-w-md">
                                    <label htmlFor="blog-search" className="sr-only">
                                        Search posts
                                    </label>
                                    <Search
                                        aria-hidden="true"
                                        className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                                    />
                                    <input
                                        id="blog-search"
                                        type="search"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search articles..."
                                        className="w-full pl-10 pr-9 py-2 rounded-lg bg-[var(--card-bg)] border border-[var(--border-color)] text-sm text-white placeholder-gray-400 focus:outline-none focus:border-[var(--accent-color)]"
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            aria-label="Clear search"
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    )}
                                </search>
                            )}

                            {showViewToggle && !renderCard && (
                                <div
                                    role="group"
                                    aria-label="View layout"
                                    className="inline-flex items-center rounded-lg border border-[var(--border-color)] bg-[var(--card-bg)] p-1 self-end sm:self-auto"
                                >
                                    <button
                                        type="button"
                                        aria-pressed={effectiveView === 'card'}
                                        onClick={() => setViewMode('card')}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                            effectiveView === 'card'
                                                ? 'bg-[var(--accent-color)] text-white'
                                                : 'text-gray-300 hover:text-white'
                                        }`}
                                    >
                                        <LayoutGrid className="w-3.5 h-3.5" />
                                        Cards
                                    </button>
                                    <button
                                        type="button"
                                        aria-pressed={effectiveView === 'list'}
                                        onClick={() => setViewMode('list')}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                            effectiveView === 'list'
                                                ? 'bg-[var(--accent-color)] text-white'
                                                : 'text-gray-300 hover:text-white'
                                        }`}
                                    >
                                        <List className="w-3.5 h-3.5" />
                                        List
                                    </button>
                                </div>
                            )}
                        </div>

                        {showSearch && availableFilters.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    aria-pressed={selectedFilter === 'all'}
                                    onClick={() => setSelectedFilter('all')}
                                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                                        selectedFilter === 'all'
                                            ? 'bg-[var(--accent-color)] border-[var(--accent-color)] text-white'
                                            : 'bg-[var(--card-bg)] border-[var(--border-color)] text-gray-300 hover:text-white'
                                    }`}
                                >
                                    All ({posts.length})
                                </button>
                                {availableFilters.map((filterName) => (
                                    <button
                                        key={filterName}
                                        type="button"
                                        aria-pressed={selectedFilter === filterName}
                                        onClick={() =>
                                            setSelectedFilter((prev) =>
                                                prev === filterName ? 'all' : filterName
                                            )
                                        }
                                        className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                                            selectedFilter === filterName
                                                ? 'bg-[var(--accent-color)] border-[var(--accent-color)] text-white'
                                                : 'bg-[var(--card-bg)] border-[var(--border-color)] text-gray-300 hover:text-white'
                                        }`}
                                    >
                                        {filterName}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {effectiveView === 'list' ? (
                    <div className="space-y-3">
                        {filteredPosts.map((post) => (
                            <BlogListRow key={post.id} post={post} basePath={basePath} />
                        ))}
                    </div>
                ) : (
                    <div className="grid gap-8 lg:grid-cols-3 md:grid-cols-2 sm:grid-cols-1">
                        {filteredPosts.map((post) =>
                            renderCard
                                ? <React.Fragment key={post.id}>{renderCard(post, basePath)}</React.Fragment>
                                : <BlogCard key={post.id} post={post} basePath={basePath} />
                        )}
                    </div>
                )}

                {posts.length === 0 && !loading && (
                    <div className="text-center py-20 text-gray-400">
                        No published posts yet.
                    </div>
                )}

                {posts.length > 0 && filteredPosts.length === 0 && (
                    <div className="text-center py-16 text-gray-400 space-y-3">
                        <p>No articles match your current search or filter.</p>
                        <button
                            type="button"
                            onClick={() => {
                                setSearchQuery('');
                                setSelectedFilter('all');
                            }}
                            className="px-4 py-1.5 rounded-full text-xs font-medium border border-[var(--border-color)] text-gray-200 hover:text-white cursor-pointer"
                        >
                            Reset filters
                        </button>
                    </div>
                )}

                {hasMore && (
                    <div className="flex justify-center mt-12">
                        <button
                            onClick={() => loadMore(false)}
                            disabled={loading}
                            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[var(--accent-color)] rounded-full hover:opacity-90 transition-all disabled:opacity-60 cursor-pointer"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" /> Loading…
                                </>
                            ) : (
                                <>Load more</>
                            )}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};
