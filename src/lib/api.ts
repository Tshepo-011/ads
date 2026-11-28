import type {
  AdPlacement,
  AdPlacementId,
  AdminAnalyticsSummary,
  Article,
  Category,
  ContactMessage,
  PublicBootstrapData,
  SiteSettings,
} from '../types';
import {
  claimStaticAdminPassword,
  createStaticCategory,
  deleteStaticArticle,
  deleteStaticCategory,
  deleteStaticMessage,
  getStaticAuthState,
  getStaticDashboardPayload,
  getStaticPublicBootstrap,
  isStaticSessionToken,
  loginStaticAdmin,
  markStaticMessageRead,
  resetStaticAnalytics,
  saveStaticArticle,
  submitStaticContactMessage,
  trackStaticEvent,
  updateStaticAdPlacement,
  updateStaticCategory,
  updateStaticSettings,
} from './staticStore';

export interface AdminDashboardPayload {
  analytics: AdminAnalyticsSummary;
  articles: Article[];
  categories: Category[];
  ads: AdPlacement[];
  settings: SiteSettings;
  messages: ContactMessage[];
}

class ApiNotFoundError extends Error {
  constructor() {
    super('API route not found (404)');
  }
}

function isApiMissingResponse(res: Response): boolean {
  if (res.status === 404 || res.status === 405 || res.status === 501) {
    return true;
  }
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('application/json')) {
    return true;
  }
  return false;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  if (isApiMissingResponse(res)) {
    throw new ApiNotFoundError();
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof (data as { error?: string })?.error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchPublicBootstrap(): Promise<PublicBootstrapData> {
  try {
    const res = await fetch('/api/bootstrap');
    return await parseJsonResponse<PublicBootstrapData>(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      return getStaticPublicBootstrap();
    }
    throw err;
  }
}

export async function trackEvent(payload: {
  articleSlug?: string;
  adSlotId?: AdPlacementId;
}): Promise<void> {
  try {
    const res = await fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (isApiMissingResponse(res)) {
      trackStaticEvent(payload);
    }
  } catch {
    trackStaticEvent(payload);
  }
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; id: string }> {
  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await parseJsonResponse<{ ok: boolean; id: string }>(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      return submitStaticContactMessage(payload);
    }
    throw err;
  }
}

export async function fetchAdminAuthState(): Promise<{
  requiresSetup: boolean;
  configuredViaEnv: boolean;
}> {
  try {
    const res = await fetch('/api/admin/auth-state');
    return await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError || err instanceof TypeError) {
      return getStaticAuthState();
    }
    throw err;
  }
}

export async function claimAdminPassword(password: string): Promise<{
  token: string;
  expiresAt: number;
}> {
  try {
    const res = await fetch('/api/admin/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    return await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      return claimStaticAdminPassword(password);
    }
    throw err;
  }
}

export async function loginAdmin(password: string): Promise<{
  token: string;
  expiresAt: number;
}> {
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    return await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      return loginStaticAdmin(password);
    }
    throw err;
  }
}

export async function fetchAdminDashboard(token: string): Promise<AdminDashboardPayload> {
  if (isStaticSessionToken(token)) {
    return getStaticDashboardPayload();
  }
  try {
    const res = await fetch('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${token}` },
    });
    return await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      return getStaticDashboardPayload();
    }
    throw err;
  }
}

export async function resetAnalyticsAdmin(token: string): Promise<{
  ok: boolean;
  analytics: AdminAnalyticsSummary;
}> {
  if (isStaticSessionToken(token)) {
    return resetStaticAnalytics();
  }
  try {
    const res = await fetch('/api/admin/analytics/reset', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      return resetStaticAnalytics();
    }
    throw err;
  }
}

export async function saveArticleAdmin(
  token: string,
  article: Partial<Article>,
  id?: string,
): Promise<Article> {
  if (isStaticSessionToken(token)) {
    return saveStaticArticle(article, id);
  }
  try {
    const url = id ? `/api/admin/articles/${encodeURIComponent(id)}` : '/api/admin/articles';
    const res = await fetch(url, {
      method: id ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(article),
    });
    return await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      return saveStaticArticle(article, id);
    }
    throw err;
  }
}

export async function deleteArticleAdmin(token: string, id: string): Promise<void> {
  if (isStaticSessionToken(token)) {
    deleteStaticArticle(id);
    return;
  }
  try {
    const res = await fetch(`/api/admin/articles/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      deleteStaticArticle(id);
      return;
    }
    throw err;
  }
}

export async function createCategoryAdmin(
  token: string,
  payload: { name: string; slug?: string; description?: string },
): Promise<Category> {
  if (isStaticSessionToken(token)) {
    return createStaticCategory(payload);
  }
  try {
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      return createStaticCategory(payload);
    }
    throw err;
  }
}

export async function updateCategoryAdmin(
  token: string,
  id: string,
  payload: { name?: string; description?: string },
): Promise<Category> {
  if (isStaticSessionToken(token)) {
    return updateStaticCategory(id, payload);
  }
  try {
    const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      return updateStaticCategory(id, payload);
    }
    throw err;
  }
}

export async function deleteCategoryAdmin(token: string, id: string): Promise<void> {
  if (isStaticSessionToken(token)) {
    deleteStaticCategory(id);
    return;
  }
  try {
    const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      deleteStaticCategory(id);
      return;
    }
    throw err;
  }
}

export async function updateAdPlacementAdmin(
  token: string,
  id: AdPlacementId,
  payload: Partial<AdPlacement>,
): Promise<AdPlacement> {
  if (isStaticSessionToken(token)) {
    return updateStaticAdPlacement(id, payload);
  }
  try {
    const res = await fetch(`/api/admin/ads/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      return updateStaticAdPlacement(id, payload);
    }
    throw err;
  }
}

export async function updateSettingsAdmin(
  token: string,
  payload: Partial<SiteSettings>,
): Promise<SiteSettings> {
  if (isStaticSessionToken(token)) {
    return updateStaticSettings(payload);
  }
  try {
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      return updateStaticSettings(payload);
    }
    throw err;
  }
}

export async function uploadImageAdmin(
  token: string,
  file: File,
): Promise<{ url: string }> {
  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
  if (isStaticSessionToken(token)) {
    return { url: dataBase64 };
  }
  try {
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        mimeType: file.type,
        dataBase64,
      }),
    });
    return await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      return { url: dataBase64 };
    }
    throw err;
  }
}

export async function markMessageReadAdmin(token: string, id: string): Promise<void> {
  if (isStaticSessionToken(token)) {
    markStaticMessageRead(id);
    return;
  }
  try {
    const res = await fetch(`/api/admin/messages/${encodeURIComponent(id)}/read`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
    });
    await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      markStaticMessageRead(id);
      return;
    }
    throw err;
  }
}

export async function deleteMessageAdmin(token: string, id: string): Promise<void> {
  if (isStaticSessionToken(token)) {
    deleteStaticMessage(id);
    return;
  }
  try {
    const res = await fetch(`/api/admin/messages/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await parseJsonResponse(res);
  } catch (err) {
    if (err instanceof ApiNotFoundError) {
      deleteStaticMessage(id);
      return;
    }
    throw err;
  }
}
