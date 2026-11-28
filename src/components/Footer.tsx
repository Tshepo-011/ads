import { useSite } from '../context/SiteContext';
import { Link } from '../lib/router';

export function Footer() {
  const { settings, categories } = useSite();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-zinc-200 bg-zinc-50 pb-16 md:pb-0">
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link
              to="/"
              className="inline-block font-editorial text-xl font-bold tracking-tight text-zinc-950"
            >
              {settings.siteName}
            </Link>
            <p className="text-sm leading-relaxed text-zinc-600">{settings.siteDescription}</p>
            <p className="text-xs text-zinc-500">
              Editorial desk:{' '}
              <a
                href={`mailto:${settings.contactEmail}`}
                className="underline decoration-zinc-300 underline-offset-2 hover:text-zinc-900"
              >
                {settings.contactEmail}
              </a>
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wide text-zinc-900">Sections</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-600">
              <li>
                <Link to="/trending" className="hover:text-zinc-950 hover:underline underline-offset-4">
                  Trending Articles
                </Link>
              </li>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/${cat.slug}`}
                    className="hover:text-zinc-950 hover:underline underline-offset-4"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wide text-zinc-900">Publication</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-600">
              <li>
                <Link to="/search" className="hover:text-zinc-950 hover:underline underline-offset-4">
                  Search Archive
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-zinc-950 hover:underline underline-offset-4">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-zinc-950 hover:underline underline-offset-4">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-zinc-950 hover:underline underline-offset-4">
                  Admin Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wide text-zinc-900">
              Policies &amp; Feeds
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-600">
              <li>
                <Link
                  to="/privacy-policy"
                  className="hover:text-zinc-950 hover:underline underline-offset-4"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-zinc-950 hover:underline underline-offset-4">
                  Terms and Conditions
                </Link>
              </li>
              <li>
                <Link
                  to="/disclaimer"
                  className="hover:text-zinc-950 hover:underline underline-offset-4"
                >
                  Disclaimer
                </Link>
              </li>
              <li>
                <a
                  href="/sitemap.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-zinc-950 hover:underline underline-offset-4"
                >
                  XML Sitemap
                </a>
              </li>
              <li>
                <a
                  href="/robots.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-zinc-950 hover:underline underline-offset-4"
                >
                  Robots.txt
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-zinc-200 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p>
            © {currentYear} {settings.siteName}. All rights reserved.
          </p>
          <p>Independent editorial journalism supported by Adsterra advertising.</p>
        </div>
      </div>
    </footer>
  );
}
