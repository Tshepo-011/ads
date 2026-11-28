import { useEffect } from 'react';
import { useSite } from '../context/SiteContext';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function GlobalScripts() {
  const { settings, ads, consentAccepted, consentDeclined } = useSite();

  // Google Analytics (GA4) loader when configured and consented
  useEffect(() => {
    const gaId = settings.googleAnalyticsId?.trim();
    if (!gaId || (!consentAccepted && settings.cookieConsentEnabled)) {
      return;
    }
    if (!/^[A-Z0-9-]+$/i.test(gaId)) {
      return;
    }

    const scriptId = 'vervepress-ga4-script';
    if (document.getElementById(scriptId)) {
      return;
    }

    const script = document.createElement('script');
    script.id = scriptId;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', gaId);
  }, [settings.googleAnalyticsId, settings.cookieConsentEnabled, consentAccepted]);

  // Global Adsterra Popunder & Social Bar script loader
  useEffect(() => {
    if (consentDeclined && settings.cookieConsentEnabled) {
      return;
    }

    const globalIds = ['popunder-script', 'social-bar-script'] as const;
    const headTagIds: Record<(typeof globalIds)[number], string> = {
      'popunder-script': 'adsterra-head-popunder',
      'social-bar-script': 'adsterra-head-social-bar',
    };
    const mountedScripts: HTMLScriptElement[] = [];

    for (const id of globalIds) {
      const placement = ads.find((a) => a.id === id);
      const headEl = document.getElementById(headTagIds[id]);
      if (!placement || !placement.enabled || !placement.scriptUrl) {
        if (headEl) headEl.remove();
        continue;
      }
      let safeUrl = '';
      try {
        const parsed = new URL(placement.scriptUrl);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          safeUrl = parsed.toString();
        }
      } catch {
        continue;
      }
      if (!safeUrl) continue;

      const domId = `adsterra-global-${id}`;
      const existingBySrc = Array.from(document.querySelectorAll('script[src]')).find(
        (el) => el.getAttribute('src') === safeUrl,
      );
      if (document.getElementById(domId) || existingBySrc) continue;

      const script = document.createElement('script');
      script.id = domId;
      script.async = true;
      script.setAttribute('data-cfasync', 'false');
      script.src = safeUrl;
      document.head.appendChild(script);
      mountedScripts.push(script);
    }

    return () => {
      for (const s of mountedScripts) {
        s.remove();
      }
    };
  }, [ads, consentAccepted, consentDeclined, settings.cookieConsentEnabled]);

  return null;
}
