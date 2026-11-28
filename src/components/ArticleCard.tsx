import { useSite } from '../context/SiteContext';
import { Link } from '../lib/router';
import type { Article } from '../types';
import { ArticleMedia } from './ArticleMedia';

interface ArticleCardProps {
  article: Article;
  compact?: boolean;
}

export function formatEditorialDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Recent';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ArticleCard({ article, compact = false }: ArticleCardProps) {
  const { categories } = useSite();
  const category = categories.find((c) => c.slug === article.categorySlug);
  const categoryName = category?.name ?? article.categorySlug;

  return (
    <article className="group flex flex-col border border-zinc-200 bg-white transition-colors duration-150 hover:border-zinc-300">
      <Link to={`/article/${article.slug}`} className="block overflow-hidden bg-zinc-100">
        <div className={compact ? 'aspect-[16/10] w-full overflow-hidden' : 'aspect-[4/3] w-full overflow-hidden'}>
          <ArticleMedia
            src={article.featuredImage}
            alt={article.title}
            categorySlug={article.categorySlug}
            categoryName={categoryName}
            title={article.title}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
            <Link
              to={`/${article.categorySlug}`}
              className="font-semibold text-red-700 hover:underline underline-offset-2"
            >
              {categoryName}
            </Link>
            <span aria-hidden="true">·</span>
            <time dateTime={article.publishedAt}>{formatEditorialDate(article.publishedAt)}</time>
            <span aria-hidden="true">·</span>
            <span>{article.readTimeMinutes} min read</span>
          </div>

          <h3 className="mt-2.5 font-editorial text-xl font-semibold leading-snug text-zinc-950 transition-colors duration-150 group-hover:text-red-700">
            <Link to={`/article/${article.slug}`}>{article.title}</Link>
          </h3>

          {!compact && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-600">
              {article.description}
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs text-zinc-500">
          <span>By {article.author}</span>
          <span className="font-mono tabular-nums text-zinc-400">
            {article.views.toLocaleString()} views
          </span>
        </div>
      </div>
    </article>
  );
}
