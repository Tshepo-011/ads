import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { trackEvent } from '../lib/api';
import type { AdPlacement, AdPlacementId } from '../types';

interface AdSlotProps {
  placementId: AdPlacementId;
  className?: string;
}

function sanitizeHttpUrl(raw: string): string {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // invalid URL
  }
  return '';
}

function buildAtOptionsSrcDoc(ad: AdPlacement, safeUrl: string): string {
  const safeKey = ad.atOptionsKey.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeWidth = Math.max(100, Math.min(1200, Number(ad.width) || 300));
  const safeHeight = Math.max(40, Math.min(1000, Number(ad.height) || 250));
  const escapedUrl = safeUrl
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return `<!doctype html>
<html>
  <head><base target="_top" /></head>
  <body style="margin:0;padding:0;overflow:hidden;display:flex;justify-content:center;align-items:center;background:transparent;">
    <script>
      var atOptions = {
        'key': '${safeKey}',
        'format': 'iframe',
        'height': ${safeHeight},
        'width': ${safeWidth},
        'params': {}
      };
    </script>
    <script data-cfasync="false" src="${escapedUrl}"></script>
  </body>
</html>`;
}

function getSlotMinHeight(ad: AdPlacement): string {
  if (ad.height >= 600) return 'min-h-[600px]';
  if (ad.height >= 300) return 'min-h-[300px]';
  if (ad.placementType === 'sidebar' || ad.height >= 250) return 'min-h-[250px]';
  if (ad.placementType === 'native') return 'min-h-[112px]';
  if (ad.placementType === 'mobile-sticky' || ad.height <= 60) return 'min-h-[54px]';
  return 'min-h-[90px]';
}

function BannerFrame({ ad }: { ad: AdPlacement }) {
  const safeUrl = useMemo(() => sanitizeHttpUrl(ad.scriptUrl), [ad.scriptUrl]);
  const srcDoc = useMemo(
    () => (safeUrl && ad.atOptionsKey ? buildAtOptionsSrcDoc(ad, safeUrl) : ''),
    [ad, safeUrl],
  );

  if (!srcDoc) return null;

  return (
    <iframe
      title={ad.name}
      srcDoc={srcDoc}
      width={ad.width || 300}
      height={ad.height || 250}
      scrolling="no"
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-top-navigation-by-user-activation"
      className="max-w-full border-0 bg-transparent"
      style={{
        width: `${ad.width || 300}px`,
        height: `${ad.height || 250}px`,
      }}
    />
  );
}

function NativeBannerMount({ ad }: { ad: AdPlacement }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const safeUrl = useMemo(() => sanitizeHttpUrl(ad.scriptUrl), [ad.scriptUrl]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !safeUrl) return;

    host.replaceChildren();

    if (ad.containerId) {
      const targetDiv = document.createElement('div');
      targetDiv.id = ad.containerId.replace(/[^a-zA-Z0-9_-]/g, '');
      host.appendChild(targetDiv);
    }

    const script = document.createElement('script');
    script.src = safeUrl;
    script.async = true;
    script.setAttribute('fetchpriority', 'high');
    script.setAttribute('data-cfasync', 'false');
    host.appendChild(script);

    return () => {
      host.replaceChildren();
    };
  }, [ad.containerId, safeUrl]);

  return <div ref={hostRef} className="w-full" />;
}

export function AdSlot({ placementId, className = '' }: AdSlotProps) {
  const { ads } = useSite();
  const wrapperRef = useRef<HTMLElement | null>(null);
  const trackedRef = useRef(false);
  const ad = ads.find((item) => item.id === placementId);
  const mobileFallbackAd = ads.find((item) => item.id === 'mobile-sticky-footer');

  useEffect(() => {
    if (!ad || !ad.enabled || trackedRef.current) return;
    const node = wrapperRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !trackedRef.current) {
          trackedRef.current = true;
          void trackEvent({ adSlotId: ad.id });
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [ad]);

  if (!ad || !ad.enabled) {
    return null;
  }

  const hasWideBanner = ad.atOptionsKey && ad.width >= 468;
  const hasMobileFallback =
    hasWideBanner && mobileFallbackAd && mobileFallbackAd.enabled && mobileFallbackAd.atOptionsKey;

  return (
    <aside
      ref={wrapperRef}
      aria-label={`Advertisement: ${ad.name}`}
      className={`w-full overflow-hidden border border-zinc-200 bg-zinc-50/70 ${className}`}
    >
      <div className="flex items-center justify-between border-b border-zinc-200/70 px-3 py-1 text-[11px] font-medium text-zinc-500">
        <span>Advertisement</span>
        <span className="font-mono text-[10px] tabular-nums text-zinc-400">{ad.dimensions}</span>
      </div>

      <div className={`flex w-full items-center justify-center p-2 ${getSlotMinHeight(ad)}`}>
        {!ad.scriptUrl ? (
          <div className="flex flex-col items-center justify-center gap-1 py-2 text-center">
            <span className="text-xs font-semibold text-zinc-700">{ad.name}</span>
            <span className="text-[11px] text-zinc-500">
              Adsterra slot ready · Paste your ad script in Admin Studio
            </span>
          </div>
        ) : ad.atOptionsKey ? (
          hasWideBanner ? (
            <>
              <div className="hidden md:flex items-center justify-center">
                <BannerFrame ad={ad} />
              </div>
              <div className="flex md:hidden items-center justify-center">
                {hasMobileFallback ? (
                  <BannerFrame ad={mobileFallbackAd} />
                ) : (
                  <BannerFrame ad={ad} />
                )}
              </div>
            </>
          ) : (
            <BannerFrame ad={ad} />
          )
        ) : (
          <NativeBannerMount ad={ad} />
        )}
      </div>
    </aside>
  );
}

export function MobileStickyAd() {
  const { ads } = useSite();
  const [dismissed, setDismissed] = useState(false);
  const ad = ads.find((item) => item.id === 'mobile-sticky-footer');

  if (!ad || !ad.enabled || dismissed) {
    return null;
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 backdrop-blur-sm md:hidden">
      <div className="relative mx-auto flex h-[56px] max-w-md items-center justify-center px-8">
        {ad.scriptUrl && ad.atOptionsKey ? (
          <BannerFrame ad={ad} />
        ) : (
          <div className="flex items-center gap-2 text-xs text-zinc-600">
            <span className="font-medium text-zinc-800">Sponsored</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11px] text-zinc-500">320×50 Mobile Banner</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Close mobile advertisement"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-red-700"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
