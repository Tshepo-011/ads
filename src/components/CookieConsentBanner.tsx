import { useSite } from '../context/SiteContext';
import { Link } from '../lib/router';

export function CookieConsentBanner() {
  const { settings, consentDismissed, acceptConsent, declineConsent } = useSite();

  if (!settings.cookieConsentEnabled || consentDismissed) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-label="Cookie and Privacy Consent"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-zinc-200 bg-white/98 px-4 py-3 shadow-lg backdrop-blur-sm sm:px-6"
    >
      <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <p className="max-w-3xl text-xs leading-relaxed text-zinc-600">
          {settings.cookieConsentText}{' '}
          <Link
            to="/privacy-policy"
            className="font-medium text-zinc-950 underline decoration-zinc-400 underline-offset-2 hover:text-red-700"
          >
            Read Privacy Policy
          </Link>
          .
        </p>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={declineConsent}
            className="rounded-md border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-red-700"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={acceptConsent}
            className="rounded-md bg-zinc-950 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-red-700"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}
