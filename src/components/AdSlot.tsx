import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { trackEvent } from '../lib/api';
import type { AdPlacement, AdPlacementId } from '../types';

declare global {
  interface Window {
    atOptions?: {
      key: string;
      format: string;
      height: number;
      width: number;
      params: Record<string, unknown>;
    };
  }
}

interface AdSlotProps {
  placementId: AdPlacementId;
  className?: string;
}

function getSlotMinHeight(ad: AdPlacement): string {
  if (ad.placementType === 'sidebar') return 'min-h-[250px]';
  if (ad.placementType === 'native') return 'min-h-[112px]';
  if (ad.placementType === 'mobile-sticky') return 'min-h-[50px]';
  return 'min-h-[90px]';
}

export function AdSlot({ placementId, className = '' }: AdSlotProps) {
  const { ads } = useSite();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackedRef = useRef(false);
  const ad = ads.find((item) => item.id === placementId);

  useEffect(() => {
    if (!ad || !ad.enabled || trackedRef.current) return;
    const node = containerRef.current;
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

  useEffect(() => {
    if (!ad || !ad.enabled || !ad.scriptUrl) return;
    const host = containerRef.current;
    if (!host) return;

    // Validate safe HTTP(S) script URL before loading
    let validatedUrl = '';
    try {
      const parsed = new URL(ad.scriptUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        validatedUrl = parsed.toString();
      }
    } catch {
      return;
    }
    if (!validatedUrl) return;

    host.replaceChildren();

    if (ad.containerId) {
      const targetDiv = document.createElement('div');
      targetDiv.id = ad.containerId;
      host.appendChild(targetDiv);
    }

    if (ad.atOptionsKey) {
      window.atOptions = {
        key: ad.atOptionsKey,
        format: 'iframe',
        height: ad.height || 90,
        width: ad.width || 728,
        params: {},
      };
    }

    const script = document.createElement('script');
    script.src = validatedUrl;
    script.async = true;
    script.setAttribute('data-cfasync', 'false');
    host.appendChild(script);

    return () => {
      host.replaceChildren();
    };
  }, [ad]);

  if (!ad || !ad.enabled) {
    return null;
  }

  return (
    <aside
      aria-label={`Advertisement: ${ad.name}`}
      className={`w-full overflow-hidden border border-zinc-200 bg-zinc-50/70 ${className}`}
    >
      <div className="flex items-center justify-between border-b border-zinc-200/70 px-3 py-1 text-[11px] font-medium text-zinc-500">
        <span>Advertisement</span>
        <span className="font-mono text-[10px] tabular-nums text-zinc-400">{ad.dimensions}</span>
      </div>

      <div
        ref={containerRef}
        className={`flex w-full items-center justify-center p-2 ${getSlotMinHeight(ad)}`}
      >
        {!ad.scriptUrl && (
          <div className="flex flex-col items-center justify-center gap-1 py-2 text-center">
            <span className="text-xs font-semibold text-zinc-700">{ad.name}</span>
            <span className="text-[11px] text-zinc-500">
              Adsterra slot ready · Paste your ad script in Admin Studio
            </span>
          </div>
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
      <div className="relative mx-auto flex h-[54px] max-w-md items-center justify-center px-8">
        {ad.scriptUrl ? (
          <AdSlot placementId="mobile-sticky-footer" className="border-0 bg-transparent" />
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
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-red-700"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
