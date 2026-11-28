import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { AdSlot } from '../components/AdSlot';
import { ArticleCard, formatEditorialDate } from '../components/ArticleCard';
import { ArticleMedia } from '../components/ArticleMedia';
import { EditorialSidebar } from '../components/EditorialSidebar';
import { SeoHead } from '../components/SeoHead';
import { useSite } from '../context/SiteContext';
import { Link, useRouter } from '../lib/router';

export function HomePage() {
  const { articles, categories, settings, loading } = useSite();
  const { navigate } = useRouter();
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const leadArticle = useMemo(() => {
    return articles.find((a) => a.isFeatured) ?? articles[0];
  }, [articles]);

  const secondaryFeatures = useMemo(() => {
    return articles
      .filter((a) => a.id !== leadArticle?.id)
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
      .slice(0, 2);
  }, [articles, leadArticle]);

  const feedArticles = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return articles.filter((art) => {
      if (!query && selectedFilter === 'all') {
        return art.id !== leadArticle?.id;
      }
      const matchesFilter =
        selectedFilter === 'all'
          ? true
          : selectedFilter === 'trending'
            ? art.isTrending
            : art.categorySlug === selectedFilter;
      if (!matchesFilter) return false;
      if (!query) return true;
      return (
        art.title.toLowerCase().includes(query) ||
        art.description.toLowerCase().includes(query) ||
        art.tags.some((t) => t.toLowerCase().includes(query))
      );
    });
  }, [articles, leadArticle, selectedFilter, searchTerm]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const leadCatName =
    categories.find((c) => c.slug === leadArticle?.categorySlug)?.name ??
    leadArticle?.categorySlug ??
    'Featured';

  return (
    <div className="bg-white">
      <SeoHead
        title={`${settings.siteName} — ${settings.tagline}`}
        description={settings.siteDescription}
        image={leadArticle?.featuredImage}
        canonicalPath="/"
      />

      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        {/* Tier 1: Lead Editorial Hero Split */}
        {loading && articles.length === 0 ? (
          <div className="grid grid-cols-1 gap-8 border-b border-zinc-200 pb-10 lg:grid-cols-12">
            <div className="h-80 animate-pulse bg-zinc-100 lg:col-span-7" />
            <div className="h-80 animate-pulse bg-zinc-100 lg:col-span-5" />
          </div>
        ) : (
          leadArticle && (
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              aria-label="Lead Feature"
              className="border-b border-zinc-200 pb-10"
            >
              <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
                <div className="flex flex-col justify-between lg:col-span-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                      <span className="font-semibold text-red-700">Lead Story</span>
                      <span aria-hidden="true">·</span>
                      <Link
                        to={`/${leadArticle.categorySlug}`}
                        className="font-medium text-zinc-800 hover:underline underline-offset-2"
                      >
                        {leadCatName}
                      </Link>
                      <span aria-hidden="true">·</span>
                      <time dateTime={leadArticle.publishedAt}>
                        {formatEditorialDate(leadArticle.publishedAt)}
                      </time>
                    </div>

                    <h1 className="mt-4 font-editorial text-3xl font-bold leading-[1.12] tracking-tight text-zinc-950 sm:text-4xl lg:text-[2.55rem]">
                      <Link
                        to={`/article/${leadArticle.slug}`}
                        className="hover:text-red-700 transition-colors"
                      >
                        {leadArticle.title}
                      </Link>
                    </h1>

                    <p className="mt-4 text-base leading-relaxed text-zinc-600">
                      {leadArticle.description}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-100 pt-5">
                    <div className="text-xs text-zinc-500">
                      By <span className="font-medium text-zinc-900">{leadArticle.author}</span>
                      <span className="mx-2" aria-hidden="true">
                        ·
                      </span>
                      <span>{leadArticle.readTimeMinutes} min read</span>
                    </div>

                    <Link
                      to={`/article/${leadArticle.slug}`}
                      className="inline-flex items-center gap-2 rounded-md bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-red-700"
                    >
                      Read Full Story
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                <Link
                  to={`/article/${leadArticle.slug}`}
                  className="group block overflow-hidden bg-zinc-100 lg:col-span-7"
                >
                  <div className="aspect-[16/9] w-full overflow-hidden lg:h-full lg:aspect-auto lg:min-h-[380px]">
                    <ArticleMedia
                      src={leadArticle.featuredImage}
                      alt={leadArticle.title}
                      categorySlug={leadArticle.categorySlug}
                      categoryName={leadCatName}
                      title={leadArticle.title}
                      priority
                      className="transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                </Link>
              </div>

              {/* Tier 2: Secondary Spotlight Strip */}
              {secondaryFeatures.length > 0 && (
                <div className="mt-8 grid grid-cols-1 gap-6 border-t border-zinc-200 pt-6 md:grid-cols-2">
                  {secondaryFeatures.map((item) => {
                    const cName =
                      categories.find((c) => c.slug === item.categorySlug)?.name ??
                      item.categorySlug;
                    return (
                      <article key={item.id} className="group flex items-start gap-4">
                        <Link
                          to={`/article/${item.slug}`}
                          className="block h-24 w-32 shrink-0 overflow-hidden bg-zinc-100"
                        >
                          <ArticleMedia
                            src={item.featuredImage}
                            alt={item.title}
                            categorySlug={item.categorySlug}
                            categoryName={cName}
                            title={item.title}
                            className="transition-transform duration-300 group-hover:scale-105"
                          />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-xs text-zinc-500">
                            <Link
                              to={`/${item.categorySlug}`}
                              className="font-semibold text-red-700 hover:underline underline-offset-2"
                            >
                              {cName}
                            </Link>
                            <span aria-hidden="true">·</span>
                            <span>{item.readTimeMinutes} min read</span>
                          </div>
                          <h2 className="mt-1 font-editorial text-lg font-semibold leading-snug text-zinc-950 group-hover:text-red-700">
                            <Link to={`/article/${item.slug}`}>{item.title}</Link>
                          </h2>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </motion.section>
          )
        )}

        {/* Homepage Top Adsterra Leaderboard */}
        <div className="my-8">
          <AdSlot placementId="homepage-top" />
        </div>

        {/* Interactive Category Filter & Search Bar */}
        <section
          aria-label="Filter and Search Stories"
          className="mb-8 flex flex-col justify-between gap-4 border-y border-zinc-200 py-4 lg:flex-row lg:items-center"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedFilter === 'all'
                  ? 'bg-zinc-950 text-white'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 hover:text-zinc-950'
              }`}
            >
              All Stories
            </button>
            <button
              type="button"
              onClick={() => setSelectedFilter('trending')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedFilter === 'trending'
                  ? 'bg-red-700 text-white'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 hover:text-zinc-950'
              }`}
            >
              Trending
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedFilter(cat.slug)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedFilter === cat.slug
                    ? 'bg-zinc-950 text-white'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 hover:text-zinc-950'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearchSubmit} className="relative w-full lg:w-72 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search headlines & topics..."
              aria-label="Search articles"
              className="w-full rounded-md border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </form>
        </section>

        {/* Tier 3: Main Editorial Feed + Right Sidebar */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="mb-6 flex items-baseline justify-between">
              <h2 className="font-editorial text-2xl font-semibold text-zinc-950">
                {selectedFilter === 'all'
                  ? 'Latest Dispatches'
                  : selectedFilter === 'trending'
                    ? 'Trending Across the Web'
                    : categories.find((c) => c.slug === selectedFilter)?.name ?? 'Stories'}
              </h2>
              <span className="font-mono text-xs tabular-nums text-zinc-500">
                {feedArticles.length} {feedArticles.length === 1 ? 'story' : 'stories'}
              </span>
            </div>

            {feedArticles.length === 0 ? (
              <div className="border border-zinc-200 bg-zinc-50 p-10 text-center">
                <p className="font-editorial text-lg font-medium text-zinc-900">
                  No matching stories found
                </p>
                <p className="mt-1 text-sm text-zinc-600">
                  Try clearing your search keyword or switching to another editorial section.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFilter('all');
                    setSearchTerm('');
                  }}
                  className="mt-4 rounded-md bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-red-700"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {feedArticles.slice(0, 4).map((article) => (
                    <ArticleCard key={article.id} article={article} />
                  ))}
                </div>

                {/* Mid-Feed Adsterra Native Banner */}
                <AdSlot placementId="homepage-mid" />

                {feedArticles.length > 4 && (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    {feedArticles.slice(4).map((article) => (
                      <ArticleCard key={article.id} article={article} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-4">
            <EditorialSidebar excludeSlug={leadArticle?.slug} />
          </div>
        </div>
      </main>
    </div>
  );
}
