import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getInitialPublicBootstrap } from '../../shared/defaultContent';
import { fetchPublicBootstrap } from '../lib/api';
import type { AdPlacement, Article, Category, PublicBootstrapData, SiteSettings } from '../types';

interface SiteContextValue {
  loading: boolean;
  error: string | null;
  settings: SiteSettings;
  categories: Category[];
  articles: Article[];
  ads: AdPlacement[];
  consentAccepted: boolean;
  consentDeclined: boolean;
  consentDismissed: boolean;
  acceptConsent: () => void;
  declineConsent: () => void;
  refreshSiteData: () => Promise<void>;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
}

function readEmbeddedBootstrap(): PublicBootstrapData {
  if (typeof document !== 'undefined') {
    try {
      const el = document.getElementById('__VERVEPRESS_BOOTSTRAP__');
      if (el?.textContent) {
        const parsed = JSON.parse(el.textContent) as Partial<PublicBootstrapData>;
        const fallback = getInitialPublicBootstrap();
        return {
          settings: parsed.settings ?? fallback.settings,
          categories:
            Array.isArray(parsed.categories) && parsed.categories.length > 0
              ? parsed.categories
              : fallback.categories,
          articles:
            Array.isArray(parsed.articles) && parsed.articles.length > 0
              ? parsed.articles
              : fallback.articles,
          ads: Array.isArray(parsed.ads) && parsed.ads.length > 0 ? parsed.ads : fallback.ads,
        };
      }
    } catch {
      // Ignore malformed embedded JSON and use built-in fallback
    }
  }
  return getInitialPublicBootstrap();
}

const INITIAL_BOOTSTRAP = readEmbeddedBootstrap();

const CONSENT_STORAGE_KEY = 'vervepress_cookie_consent_v1';

const SiteContext = createContext<SiteContextValue>({
  loading: false,
  error: null,
  settings: INITIAL_BOOTSTRAP.settings,
  categories: INITIAL_BOOTSTRAP.categories,
  articles: INITIAL_BOOTSTRAP.articles,
  ads: INITIAL_BOOTSTRAP.ads,
  consentAccepted: false,
  consentDeclined: false,
  consentDismissed: true,
  acceptConsent: () => {},
  declineConsent: () => {},
  refreshSiteData: async () => {},
  adminToken: null,
  setAdminToken: () => {},
});

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<SiteSettings>(() => INITIAL_BOOTSTRAP.settings);
  const [categories, setCategories] = useState<Category[]>(() => INITIAL_BOOTSTRAP.categories);
  const [articles, setArticles] = useState<Article[]>(() => INITIAL_BOOTSTRAP.articles);
  const [ads, setAds] = useState<AdPlacement[]>(() => INITIAL_BOOTSTRAP.ads);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [consentState, setConsentState] = useState<'accepted' | 'declined' | 'unset'>(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (saved === 'accepted' || saved === 'declined') {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'unset';
  });

  const refreshSiteData = useCallback(async () => {
    try {
      const data = await fetchPublicBootstrap();
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.categories) && data.categories.length > 0) {
        setCategories(data.categories);
      }
      if (Array.isArray(data.articles)) {
        setArticles(data.articles);
      }
      if (Array.isArray(data.ads) && data.ads.length > 0) {
        setAds(data.ads);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load site content.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSiteData();
  }, [refreshSiteData]);

  const acceptConsent = useCallback(() => {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, 'accepted');
    } catch {
      // Ignore storage errors
    }
    setConsentState('accepted');
  }, []);

  const declineConsent = useCallback(() => {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, 'declined');
    } catch {
      // Ignore storage errors
    }
    setConsentState('declined');
  }, []);

  return (
    <SiteContext.Provider
      value={{
        loading,
        error,
        settings,
        categories,
        articles,
        ads,
        consentAccepted: consentState === 'accepted',
        consentDeclined: consentState === 'declined',
        consentDismissed: consentState !== 'unset',
        acceptConsent,
        declineConsent,
        refreshSiteData,
        adminToken,
        setAdminToken,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}
