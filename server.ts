import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import {
  claimAdminPasscode,
  getAuthSetupState,
  issueAdminToken,
  requireAdmin,
  verifyAdminPasscode,
} from './server/auth.ts';
import {
  UPLOADS_DIR,
  addContactMessage,
  createArticle,
  createCategory,
  deleteArticle,
  deleteCategory,
  deleteContactMessage,
  getAds,
  getAllArticlesAdmin,
  getAnalyticsSummary,
  getArticleBySlug,
  getCategories,
  getContactMessages,
  getPublicBootstrap,
  getSettings,
  markContactMessageRead,
  recordTrafficEvent,
  resetTrafficAnalytics,
  updateAdPlacement,
  updateArticle,
  updateCategory,
  updateSettings,
} from './server/store.ts';
import type { AdPlacementId } from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD =
  process.env.NODE_ENV === 'production' ||
  (process.env.VITE_DEV_SERVER !== 'true' &&
    fs.existsSync(path.resolve(process.cwd(), 'dist', 'index.html')));

const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

function hasValidImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === 'image/gif') {
    const header = buf.subarray(0, 6).toString('ascii');
    return header === 'GIF87a' || header === 'GIF89a';
  }
  if (mime === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getBaseUrl(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL') {
    return configured.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol;
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host');
  return `${proto}://${host}`;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  // Ensure uploads directory exists and serve uploaded media safely
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

  // Public bootstrap
  app.get('/api/bootstrap', (_req: Request, res: Response) => {
    const data = getPublicBootstrap();
    res.json({
      settings: data.settings,
      categories: data.categories,
      articles: data.articles,
      ads: data.ads.map(({ rawCode: _raw, ...safeAd }) => safeAd),
    });
  });

  // Public traffic & impression tracking
  app.post('/api/track', (req: Request, res: Response) => {
    const body = req.body as { articleSlug?: string; adSlotId?: AdPlacementId };
    recordTrafficEvent({
      articleSlug: typeof body?.articleSlug === 'string' ? body.articleSlug : undefined,
      adSlotId: typeof body?.adSlotId === 'string' ? body.adSlotId : undefined,
    });
    res.json({ ok: true });
  });

  // Public contact form submission
  app.post('/api/contact', (req: Request, res: Response) => {
    const body = req.body as {
      name?: string;
      email?: string;
      subject?: string;
      message?: string;
    };
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    const subject = typeof body?.subject === 'string' ? body.subject.trim() : '';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (name.length < 2 || !email.includes('@') || subject.length < 2 || message.length < 10) {
      res.status(400).json({ error: 'Please complete all fields with a valid email and message.' });
      return;
    }
    const created = addContactMessage({ name, email, subject, message });
    res.status(201).json({ ok: true, id: created.id });
  });

  // Admin auth routes
  app.get('/api/admin/auth-state', (_req: Request, res: Response) => {
    res.json(getAuthSetupState());
  });

  app.post('/api/admin/claim', (req: Request, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = claimAdminPasscode(password);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    const session = issueAdminToken();
    res.status(201).json(session);
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const setupState = getAuthSetupState();
    if (setupState.requiresSetup) {
      res.status(400).json({ error: 'Initial admin password has not been set up yet.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!verifyAdminPasscode(password)) {
      res.status(401).json({ error: 'Invalid admin password.' });
      return;
    }
    const session = issueAdminToken();
    res.json(session);
  });

  app.get('/api/admin/verify', requireAdmin, (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Admin dashboard data
  app.get('/api/admin/dashboard', requireAdmin, (_req: Request, res: Response) => {
    res.json({
      analytics: getAnalyticsSummary(),
      articles: getAllArticlesAdmin(),
      categories: getCategories(),
      ads: getAds(),
      settings: getSettings(),
      messages: getContactMessages(),
    });
  });

  app.post('/api/admin/analytics/reset', requireAdmin, (_req: Request, res: Response) => {
    const analytics = resetTrafficAnalytics();
    res.json({ ok: true, analytics });
  });

  // Admin Articles CRUD
  app.post('/api/admin/articles', requireAdmin, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    if (typeof body?.title !== 'string' || body.title.trim().length < 3) {
      res.status(400).json({ error: 'Article title must be at least 3 characters.' });
      return;
    }
    const created = createArticle(body);
    res.status(201).json(created);
  });

  app.put('/api/admin/articles/:id', requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id);
    const updated = updateArticle(id, req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/articles/:id', requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id);
    const ok = deleteArticle(id);
    if (!ok) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Admin Categories CRUD
  app.post('/api/admin/categories', requireAdmin, (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (name.length < 2) {
      res.status(400).json({ error: 'Category name must be at least 2 characters.' });
      return;
    }
    const created = createCategory({
      name,
      slug: typeof req.body?.slug === 'string' ? req.body.slug : undefined,
      description: typeof req.body?.description === 'string' ? req.body.description : '',
    });
    res.status(201).json(created);
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id);
    const updated = updateCategory(id, req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id);
    const result = deleteCategory(id);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  // Admin Adsterra placements update
  app.put('/api/admin/ads/:id', requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id) as AdPlacementId;
    const updated = updateAdPlacement(id, req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'Ad placement not found.' });
      return;
    }
    res.json(updated);
  });

  // Admin Site Settings update
  app.put('/api/admin/settings', requireAdmin, (req: Request, res: Response) => {
    const updated = updateSettings(req.body ?? {});
    res.json(updated);
  });

  // Admin Contact Messages
  app.put('/api/admin/messages/:id/read', requireAdmin, (req: Request, res: Response) => {
    const ok = markContactMessageRead(String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.delete('/api/admin/messages/:id', requireAdmin, (req: Request, res: Response) => {
    const ok = deleteContactMessage(String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Admin Image Upload (base64 data URI or raw base64 payload with magic-byte validation)
  app.post('/api/admin/upload', requireAdmin, (req: Request, res: Response) => {
    const body = req.body as { mimeType?: string; dataBase64?: string };
    const mimeType = typeof body?.mimeType === 'string' ? body.mimeType.toLowerCase().trim() : '';
    const ext = ALLOWED_IMAGE_MIMES[mimeType];
    if (!ext) {
      res.status(400).json({ error: 'Only JPG, PNG, WebP, and GIF images are supported.' });
      return;
    }
    const rawBase64 = typeof body?.dataBase64 === 'string' ? body.dataBase64 : '';
    const stripped = rawBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    if (!stripped || stripped.length > 7_500_000) {
      res.status(400).json({ error: 'Image size must be 5 MB or smaller.' });
      return;
    }
    const buffer = Buffer.from(stripped, 'base64');
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be 5 MB or smaller.' });
      return;
    }
    if (!hasValidImageMagicBytes(buffer, mimeType)) {
      res.status(400).json({ error: 'Invalid or corrupted image file.' });
      return;
    }

    const filename = `media-${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;
    const resolvedTarget = path.resolve(UPLOADS_DIR, filename);
    if (!resolvedTarget.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(resolvedTarget, buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  // Dynamic XML Sitemap
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    const { categories, articles } = getPublicBootstrap();
    const today = new Date().toISOString().slice(0, 10);

    const staticPaths = [
      { loc: '/', changefreq: 'hourly', priority: '1.0' },
      { loc: '/trending', changefreq: 'hourly', priority: '0.9' },
      { loc: '/about', changefreq: 'monthly', priority: '0.5' },
      { loc: '/contact', changefreq: 'monthly', priority: '0.5' },
      { loc: '/privacy-policy', changefreq: 'yearly', priority: '0.3' },
      { loc: '/terms', changefreq: 'yearly', priority: '0.3' },
      { loc: '/disclaimer', changefreq: 'yearly', priority: '0.3' },
    ];

    const urlsXml: string[] = [];
    for (const item of staticPaths) {
      urlsXml.push(
        `  <url>\n    <loc>${escapeXml(baseUrl + item.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${item.changefreq}</changefreq>\n    <priority>${item.priority}</priority>\n  </url>`,
      );
    }

    for (const cat of categories) {
      urlsXml.push(
        `  <url>\n    <loc>${escapeXml(`${baseUrl}/${cat.slug}`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.8</priority>\n  </url>`,
      );
    }

    for (const art of articles) {
      const lastmod = (art.updatedAt || art.publishedAt).slice(0, 10);
      urlsXml.push(
        `  <url>\n    <loc>${escapeXml(`${baseUrl}/article/${art.slug}`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>\n  </url>`,
      );
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml.join('\n')}\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  });

  // Dynamic robots.txt
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    const content = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
    ].join('\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(content);
  });

  // Dynamic ads.txt
  app.get('/ads.txt', (_req: Request, res: Response) => {
    const settings = getSettings();
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(settings.adsTxtContent || '# VervePress ads.txt\n');
  });

  // Setup Vite or static production build
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req: Request, res: Response) => {
      try {
        const url = req.originalUrl;
        let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
        template = await vite.transformIndexHtml(url, template);
        template = injectDynamicArticleMeta(template, req);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (err) {
        res.status(500).end(err instanceof Error ? err.message : 'Server error');
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexFile)) {
        res.status(404).send('Build not found. Run npm run build.');
        return;
      }
      let html = fs.readFileSync(indexFile, 'utf8');
      html = injectDynamicArticleMeta(html, req);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VervePress server running on http://0.0.0.0:${PORT}`);
  });
}

function injectDynamicArticleMeta(html: string, req: Request): string {
  const bootstrap = getPublicBootstrap();
  const safeBootstrapPayload = {
    settings: bootstrap.settings,
    categories: bootstrap.categories,
    articles: bootstrap.articles,
    ads: bootstrap.ads.map(({ rawCode: _raw, ...safeAd }) => safeAd),
  };
  const serializedBootstrap = JSON.stringify(safeBootstrapPayload).replace(/</g, '\\u003c');
  let result = html.replace(
    '</head>',
    () => `  <script id="__VERVEPRESS_BOOTSTRAP__" type="application/json">${serializedBootstrap}</script>\n  </head>`,
  );

  const pathname = req.path || '/';
  const match = pathname.match(/^\/article\/([^/?#]+)/);
  if (!match) {
    return result;
  }
  const slug = decodeURIComponent(match[1]);
  const article = getArticleBySlug(slug);
  if (!article || article.status !== 'published') {
    return result;
  }
  const title = escapeHtmlAttr(article.seoTitle || article.title);
  const desc = escapeHtmlAttr(article.seoDescription || article.description);
  const baseUrl = getBaseUrl(req);
  const imageUrl = article.featuredImage
    ? article.featuredImage.startsWith('http')
      ? article.featuredImage
      : `${baseUrl}${article.featuredImage}`
    : '';

  result = result.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
  result = result.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${desc}" />`,
  );
  result = result.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${title}" />`,
  );
  result = result.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${desc}" />`,
  );
  result = result.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="article" />`,
  );
  result = result.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${title}" />`,
  );
  result = result.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${desc}" />`,
  );
  if (imageUrl) {
    result = result.replace(
      '</head>',
      `  <meta property="og:image" content="${escapeHtmlAttr(imageUrl)}" />\n    <meta name="twitter:image" content="${escapeHtmlAttr(imageUrl)}" />\n  </head>`,
    );
  }
  return result;
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
