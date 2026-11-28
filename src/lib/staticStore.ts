import { getInitialPublicBootstrap, INITIAL_ADS } from '../../shared/defaultContent';
import type {
  AdPlacement,
  AdPlacementId,
  AdminAnalyticsSummary,
  Article,
  Category,
  ContactMessage,
  DailyTrafficPoint,
  PublicBootstrapData,
  SiteSettings,
} from '../types';

const STATIC_DB_KEY = 'vervepress_static_store_v1';
const STATIC_AUTH_KEY = 'vervepress_static_admin_auth_v1';
const STATIC_TOKEN_PREFIX = 'vp-static-session:';

interface StaticStoredState {
  settings: SiteSettings;
  categories: Category[];
  articles: Article[];
  ads: AdPlacement[];
  dailyHistory: DailyTrafficPoint[];
  messages: ContactMessage[];
}

interface StaticAdminAuth {
  salt: string;
  hash: string;
}

function buildRecentDays(count: number): DailyTrafficPoint[] {
  const points: DailyTrafficPoint[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(now.getUTCDate() - i);
    points.push({
      date: d.toISOString().slice(0, 10),
      views: 0,
      adImpressions: 0,
    });
  }
  return points;
}

function createDefaultStaticState(): StaticStoredState {
  const base = getInitialPublicBootstrap();
  return {
    settings: base.settings,
    categories: base.categories,
    articles: base.articles,
    ads: INITIAL_ADS.map((ad) => ({ ...ad })),
    dailyHistory: buildRecentDays(14),
    messages: [],
  };
}

let memoryStaticState: StaticStoredState | null = null;
let memoryStaticAuth: StaticAdminAuth | null = null;

function loadStaticState(): StaticStoredState {
  if (memoryStaticState) {
    return memoryStaticState;
  }
  try {
    const raw = window.localStorage.getItem(STATIC_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StaticStoredState>;
      const fallback = createDefaultStaticState();
      const merged: StaticStoredState = {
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
        dailyHistory:
          Array.isArray(parsed.dailyHistory) && parsed.dailyHistory.length > 0
            ? parsed.dailyHistory
            : fallback.dailyHistory,
        messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      };
      memoryStaticState = merged;
      return merged;
    }
  } catch {
    // Ignore localStorage parse/security errors
  }
  const initial = createDefaultStaticState();
  saveStaticState(initial);
  return initial;
}

function saveStaticState(state: StaticStoredState): void {
  memoryStaticState = state;
  try {
    window.localStorage.setItem(STATIC_DB_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or iframe storage errors
  }
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function estimateReadTime(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 210));
}

function parseAdsterraSnippet(rawCode: string): {
  scriptUrl: string;
  atOptionsKey: string;
  width: number;
  height: number;
  containerId: string;
} {
  const result = {
    scriptUrl: '',
    atOptionsKey: '',
    width: 0,
    height: 0,
    containerId: '',
  };
  const trimmed = (rawCode || '').trim();
  if (!trimmed) return result;

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('//')) {
    result.scriptUrl = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
    return result;
  }

  const srcMatch = trimmed.match(/<script[^>]+src=["']([^"']+)["']/i);
  if (srcMatch?.[1]) {
    const u = srcMatch[1].trim();
    result.scriptUrl = u.startsWith('//') ? `https:${u}` : u;
  }
  const keyMatch = trimmed.match(/['"]key['"]\s*:\s*['"]([a-zA-Z0-9_-]{8,64})['"]/);
  if (keyMatch?.[1]) result.atOptionsKey = keyMatch[1];

  const widthMatch = trimmed.match(/['"]width['"]\s*:\s*(\d{2,4})/);
  if (widthMatch?.[1]) result.width = Number.parseInt(widthMatch[1], 10);

  const heightMatch = trimmed.match(/['"]height['"]\s*:\s*(\d{2,4})/);
  if (heightMatch?.[1]) result.height = Number.parseInt(heightMatch[1], 10);

  const divMatch = trimmed.match(/id=["'](container-[a-zA-Z0-9_-]+|[a-zA-Z0-9_-]{6,64})["']/i);
  if (divMatch?.[1]) result.containerId = divMatch[1];

  return result;
}

async function sha256Hex(value: string): Promise<string> {
  if (window.crypto?.subtle) {
    const bytes = new TextEncoder().encode(value);
    const digest = await window.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

function generateSalt(): string {
  const arr = new Uint8Array(16);
  window.crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getStoredAuth(): StaticAdminAuth | null {
  if (memoryStaticAuth) {
    return memoryStaticAuth;
  }
  try {
    const raw = window.localStorage.getItem(STATIC_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StaticAdminAuth;
    if (parsed?.salt && parsed?.hash) {
      memoryStaticAuth = parsed;
      return parsed;
    }
    return null;
  } catch {
    return memoryStaticAuth;
  }
}

export function isStaticSessionToken(token: string | null): boolean {
  return Boolean(token && token.startsWith(STATIC_TOKEN_PREFIX));
}

export function getStaticAuthState(): { requiresSetup: boolean; configuredViaEnv: boolean } {
  const existing = getStoredAuth();
  return { requiresSetup: !existing, configuredViaEnv: false };
}

export async function claimStaticAdminPassword(
  password: string,
): Promise<{ token: string; expiresAt: number }> {
  if (getStoredAuth()) {
    throw new Error('Admin password has already been claimed.');
  }
  const trimmed = (password ?? '').trim();
  if (trimmed.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }
  const salt = generateSalt();
  const hash = await sha256Hex(`${salt}:${trimmed}`);
  const record: StaticAdminAuth = { salt, hash };
  memoryStaticAuth = record;
  try {
    window.localStorage.setItem(STATIC_AUTH_KEY, JSON.stringify(record));
  } catch {
    // Keep memoryStaticAuth when localStorage is unavailable inside an iframe
  }
  return {
    token: `${STATIC_TOKEN_PREFIX}${generateSalt()}`,
    expiresAt: Date.now() + 1000 * 60 * 60 * 12,
  };
}

export async function loginStaticAdmin(
  password: string,
): Promise<{ token: string; expiresAt: number }> {
  const stored = getStoredAuth();
  if (!stored) {
    throw new Error('Initial admin password has not been set up yet.');
  }
  const candidate = await sha256Hex(`${stored.salt}:${(password ?? '').trim()}`);
  if (candidate !== stored.hash) {
    throw new Error('Invalid admin password.');
  }
  return {
    token: `${STATIC_TOKEN_PREFIX}${generateSalt()}`,
    expiresAt: Date.now() + 1000 * 60 * 60 * 12,
  };
}

export function getStaticPublicBootstrap(): PublicBootstrapData {
  const db = loadStaticState();
  return {
    settings: db.settings,
    categories: db.categories,
    articles: db.articles
      .filter((a) => a.status === 'published')
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()),
    ads: db.ads.map(({ rawCode: _raw, ...safeAd }) => ({ ...safeAd, rawCode: '' })),
  };
}

export function trackStaticEvent(payload: {
  articleSlug?: string;
  adSlotId?: AdPlacementId;
}): void {
  const db = loadStaticState();
  const today = new Date().toISOString().slice(0, 10);
  let todayPoint = db.dailyHistory.find((p) => p.date === today);
  if (!todayPoint) {
    todayPoint = { date: today, views: 0, adImpressions: 0 };
    db.dailyHistory.push(todayPoint);
  }
  if (payload.adSlotId) {
    const ad = db.ads.find((a) => a.id === payload.adSlotId);
    if (ad && ad.enabled) {
      ad.impressions += 1;
      todayPoint.adImpressions += 1;
    }
  } else {
    todayPoint.views += 1;
    if (payload.articleSlug) {
      const art = db.articles.find((a) => a.slug === payload.articleSlug);
      if (art) art.views += 1;
    }
  }
  saveStaticState(db);
}

export function submitStaticContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): { ok: boolean; id: string } {
  const db = loadStaticState();
  const id = `msg-${Date.now().toString(36)}`;
  db.messages.unshift({
    id,
    name: payload.name.trim(),
    email: payload.email.trim(),
    subject: payload.subject.trim(),
    message: payload.message.trim(),
    createdAt: new Date().toISOString(),
    read: false,
  });
  saveStaticState(db);
  return { ok: true, id };
}

export function buildStaticAnalyticsSummary(db = loadStaticState()): AdminAnalyticsSummary {
  const today = new Date().toISOString().slice(0, 10);
  const todayPoint = db.dailyHistory.find((p) => p.date === today);
  const totalHistoricalViews = db.dailyHistory.reduce((acc, p) => acc + p.views, 0);
  const totalArticleViews = db.articles.reduce((acc, a) => acc + a.views, 0);
  const totalAdImpressions = db.ads.reduce((acc, a) => acc + a.impressions, 0);

  return {
    totalViews: Math.max(totalHistoricalViews, totalArticleViews),
    todayViews: todayPoint?.views ?? 0,
    totalAdImpressions,
    publishedCount: db.articles.filter((a) => a.status === 'published').length,
    draftCount: db.articles.filter((a) => a.status === 'draft').length,
    unreadMessages: db.messages.filter((m) => !m.read).length,
    dailyHistory: db.dailyHistory,
    topArticles: [...db.articles]
      .sort((a, b) => b.views - a.views)
      .slice(0, 8)
      .map((a) => ({
        id: a.id,
        title: a.title,
        slug: a.slug,
        categorySlug: a.categorySlug,
        views: a.views,
        publishedAt: a.publishedAt,
      })),
    categoryBreakdown: db.categories.map((cat) => {
      const catArticles = db.articles.filter((a) => a.categorySlug === cat.slug);
      return {
        slug: cat.slug,
        name: cat.name,
        articleCount: catArticles.length,
        totalViews: catArticles.reduce((sum, a) => sum + a.views, 0),
      };
    }),
  };
}

export function getStaticDashboardPayload() {
  const db = loadStaticState();
  return {
    analytics: buildStaticAnalyticsSummary(db),
    articles: [...db.articles].sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
    ),
    categories: db.categories,
    ads: db.ads,
    settings: db.settings,
    messages: db.messages,
  };
}

export function resetStaticAnalytics(): { ok: boolean; analytics: AdminAnalyticsSummary } {
  const db = loadStaticState();
  for (const article of db.articles) article.views = 0;
  for (const ad of db.ads) ad.impressions = 0;
  db.dailyHistory = buildRecentDays(14);
  saveStaticState(db);
  return { ok: true, analytics: buildStaticAnalyticsSummary(db) };
}

export function saveStaticArticle(article: Partial<Article>, id?: string): Article {
  const db = loadStaticState();
  if (id) {
    const idx = db.articles.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Article not found.');
    const existing = db.articles[idx];
    const nextContent = article.content !== undefined ? article.content.trim() : existing.content;
    const updated: Article = {
      ...existing,
      ...article,
      id: existing.id,
      slug: article.slug ? slugify(article.slug) || existing.slug : existing.slug,
      updatedAt: new Date().toISOString(),
      readTimeMinutes: estimateReadTime(nextContent),
      content: nextContent,
    };
    db.articles[idx] = updated;
    saveStaticState(db);
    return updated;
  }

  const title = (article.title ?? '').trim() || 'Untitled Article';
  const baseSlug = slugify(article.slug?.trim() || title) || `article-${Date.now()}`;
  let uniqueSlug = baseSlug;
  let counter = 2;
  while (db.articles.some((a) => a.slug === uniqueSlug)) {
    uniqueSlug = `${baseSlug}-${counter++}`;
  }
  const content = (article.content ?? '').trim();
  const now = new Date().toISOString();
  const created: Article = {
    id: `art-${Date.now().toString(36)}`,
    title,
    slug: uniqueSlug,
    description: (article.description ?? '').trim(),
    content,
    featuredImage: (article.featuredImage ?? '').trim(),
    imageCaption: (article.imageCaption ?? '').trim(),
    categorySlug: article.categorySlug || db.categories[0]?.slug || 'technology',
    author: (article.author ?? 'Editorial Desk').trim(),
    publishedAt: article.publishedAt || now,
    updatedAt: now,
    readTimeMinutes: estimateReadTime(content),
    status: article.status === 'draft' ? 'draft' : 'published',
    isTrending: Boolean(article.isTrending),
    isFeatured: Boolean(article.isFeatured),
    views: 0,
    seoTitle: (article.seoTitle ?? '').trim() || title,
    seoDescription: (article.seoDescription ?? '').trim() || (article.description ?? '').trim(),
    tags: Array.isArray(article.tags) ? article.tags : [],
  };
  db.articles.unshift(created);
  saveStaticState(db);
  return created;
}

export function deleteStaticArticle(id: string): void {
  const db = loadStaticState();
  db.articles = db.articles.filter((a) => a.id !== id);
  saveStaticState(db);
}

export function createStaticCategory(payload: {
  name: string;
  slug?: string;
  description?: string;
}): Category {
  const db = loadStaticState();
  const name = payload.name.trim();
  const baseSlug = slugify(payload.slug?.trim() || name) || `category-${Date.now()}`;
  let uniqueSlug = baseSlug;
  let counter = 2;
  while (db.categories.some((c) => c.slug === uniqueSlug)) {
    uniqueSlug = `${baseSlug}-${counter++}`;
  }
  const created: Category = {
    id: `cat-${Date.now().toString(36)}`,
    name,
    slug: uniqueSlug,
    description: (payload.description ?? '').trim(),
  };
  db.categories.push(created);
  saveStaticState(db);
  return created;
}

export function updateStaticCategory(
  id: string,
  payload: { name?: string; description?: string },
): Category {
  const db = loadStaticState();
  const cat = db.categories.find((c) => c.id === id);
  if (!cat) throw new Error('Category not found.');
  if (payload.name?.trim()) cat.name = payload.name.trim();
  if (payload.description !== undefined) cat.description = payload.description.trim();
  saveStaticState(db);
  return cat;
}

export function deleteStaticCategory(id: string): void {
  const db = loadStaticState();
  if (db.categories.length <= 1) throw new Error('At least one category must remain.');
  const target = db.categories.find((c) => c.id === id);
  if (!target) return;
  const fallback = db.categories.find((c) => c.id !== id)!;
  db.articles = db.articles.map((a) =>
    a.categorySlug === target.slug ? { ...a, categorySlug: fallback.slug } : a,
  );
  db.categories = db.categories.filter((c) => c.id !== id);
  saveStaticState(db);
}

export function updateStaticAdPlacement(
  id: AdPlacementId,
  payload: Partial<AdPlacement>,
): AdPlacement {
  const db = loadStaticState();
  const ad = db.ads.find((item) => item.id === id);
  if (!ad) throw new Error('Ad placement not found.');
  if (payload.enabled !== undefined) ad.enabled = Boolean(payload.enabled);
  if (payload.rawCode !== undefined) {
    ad.rawCode = payload.rawCode;
    const parsed = parseAdsterraSnippet(payload.rawCode);
    ad.scriptUrl = parsed.scriptUrl || payload.scriptUrl || '';
    ad.atOptionsKey = parsed.atOptionsKey || payload.atOptionsKey || '';
    ad.containerId = parsed.containerId || payload.containerId || '';
    if (parsed.width > 0) ad.width = parsed.width;
    if (parsed.height > 0) ad.height = parsed.height;
  }
  saveStaticState(db);
  return ad;
}

export function updateStaticSettings(payload: Partial<SiteSettings>): SiteSettings {
  const db = loadStaticState();
  db.settings = { ...db.settings, ...payload };
  saveStaticState(db);
  return db.settings;
}

export function markStaticMessageRead(id: string): void {
  const db = loadStaticState();
  const msg = db.messages.find((m) => m.id === id);
  if (msg) msg.read = true;
  saveStaticState(db);
}

export function deleteStaticMessage(id: string): void {
  const db = loadStaticState();
  db.messages = db.messages.filter((m) => m.id !== id);
  saveStaticState(db);
}
