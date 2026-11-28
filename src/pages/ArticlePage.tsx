import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { AdSlot } from '../components/AdSlot';
import { ArticleCard, formatEditorialDate } from '../components/ArticleCard';
import { ArticleMedia } from '../components/ArticleMedia';
import { EditorialSidebar } from '../components/EditorialSidebar';
import { SeoHead } from '../components/SeoHead';
import { useSite } from '../context/SiteContext';
import { trackEvent } from '../lib/api';
import { Link } from '../lib/router';

interface ContentBlock {
  type: 'heading' | 'quote' | 'list' | 'paragraph';
  text?: string;
  items?: string[];
}

function parseArticleBlocks(content: string): ContentBlock[] {
  const rawBlocks = content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return rawBlocks.map((block) => {
    if (block.startsWith('## ')) {
      return { type: 'heading', text: block.slice(3).trim() };
    }
    if (block.startsWith('> ')) {
      return {
        type: 'quote',
        text: block
          .split('\n')
          .map((line) => line.replace(/^>\s?/, '').replace(/^["']|["']$/g, ''))
          .join(' '),
      };
    }
    const lines = block.split('\n').map((l) => l.trim());
    if (lines.every((l) => l.startsWith('- ') || l.startsWith('* '))) {
      return {
        type: 'list',
        items: lines.map((l) => l.slice(2).trim()),
      };
    }
    return { type: 'paragraph', text: block.replace(/\n/g, ' ') };
  });
}

export function ArticlePage({ slug }: { slug: string }) {
  const { articles, categories, settings, loading } = useSite();
  const [copied, setCopied] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const article = useMemo(() => articles.find((a) => a.slug === slug), [articles, slug]);

  useEffect(() => {
    if (article) {
      void trackEvent({ articleSlug: article.slug });
    }
  }, [article?.slug]);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const category = categories.find((c) => c.slug === article?.categorySlug);
  const categoryName = category?.name ?? article?.categorySlug ?? 'Editorial';

  const blocks = useMemo(
    () => (article ? parseArticleBlocks(article.content) : []),
    [article?.content],
  );

  const relatedArticles = useMemo(() => {
    if (!article) return [];
    const sameCategory = articles.filter(
      (a) => a.id !== article.id && a.categorySlug === article.categorySlug,
    );
    const others = articles.filter(
      (a) => a.id !== article.id && a.categorySlug !== article.categorySlug,
    );
    return [...sameCategory, ...others].slice(0, 3);
  }, [articles, article]);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleNativeShare = async () => {
    if (!article || !navigator.share) return;
    try {
      await navigator.share({
        title: article.title,
        text: article.description,
        url: shareUrl,
      });
    } catch {
      // User cancelled share
    }
  };

  if (loading && !article) {
    return (
      <main className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-10 w-2/3 animate-pulse bg-zinc-100" />
        <div className="mt-6 h-96 animate-pulse bg-zinc-100" />
      </main>
    );
  }

  if (!article) {
    return (
      <main className="mx-auto max-w-[800px] px-4 py-20 text-center sm:px-6">
        <SeoHead
          title={`Article Not Found — ${settings.siteName}`}
          description="The requested article could not be found."
        />
        <h1 className="font-editorial text-3xl font-bold text-zinc-950">Article Not Found</h1>
        <p className="mt-3 text-sm text-zinc-600">
          This story may have been moved or removed by the editorial desk.
        </p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-md bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
        >
          Return Home
        </Link>
      </main>
    );
  }

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(article.title);

  return (
    <div className="bg-white">
      <SeoHead
        title={article.seoTitle || `${article.title} — ${settings.siteName}`}
        description={article.seoDescription || article.description}
        type="article"
        image={article.featuredImage}
        canonicalPath={`/article/${article.slug}`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: article.title,
          description: article.seoDescription || article.description,
          datePublished: article.publishedAt,
          dateModified: article.updatedAt || article.publishedAt,
          author: {
            '@type': 'Person',
            name: article.author,
          },
          publisher: {
            '@type': 'Organization',
            name: settings.siteName,
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': shareUrl,
          },
          ...(article.featuredImage
            ? {
                image: [
                  article.featuredImage.startsWith('http')
                    ? article.featuredImage
                    : `${window.location.origin}${article.featuredImage}`,
                ],
              }
            : {}),
        }}
      />

      {/* Reading Depth Progress Line */}
      <div
        aria-hidden="true"
        className="fixed left-0 top-16 z-30 h-0.5 bg-red-700 transition-[width] duration-75"
        style={{ width: `${scrollProgress}%` }}
      />

      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        {/* Top of Article Adsterra Slot */}
        <div className="mb-8">
          <AdSlot placementId="article-top" />
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <article className="lg:col-span-8">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-zinc-500">
              <Link to="/" className="hover:text-zinc-950 hover:underline underline-offset-2">
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <Link
                to={`/${article.categorySlug}`}
                className="font-semibold text-red-700 hover:underline underline-offset-2"
              >
                {categoryName}
              </Link>
            </nav>

            <h1 className="mt-4 font-editorial text-3xl font-bold leading-[1.12] tracking-tight text-zinc-950 sm:text-4xl lg:text-[2.65rem]">
              {article.title}
            </h1>

            <p className="mt-4 text-lg leading-relaxed text-zinc-600">{article.description}</p>

            {/* Unboxed Metadata & Share Strip */}
            <div className="mt-6 flex flex-col justify-between gap-4 border-y border-zinc-200 py-4 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600">
                <span>
                  By <strong className="font-semibold text-zinc-950">{article.author}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <time dateTime={article.publishedAt}>
                  {formatEditorialDate(article.publishedAt)}
                </time>
                <span aria-hidden="true">·</span>
                <span>{article.readTimeMinutes} min read</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-zinc-500">
                  {article.views.toLocaleString()} views
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950"
                >
                  Share on X
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950"
                >
                  Facebook
                </a>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950"
                >
                  LinkedIn
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 rounded border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy Link'}
                </button>
                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    aria-label="Share article"
                    className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Featured Media */}
            <figure className="mt-6">
              <div className="aspect-[16/9] w-full overflow-hidden bg-zinc-100">
                <ArticleMedia
                  src={article.featuredImage}
                  alt={article.title}
                  categorySlug={article.categorySlug}
                  categoryName={categoryName}
                  title={article.title}
                  priority
                />
              </div>
              {article.imageCaption && (
                <figcaption className="mt-2 font-editorial text-xs italic text-zinc-500">
                  {article.imageCaption}
                </figcaption>
              )}
            </figure>

            {/* Long-Form Editorial Body with Automatic In-Article Ad Placement */}
            <div className="mx-auto mt-8 max-w-[68ch] space-y-6 text-base leading-[1.8] text-zinc-800 sm:text-[1.0625rem]">
              {blocks.map((block, index) => {
                const isFirstParagraph =
                  block.type === 'paragraph' &&
                  blocks.findIndex((b) => b.type === 'paragraph') === index;

                return (
                  <React.Fragment key={index}>
                    {block.type === 'heading' && (
                      <h2 className="pt-4 font-editorial text-2xl font-semibold leading-snug text-zinc-950">
                        {block.text}
                      </h2>
                    )}

                    {block.type === 'paragraph' && (
                      <p className={isFirstParagraph ? 'drop-cap' : undefined}>{block.text}</p>
                    )}

                    {block.type === 'quote' && (
                      <blockquote className="my-8 border-y border-zinc-200 py-6 text-center font-editorial text-xl italic leading-relaxed text-zinc-900 sm:text-2xl">
                        “{block.text}”
                      </blockquote>
                    )}

                    {block.type === 'list' && block.items && (
                      <ul className="list-disc space-y-2.5 pl-6 text-zinc-800">
                        {block.items.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}

                    {/* Insert Adsterra In-Content Ad cleanly after paragraph/block #2 */}
                    {index === 1 && (
                      <div className="my-8">
                        <AdSlot placementId="article-in-content" />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}

              {/* Fallback in-content ad if article is very short */}
              {blocks.length < 2 && (
                <div className="my-8">
                  <AdSlot placementId="article-in-content" />
                </div>
              )}
            </div>

            {/* Article Topics & Bottom Share */}
            <div className="mx-auto mt-10 max-w-[68ch] border-t border-zinc-200 pt-6">
              {article.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                  <span className="font-semibold text-zinc-800">Topics:</span>
                  {article.tags.map((tag, idx) => (
                    <React.Fragment key={tag}>
                      <Link
                        to={`/search?q=${encodeURIComponent(tag)}`}
                        className="hover:text-red-700 hover:underline underline-offset-2"
                      >
                        {tag}
                      </Link>
                      {idx < article.tags.length - 1 && <span aria-hidden="true">·</span>}
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom of Article Adsterra Slot */}
            <div className="mt-10">
              <AdSlot placementId="article-bottom" />
            </div>

            {/* Related Articles */}
            {relatedArticles.length > 0 && (
              <section className="mt-12 border-t border-zinc-200 pt-8" aria-label="Related Articles">
                <h2 className="font-editorial text-2xl font-semibold text-zinc-950">
                  Related Stories
                </h2>
                <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
                  {relatedArticles.map((rel) => (
                    <ArticleCard key={rel.id} article={rel} compact />
                  ))}
                </div>
              </section>
            )}
          </article>

          <div className="lg:col-span-4">
            <EditorialSidebar excludeSlug={article.slug} />
          </div>
        </div>
      </main>
    </div>
  );
}
