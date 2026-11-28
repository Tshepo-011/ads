import { ArrowRight } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { Link } from '../lib/router';
import { AdSlot } from './AdSlot';

export function EditorialSidebar({ excludeSlug }: { excludeSlug?: string }) {
  const { articles, categories } = useSite();

  const trendingList = [...articles]
    .filter((a) => a.slug !== excludeSlug)
    .sort((a, b) => {
      if (a.isTrending !== b.isTrending) return a.isTrending ? -1 : 1;
      return b.views - a.views;
    })
    .slice(0, 5);

  return (
    <aside className="space-y-8" aria-label="Editorial Sidebar">
      {/* Top 300x250 Adsterra Slot */}
      <AdSlot placementId="sidebar-top" />

      {/* Ranked Trending Posts */}
      <section className="border border-zinc-200 bg-white p-5">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
          <h2 className="font-editorial text-lg font-semibold text-zinc-950">Trending Now</h2>
          <Link
            to="/trending"
            className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline underline-offset-4"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <ol className="divide-y divide-zinc-100">
          {trendingList.map((item, idx) => {
            const catName =
              categories.find((c) => c.slug === item.categorySlug)?.name ?? item.categorySlug;
            return (
              <li key={item.id} className="py-3.5 first:pt-4 last:pb-1">
                <Link to={`/article/${item.slug}`} className="group flex items-start gap-3.5">
                  <span className="font-mono text-sm font-semibold tabular-nums text-zinc-400 group-hover:text-red-700">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                      <span className="font-medium text-zinc-700">{catName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {item.views.toLocaleString()} reads
                      </span>
                    </div>
                    <h3 className="mt-1 font-editorial text-sm font-semibold leading-snug text-zinc-900 group-hover:text-red-700">
                      {item.title}
                    </h3>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Mid-Sidebar 160x300 Adsterra Unit */}
      <AdSlot placementId="sidebar-mid" />

      {/* Explore Topics */}
      <section className="border border-zinc-200 bg-white p-5">
        <h2 className="border-b border-zinc-200 pb-3 font-editorial text-lg font-semibold text-zinc-950">
          Explore Sections
        </h2>
        <ul className="divide-y divide-zinc-100">
          {categories.map((cat) => {
            const count = articles.filter((a) => a.categorySlug === cat.slug).length;
            return (
              <li key={cat.id}>
                <Link
                  to={`/${cat.slug}`}
                  className="flex items-center justify-between py-2.5 text-sm text-zinc-700 hover:text-red-700"
                >
                  <span className="font-medium">{cat.name}</span>
                  <span className="font-mono text-xs tabular-nums text-zinc-400">{count}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Sticky Sidebar Adsterra Unit */}
      <div className="lg:sticky lg:top-20">
        <AdSlot placementId="sidebar-sticky" />
      </div>
    </aside>
  );
}
