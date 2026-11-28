import React, { useEffect, useState } from 'react';
import { ImagePlus, Upload, X } from 'lucide-react';
import { saveArticleAdmin, uploadImageAdmin } from '../../lib/api';
import type { Article, Category } from '../../types';

interface ArticleEditorModalProps {
  token: string;
  article: Article | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const PRESET_IMAGES = [
  { label: 'Technology Lab', url: '/src/assets/images/hero_tech_quantum_1795865095341.jpg' },
  { label: 'Cinema Production', url: '/src/assets/images/article_entertainment_cinema_1795865095869.jpg' },
  { label: 'Stadium Track', url: '/src/assets/images/article_sports_stadium_1795865096508.jpg' },
  { label: 'Minimalist Home', url: '/src/assets/images/article_lifestyle_architecture_1795865096239.jpg' },
  { label: 'Deep-Sea Ocean', url: '/src/assets/images/article_facts_deepsea_1795865097182.jpg' },
  { label: 'Metropolis Transit', url: '/src/assets/images/article_trending_city_1795865098369.jpg' },
];

export function ArticleEditorModal({
  token,
  article,
  categories,
  onClose,
  onSaved,
}: ArticleEditorModalProps) {
  const [title, setTitle] = useState(article?.title ?? '');
  const [slug, setSlug] = useState(article?.slug ?? '');
  const [description, setDescription] = useState(article?.description ?? '');
  const [content, setContent] = useState(article?.content ?? '');
  const [featuredImage, setFeaturedImage] = useState(article?.featuredImage ?? '');
  const [imageCaption, setImageCaption] = useState(article?.imageCaption ?? '');
  const [categorySlug, setCategorySlug] = useState(
    article?.categorySlug ?? categories[0]?.slug ?? 'technology',
  );
  const [author, setAuthor] = useState(article?.author ?? 'Editorial Desk');
  const [status, setStatus] = useState<'published' | 'draft'>(article?.status ?? 'published');
  const [isTrending, setIsTrending] = useState(article?.isTrending ?? false);
  const [isFeatured, setIsFeatured] = useState(article?.isFeatured ?? false);
  const [seoTitle, setSeoTitle] = useState(article?.seoTitle ?? '');
  const [seoDescription, setSeoDescription] = useState(article?.seoDescription ?? '');
  const [tagsText, setTagsText] = useState((article?.tags ?? []).join(', '));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const { url } = await uploadImageAdmin(token, file);
      setFeaturedImage(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await saveArticleAdmin(
        token,
        {
          title,
          slug: slug.trim() || undefined,
          description,
          content,
          featuredImage,
          imageCaption,
          categorySlug,
          author,
          status,
          isTrending,
          isFeatured,
          seoTitle: seoTitle.trim() || title,
          seoDescription: seoDescription.trim() || description,
          tags: tagsText
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        },
        article?.id,
      );
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save article.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={article ? 'Edit Article' : 'Publish New Article'}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-zinc-950/60 p-4 backdrop-blur-xs sm:p-6"
    >
      <div className="my-4 w-full max-w-4xl border border-zinc-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <h2 className="font-editorial text-xl font-semibold text-zinc-950">
            {article ? 'Edit Article' : 'Publish New Article'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          {error && (
            <div role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label htmlFor="art-title" className="block text-xs font-semibold text-zinc-700">
                Article Headline
              </label>
              <input
                id="art-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Compelling, clear editorial headline..."
                className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="art-slug" className="block text-xs font-semibold text-zinc-700">
                SEO URL Slug (auto-generated if blank)
              </label>
              <input
                id="art-slug"
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="photonic-silicon-breakthrough"
                className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-xs text-zinc-950 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="art-cat" className="block text-xs font-semibold text-zinc-700">
                Category
              </label>
              <select
                id="art-cat"
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="art-author" className="block text-xs font-semibold text-zinc-700">
                Author Name
              </label>
              <input
                id="art-author"
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="art-status" className="block text-xs font-semibold text-zinc-700">
                Publication Status
              </label>
              <select
                id="art-status"
                value={status}
                onChange={(e) => setStatus(e.target.value === 'draft' ? 'draft' : 'published')}
                className="mt-1.5 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none"
              >
                <option value="published">Published (Live)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap items-center gap-6 border-y border-zinc-200 py-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-800">
              <input
                type="checkbox"
                checked={isTrending}
                onChange={(e) => setIsTrending(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 accent-red-700"
              />
              Include in Trending Articles
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-800">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 accent-red-700"
              />
              Pin as Homepage Lead / Featured
            </label>
          </div>

          {/* Featured Image Upload & Selection */}
          <div className="space-y-3 border border-zinc-200 bg-zinc-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-zinc-800">Featured Image</span>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-zinc-950 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-700">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Upload Image'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="space-y-2 sm:col-span-8">
                <input
                  type="text"
                  value={featuredImage}
                  onChange={(e) => setFeaturedImage(e.target.value)}
                  placeholder="/uploads/... or leave empty for typographic cover"
                  aria-label="Featured image URL"
                  className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                <input
                  type="text"
                  value={imageCaption}
                  onChange={(e) => setImageCaption(e.target.value)}
                  placeholder="Optional figure caption (e.g., Fig. 1 — ...)"
                  aria-label="Image caption"
                  className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-zinc-500">Quick library:</span>
                  {PRESET_IMAGES.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setFeaturedImage(preset.url)}
                      className="rounded border border-zinc-300 bg-white px-2 py-0.5 text-[11px] text-zinc-700 hover:border-zinc-900"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex h-28 items-center justify-center overflow-hidden border border-zinc-200 bg-white sm:col-span-4">
                {featuredImage ? (
                  <img
                    src={featuredImage}
                    alt="Preview"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-zinc-400">
                    <ImagePlus className="h-5 w-5" />
                    <span className="text-[11px]">Typographic cover</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="art-desc" className="block text-xs font-semibold text-zinc-700">
              Summary / Excerpt
            </label>
            <textarea
              id="art-desc"
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise 1–2 sentence article deck..."
              className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="art-content" className="block text-xs font-semibold text-zinc-700">
                Article Body
              </label>
              <span className="text-[11px] text-zinc-500">
                Use blank lines between paragraphs · ## Heading · &gt; Pull Quote · - Bullet item
              </span>
            </div>
            <textarea
              id="art-content"
              rows={10}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your article paragraphs here. Adsterra in-article ads automatically appear after the second paragraph..."
              className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 font-sans text-sm leading-relaxed text-zinc-950 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-zinc-200 pt-4 md:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="art-seo-title" className="text-xs font-semibold text-zinc-700">
                  SEO Meta Title
                </label>
                <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                  {(seoTitle || title).length}/60
                </span>
              </div>
              <input
                id="art-seo-title"
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="Defaults to article headline"
                className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-xs text-zinc-950 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="art-tags" className="block text-xs font-semibold text-zinc-700">
                Tags (comma-separated)
              </label>
              <input
                id="art-tags"
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Technology, Innovation, 2026"
                className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-xs text-zinc-950 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <div className="flex items-center justify-between">
                <label htmlFor="art-seo-desc" className="text-xs font-semibold text-zinc-700">
                  SEO Meta Description
                </label>
                <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                  {(seoDescription || description).length}/160
                </span>
              </div>
              <textarea
                id="art-seo-desc"
                rows={2}
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Recommended 120–160 characters for Google Search snippets..."
                className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-xs text-zinc-950 focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-zinc-950 px-5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : article ? 'Update Article' : 'Publish Article'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
