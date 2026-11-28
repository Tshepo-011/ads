import { useState } from 'react';
import { BookOpen, Compass, Cpu, Film, Sparkles, Trophy } from 'lucide-react';

interface ArticleMediaProps {
  src?: string;
  alt: string;
  categorySlug: string;
  categoryName: string;
  title: string;
  priority?: boolean;
  className?: string;
}

const FALLBACK_THEMES: Record<string, { bg: string; accent: string }> = {
  technology: { bg: 'from-slate-900 via-zinc-900 to-slate-800', accent: 'text-sky-300' },
  entertainment: { bg: 'from-stone-900 via-neutral-900 to-zinc-800', accent: 'text-amber-300' },
  sports: { bg: 'from-zinc-900 via-slate-900 to-stone-900', accent: 'text-emerald-300' },
  lifestyle: { bg: 'from-stone-800 via-stone-900 to-neutral-900', accent: 'text-amber-200' },
  'interesting-facts': { bg: 'from-slate-950 via-indigo-950 to-zinc-900', accent: 'text-cyan-300' },
};

function CategoryEmblem({ slug, className }: { slug: string; className?: string }) {
  switch (slug) {
    case 'technology':
      return <Cpu className={className} />;
    case 'entertainment':
      return <Film className={className} />;
    case 'sports':
      return <Trophy className={className} />;
    case 'lifestyle':
      return <Compass className={className} />;
    case 'interesting-facts':
      return <Sparkles className={className} />;
    default:
      return <BookOpen className={className} />;
  }
}

export function ArticleMedia({
  src,
  alt,
  categorySlug,
  categoryName,
  title,
  priority = false,
  className = '',
}: ArticleMediaProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  const theme = FALLBACK_THEMES[categorySlug] ?? {
    bg: 'from-zinc-900 via-neutral-900 to-stone-900',
    accent: 'text-red-300',
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br p-5 text-white ${theme.bg} ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 400 300"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-15"
      >
        <defs>
          <pattern id={`grid-${categorySlug}`} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" strokeWidth="0.75" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill={`url(#grid-${categorySlug})`} />
      </svg>

      <div className="relative flex items-center justify-between text-xs font-medium tracking-wide text-zinc-300">
        <span>{categoryName}</span>
        <CategoryEmblem slug={categorySlug} className={`h-4 w-4 ${theme.accent}`} />
      </div>

      <p className="relative line-clamp-3 font-editorial text-lg font-medium leading-snug text-white/95 sm:text-xl">
        {title}
      </p>
    </div>
  );
}
