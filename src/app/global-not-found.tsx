import type {Metadata} from 'next';

import {COMPANY} from '@/content/company';
import messages from '../../messages/nl.json';

import './globals.css';

export const metadata: Metadata = {
  title: `404 | ${COMPANY.brandName}`,
  robots: {index: false, follow: false},
};

/**
 * Rendered by the router for URLs that match no route at all (for example a
 * missing file path that bypasses the locale middleware). It replaces the root
 * layout, so it renders its own document and imports the tokens itself.
 */
export default function GlobalNotFound() {
  const t = messages.notFound;

  return (
    <html lang="nl">
      <body className="bg-paper text-ink antialiased">
        <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center px-[clamp(1.25rem,4vw,4rem)] py-16">
          <p className="text-eyebrow tracking-[0.16em] text-muted uppercase">{COMPANY.brandName}</p>
          <p aria-hidden className="mt-8 font-mono text-eyebrow text-muted">
            {404}
          </p>
          <h1 className="mt-3 font-display text-[clamp(1.875rem,6vw,3.45rem)] leading-[1.08] font-normal text-balance">
            {t.title}
          </h1>
          <p className="mt-5 max-w-[52ch] text-[clamp(1.0625rem,2vw,1.375rem)] leading-relaxed text-ink-2">
            {t.body}
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <a
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-sm bg-ink px-5 py-3 text-small font-medium text-paper underline-offset-4 hover:underline"
            >
              {t.home}
            </a>
            <a
              href="/nl/get-an-offer"
              className="inline-flex min-h-[44px] items-center rounded-sm border border-stone px-5 py-3 text-small font-medium text-ink underline-offset-4 hover:border-ink hover:underline"
            >
              {messages.common.ctaOffer}
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
