import React, { useState } from 'react';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useSite } from '../context/SiteContext';
import { submitContactMessage } from '../lib/api';
import { Link } from '../lib/router';

export function AboutPage() {
  const { settings } = useSite();

  return (
    <main className="mx-auto max-w-[820px] px-4 py-12 sm:px-6">
      <SeoHead
        title={`About Us — ${settings.siteName}`}
        description={`Learn about ${settings.siteName}'s editorial mission, newsroom standards, and independent publishing model.`}
        canonicalPath="/about"
      />
      <p className="text-xs font-semibold text-red-700">About the Publication</p>
      <h1 className="mt-2 font-editorial text-3xl font-bold text-zinc-950 sm:text-4xl">
        Curious Journalism for Modern Readers
      </h1>
      <div className="mt-8 space-y-5 text-base leading-relaxed text-zinc-700">
        <p>
          <strong>{settings.siteName}</strong> is an independent digital publication dedicated to
          clear, engaging reporting across technology, entertainment, sports, lifestyle, and
          surprising scientific facts. Our editorial desk blends fast-moving cultural stories with
          verified research so readers leave every article sharper than they arrived.
        </p>
        <h2 className="pt-4 font-editorial text-2xl font-semibold text-zinc-950">
          Editorial Standards &amp; Independence
        </h2>
        <p>
          Every feature published on {settings.siteName} goes through human editorial review for
          factual accuracy, clarity, and source attribution. To keep our journalism open and free
          for readers worldwide without paywalls, {settings.siteName} is supported by advertising
          partnerships including Monetag and Adsterra.
        </p>
        <h2 className="pt-4 font-editorial text-2xl font-semibold text-zinc-950">
          Get in Touch
        </h2>
        <p>
          Have a story tip, press inquiry, or partnership question? Visit our{' '}
          <Link to="/contact" className="font-semibold text-red-700 underline underline-offset-4">
            Contact Us page
          </Link>{' '}
          or write directly to{' '}
          <a
            href={`mailto:${settings.contactEmail}`}
            className="font-medium text-zinc-950 underline underline-offset-4"
          >
            {settings.contactEmail}
          </a>
          .
        </p>
      </div>
    </main>
  );
}

export function ContactPage() {
  const { settings } = useSite();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-[960px] px-4 py-12 sm:px-6">
      <SeoHead
        title={`Contact Us — ${settings.siteName}`}
        description={`Reach the ${settings.siteName} editorial team for story tips, corrections, and advertising inquiries.`}
        canonicalPath="/contact"
      />

      <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="text-xs font-semibold text-red-700">Contact Us</p>
          <h1 className="mt-2 font-editorial text-3xl font-bold text-zinc-950">
            Write to Our Editorial Desk
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-zinc-600">
            Send us breaking tips, reader feedback, correction requests, or sponsorship inquiries.
            Messages go straight to our editorial dashboard.
          </p>

          <div className="mt-6 space-y-3 border-t border-zinc-200 pt-6 text-sm text-zinc-700">
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-red-700" />
              <a href={`mailto:${settings.contactEmail}`} className="hover:underline">
                {settings.contactEmail}
              </a>
            </div>
            <p className="text-xs text-zinc-500">
              Typical editorial response time: 1–2 business days.
            </p>
          </div>
        </div>

        <div className="border border-zinc-200 bg-white p-6 md:col-span-7">
          {sent ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
              <h2 className="mt-3 font-editorial text-xl font-semibold text-zinc-950">
                Message Received
              </h2>
              <p className="mt-2 text-sm text-zinc-600">
                Thank you for contacting {settings.siteName}. Our team has logged your note.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-5 rounded-md bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-red-700"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
                >
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-medium text-zinc-700">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium text-zinc-700">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-xs font-medium text-zinc-700">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-medium text-zinc-700">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-md bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

export function PrivacyPolicyPage() {
  const { settings } = useSite();

  return (
    <main className="mx-auto max-w-[820px] px-4 py-12 sm:px-6">
      <SeoHead
        title={`Privacy Policy — ${settings.siteName}`}
        description={`Privacy policy, cookie usage, analytics, and advertising disclosures (Monetag & Adsterra) for ${settings.siteName}.`}
        canonicalPath="/privacy-policy"
      />
      <p className="text-xs font-semibold text-red-700">Legal &amp; Privacy</p>
      <h1 className="mt-2 font-editorial text-3xl font-bold text-zinc-950 sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-2 text-xs text-zinc-500">Effective Date: November 2026</p>

      <div className="mt-8 space-y-5 text-sm leading-relaxed text-zinc-700">
        <p>
          At <strong>{settings.siteName}</strong>, accessible from our web domain, protecting visitor
          privacy is a core priority. This document outlines the types of information collected and
          how it is used.
        </p>

        <h2 className="pt-3 font-editorial text-xl font-semibold text-zinc-950">
          1. Log Files &amp; Analytics
        </h2>
        <p>
          Like standard digital publications, {settings.siteName} records aggregated page-view
          metrics and technical diagnostics (such as browser type, referring page, and timestamps)
          to understand readership trends. When enabled, Google Analytics assists us in measuring
          anonymous traffic performance.
        </p>

        <h2 className="pt-3 font-editorial text-xl font-semibold text-zinc-950">
          2. Cookies &amp; Third-Party Advertising Partners
        </h2>
        <p>
          {settings.siteName} partners with third-party advertising networks, including{' '}
          <strong>Monetag</strong> and <strong>Adsterra</strong>, to display advertisements across
          articles and feeds. Third-party ad servers may use cookies, JavaScript, or web beacons
          within their respective advertisements to measure campaign effectiveness and personalize ad
          relevance. {settings.siteName} has no direct access to or control over cookies placed by
          third-party advertisers.
        </p>

        <h2 className="pt-3 font-editorial text-xl font-semibold text-zinc-950">
          3. Managing Consent &amp; Contact Information
        </h2>
        <p>
          You can choose to accept or limit non-essential cookies via our consent banner or disable
          cookies individually in your browser settings. If you submit a message through our Contact
          Us page, your name and email address are stored strictly to respond to your inquiry.
        </p>
        <p>
          For privacy questions or data deletion requests, please email{' '}
          <a href={`mailto:${settings.contactEmail}`} className="underline">
            {settings.contactEmail}
          </a>
          .
        </p>
      </div>
    </main>
  );
}

export function TermsPage() {
  const { settings } = useSite();

  return (
    <main className="mx-auto max-w-[820px] px-4 py-12 sm:px-6">
      <SeoHead
        title={`Terms and Conditions — ${settings.siteName}`}
        description={`Terms and conditions governing use of ${settings.siteName}.`}
        canonicalPath="/terms"
      />
      <p className="text-xs font-semibold text-red-700">Legal</p>
      <h1 className="mt-2 font-editorial text-3xl font-bold text-zinc-950 sm:text-4xl">
        Terms and Conditions
      </h1>
      <p className="mt-2 text-xs text-zinc-500">Last Updated: November 2026</p>

      <div className="mt-8 space-y-5 text-sm leading-relaxed text-zinc-700">
        <p>
          By accessing and browsing <strong>{settings.siteName}</strong>, you agree to comply with
          these Terms and Conditions and all applicable laws.
        </p>

        <h2 className="pt-3 font-editorial text-xl font-semibold text-zinc-950">
          1. Intellectual Property
        </h2>
        <p>
          All original editorial articles, photography, graphics, and layout code published on{' '}
          {settings.siteName} are owned by {settings.siteName} or licensed to us. You may share
          links and brief excerpts with proper attribution, but automated scraping or republication
          of full articles without written consent is prohibited.
        </p>

        <h2 className="pt-3 font-editorial text-xl font-semibold text-zinc-950">
          2. Acceptable Use
        </h2>
        <p>
          Visitors agree not to interfere with site security, probe administrative endpoints without
          authorization, or artificially inflate ad impressions or traffic metrics.
        </p>

        <h2 className="pt-3 font-editorial text-xl font-semibold text-zinc-950">
          3. Third-Party Links &amp; Advertisements
        </h2>
        <p>
          Our pages contain advertisements served by third-party networks such as Monetag and
          Adsterra, as well as links to external resources. We do not control and are not
          responsible for the content or practices of external websites.
        </p>
      </div>
    </main>
  );
}

export function DisclaimerPage() {
  const { settings } = useSite();

  return (
    <main className="mx-auto max-w-[820px] px-4 py-12 sm:px-6">
      <SeoHead
        title={`Disclaimer — ${settings.siteName}`}
        description={`Editorial and advertising disclaimer for ${settings.siteName}.`}
        canonicalPath="/disclaimer"
      />
      <p className="text-xs font-semibold text-red-700">Disclosure</p>
      <h1 className="mt-2 font-editorial text-3xl font-bold text-zinc-950 sm:text-4xl">
        Editorial &amp; Advertising Disclaimer
      </h1>

      <div className="mt-8 space-y-5 text-sm leading-relaxed text-zinc-700">
        <p>
          All information published on <strong>{settings.siteName}</strong> is provided in good
          faith for general informational, educational, and entertainment purposes only.
        </p>
        <p>
          While our editorial team works carefully to verify facts and update stories as new
          evidence emerges, {settings.siteName} makes no warranties regarding completeness or
          professional fitness for medical, legal, or financial decisions. Always consult a
          qualified specialist before acting on technical or health information.
        </p>
        <h2 className="pt-3 font-editorial text-xl font-semibold text-zinc-950">
          Advertising &amp; Sponsored Placements
        </h2>
        <p>
          {settings.siteName} displays clearly labeled display, native, and interactive
          advertisements powered by Monetag and Adsterra. Advertising placements are separated from
          editorial reporting and do not imply endorsement by our newsroom.
        </p>
      </div>
    </main>
  );
}
