/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { MobileStickyAd } from './components/AdSlot';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { Footer } from './components/Footer';
import { GlobalScripts } from './components/GlobalScripts';
import { Header } from './components/Header';
import { SiteProvider, useSite } from './context/SiteContext';
import { trackEvent } from './lib/api';
import { Link, RouterProvider, useRouter } from './lib/router';
import { AdminPage } from './pages/AdminPage';
import { ArticlePage } from './pages/ArticlePage';
import { CategoryPage } from './pages/CategoryPage';
import { HomePage } from './pages/HomePage';
import {
  AboutPage,
  ContactPage,
  DisclaimerPage,
  PrivacyPolicyPage,
  TermsPage,
} from './pages/StaticPages';

function AppRoutes() {
  const { pathname } = useRouter();
  const { categories, loading } = useSite();

  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');

  useEffect(() => {
    if (!normalized.startsWith('/admin') && !normalized.startsWith('/article/')) {
      void trackEvent({});
    }
  }, [normalized]);

  const isAdminRoute = normalized === '/admin';

  let content: React.ReactNode = null;

  if (normalized === '/') {
    content = <HomePage />;
  } else if (normalized === '/trending') {
    content = <CategoryPage mode="trending" />;
  } else if (normalized === '/search') {
    content = <CategoryPage mode="search" />;
  } else if (normalized.startsWith('/article/')) {
    const slug = decodeURIComponent(normalized.slice('/article/'.length));
    content = <ArticlePage slug={slug} />;
  } else if (normalized === '/about') {
    content = <AboutPage />;
  } else if (normalized === '/contact') {
    content = <ContactPage />;
  } else if (normalized === '/privacy-policy') {
    content = <PrivacyPolicyPage />;
  } else if (normalized === '/terms') {
    content = <TermsPage />;
  } else if (normalized === '/disclaimer') {
    content = <DisclaimerPage />;
  } else if (normalized === '/admin') {
    content = <AdminPage />;
  } else {
    const potentialSlug = decodeURIComponent(normalized.slice(1));
    const matchedCategory = categories.find((c) => c.slug === potentialSlug);
    if (matchedCategory || loading) {
      content = <CategoryPage mode="category" categorySlug={potentialSlug} />;
    } else {
      content = (
        <main className="mx-auto max-w-xl px-4 py-24 text-center">
          <h1 className="font-editorial text-3xl font-bold text-zinc-950">Page Not Found</h1>
          <p className="mt-3 text-sm text-zinc-600">
            The page you requested does not exist on VervePress.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-md bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
          >
            Back to Home
          </Link>
        </main>
      );
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-950">
      <GlobalScripts />
      <Header />
      <div className="flex-1">{content}</div>
      <Footer />
      {!isAdminRoute && <MobileStickyAd />}
      <CookieConsentBanner />
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <SiteProvider>
        <AppRoutes />
      </SiteProvider>
    </RouterProvider>
  );
}
