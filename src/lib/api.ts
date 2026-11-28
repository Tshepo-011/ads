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

export interface AdminDashboardPayload {
  analytics: AdminAnalyticsSummary;
  articles: Article[];
  categories: Category[];
  ads: AdPlacement[];
  settings: SiteSettings;
  messages: ContactMessage[];
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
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
  const res = await fetch('/api/bootstrap');
  return parseJsonResponse<PublicBootstrapData>(res);
}

export async function trackEvent(payload: {
  articleSlug?: string;
  adSlotId?: AdPlacementId;
}): Promise<void> {
  await fetch('/api/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; id: string }> {
  const res = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ ok: boolean; id: string }>(res);
}

export async function fetchAdminAuthState(): Promise<{
  requiresSetup: boolean;
  configuredViaEnv: boolean;
}> {
  const res = await fetch('/api/admin/auth-state');
  return parseJsonResponse(res);
}

export async function claimAdminPassword(password: string): Promise<{
  token: string;
  expiresAt: number;
}> {
  const res = await fetch('/api/admin/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return parseJsonResponse(res);
}

export async function loginAdmin(password: string): Promise<{
  token: string;
  expiresAt: number;
}> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return parseJsonResponse(res);
}

export async function fetchAdminDashboard(token: string): Promise<AdminDashboardPayload> {
  const res = await fetch('/api/admin/dashboard', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonResponse(res);
}

export async function resetAnalyticsAdmin(token: string): Promise<{
  ok: boolean;
  analytics: AdminAnalyticsSummary;
}> {
  const res = await fetch('/api/admin/analytics/reset', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonResponse(res);
}

export async function saveArticleAdmin(
  token: string,
  article: Partial<Article>,
  id?: string,
): Promise<Article> {
  const url = id ? `/api/admin/articles/${encodeURIComponent(id)}` : '/api/admin/articles';
  const res = await fetch(url, {
    method: id ? 'PUT' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(article),
  });
  return parseJsonResponse(res);
}

export async function deleteArticleAdmin(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/articles/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJsonResponse(res);
}

export async function createCategoryAdmin(
  token: string,
  payload: { name: string; slug?: string; description?: string },
): Promise<Category> {
  const res = await fetch('/api/admin/categories', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function updateCategoryAdmin(
  token: string,
  id: string,
  payload: { name?: string; description?: string },
): Promise<Category> {
  const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function deleteCategoryAdmin(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJsonResponse(res);
}

export async function updateAdPlacementAdmin(
  token: string,
  id: AdPlacementId,
  payload: Partial<AdPlacement>,
): Promise<AdPlacement> {
  const res = await fetch(`/api/admin/ads/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function updateSettingsAdmin(
  token: string,
  payload: Partial<SiteSettings>,
): Promise<SiteSettings> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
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
  return parseJsonResponse(res);
}

export async function markMessageReadAdmin(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/messages/${encodeURIComponent(id)}/read`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJsonResponse(res);
}

export async function deleteMessageAdmin(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/messages/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJsonResponse(res);
}
