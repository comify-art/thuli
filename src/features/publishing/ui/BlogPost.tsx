import React, { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { fetchBlogPosts, BlogItem } from '../services';
import { BlogAdminService } from '../services/blogService';
import { MediaService } from '../services/mediaService';
import { BlogMarkdownRenderer } from './BlogMarkdownRenderer';
import { ArrowLeft, Share2, Check } from 'lucide-react';
import PageMeta from '../../../ui/layout/PageMeta';
import { shareContent } from '../../../core/utils/share';

interface BlogPostProps {
    indexUrl: string;
    backLink: string;
    blogService?: BlogAdminService;
    mediaService?: MediaService;
}

export const BlogPostComponent: React.FC<BlogPostProps> = ({ indexUrl, backLink, blogService, mediaService }) => {
    const { id } = useParams<{ id: string }>();
    const location = useLocation();
    const statePost = (location.state as { post?: BlogItem } | null)?.post;
    const initialPost = statePost && statePost.id === id ? statePost : null;

    const [post, setPost] = useState<BlogItem | null>(initialPost);
    const [content, setContent] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [scrolled, setScrolled] = useState(false);
    const [shared, setShared] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 100);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const handleShare = async () => {
        if (!post) return;
        await shareContent(
            {
                title: post.title,
                text: post.description,
                url: window.location.href,
            },
            () => {
                setShared(true);
                window.setTimeout(() => setShared(false), 2000);
            }
        );
    };

    useEffect(() => {
        let cancelled = false;
        setPost(initialPost);
        setContent('');
        setLoading(true);
        setError(null);

        const loadPost = async () => {
            try {
                let dynamicPost: (BlogItem & { content?: string }) | null = null;

                // 1. Try Loading from Service (First Priority)
                if (blogService && id) {
                    try {
                        const data = await blogService.getPostWithContent(id);
                        if (data) {
                            dynamicPost = {
                                id: data.meta.id,
                                title: data.meta.title,
                                description: data.meta.description,
                                date: data.meta.publishedAt
                                    ? data.meta.publishedAt.toDate().toISOString()
                                    : data.meta.createdAt.toDate().toISOString(),
                                author: data.meta.author,
                                thumbnail: data.meta.coverImageUrl,
                                markdownUrl: '',
                                content: data.content.markdown
                            };
                        }
                    } catch (e) {
                        console.warn("Service fetch failed (or not found), falling back to static", e);
                    }
                }

                if (cancelled) return;

                if (dynamicPost) {
                    setPost(dynamicPost);
                    setContent(dynamicPost.content || '');
                } else {
                    // 2. Fallback to Static Index
                    let foundPost: BlogItem | undefined;
                    try {
                        const posts = await fetchBlogPosts(indexUrl);
                        foundPost = posts.find((p) => p.id === id);
                    } catch (e) {
                        console.warn("Failed to load static index", e);
                    }

                    if (cancelled) return;

                    if (foundPost) {
                        setPost(foundPost);
                        const res = await fetch(foundPost.markdownUrl);
                        if (!res.ok) {
                            throw new Error('Failed to load blog content');
                        }
                        const text = await res.text();
                        if (cancelled) return;
                        setContent(text);
                    } else {
                        setPost(null);
                        setLoading(false);
                        return;
                    }
                }

                setLoading(false);
            } catch (err) {
                if (cancelled) return;
                console.error(err);
                setError('Failed to load content.');
                setLoading(false);
            }
        };

        loadPost();
        return () => { cancelled = true; };
    }, [id, indexUrl, blogService]);

    if (loading && !post) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center text-white" role="status" aria-label="Loading post">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[var(--accent-color)]"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center text-white">
                <h2 className="text-2xl mb-4 text-red-400">{error}</h2>
                <Link to={backLink} className="text-[var(--accent-color)] hover:underline">Back to Blog</Link>
            </div>
        );
    }

    if (!post) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center text-white">
                <h2 className="text-2xl mb-4">Post not found</h2>
                <Link to={backLink} className="text-[var(--accent-color)] hover:underline">Back to Blog</Link>
            </div>
        );
    }

    return (
        <PageMeta
            title={`${post.title} - Comify.art`}
            description={post.description}
            image={post.thumbnail}
        >
            <div className="min-h-screen px-4 sm:px-6 lg:px-8">
                <div className="max-w-4xl mx-auto">
                    <div className="sticky top-20 z-40 py-2 bg-background/90 backdrop-blur-md flex items-center gap-3 -mx-2 px-2 rounded-lg">
                        <Link
                            to={backLink}
                            aria-label="Back to Blog"
                            className="inline-flex shrink-0 items-center text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full"
                        >
                            <ArrowLeft className="w-6 h-6" />
                        </Link>
                        {scrolled && post.title && (
                            <span className="text-sm sm:text-base font-semibold text-white truncate">
                                {post.title}
                            </span>
                        )}
                    </div>

                    {loading && !content ? (
                        <div className="py-12">
                            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-4">{post.title}</h1>
                            {post.description && <p className="text-gray-400 mb-8">{post.description}</p>}
                            <div className="flex items-center gap-3 text-gray-400" role="status" aria-label="Loading post content">
                                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-[var(--accent-color)]"></div>
                                <span>Loading article...</span>
                            </div>
                        </div>
                    ) : (
                        <>
                            {post.title && !/^\s*#\s+/.test(content) && (
                                <h1 className="text-3xl sm:text-4xl font-bold text-white mb-6">{post.title}</h1>
                            )}
                            <BlogMarkdownRenderer
                                content={content}
                                mediaService={mediaService}
                            />
                        </>
                    )}
                    <div className="mt-8">
                        <hr className="border-gray-800 mb-8" />
                        <div className="flex items-center justify-between gap-4 text-gray-400 mb-8 pb-8 border-b border-gray-800">
                            <div className="flex items-center">
                                <span>By {post.author}</span>
                                <span className="mx-2">•</span>
                                <span>{new Date(post.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                            </div>
                            <button
                                type="button"
                                onClick={handleShare}
                                aria-label="Share article"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-700 text-sm text-gray-300 hover:text-white hover:border-gray-500 transition-colors cursor-pointer"
                            >
                                {shared ? <Check className="w-4 h-4 text-green-400" /> : <Share2 className="w-4 h-4" />}
                                <span>{shared ? 'Shared' : 'Share'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </PageMeta>
    );
};
