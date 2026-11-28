import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { Link, useRouter } from '../lib/router';

const PRIMARY_NAV = [
  { label: 'Trending', to: '/trending' },
  { label: 'Technology', to: '/technology' },
  { label: 'Entertainment', to: '/entertainment' },
  { label: 'Sports', to: '/sports' },
  { label: 'Lifestyle', to: '/lifestyle' },
];

export function Header() {
  const { settings, categories } = useSite();
  const { pathname } = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="font-editorial text-xl font-bold tracking-tight text-zinc-950 whitespace-nowrap shrink-0 sm:text-2xl focus-visible:outline-2 focus-visible:outline-red-700"
        >
          {settings.siteName}
        </Link>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-6">
          {PRIMARY_NAV.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative py-1 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-red-700 ${
                  active
                    ? 'text-zinc-950 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-red-700'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile drawer trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/admin"
            onClick={() => setMobileOpen(false)}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-zinc-950 px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-red-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-red-700"
          >
            Admin
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 md:hidden focus-visible:outline-2 focus-visible:outline-red-700"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-zinc-200 bg-white px-4 py-5 md:hidden">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-100"
            >
              Home
            </Link>
            <Link
              to="/trending"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-100"
            >
              Trending Articles
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/${cat.slug}`}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100"
              >
                {cat.name}
              </Link>
            ))}
            <Link
              to="/search"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100"
            >
              Search Articles
            </Link>
            <div className="my-2 border-t border-zinc-200" />
            <Link
              to="/about"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100"
            >
              About Us
            </Link>
            <Link
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100"
            >
              Contact Us
            </Link>
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center rounded-md bg-zinc-950 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700"
            >
              Admin Dashboard
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
