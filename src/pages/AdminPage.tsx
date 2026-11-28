import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  ExternalLink,
  FileText,
  FolderKanban,
  Inbox,
  Lock,
  LogOut,
  Megaphone,
  Pencil,
  Plus,
  RotateCcw,
  Settings as SettingsIcon,
  Trash2,
} from 'lucide-react';
import { ArticleEditorModal } from '../components/admin/ArticleEditorModal';
import { SeoHead } from '../components/SeoHead';
import { useSite } from '../context/SiteContext';
import {
  claimAdminPassword,
  createCategoryAdmin,
  deleteArticleAdmin,
  deleteCategoryAdmin,
  deleteMessageAdmin,
  fetchAdminAuthState,
  fetchAdminDashboard,
  loginAdmin,
  markMessageReadAdmin,
  resetAnalyticsAdmin,
  updateAdPlacementAdmin,
  updateCategoryAdmin,
  updateSettingsAdmin,
  type AdminDashboardPayload,
} from '../lib/api';
import { Link } from '../lib/router';
import type { AdPlacement, Article, Category, SiteSettings } from '../types';

type AdminTab = 'overview' | 'articles' | 'categories' | 'ads' | 'settings' | 'messages';

export function AdminPage() {
  const { refreshSiteData, adminToken: token, setAdminToken: setToken } = useSite();
  const [authState, setAuthState] = useState<{
    loading: boolean;
    requiresSetup: boolean;
    configuredViaEnv: boolean;
  }>({ loading: true, requiresSetup: false, configuredViaEnv: false });
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [dashboard, setDashboard] = useState<AdminDashboardPayload | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Articles state
  const [articleSearch, setArticleSearch] = useState('');
  const [editingArticle, setEditingArticle] = useState<Article | null | 'new'>(null);

  // Categories state
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [editingCat, setEditingCat] = useState<Category | null>(null);

  // Ads local drafts
  const [adDrafts, setAdDrafts] = useState<Record<string, { enabled: boolean; rawCode: string }>>({});
  const [savingAdId, setSavingAdId] = useState<string | null>(null);

  // Settings local draft
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // Traffic reset confirmation state
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resettingTraffic, setResettingTraffic] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    fetchAdminAuthState()
      .then((res) => {
        setAuthState({
          loading: false,
          requiresSetup: res.requiresSetup,
          configuredViaEnv: res.configuredViaEnv,
        });
      })
      .catch(() => {
        setAuthState({ loading: false, requiresSetup: false, configuredViaEnv: false });
      });
  }, []);

  const loadDashboard = useCallback(async (activeToken: string) => {
    setLoadingDashboard(true);
    try {
      const data = await fetchAdminDashboard(activeToken);
      setDashboard(data);
      const nextAds: Record<string, { enabled: boolean; rawCode: string }> = {};
      for (const ad of data.ads) {
        nextAds[ad.id] = {
          enabled: ad.enabled,
          rawCode: ad.rawCode || ad.scriptUrl || '',
        };
      }
      setAdDrafts(nextAds);
      setSettingsDraft(data.settings);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load dashboard.';
      if (/session|authentication|401/i.test(message)) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
      } else {
        showToast(message);
      }
    } finally {
      setLoadingDashboard(false);
    }
  }, [setToken, showToast]);

  useEffect(() => {
    if (token && !dashboard) {
      void loadDashboard(token);
    }
  }, [token, dashboard, loadDashboard]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      if (authState.requiresSetup) {
        if (passwordInput !== confirmPasswordInput) {
          throw new Error('Passwords do not match.');
        }
        const session = await claimAdminPassword(passwordInput);
        setToken(session.token);
        setAuthState((prev) => ({ ...prev, requiresSetup: false }));
        await loadDashboard(session.token);
      } else {
        const session = await loginAdmin(passwordInput);
        setToken(session.token);
        await loadDashboard(session.token);
      }
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const syncAll = async () => {
    if (!token) return;
    await Promise.all([loadDashboard(token), refreshSiteData()]);
  };

  const handleDeleteArticle = async (art: Article) => {
    if (!token) return;
    try {
      await deleteArticleAdmin(token, art.id);
      showToast(`Deleted "${art.title}"`);
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete article.');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newCatName.trim()) return;
    try {
      await createCategoryAdmin(token, { name: newCatName, description: newCatDesc });
      setNewCatName('');
      setNewCatDesc('');
      showToast('Category created.');
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to create category.');
    }
  };

  const handleUpdateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingCat) return;
    try {
      await updateCategoryAdmin(token, editingCat.id, {
        name: editingCat.name,
        description: editingCat.description,
      });
      setEditingCat(null);
      showToast('Category updated.');
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update category.');
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!token) return;
    try {
      await deleteCategoryAdmin(token, cat.id);
      showToast(`Removed category "${cat.name}"`);
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete category.');
    }
  };

  const handleSaveAd = async (ad: AdPlacement) => {
    if (!token) return;
    const draft = adDrafts[ad.id];
    if (!draft) return;
    setSavingAdId(ad.id);
    try {
      await updateAdPlacementAdmin(token, ad.id, {
        enabled: draft.enabled,
        rawCode: draft.rawCode,
      });
      showToast(`Saved Adsterra settings for "${ad.name}"`);
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save ad placement.');
    } finally {
      setSavingAdId(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !settingsDraft) return;
    setSavingSettings(true);
    try {
      await updateSettingsAdmin(token, settingsDraft);
      showToast('Site settings and SEO configuration saved.');
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleResetAnalytics = async () => {
    if (!token) return;
    setResettingTraffic(true);
    try {
      await resetAnalyticsAdmin(token);
      setConfirmingReset(false);
      showToast('Total page views, views today, and ad impressions reset to 0.');
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to reset traffic stats.');
    } finally {
      setResettingTraffic(false);
    }
  };

  // Unauthenticated Gate
  if (!token) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
        <SeoHead
          title="Admin Studio — VervePress"
          description="Secure editorial dashboard for managing articles, Adsterra ads, SEO, and traffic."
          canonicalPath="/admin"
        />
        <div className="w-full border border-zinc-200 bg-white p-7">
          <div className="flex items-center gap-2.5 text-red-700">
            <Lock className="h-5 w-5" />
            <span className="text-xs font-semibold">Editorial Admin Studio</span>
          </div>

          <h1 className="mt-3 font-editorial text-2xl font-bold text-zinc-950">
            {authState.requiresSetup ? 'Create Admin Password' : 'Sign In to Dashboard'}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
            {authState.requiresSetup
              ? 'Set your initial administrator password to secure article publishing, Adsterra ad management, and analytics.'
              : authState.configuredViaEnv
                ? 'Enter the ADMIN_PASSCODE configured in your app secrets to open the dashboard.'
                : 'Enter your administrator password to manage content, Adsterra monetization slots, and site settings.'}
          </p>

          {authState.loading ? (
            <div className="mt-6 h-24 animate-pulse bg-zinc-100" />
          ) : (
            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              {authError && (
                <div
                  role="alert"
                  className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                >
                  {authError}
                </div>
              )}

              <div>
                <label htmlFor="admin-pass" className="block text-xs font-medium text-zinc-700">
                  {authState.requiresSetup ? 'Choose Password (min. 8 chars)' : 'Admin Password'}
                </label>
                <input
                  id="admin-pass"
                  type="password"
                  required
                  minLength={authState.requiresSetup ? 8 : 1}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none"
                />
              </div>

              {authState.requiresSetup && (
                <div>
                  <label
                    htmlFor="admin-pass-confirm"
                    className="block text-xs font-medium text-zinc-700"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-pass-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full rounded-md bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {authSubmitting
                  ? 'Verifying...'
                  : authState.requiresSetup
                    ? 'Set Password & Open Studio'
                    : 'Sign In'}
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  const analytics = dashboard?.analytics;
  const maxDailyViews = Math.max(1, ...(analytics?.dailyHistory.map((d) => d.views) ?? [1]));

  const filteredArticles = (dashboard?.articles ?? []).filter((a) => {
    const q = articleSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      a.categorySlug.toLowerCase().includes(q) ||
      a.author.toLowerCase().includes(q)
    );
  });

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'Traffic & Overview', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'articles', label: 'Articles', icon: <FileText className="h-4 w-4" /> },
    { id: 'categories', label: 'Categories', icon: <FolderKanban className="h-4 w-4" /> },
    { id: 'ads', label: 'Adsterra Ads', icon: <Megaphone className="h-4 w-4" /> },
    { id: 'settings', label: 'Settings & SEO', icon: <SettingsIcon className="h-4 w-4" /> },
    {
      id: 'messages',
      label: 'Inbox',
      icon: <Inbox className="h-4 w-4" />,
      badge: analytics?.unreadMessages || undefined,
    },
  ];

  return (
    <div className="min-h-[80vh] bg-zinc-50">
      <SeoHead
        title="Admin Dashboard — VervePress"
        description="Editorial CMS, Adsterra ad manager, and traffic analytics."
        canonicalPath="/admin"
      />

      {toast && (
        <div
          role="status"
          className="fixed right-4 top-20 z-50 flex items-center gap-2 border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          {toast}
        </div>
      )}

      <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Dashboard Bar */}
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-zinc-200 pb-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-medium text-zinc-500">VervePress Studio / Management</p>
            <h1 className="mt-1 font-editorial text-2xl font-bold text-zinc-950">
              Editorial &amp; Monetization Dashboard
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditingArticle('new')}
              className="inline-flex items-center gap-1.5 rounded-md bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              New Article
            </button>
            <button
              type="button"
              onClick={() => setToken(null)}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Workspace Sidebar Nav */}
          <aside className="lg:col-span-3">
            <nav
              aria-label="Admin Sections"
              className="flex flex-row gap-1 overflow-x-auto border border-zinc-200 bg-white p-2 lg:flex-col"
            >
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center justify-between gap-2.5 rounded-md px-3 py-2.5 text-left text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-zinc-950 text-white'
                        : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      {item.label}
                    </span>
                    {item.badge ? (
                      <span className="font-mono text-[11px] tabular-nums opacity-80">
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Admin Panel */}
          <section className="lg:col-span-9">
            {loadingDashboard && !dashboard ? (
              <div className="h-96 animate-pulse border border-zinc-200 bg-white" />
            ) : (
              <>
                {/* TAB 1: OVERVIEW & TRAFFIC */}
                {activeTab === 'overview' && analytics && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                      <div className="border border-zinc-200 bg-white p-4">
                        <p className="text-xs text-zinc-500">Total Page Views</p>
                        <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-zinc-950">
                          {analytics.totalViews.toLocaleString()}
                        </p>
                      </div>
                      <div className="border border-zinc-200 bg-white p-4">
                        <p className="text-xs text-zinc-500">Views Today</p>
                        <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-zinc-950">
                          {analytics.todayViews.toLocaleString()}
                        </p>
                      </div>
                      <div className="border border-zinc-200 bg-white p-4">
                        <p className="text-xs text-zinc-500">Ad Impressions</p>
                        <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-zinc-950">
                          {analytics.totalAdImpressions.toLocaleString()}
                        </p>
                      </div>
                      <div className="border border-zinc-200 bg-white p-4">
                        <p className="text-xs text-zinc-500">Published / Drafts</p>
                        <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-zinc-950">
                          {analytics.publishedCount} / {analytics.draftCount}
                        </p>
                      </div>
                    </div>

                    {/* 14-Day Traffic Bar Chart */}
                    <div className="border border-zinc-200 bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3">
                        <div>
                          <h2 className="font-editorial text-lg font-semibold text-zinc-950">
                            14-Day Traffic &amp; Ad Impressions
                          </h2>
                          <span className="text-xs text-zinc-500">Daily reader volume</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {confirmingReset ? (
                            <>
                              <span className="text-xs text-zinc-600">Reset all counters to 0?</span>
                              <button
                                type="button"
                                disabled={resettingTraffic}
                                onClick={() => void handleResetAnalytics()}
                                className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-50"
                              >
                                {resettingTraffic ? 'Resetting...' : 'Confirm Reset'}
                              </button>
                              <button
                                type="button"
                                disabled={resettingTraffic}
                                onClick={() => setConfirmingReset(false)}
                                className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmingReset(true)}
                              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-red-300 hover:text-red-700"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Reset Counters
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-6 flex h-44 items-end gap-2">
                        {analytics.dailyHistory.map((day) => {
                          const heightPct = Math.max(8, Math.round((day.views / maxDailyViews) * 100));
                          return (
                            <div
                              key={day.date}
                              className="group relative flex flex-1 flex-col items-center gap-1.5"
                            >
                              <div className="pointer-events-none absolute -top-9 hidden whitespace-nowrap rounded bg-zinc-950 px-2 py-1 font-mono text-[10px] text-white group-hover:block">
                                {day.date}: {day.views.toLocaleString()} views
                              </div>
                              <div className="flex h-36 w-full items-end bg-zinc-100">
                                <div
                                  className="w-full bg-zinc-900 transition-colors group-hover:bg-red-700"
                                  style={{ height: `${heightPct}%` }}
                                />
                              </div>
                              <span className="hidden font-mono text-[10px] tabular-nums text-zinc-400 sm:block">
                                {day.date.slice(5)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Top Articles & Category Breakdown */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                      <div className="border border-zinc-200 bg-white p-5 lg:col-span-7">
                        <h2 className="border-b border-zinc-100 pb-3 font-editorial text-lg font-semibold text-zinc-950">
                          Top Performing Articles
                        </h2>
                        <div className="mt-3 overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-zinc-200 text-zinc-500">
                                <th className="py-2 font-medium">Title</th>
                                <th className="py-2 font-medium">Section</th>
                                <th className="py-2 text-right font-medium">Views</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100">
                              {analytics.topArticles.map((row) => (
                                <tr key={row.id} className="hover:bg-zinc-50">
                                  <td className="max-w-[240px] truncate py-2.5 pr-3 font-medium text-zinc-900">
                                    <Link to={`/article/${row.slug}`} className="hover:underline">
                                      {row.title}
                                    </Link>
                                  </td>
                                  <td className="py-2.5 text-zinc-500">{row.categorySlug}</td>
                                  <td className="py-2.5 text-right font-mono tabular-nums text-zinc-900">
                                    {row.views.toLocaleString()}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="border border-zinc-200 bg-white p-5 lg:col-span-5">
                        <h2 className="border-b border-zinc-100 pb-3 font-editorial text-lg font-semibold text-zinc-950">
                          Section Breakdown
                        </h2>
                        <div className="mt-3 divide-y divide-zinc-100 text-xs">
                          {analytics.categoryBreakdown.map((cat) => (
                            <div key={cat.slug} className="flex items-center justify-between py-2.5">
                              <div>
                                <p className="font-medium text-zinc-900">{cat.name}</p>
                                <p className="text-[11px] text-zinc-500">
                                  {cat.articleCount} articles
                                </p>
                              </div>
                              <span className="font-mono font-medium tabular-nums text-zinc-900">
                                {cat.totalViews.toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: ARTICLES CMS */}
                {activeTab === 'articles' && (
                  <div className="border border-zinc-200 bg-white p-5">
                    <div className="flex flex-col justify-between gap-3 border-b border-zinc-200 pb-4 sm:flex-row sm:items-center">
                      <h2 className="font-editorial text-lg font-semibold text-zinc-950">
                        Manage Articles ({filteredArticles.length})
                      </h2>
                      <div className="flex items-center gap-3">
                        <input
                          type="search"
                          value={articleSearch}
                          onChange={(e) => setArticleSearch(e.target.value)}
                          placeholder="Filter articles..."
                          className="rounded-md border border-zinc-300 px-3 py-1.5 text-xs focus:border-zinc-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setEditingArticle('new')}
                          className="inline-flex items-center gap-1.5 rounded-md bg-zinc-950 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Article
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-zinc-200 text-zinc-500">
                            <th className="py-2.5 font-medium">Article</th>
                            <th className="py-2.5 font-medium">Category</th>
                            <th className="py-2.5 font-medium">Status</th>
                            <th className="py-2.5 text-right font-medium">Views</th>
                            <th className="py-2.5 text-right font-medium">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {filteredArticles.map((art) => (
                            <tr key={art.id} className="hover:bg-zinc-50">
                              <td className="max-w-xs py-3 pr-4">
                                <p className="truncate font-semibold text-zinc-900">{art.title}</p>
                                <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-400">
                                  /article/{art.slug}
                                </p>
                              </td>
                              <td className="py-3 text-zinc-600">{art.categorySlug}</td>
                              <td className="py-3">
                                <span
                                  className={`font-medium ${
                                    art.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                                  }`}
                                >
                                  {art.status === 'published' ? 'Published' : 'Draft'}
                                </span>
                              </td>
                              <td className="py-3 text-right font-mono tabular-nums text-zinc-700">
                                {art.views.toLocaleString()}
                              </td>
                              <td className="py-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingArticle(art)}
                                    aria-label={`Edit ${art.title}`}
                                    className="rounded border border-zinc-200 p-1.5 text-zinc-700 hover:border-zinc-400 hover:text-zinc-950"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteArticle(art)}
                                    aria-label={`Delete ${art.title}`}
                                    className="rounded border border-zinc-200 p-1.5 text-red-700 hover:border-red-300 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* TAB 3: CATEGORIES */}
                {activeTab === 'categories' && dashboard && (
                  <div className="space-y-6">
                    <form
                      onSubmit={handleCreateCategory}
                      className="border border-zinc-200 bg-white p-5"
                    >
                      <h2 className="font-editorial text-lg font-semibold text-zinc-950">
                        Add New Category
                      </h2>
                      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
                        <input
                          type="text"
                          required
                          value={newCatName}
                          onChange={(e) => setNewCatName(e.target.value)}
                          placeholder="Category name (e.g., Science)"
                          className="rounded-md border border-zinc-300 px-3 py-2 text-sm sm:col-span-4 focus:border-zinc-900 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={newCatDesc}
                          onChange={(e) => setNewCatDesc(e.target.value)}
                          placeholder="Short SEO category description..."
                          className="rounded-md border border-zinc-300 px-3 py-2 text-sm sm:col-span-6 focus:border-zinc-900 focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded-md bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 sm:col-span-2"
                        >
                          Add
                        </button>
                      </div>
                    </form>

                    <div className="border border-zinc-200 bg-white p-5">
                      <h2 className="border-b border-zinc-200 pb-3 font-editorial text-lg font-semibold text-zinc-950">
                        Active Categories
                      </h2>
                      <div className="divide-y divide-zinc-100">
                        {dashboard.categories.map((cat) => (
                          <div key={cat.id} className="py-4">
                            {editingCat?.id === cat.id ? (
                              <form onSubmit={handleUpdateCategory} className="flex flex-col gap-3 sm:flex-row">
                                <input
                                  type="text"
                                  required
                                  value={editingCat.name}
                                  onChange={(e) =>
                                    setEditingCat({ ...editingCat, name: e.target.value })
                                  }
                                  className="rounded border border-zinc-300 px-3 py-1.5 text-sm"
                                />
                                <input
                                  type="text"
                                  value={editingCat.description}
                                  onChange={(e) =>
                                    setEditingCat({ ...editingCat, description: e.target.value })
                                  }
                                  className="flex-1 rounded border border-zinc-300 px-3 py-1.5 text-sm"
                                />
                                <button
                                  type="submit"
                                  className="rounded bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingCat(null)}
                                  className="rounded border border-zinc-300 px-3 py-1.5 text-xs"
                                >
                                  Cancel
                                </button>
                              </form>
                            ) : (
                              <div className="flex items-start justify-between gap-4">
                                <div>
                                  <p className="text-sm font-semibold text-zinc-950">
                                    {cat.name}{' '}
                                    <span className="ml-2 font-mono text-xs font-normal text-zinc-400">
                                      /{cat.slug}
                                    </span>
                                  </p>
                                  <p className="mt-1 text-xs text-zinc-600">{cat.description}</p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setEditingCat(cat)}
                                    className="rounded border border-zinc-200 px-2.5 py-1 text-xs text-zinc-700 hover:border-zinc-400"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteCategory(cat)}
                                    className="rounded border border-zinc-200 px-2.5 py-1 text-xs text-red-700 hover:border-red-300 hover:bg-red-50"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 4: ADSTERRA MONETIZATION */}
                {activeTab === 'ads' && dashboard && (
                  <div className="space-y-4">
                    <div className="border border-zinc-200 bg-white p-5">
                      <h2 className="font-editorial text-lg font-semibold text-zinc-950">
                        Adsterra Placement Manager
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                        Paste your Adsterra banner, native, social bar, or popunder script code (or
                        script URL) into any placement container below. Our engine validates HTTPS
                        script sources automatically and inserts banners without layout shift.
                      </p>
                    </div>

                    {dashboard.ads.map((ad) => {
                      const draft = adDrafts[ad.id] ?? {
                        enabled: ad.enabled,
                        rawCode: ad.rawCode || ad.scriptUrl,
                      };
                      return (
                        <div key={ad.id} className="border border-zinc-200 bg-white p-5">
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                              <div className="flex items-center gap-2.5">
                                <h3 className="text-sm font-semibold text-zinc-950">{ad.name}</h3>
                                <span className="font-mono text-[11px] text-zinc-400">
                                  {ad.dimensions}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-zinc-600">{ad.description}</p>
                            </div>

                            <div className="flex items-center gap-4 shrink-0">
                              <span className="font-mono text-xs tabular-nums text-zinc-500">
                                {ad.impressions.toLocaleString()} imp.
                              </span>
                              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-800">
                                <input
                                  type="checkbox"
                                  checked={draft.enabled}
                                  onChange={(e) =>
                                    setAdDrafts((prev) => ({
                                      ...prev,
                                      [ad.id]: { ...draft, enabled: e.target.checked },
                                    }))
                                  }
                                  className="h-4 w-4 rounded border-zinc-300 accent-red-700"
                                />
                                {draft.enabled ? 'Active' : 'Paused'}
                              </label>
                            </div>
                          </div>

                          <div className="mt-4">
                            <textarea
                              rows={3}
                              value={draft.rawCode}
                              onChange={(e) =>
                                setAdDrafts((prev) => ({
                                  ...prev,
                                  [ad.id]: { ...draft, rawCode: e.target.value },
                                }))
                              }
                              placeholder="Paste Adsterra <script> snippet or https://... script URL here..."
                              aria-label={`Adsterra code for ${ad.name}`}
                              className="w-full rounded-md border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                            />
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="font-mono text-[11px] text-zinc-500">
                              {ad.scriptUrl
                                ? `Active script: ${ad.scriptUrl}`
                                : 'Placeholder container active (no live script URL pasted yet)'}
                            </div>
                            <button
                              type="button"
                              disabled={savingAdId === ad.id}
                              onClick={() => void handleSaveAd(ad)}
                              className="rounded-md bg-zinc-950 px-4 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              {savingAdId === ad.id ? 'Saving...' : 'Save Placement'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* TAB 5: SETTINGS & SEO */}
                {activeTab === 'settings' && settingsDraft && (
                  <form
                    onSubmit={handleSaveSettings}
                    className="space-y-6 border border-zinc-200 bg-white p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
                      <div>
                        <h2 className="font-editorial text-lg font-semibold text-zinc-950">
                          Website Settings, Analytics &amp; SEO
                        </h2>
                        <p className="text-xs text-zinc-500">
                          Configure site metadata, Google Analytics 4, cookie consent, and crawler
                          feeds.
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <a
                          href="/sitemap.xml"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-red-700 hover:underline"
                        >
                          sitemap.xml <ExternalLink className="h-3 w-3" />
                        </a>
                        <a
                          href="/robots.txt"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-red-700 hover:underline"
                        >
                          robots.txt <ExternalLink className="h-3 w-3" />
                        </a>
                        <a
                          href="/ads.txt"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-red-700 hover:underline"
                        >
                          ads.txt <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>

                    <div
                      className={`border p-4 text-xs leading-relaxed ${
                        authState.configuredViaEnv
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-amber-200 bg-amber-50 text-amber-950'
                      }`}
                    >
                      <p className="font-semibold">
                        {authState.configuredViaEnv
                          ? 'Publishing Login Ready (ADMIN_PASSCODE Secret Active)'
                          : 'Publishing Login Tip: Set ADMIN_PASSCODE in Settings → Secrets'}
                      </p>
                      <p className="mt-1">
                        {authState.configuredViaEnv
                          ? 'Your admin login uses the ADMIN_PASSCODE environment secret and will work identically on your published website URL.'
                          : 'Right now your password is stored locally in this preview. Before publishing your website, add ADMIN_PASSCODE in AI Studio Settings → Secrets with your chosen password so your admin login works immediately on the live published URL.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="set-name" className="block text-xs font-semibold text-zinc-700">
                          Website Name
                        </label>
                        <input
                          id="set-name"
                          type="text"
                          required
                          value={settingsDraft.siteName}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, siteName: e.target.value })
                          }
                          className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="set-tag" className="block text-xs font-semibold text-zinc-700">
                          Editorial Tagline
                        </label>
                        <input
                          id="set-tag"
                          type="text"
                          value={settingsDraft.tagline}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, tagline: e.target.value })
                          }
                          className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="set-desc" className="block text-xs font-semibold text-zinc-700">
                          Default SEO Meta Description
                        </label>
                        <textarea
                          id="set-desc"
                          rows={2}
                          value={settingsDraft.siteDescription}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, siteDescription: e.target.value })
                          }
                          className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="set-ga" className="block text-xs font-semibold text-zinc-700">
                          Google Analytics Measurement ID
                        </label>
                        <input
                          id="set-ga"
                          type="text"
                          value={settingsDraft.googleAnalyticsId}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              googleAnalyticsId: e.target.value,
                            })
                          }
                          placeholder="G-XXXXXXXXXX"
                          className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label htmlFor="set-email" className="block text-xs font-semibold text-zinc-700">
                          Editorial Contact Email
                        </label>
                        <input
                          id="set-email"
                          type="email"
                          value={settingsDraft.contactEmail}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, contactEmail: e.target.value })
                          }
                          className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-zinc-800">
                          <input
                            type="checkbox"
                            checked={settingsDraft.cookieConsentEnabled}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                cookieConsentEnabled: e.target.checked,
                              })
                            }
                            className="h-4 w-4 rounded border-zinc-300 accent-red-700"
                          />
                          Enable Cookie Consent &amp; Privacy Disclosure Banner
                        </label>
                        <textarea
                          rows={2}
                          value={settingsDraft.cookieConsentText}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              cookieConsentText: e.target.value,
                            })
                          }
                          aria-label="Cookie consent text"
                          className="mt-2 w-full rounded-md border border-zinc-300 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="set-adstxt" className="block text-xs font-semibold text-zinc-700">
                          ads.txt Content
                        </label>
                        <textarea
                          id="set-adstxt"
                          rows={3}
                          value={settingsDraft.adsTxtContent}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, adsTxtContent: e.target.value })
                          }
                          className="mt-1.5 w-full rounded-md border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end border-t border-zinc-200 pt-4">
                      <button
                        type="submit"
                        disabled={savingSettings}
                        className="rounded-md bg-zinc-950 px-5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        {savingSettings ? 'Saving...' : 'Save Website Settings'}
                      </button>
                    </div>
                  </form>
                )}

                {/* TAB 6: CONTACT INBOX */}
                {activeTab === 'messages' && dashboard && (
                  <div className="border border-zinc-200 bg-white p-5">
                    <h2 className="border-b border-zinc-200 pb-3 font-editorial text-lg font-semibold text-zinc-950">
                      Reader &amp; Advertiser Messages ({dashboard.messages.length})
                    </h2>
                    {dashboard.messages.length === 0 ? (
                      <p className="py-10 text-center text-sm text-zinc-500">
                        No contact submissions yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-zinc-100">
                        {dashboard.messages.map((msg) => (
                          <div key={msg.id} className="py-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="text-sm font-semibold text-zinc-950">
                                  {msg.subject}{' '}
                                  {!msg.read && (
                                    <span className="ml-2 text-xs font-semibold text-red-700">
                                      Unread
                                    </span>
                                  )}
                                </p>
                                <p className="mt-0.5 text-xs text-zinc-500">
                                  From {msg.name} ({msg.email}) ·{' '}
                                  {new Date(msg.createdAt).toLocaleDateString()}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                {!msg.read && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (!token) return;
                                      await markMessageReadAdmin(token, msg.id);
                                      await syncAll();
                                    }}
                                    className="rounded border border-zinc-300 px-2.5 py-1 text-xs hover:bg-zinc-100"
                                  >
                                    Mark Read
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!token) return;
                                    await deleteMessageAdmin(token, msg.id);
                                    await syncAll();
                                  }}
                                  className="rounded border border-zinc-200 px-2.5 py-1 text-xs text-red-700 hover:bg-red-50"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                            <p className="mt-2.5 text-sm leading-relaxed text-zinc-700">
                              {msg.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {editingArticle && token && dashboard && (
        <ArticleEditorModal
          token={token}
          article={editingArticle === 'new' ? null : editingArticle}
          categories={dashboard.categories}
          onClose={() => setEditingArticle(null)}
          onSaved={syncAll}
        />
      )}
    </div>
  );
}
