import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { AdSlot } from '../components/AdSlot';
import { ArticleCard } from '../components/ArticleCard';
import { EditorialSidebar } from '../components/EditorialSidebar';
import { SeoHead } from '../components/SeoHead';
import { useSite } from '../context/SiteContext';
import { useRouter } from '../lib/router';

interface CategoryPageProps {
  mode: 'category' | 'trending' | 'search';
  categorySlug?: string;
}

export function CategoryPage({ mode, categorySlug }: CategoryPageProps) {
  const { articles, categories, settings } = useSite();
  const { search, navigate } = useRouter();
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>(
    mode === 'trending' ? 'popular' : 'latest',
  );

  const initialQuery = useMemo(() => {
    const params = new URLSearchParams(search);
    return params.get('q') ?? '';
  }, [search]);

  const [queryInput, setQueryInput] = useState(initialQuery);

  useEffect(() => {
    setQueryInput(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setSortBy(mode === 'trending' ? 'popular' : 'latest');
  }, [mode, categorySlug]);

  const activeCategory = categories.find((c) => c.slug === categorySlug);

  const pageTitle =
    mode === 'trending'
      ? 'Trending Articles'
      : mode === 'search'
        ? initialQuery
          ? `Search: “${initialQuery}”`
          : 'Search Archive'
        : activeCategory?.name ?? 'Section Archive';

  const pageDescription =
    mode === 'trending'
      ? 'The most-read stories, viral discoveries, and breaking cultural highlights across VervePress.'
      : mode === 'search'
        ? 'Search across technology, entertainment, sports, lifestyle, and interesting facts.'
        : activeCategory?.description ?? settings.siteDescription;

  const filteredArticles = useMemo(() => {
    const q = queryInput.trim().toLowerCase();
    const list = articles.filter((art) => {
      if (mode === 'trending' && !art.isTrending) {
        return false;
      }
      if (mode === 'category' && categorySlug && art.categorySlug !== categorySlug) {
        return false;
      }
      if (q) {
        return (
          art.title.toLowerCase().includes(q) ||
          art.description.toLowerCase().includes(q) ||
          art.content.toLowerCase().includes(q) ||
          art.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'popular') {
        return b.views - a.views;
      }
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });
  }, [articles, mode, categorySlug, queryInput, sortBy]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'search') {
      navigate(`/search${queryInput.trim() ? `?q=${encodeURIComponent(queryInput.trim())}` : ''}`);
    }
  };

  return (
    <div className="bg-white">
      <SeoHead
        title={`${pageTitle} — ${settings.siteName}`}
        description={pageDescription}
        canonicalPath={
          mode === 'trending'
            ? '/trending'
            : mode === 'search'
              ? '/search'
              : `/${categorySlug ?? ''}`
        }
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: pageTitle,
          description: pageDescription,
        }}
      />

      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        <header className="border-b border-zinc-200 pb-6">
          <p className="text-xs font-semibold text-red-700">
            {mode === 'trending'
              ? 'Popular & Viral'
              : mode === 'search'
                ? 'Archive Search'
                : 'Editorial Section'}
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-bold text-zinc-950 sm:text-4xl">
            {pageTitle}
          </h1>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-zinc-600">
            {pageDescription}
          </p>

          <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Filter stories in this view..."
                aria-label="Filter stories"
                className="w-full rounded-md border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
              />
            </form>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSortBy('latest')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  sortBy === 'latest'
                    ? 'bg-zinc-950 text-white'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                Latest
              </button>
              <button
                type="button"
                onClick={() => setSortBy('popular')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  sortBy === 'popular'
                    ? 'bg-zinc-950 text-white'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                Most Read
              </button>
            </div>
          </div>
        </header>

        <div className="my-8">
          <AdSlot placementId="homepage-top" />
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {filteredArticles.length === 0 ? (
              <div className="border border-zinc-200 bg-zinc-50 p-10 text-center">
                <p className="font-editorial text-lg font-semibold text-zinc-900">
                  No articles match this filter
                </p>
                <p className="mt-1 text-sm text-zinc-600">
                  Try another search term or browse all published stories.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {filteredArticles.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-4">
            <EditorialSidebar />
          </div>
        </div>
      </main>
    </div>
  );
}
