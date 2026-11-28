import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  INITIAL_ADS,
  INITIAL_ARTICLES,
  INITIAL_CATEGORIES,
  INITIAL_SETTINGS,
} from '../shared/defaultContent.ts';
import type {
  AdPlacement,
  AdPlacementId,
  AdminAnalyticsSummary,
  Article,
  Category,
  ContactMessage,
  DailyTrafficPoint,
  SiteSettings,
} from '../src/types.ts';

interface AdminCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface DatabaseSchema {
  adminCredential: AdminCredential | null;
  settings: SiteSettings;
  categories: Category[];
  articles: Article[];
  ads: AdPlacement[];
  dailyHistory: DailyTrafficPoint[];
  messages: ContactMessage[];
}

function resolveDataDir(): string {
  const candidates = [
    path.resolve(process.cwd(), 'data'),
    path.join(os.tmpdir(), 'vervepress-data'),
  ];
  for (const dir of candidates) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.accessSync(dir, fs.constants.W_OK);
      return dir;
    } catch {
      // Try next writable directory candidate
    }
  }
  return candidates[0];
}

const DATA_DIR = resolveDataDir();
const DB_FILE = path.join(DATA_DIR, 'db.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function ensureDirectories(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
  } catch {
    // Keep serving from in-memory cachedDb if filesystem is read-only
  }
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

function createInitialData(): DatabaseSchema {
  return {
    adminCredential: null,
    settings: { ...INITIAL_SETTINGS },
    categories: INITIAL_CATEGORIES.map((c) => ({ ...c })),
    articles: INITIAL_ARTICLES.map((a) => ({ ...a, tags: [...a.tags] })),
    ads: INITIAL_ADS.map((ad) => ({ ...ad })),
    dailyHistory: buildRecentDays(14),
    messages: [
      {
        id: 'msg-1',
        name: 'Hannah Brooks',
        email: 'hannah@studio-north.example',
        subject: 'Editorial Tip: Clean Photonics Coverage',
        message:
          'Really enjoyed your breakdown of optical wafer interconnects. Would love to share data from our upcoming university benchmark study.',
        createdAt: '2026-11-26T17:20:00.000Z',
        read: false,
      },
    ],
  };
}

let cachedDb: DatabaseSchema | null = null;

function loadDb(): DatabaseSchema {
  if (cachedDb) {
    return cachedDb;
  }
  ensureDirectories();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialData();
    saveDb(initial);
    cachedDb = initial;
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (!Array.isArray(parsed.articles) || parsed.articles.length === 0) {
      parsed.articles = INITIAL_ARTICLES.map((a) => ({ ...a, tags: [...a.tags] }));
    }
    if (!Array.isArray(parsed.categories) || parsed.categories.length === 0) {
      parsed.categories = INITIAL_CATEGORIES.map((c) => ({ ...c }));
    }
    if (!Array.isArray(parsed.ads) || parsed.ads.length === 0) {
      parsed.ads = INITIAL_ADS.map((ad) => ({ ...ad }));
    }
    cachedDb = parsed;
    return parsed;
  } catch {
    const initial = createInitialData();
    saveDb(initial);
    cachedDb = initial;
    return initial;
  }
}

function saveDb(db: DatabaseSchema): void {
  cachedDb = db;
  ensureDirectories();
  try {
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch {
    // Keep cachedDb updated in memory even if disk write fails
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function estimateReadTime(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 210));
}

export function normalizeSafeHttpUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return '';
  }
  const normalized = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function parseAdsterraSnippet(rawCode: string): {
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

  if (!rawCode || typeof rawCode !== 'string') {
    return result;
  }

  const trimmed = rawCode.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('//')) {
    result.scriptUrl = normalizeSafeHttpUrl(trimmed);
    return result;
  }

  const srcMatch = trimmed.match(/<script[^>]+src=["']([^"']+)["']/i);
  if (srcMatch?.[1]) {
    result.scriptUrl = normalizeSafeHttpUrl(srcMatch[1]);
  }

  const keyMatch = trimmed.match(/['"]key['"]\s*:\s*['"]([a-zA-Z0-9_-]{8,64})['"]/);
  if (keyMatch?.[1]) {
    result.atOptionsKey = keyMatch[1];
  }

  const widthMatch = trimmed.match(/['"]width['"]\s*:\s*(\d{2,4})/);
  if (widthMatch?.[1]) {
    result.width = Number.parseInt(widthMatch[1], 10);
  }

  const heightMatch = trimmed.match(/['"]height['"]\s*:\s*(\d{2,4})/);
  if (heightMatch?.[1]) {
    result.height = Number.parseInt(heightMatch[1], 10);
  }

  const divMatch = trimmed.match(/id=["'](container-[a-zA-Z0-9_-]+|[a-zA-Z0-9_-]{6,64})["']/i);
  if (divMatch?.[1]) {
    result.containerId = divMatch[1];
  }

  return result;
}

export function getAdminCredential(): AdminCredential | null {
  return loadDb().adminCredential;
}

export function setAdminCredential(cred: AdminCredential): boolean {
  const db = loadDb();
  if (db.adminCredential) {
    return false;
  }
  db.adminCredential = cred;
  saveDb(db);
  return true;
}

export function getPublicBootstrap() {
  const db = loadDb();
  return {
    settings: db.settings,
    categories: db.categories,
    articles: db.articles
      .filter((a) => a.status === 'published')
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()),
    ads: db.ads,
  };
}

export function getAllArticlesAdmin(): Article[] {
  const db = loadDb();
  return [...db.articles].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );
}

export function getArticleBySlug(slug: string): Article | undefined {
  return loadDb().articles.find((a) => a.slug === slug);
}

export function createArticle(input: Partial<Article>): Article {
  const db = loadDb();
  const title = (input.title ?? '').trim() || 'Untitled Article';
  const baseSlug = slugify(input.slug?.trim() || title) || `article-${Date.now()}`;
  let uniqueSlug = baseSlug;
  let counter = 2;
  while (db.articles.some((a) => a.slug === uniqueSlug)) {
    uniqueSlug = `${baseSlug}-${counter++}`;
  }
  const content = (input.content ?? '').trim();
  const now = new Date().toISOString();
  const article: Article = {
    id: `art-${crypto.randomUUID().slice(0, 8)}`,
    title,
    slug: uniqueSlug,
    description: (input.description ?? '').trim(),
    content,
    featuredImage: (input.featuredImage ?? '').trim(),
    imageCaption: (input.imageCaption ?? '').trim(),
    categorySlug: input.categorySlug || db.categories[0]?.slug || 'technology',
    author: (input.author ?? 'Editorial Desk').trim(),
    publishedAt: input.publishedAt || now,
    updatedAt: now,
    readTimeMinutes: estimateReadTime(content),
    status: input.status === 'draft' ? 'draft' : 'published',
    isTrending: Boolean(input.isTrending),
    isFeatured: Boolean(input.isFeatured),
    views: 0,
    seoTitle: (input.seoTitle ?? '').trim() || title,
    seoDescription: (input.seoDescription ?? '').trim() || (input.description ?? '').trim(),
    tags: Array.isArray(input.tags)
      ? input.tags.map((t) => String(t).trim()).filter(Boolean)
      : [],
  };
  db.articles.unshift(article);
  saveDb(db);
  return article;
}

export function updateArticle(id: string, updates: Partial<Article>): Article | null {
  const db = loadDb();
  const idx = db.articles.findIndex((a) => a.id === id);
  if (idx === -1) {
    return null;
  }
  const existing = db.articles[idx];
  const nextTitle = updates.title !== undefined ? updates.title.trim() : existing.title;
  const requestedSlug = updates.slug !== undefined ? slugify(updates.slug) : existing.slug;
  let finalSlug = requestedSlug || existing.slug;
  if (finalSlug !== existing.slug) {
    let counter = 2;
    const base = finalSlug;
    while (db.articles.some((a) => a.id !== id && a.slug === finalSlug)) {
      finalSlug = `${base}-${counter++}`;
    }
  }
  const nextContent = updates.content !== undefined ? updates.content.trim() : existing.content;
  const updated: Article = {
    ...existing,
    title: nextTitle,
    slug: finalSlug,
    description:
      updates.description !== undefined ? updates.description.trim() : existing.description,
    content: nextContent,
    featuredImage:
      updates.featuredImage !== undefined ? updates.featuredImage.trim() : existing.featuredImage,
    imageCaption:
      updates.imageCaption !== undefined ? updates.imageCaption.trim() : existing.imageCaption,
    categorySlug: updates.categorySlug || existing.categorySlug,
    author: updates.author !== undefined ? updates.author.trim() : existing.author,
    publishedAt: updates.publishedAt || existing.publishedAt,
    updatedAt: new Date().toISOString(),
    readTimeMinutes: estimateReadTime(nextContent),
    status: updates.status === 'draft' ? 'draft' : updates.status === 'published' ? 'published' : existing.status,
    isTrending: updates.isTrending !== undefined ? Boolean(updates.isTrending) : existing.isTrending,
    isFeatured: updates.isFeatured !== undefined ? Boolean(updates.isFeatured) : existing.isFeatured,
    seoTitle: updates.seoTitle !== undefined ? updates.seoTitle.trim() : existing.seoTitle,
    seoDescription:
      updates.seoDescription !== undefined ? updates.seoDescription.trim() : existing.seoDescription,
    tags: Array.isArray(updates.tags)
      ? updates.tags.map((t) => String(t).trim()).filter(Boolean)
      : existing.tags,
  };
  db.articles[idx] = updated;
  saveDb(db);
  return updated;
}

export function deleteArticle(id: string): boolean {
  const db = loadDb();
  const next = db.articles.filter((a) => a.id !== id);
  if (next.length === db.articles.length) {
    return false;
  }
  db.articles = next;
  saveDb(db);
  return true;
}

export function getCategories(): Category[] {
  return loadDb().categories;
}

export function createCategory(input: { name: string; slug?: string; description?: string }): Category {
  const db = loadDb();
  const name = input.name.trim();
  const baseSlug = slugify(input.slug?.trim() || name) || `category-${Date.now()}`;
  let uniqueSlug = baseSlug;
  let counter = 2;
  while (db.categories.some((c) => c.slug === uniqueSlug)) {
    uniqueSlug = `${baseSlug}-${counter++}`;
  }
  const cat: Category = {
    id: `cat-${crypto.randomUUID().slice(0, 8)}`,
    name,
    slug: uniqueSlug,
    description: (input.description ?? '').trim(),
  };
  db.categories.push(cat);
  saveDb(db);
  return cat;
}

export function updateCategory(
  id: string,
  updates: { name?: string; description?: string },
): Category | null {
  const db = loadDb();
  const cat = db.categories.find((c) => c.id === id);
  if (!cat) {
    return null;
  }
  if (updates.name !== undefined && updates.name.trim()) {
    cat.name = updates.name.trim();
  }
  if (updates.description !== undefined) {
    cat.description = updates.description.trim();
  }
  saveDb(db);
  return cat;
}

export function deleteCategory(id: string): { ok: boolean; error?: string } {
  const db = loadDb();
  const target = db.categories.find((c) => c.id === id);
  if (!target) {
    return { ok: false, error: 'Category not found.' };
  }
  if (db.categories.length <= 1) {
    return { ok: false, error: 'At least one category must remain.' };
  }
  const fallback = db.categories.find((c) => c.id !== id)!;
  db.articles = db.articles.map((a) =>
    a.categorySlug === target.slug ? { ...a, categorySlug: fallback.slug } : a,
  );
  db.categories = db.categories.filter((c) => c.id !== id);
  saveDb(db);
  return { ok: true };
}

export function getAds(): AdPlacement[] {
  return loadDb().ads;
}

export function updateAdPlacement(
  id: AdPlacementId,
  updates: Partial<AdPlacement>,
): AdPlacement | null {
  const db = loadDb();
  const ad = db.ads.find((item) => item.id === id);
  if (!ad) {
    return null;
  }
  if (updates.enabled !== undefined) {
    ad.enabled = Boolean(updates.enabled);
  }
  if (updates.rawCode !== undefined) {
    ad.rawCode = updates.rawCode;
    const parsed = parseAdsterraSnippet(updates.rawCode);
    ad.scriptUrl = parsed.scriptUrl || normalizeSafeHttpUrl(updates.scriptUrl ?? '');
    ad.atOptionsKey = parsed.atOptionsKey || (updates.atOptionsKey ?? '').trim();
    ad.containerId = parsed.containerId || (updates.containerId ?? '').trim();
    if (parsed.width > 0) ad.width = parsed.width;
    if (parsed.height > 0) ad.height = parsed.height;
  } else {
    if (updates.scriptUrl !== undefined) {
      ad.scriptUrl = normalizeSafeHttpUrl(updates.scriptUrl);
    }
    if (updates.atOptionsKey !== undefined) {
      ad.atOptionsKey = updates.atOptionsKey.replace(/[^a-zA-Z0-9_-]/g, '');
    }
    if (updates.containerId !== undefined) {
      ad.containerId = updates.containerId.replace(/[^a-zA-Z0-9_-]/g, '');
    }
    if (updates.width !== undefined && Number.isFinite(updates.width)) {
      ad.width = Math.max(0, Math.min(1600, Number(updates.width)));
    }
    if (updates.height !== undefined && Number.isFinite(updates.height)) {
      ad.height = Math.max(0, Math.min(1200, Number(updates.height)));
    }
  }
  saveDb(db);
  return ad;
}

export function getSettings(): SiteSettings {
  return loadDb().settings;
}

export function updateSettings(updates: Partial<SiteSettings>): SiteSettings {
  const db = loadDb();
  db.settings = {
    ...db.settings,
    siteName: updates.siteName !== undefined ? updates.siteName.trim() || db.settings.siteName : db.settings.siteName,
    tagline: updates.tagline !== undefined ? updates.tagline.trim() : db.settings.tagline,
    siteDescription:
      updates.siteDescription !== undefined
        ? updates.siteDescription.trim()
        : db.settings.siteDescription,
    googleAnalyticsId:
      updates.googleAnalyticsId !== undefined
        ? updates.googleAnalyticsId.trim().replace(/[^a-zA-Z0-9-]/g, '')
        : db.settings.googleAnalyticsId,
    contactEmail:
      updates.contactEmail !== undefined ? updates.contactEmail.trim() : db.settings.contactEmail,
    twitterHandle:
      updates.twitterHandle !== undefined ? updates.twitterHandle.trim() : db.settings.twitterHandle,
    facebookUrl:
      updates.facebookUrl !== undefined
        ? normalizeSafeHttpUrl(updates.facebookUrl) || updates.facebookUrl.trim()
        : db.settings.facebookUrl,
    instagramUrl:
      updates.instagramUrl !== undefined
        ? normalizeSafeHttpUrl(updates.instagramUrl) || updates.instagramUrl.trim()
        : db.settings.instagramUrl,
    cookieConsentEnabled:
      updates.cookieConsentEnabled !== undefined
        ? Boolean(updates.cookieConsentEnabled)
        : db.settings.cookieConsentEnabled,
    cookieConsentText:
      updates.cookieConsentText !== undefined
        ? updates.cookieConsentText.trim()
        : db.settings.cookieConsentText,
    adsTxtContent:
      updates.adsTxtContent !== undefined ? updates.adsTxtContent : db.settings.adsTxtContent,
  };
  saveDb(db);
  return db.settings;
}

export function recordTrafficEvent(input: {
  articleSlug?: string;
  adSlotId?: AdPlacementId;
}): void {
  const db = loadDb();
  const today = new Date().toISOString().slice(0, 10);
  let todayPoint = db.dailyHistory.find((p) => p.date === today);
  if (!todayPoint) {
    todayPoint = { date: today, views: 0, adImpressions: 0 };
    db.dailyHistory.push(todayPoint);
    if (db.dailyHistory.length > 30) {
      db.dailyHistory = db.dailyHistory.slice(-30);
    }
  }

  if (input.adSlotId) {
    const ad = db.ads.find((a) => a.id === input.adSlotId);
    if (ad && ad.enabled) {
      ad.impressions += 1;
      todayPoint.adImpressions += 1;
    }
  } else {
    todayPoint.views += 1;
    if (input.articleSlug) {
      const article = db.articles.find((a) => a.slug === input.articleSlug);
      if (article) {
        article.views += 1;
      }
    }
  }
  saveDb(db);
}

export function addContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): ContactMessage {
  const db = loadDb();
  const msg: ContactMessage = {
    id: `msg-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    email: input.email.trim(),
    subject: input.subject.trim(),
    message: input.message.trim(),
    createdAt: new Date().toISOString(),
    read: false,
  };
  db.messages.unshift(msg);
  saveDb(db);
  return msg;
}

export function getContactMessages(): ContactMessage[] {
  return loadDb().messages;
}

export function markContactMessageRead(id: string): boolean {
  const db = loadDb();
  const msg = db.messages.find((m) => m.id === id);
  if (!msg) return false;
  msg.read = true;
  saveDb(db);
  return true;
}

export function deleteContactMessage(id: string): boolean {
  const db = loadDb();
  const next = db.messages.filter((m) => m.id !== id);
  if (next.length === db.messages.length) return false;
  db.messages = next;
  saveDb(db);
  return true;
}

export function getAnalyticsSummary(): AdminAnalyticsSummary {
  const db = loadDb();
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

export function resetTrafficAnalytics(): AdminAnalyticsSummary {
  const db = loadDb();
  for (const article of db.articles) {
    article.views = 0;
  }
  for (const ad of db.ads) {
    ad.impressions = 0;
  }
  db.dailyHistory = buildRecentDays(14);
  saveDb(db);
  return getAnalyticsSummary();
}
