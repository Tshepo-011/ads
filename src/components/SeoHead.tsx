import { useEffect } from 'react';
import { useSite } from '../context/SiteContext';

interface SeoHeadProps {
  title: string;
  description: string;
  type?: 'website' | 'article';
  image?: string;
  canonicalPath?: string;
  jsonLd?: Record<string, unknown>;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function SeoHead({
  title,
  description,
  type = 'website',
  image,
  canonicalPath,
  jsonLd,
}: SeoHeadProps) {
  const { settings } = useSite();

  useEffect(() => {
    document.title = title;
    const origin = window.location.origin;
    const fullUrl = canonicalPath
      ? `${origin}${canonicalPath}`
      : `${origin}${window.location.pathname}`;

    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:site_name', settings.siteName);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', fullUrl);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);

    if (image) {
      const absImage = image.startsWith('http') ? image : `${origin}${image}`;
      upsertMeta('property', 'og:image', absImage);
      upsertMeta('name', 'twitter:image', absImage);
    }

    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', fullUrl);

    const ldId = 'dynamic-schema-jsonld';
    let scriptEl = document.getElementById(ldId) as HTMLScriptElement | null;
    if (jsonLd) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = ldId;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = JSON.stringify(jsonLd);
    } else if (scriptEl) {
      scriptEl.remove();
    }
  }, [title, description, type, image, canonicalPath, jsonLd, settings.siteName]);

  return null;
}
