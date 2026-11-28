import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchPublicBootstrap } from '../lib/api';
import type { AdPlacement, Article, Category, SiteSettings } from '../types';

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

const DEFAULT_SETTINGS: SiteSettings = {
  siteName: 'VervePress',
  tagline: 'Culture, Discovery & Modern Velocity',
  siteDescription:
    'Discover trending news, technology breakthroughs, entertainment, sports, lifestyle, and fascinating facts on VervePress.',
  googleAnalyticsId: '',
  contactEmail: 'editorial@vervepress.media',
  twitterHandle: '@vervepress',
  facebookUrl: '',
  instagramUrl: '',
  cookieConsentEnabled: true,
  cookieConsentText:
    'VervePress uses essential cookies, Google Analytics, and Adsterra advertising partners to measure audience reach and keep our journalism free.',
  adsTxtContent: '',
};

const CONSENT_STORAGE_KEY = 'vervepress_cookie_consent_v1';

const SiteContext = createContext<SiteContextValue>({
  loading: true,
  error: null,
  settings: DEFAULT_SETTINGS,
  categories: [],
  articles: [],
  ads: [],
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [ads, setAds] = useState<AdPlacement[]>([]);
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
      setSettings(data.settings);
      setCategories(data.categories);
      setArticles(data.articles);
      setAds(data.ads);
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
