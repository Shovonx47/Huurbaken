import AxeBuilder from '@axe-core/playwright';
import { chromium, expect, test, type Page } from '@playwright/test';

import { COMPANY } from '../src/content/company';
import { LOCALES, LOCALE_META, ROUTES, type RoutePath } from '../src/i18n/config';

async function waitForMotionIdle(page: Page, timeout = 8_000) {
  await page.waitForFunction(() => document.documentElement.dataset.motion === 'idle', undefined, {
    timeout,
  });
}

function isAllowedUpstreamOrHeadlessWarning(text: string): boolean {
  // Upstream @react-three/fiber@9.8.2 constructs new THREE.Clock() internally while three@0.186.0 deprecates Clock.
  if (
    text.includes('THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.')
  ) {
    return true;
  }
  // Chromium headless ANGLE/SwiftShader emits a software-GL ReadPixels stall diagnostic outside app code.
  if (
    Boolean(test.info().project.use.headless ?? true) &&
    text.includes('GL Driver Message') &&
    text.includes('GPU stall due to ReadPixels')
  ) {
    return true;
  }
  return false;
}

const ALL_ROUTES: readonly RoutePath[] = Object.values(ROUTES);

const PUBLIC_ROUTES: readonly RoutePath[] = ALL_ROUTES.filter((path) => path !== ROUTES.styleguide);

const BANNED_PUBLIC_PATTERNS: readonly RegExp[] = [
  /\bfictional\b/i,
  /\bfictie(?:f|ve)\b/i,
  /\bfiktiv(?:e|en|er|es)?\b/i,
  /\bficti(?:f|fs|ve|ves)\b/i,
  /\bfittizi(?:o|a|e|i)\b/i,
  /\bfictici(?:o|os|a|as)\b/i,
  /\btest[\s-]?data\b/i,
  /\btest(?:data|gegevens)\b/i,
  /\btest[\s-]?daten\b/i,
  /\bdonn[eé]es\s+de\s+test\b/i,
  /\bdati\s+di\s+prova\b/i,
  /\bdatos\s+de\s+prueba\b/i,
  /\bplaceholders?\b/i,
  /\bplatzhalter\b/i,
  /\bplaatsvervanger\b/i,
  /\bsegnaposto\b/i,
  /\bmarcador(?:es)?\s+de\s+posici[oó]n\b/i,
  /\bdemos?\b/i,
  /\blorem\b/i,
  /\bipsum\b/i,
  /\bbeispielstra(?:ß|ss)e\b/i,
  /\b(?:phase|fase)\s*1\b/i,
  /\b(?:next\s+phases|volgende\s+fases|n[aä]chsten\s+phasen|prochaines\s+phases|prossime\s+fasi|pr[oó]ximas\s+fases)\b/i,
  /\bfull\s+site\s+follows\b/i,
  /\bseamless(?:ly)?\b/i,
  /\btailor(?:ed|ing|s)?\b/i,
  /\bjourneys?\b/i,
  /\bunlock(?:ed|ing|s)?\b/i,
  /\belevat(?:e|ed|es|ing)\b/i,
  /\bleverag(?:e|ed|es|ing)\b/i,
  /\bhassle[\s-]?free\b/i,
  /\bgame[\s-]?chang(?:ing|er)\b/i,
  /\bcutting[\s-]?edge\b/i,
  /\bwhether\s+you(?:'re|\s+are)\b/i,
  /\b(?:Amsterdam|Amsterdamse|Randstad|Nederland|Netherlands|KvK|BTW|AVG|Autoriteit\s+Persoonsgegevens)\b/i,
  /\bB\.\s?V\./,
  /\+31\b/,
  /\bhuurbaken\.nl\b/i,
  /\b\d{4}\s?[A-Z]{2}\b/,
];

function localizedUrl(locale: string, path: RoutePath): string {
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

test.describe('Full site verification across all 6 locales and 10 routes', () => {
  for (const locale of LOCALES) {
    test(`validates all 10 pages for locale "${locale}" (HTTP, SEO, JSON-LD, images, copy, axe-core)`, async ({
      page,
    }) => {
      const titlesSeen = new Set<string>();
      const consoleIssues: string[] = [];
      const pageErrors: string[] = [];
      const failedRequests: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error' || msg.type() === 'warning') {
          if (msg.type() === 'warning' && isAllowedUpstreamOrHeadlessWarning(msg.text())) {
            return;
          }
          consoleIssues.push(`[${msg.type()}] ${msg.text()}`);
        }
      });
      page.on('pageerror', (err) => {
        pageErrors.push(err.message);
      });
      page.on('response', (response) => {
        if (response.status() >= 400) {
          failedRequests.push(`${response.status()} ${response.url()}`);
        }
      });

      for (const route of ALL_ROUTES) {
        const url = localizedUrl(locale, route);
        // Use ?quality=low across the 54-page static matrix so data-motion reaches idle cleanly without software GL contention.
        const response = await page.goto(`${url}?quality=low`, { waitUntil: 'load' });
        expect(response?.status(), `HTTP 200 expected for ${url}`).toBe(200);

        await page.evaluate(() => document.fonts.ready);
        await waitForMotionIdle(page);
        await expect(page.locator('html')).not.toHaveAttribute('data-watchdog');

        // <html lang> and dir
        const htmlAttrs = await page.evaluate(() => ({
          lang: document.documentElement.lang,
          dir: document.documentElement.dir,
          title: document.title.trim(),
        }));
        expect(htmlAttrs.lang).toBe(LOCALE_META[locale].htmlLang);
        expect(htmlAttrs.dir).toBe(LOCALE_META[locale].dir);
        expect(htmlAttrs.title.length).toBeGreaterThan(5);
        expect(
          titlesSeen.has(htmlAttrs.title),
          `Duplicate title on ${url}: ${htmlAttrs.title}`,
        ).toBe(false);
        titlesSeen.add(htmlAttrs.title);

        // Single <h1>
        await expect(page.locator('h1')).toHaveCount(1);

        // Canonical & hreflang alternates + x-default + robots
        const headMeta = await page.evaluate(() => {
          const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
          const alternates = Array.from(
            document.querySelectorAll('link[rel="alternate"][hreflang]'),
          ).map((el) => el.getAttribute('hreflang'));
          const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content');
          return { canonical, alternates, robots };
        });

        expect(headMeta.canonical).toBeTruthy();
        expect(headMeta.canonical).toContain(url);
        for (const altLocale of LOCALES) {
          expect(headMeta.alternates).toContain(LOCALE_META[altLocale].hreflang);
        }
        expect(headMeta.alternates).toContain('x-default');

        if (route === ROUTES.styleguide || route === ROUTES.thankYou) {
          expect(headMeta.robots).toContain('noindex');
        } else {
          expect(headMeta.robots ?? '').not.toContain('noindex');
        }

        // Banned copy & em-dash check in visible text
        const bodyText = await page.evaluate(() => document.body.innerText);
        expect(bodyText, `Found U+2014 em dash on ${url}`).not.toContain('\u2014');
        if (route !== ROUTES.styleguide) {
          for (const pattern of BANNED_PUBLIC_PATTERNS) {
            expect(bodyText, `Banned pattern ${pattern} on ${url}`).not.toMatch(pattern);
          }

          // The full legal name must stay strictly on Legal Notice and Privacy pages
          if (route !== ROUTES.legalNotice && route !== ROUTES.privacy) {
            expect(
              bodyText,
              `Unexpected "${COMPANY.legalName}" outside legal pages on ${url}`,
            ).not.toContain(COMPANY.legalName);
          }
          const footerText = await page.locator('footer').innerText();
          expect(footerText).toContain(`© ${new Date().getFullYear()} ${COMPANY.brandName}`);
          expect(footerText).not.toContain('B.V.');
          expect(footerText).not.toContain('huurbaken.nl');

          // Logo must stay in header/footer only on public pages
          const logoInsideMain = await page
            .locator(
              'main img[src*="/brand/huurbaken-"], main [data-huurbaken-logo], main svg[aria-label*="Huurbaken"]',
            )
            .count();
          expect(logoInsideMain).toBe(0);
        }

        // Scroll each image into view so lazy-loaded assets finish loading
        await page.evaluate(async () => {
          const imgs = Array.from(document.querySelectorAll('img'));
          for (const img of imgs) {
            img.scrollIntoView({ block: 'center' });
            await new Promise((r) => setTimeout(r, 40));
          }
          window.scrollTo(0, 0);
        });
        await page.waitForFunction(
          () => Array.from(document.querySelectorAll('img')).every((img) => img.complete),
          undefined,
          { timeout: 10_000 },
        );
        const imageStats = await page.evaluate(() =>
          Array.from(document.querySelectorAll('img')).map((img) => ({
            src: img.getAttribute('src') ?? '',
            alt: img.getAttribute('alt') ?? '',
            complete: img.complete,
            naturalWidth: img.naturalWidth,
            width: img.getBoundingClientRect().width,
            height: img.getBoundingClientRect().height,
          })),
        );
        for (const img of imageStats) {
          expect(
            img.alt.trim().length,
            `Empty alt attribute on ${url} (${img.src})`,
          ).toBeGreaterThan(5);
          expect(img.complete, `Image incomplete on ${url} (${img.src})`).toBe(true);
          expect(img.naturalWidth, `Broken image on ${url} (${img.src})`).toBeGreaterThan(0);
          expect(img.width, `Zero width on ${url} (${img.src})`).toBeGreaterThan(0);
          expect(img.height, `Zero height on ${url} (${img.src})`).toBeGreaterThan(0);
        }

        // JSON-LD assertions
        const jsonLdBlocks = await page.evaluate(() =>
          Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map((el) =>
            JSON.parse(el.textContent || '{}'),
          ),
        );

        if (route === ROUTES.home) {
          const types = jsonLdBlocks.map((b) => b['@type']);
          expect(types).toContain('Organization');
          expect(types).toContain('WebSite');
          const org = jsonLdBlocks.find((b) => b['@type'] === 'Organization');
          expect(org.name).toBe(COMPANY.brandName);
          expect(org.legalName).toBe(COMPANY.legalName);
          expect(org.address?.addressCountry).toBe('DE');
          expect(org.address?.addressLocality).toBe('Berlin');
          expect(org.email).toBe(COMPANY.email);
          expect(org.telephone).toBe(COMPANY.phone);
        } else if (route !== ROUTES.styleguide) {
          const breadcrumb = jsonLdBlocks.find((b) => b['@type'] === 'BreadcrumbList');
          expect(breadcrumb, `Missing BreadcrumbList JSON-LD on ${url}`).toBeTruthy();
          expect(breadcrumb.itemListElement).toHaveLength(2);
        }

        if (route === ROUTES.faq) {
          const faqSchema = jsonLdBlocks.find((b) => b['@type'] === 'FAQPage');
          expect(faqSchema, `Missing FAQPage JSON-LD on ${url}`).toBeTruthy();
          expect(faqSchema.mainEntity).toHaveLength(12);
          const renderedQuestions = await page
            .locator('main button[aria-expanded]')
            .allInnerTexts();
          expect(renderedQuestions).toHaveLength(12);
          for (let i = 0; i < 12; i += 1) {
            expect(faqSchema.mainEntity[i].name).toBe(renderedQuestions[i].trim());
          }
        }

        // axe-core WCAG 2.1 AA audit
        const axeResults = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        const seriousOrCritical = axeResults.violations.filter(
          (v) => v.impact === 'serious' || v.impact === 'critical',
        );
        expect(
          seriousOrCritical,
          `Axe violations on ${url}: ${JSON.stringify(seriousOrCritical, null, 2)}`,
        ).toEqual([]);
      }

      expect(consoleIssues, `Console issues on locale ${locale}`).toEqual([]);
      expect(pageErrors, `Page errors on locale ${locale}`).toEqual([]);
      expect(failedRequests, `Failed requests on locale ${locale}`).toEqual([]);
    });
  }

  test('sitemap.xml lists /legal-notice across locales and excludes /impressum, /styleguide and /thank-you', async ({
    request,
  }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    const xml = await res.text();
    for (const locale of LOCALES) {
      expect(xml).toContain(`/${locale}/legal-notice`);
    }
    expect(xml).not.toContain('/impressum');
    expect(xml).not.toContain('/styleguide');
    expect(xml).not.toContain('/thank-you');
  });
});

test.describe('Responsive layout, opaque sticky header, typography & internal links', () => {
  const CHECK_WIDTHS = [375, 768, 1280, 1920] as const;

  for (const locale of ['nl', 'en', 'de'] as const) {
    test(`no horizontal overflow and clean display spacing in "${locale}"`, async ({ page }) => {
      for (const width of CHECK_WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        for (const route of PUBLIC_ROUTES) {
          const url = localizedUrl(locale, route);
          await page.goto(`${url}?quality=low`, { waitUntil: 'load' });
          await page.evaluate(() => document.fonts.ready);

          const overflow = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          }));
          expect(
            overflow.scrollWidth,
            `Horizontal overflow on ${url} at ${width}px`,
          ).toBeLessThanOrEqual(overflow.innerWidth);

          if (route === ROUTES.home) {
            const h1Metrics = await page.evaluate(() => {
              const h1 = document.querySelector('h1');
              if (!h1) return null;
              const cs = getComputedStyle(h1);
              return {
                fontWeight: Number(cs.fontWeight),
                wordSpacingPx: parseFloat(cs.wordSpacing),
                letterSpacingPx: parseFloat(cs.letterSpacing || '0'),
                fontSizePx: parseFloat(cs.fontSize),
              };
            });
            expect(h1Metrics).toBeTruthy();
            expect(h1Metrics!.fontWeight).toBeGreaterThanOrEqual(400);
            expect(h1Metrics!.fontWeight).toBeLessThanOrEqual(500);
            expect(h1Metrics!.wordSpacingPx).toBeGreaterThan(0);
          }
        }
      }
    });
  }

  test('sticky header and mobile menu are opaque when scrolled over headline', async ({ page }) => {
    for (const width of [1440, 375] as const) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/en', { waitUntil: 'load' });
      await waitForMotionIdle(page);
      await page.evaluate(() => window.scrollTo(0, 260));
      await page.waitForTimeout(150);

      const headerBg = await page.evaluate(() => {
        const header = document.querySelector('header');
        return header ? getComputedStyle(header).backgroundColor : '';
      });
      // Solid #F5F1E8 = rgb(245, 241, 232) without alpha transparency
      expect(headerBg).toBe('rgb(245, 241, 232)');

      if (width === 375) {
        await page.getByRole('button', { name: /open menu/i }).click();
        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();
        const dialogBg = await dialog.evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(dialogBg).toBe('rgb(245, 241, 232)');
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
      }
    }
  });

  test('crawls all internal links with zero 404s', async ({ page, request }) => {
    const hrefs = new Set<string>();
    for (const locale of ['en', 'de', 'nl'] as const) {
      for (const route of PUBLIC_ROUTES) {
        await page.goto(localizedUrl(locale, route), { waitUntil: 'load' });
        const pageLinks = await page.evaluate(() =>
          Array.from(document.querySelectorAll('a[href]'))
            .map((a) => a.getAttribute('href') || '')
            .filter((href) => href.startsWith('/') && !href.startsWith('//')),
        );
        for (const href of pageLinks) {
          hrefs.add(href.split('#')[0]);
        }
      }
    }

    expect(hrefs.size).toBeGreaterThan(15);
    for (const href of hrefs) {
      const res = await request.get(href);
      expect(res.status(), `Broken internal link: ${href}`).toBeLessThan(400);
    }
  });
});

test.describe('Interactive language switcher, keyboard navigation & reduced motion', () => {
  test('language switcher preserves current route across locales', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/en/how-it-works', { waitUntil: 'load' });

    await page.getByRole('button', { name: /language/i }).click();
    await page.getByRole('menuitem', { name: /Deutsch/i }).click();

    await page.waitForURL('**/de/how-it-works');
    await waitForMotionIdle(page);
    const lang = await page.evaluate(() => document.documentElement.lang);
    expect(lang).toBe('de');
    await expect(page.locator('h1')).toContainText(/Schritte/i);
  });

  test('keyboard accessibility: skip link and FAQ accordion toggle', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/en/faq', { waitUntil: 'load' });
    await waitForMotionIdle(page);

    // Skip link keyboard test
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: /skip to content/i });
    await expect(skipLink).toBeFocused();
    await page.keyboard.press('Enter');
    expect(page.url()).toContain('#main');

    // Keyboard toggle on second FAQ question
    const triggers = page.locator('main button[aria-expanded]');
    const secondTrigger = triggers.nth(1);
    await secondTrigger.focus();
    await expect(secondTrigger).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Space');
    await expect(secondTrigger).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Enter');
    await expect(secondTrigger).toHaveAttribute('aria-expanded', 'false');
  });

  test('prefers-reduced-motion settles metrics immediately and CLS stays below 0.05', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/en', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);

    await page.evaluate(() => {
      (window as unknown as { __cls?: number }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & {
          value?: number;
          hadRecentInput?: boolean;
        })[]) {
          if (!entry.hadRecentInput) {
            (window as unknown as { __cls: number }).__cls += entry.value || 0;
          }
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.6));
    await page.waitForTimeout(250);

    const statsText = await page.locator('dl').first().innerText();
    expect(statsText).toContain('48');
    expect(statsText).toContain('0%');
    expect(statsText).toContain('1,200+');

    const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls ?? 0);
    expect(cls).toBeLessThan(0.05);
  });
});

test.describe('Phase 3 Motion, 3D Scenes, Transitions & WebGL budgets', () => {
  test('timing checks at ?quality=low: intro sequence, skip & route transitions without watchdogs', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const introStart = Date.now();
    await page.goto('/en?intro=1&quality=low', { waitUntil: 'load' });

    await page.waitForFunction(
      () => document.documentElement.dataset.motion === 'intro',
      undefined,
      { timeout: 3_000 },
    );

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(/\d{3}/);

    const skipBtn = dialog.getByRole('button', { name: /skip/i });
    await expect(skipBtn).toBeVisible({ timeout: 3_000 });
    await skipBtn.click();

    await waitForMotionIdle(page, 2_500);
    expect(Date.now() - introStart).toBeLessThan(3_500);
    await expect(dialog).toBeHidden();
    await expect(page.locator('html')).not.toHaveAttribute('data-watchdog');

    const seenFlag = await page.evaluate(() =>
      window.sessionStorage.getItem('huurbaken-intro-seen'),
    );
    expect(seenFlag).toBe('1');

    // Reloading without ?intro=1 inside the same session starts straight in idle
    await page.goto('/en?quality=low', { waitUntil: 'load' });
    await waitForMotionIdle(page, 1_500);
    expect(await page.evaluate(() => document.documentElement.dataset.motion)).toBe('idle');

    // Tight timing check for ?quality=low transition
    await page.evaluate(() => window.scrollTo(0, 600));
    await page.waitForTimeout(80);
    const navStart = Date.now();
    await page.locator('header nav a[href*="/how-it-works"]').first().click();
    await page.waitForURL('**/en/how-it-works');
    await waitForMotionIdle(page, 2_200);
    expect(Date.now() - navStart).toBeLessThan(2_200);
    await expect(page.locator('html')).not.toHaveAttribute('data-watchdog');

    const afterNav = await page.evaluate(() => ({
      activeTag: document.activeElement?.tagName,
      scrollY: Math.round(window.scrollY),
      statusText: document.querySelector('[role="status"][aria-live="polite"]')?.textContent ?? '',
    }));
    expect(afterNav.activeTag).toBe('H1');
    expect(afterNav.scrollY).toBe(0);
    expect(afterNav.statusText.length).toBeGreaterThan(3);
  });

  test('natural intro + sequencing & full WebGL correctness (CTA, rapid clicks, Back/Forward, mobile drawer, language)', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // Verify default/high tier completes first-visit intro cleanly without freezing & mounts WebGL ONLY after idle
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/nl', { waitUntil: 'load' });
    await waitForMotionIdle(page, 6_000);
    await expect(page.locator('html')).not.toHaveAttribute('data-watchdog');
    await page.waitForFunction(
      () => document.querySelector('[data-scene="live"] canvas') !== null,
      undefined,
      { timeout: 8_000 },
    );

    // Desktop CTA transition at WebGL tier (6000 ms correctness ceiling)
    await page.locator('main a[href*="/get-an-offer"]').first().click();
    await page.waitForURL('**/nl/get-an-offer');
    await waitForMotionIdle(page, 6_000);
    await expect(page.locator('html')).not.toHaveAttribute('data-watchdog');
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('H1');
    expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(0);

    // Rapid sequential nav clicks do not stall TransitionOverlay
    await page.locator('header nav a[href*="/why-huurbaken"]').first().click();
    await page.locator('header nav a[href*="/about"]').first().click();
    await waitForMotionIdle(page, 6_000);
    await expect(page.locator('html')).not.toHaveAttribute('data-watchdog');
    expect(page.url()).toContain('/nl/');

    // Browser Back & Forward settle cleanly
    await page.goBack();
    await waitForMotionIdle(page, 6_000);
    await page.goForward();
    await waitForMotionIdle(page, 6_000);

    // Language switch from inner page preserves route and updates lang
    await page.goto('/en/why-huurbaken', { waitUntil: 'load' });
    await waitForMotionIdle(page, 6_000);
    await page.getByRole('button', { name: /language/i }).click();
    await page.getByRole('menuitem', { name: /Deutsch/i }).click();
    await page.waitForURL('**/de/why-huurbaken');
    await waitForMotionIdle(page, 6_000);
    await expect(page.locator('html')).not.toHaveAttribute('data-watchdog');
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('de');
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('H1');

    // Mobile drawer navigation
    await page.setViewportSize({ width: 375, height: 844 });
    await page.goto('/en', { waitUntil: 'load' });
    await waitForMotionIdle(page, 6_000);
    await page.getByRole('button', { name: /open menu/i }).click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await drawer.locator('nav a[href*="/faq"]').first().click();
    await page.waitForURL('**/en/faq');
    await waitForMotionIdle(page, 6_000);
    await expect(drawer).toBeHidden();
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('H1');
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('OS reduced motion & footer switch disable WebGL, intro and cursor across reloads', async ({
    page,
  }) => {
    // 1. OS reduced motion forces static poster even with ?intro=1
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/en?intro=1', { waitUntil: 'load' });
    await waitForMotionIdle(page, 1_500);

    expect(await page.evaluate(() => document.documentElement.dataset.reducedMotion)).toBe('true');
    expect(await page.evaluate(() => document.documentElement.dataset.motion)).toBe('idle');
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator('[data-scene="poster"]').first()).toBeVisible();

    const instStart = Date.now();
    await page.locator('header nav a[href*="/about"]').first().click();
    await page.waitForURL('**/en/about');
    await waitForMotionIdle(page, 1_000);
    expect(Date.now() - instStart).toBeLessThan(1_200);

    // 2. Footer toggle persists in localStorage across reload
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.addInitScript(() => {
      window.sessionStorage.setItem('huurbaken-intro-seen', '1');
    });
    await page.goto('/en?quality=high', { waitUntil: 'load' });
    await waitForMotionIdle(page);

    const switchBtn = page.locator('footer button[role="switch"]');
    await expect(switchBtn).toHaveAttribute('aria-checked', 'false');
    await switchBtn.click();
    await expect(switchBtn).toHaveAttribute('aria-checked', 'true');
    expect(await page.evaluate(() => document.documentElement.dataset.reducedMotion)).toBe('true');
    expect(await page.evaluate(() => window.localStorage.getItem('huurbaken-reduce-motion'))).toBe(
      'true',
    );
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator('[data-scene="poster"]').first()).toBeVisible();

    await page.reload({ waitUntil: 'load' });
    expect(await page.evaluate(() => document.documentElement.dataset.reducedMotion)).toBe('true');
    await expect(switchBtn).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('canvas')).toHaveCount(0);

    // Cleanly reset toggle back to false
    await switchBtn.click();
    await expect(switchBtn).toHaveAttribute('aria-checked', 'false');
  });

  test('renders clean static poster fallback with zero errors when WebGL is disabled', async () => {
    const browser = await chromium.launch({
      args: ['--disable-webgl', '--disable-3d-apis'],
    });
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    const pageErrors: string[] = [];
    const jsErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        jsErrors.push(msg.text());
      }
    });

    try {
      for (const route of ['/en', '/en/how-it-works', '/en/about'] as const) {
        await page.goto(`http://127.0.0.1:3000${route}`, { waitUntil: 'load' });
        await waitForMotionIdle(page);
        await expect(page.locator('canvas')).toHaveCount(0);
        await expect(page.locator('[data-scene="poster"]').first()).toBeVisible();
      }
      expect(pageErrors).toEqual([]);
      expect(jsErrors).toEqual([]);
    } finally {
      await browser.close();
    }
  });

  test('recovers cleanly from WEBGL_lose_context and maintains <= 2 active contexts across 20 navigations', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('huurbaken-intro-seen', '1');
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/en?quality=high', { waitUntil: 'load' });
    await waitForMotionIdle(page);

    await page.waitForFunction(
      () => document.querySelector('[data-scene="live"] canvas') !== null,
      undefined,
      { timeout: 15_000 },
    );

    const lossResult = await page.evaluate(() => {
      const canvas = document.querySelector(
        '[data-scene="live"] canvas',
      ) as HTMLCanvasElement | null;
      if (!canvas) return { supported: false };
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      const ext = gl?.getExtension('WEBGL_lose_context');
      if (!ext) return { supported: false };
      (window as unknown as { __testLoseExt?: WEBGL_lose_context }).__testLoseExt = ext;
      ext.loseContext();
      return { supported: true };
    });

    if (lossResult.supported) {
      await page.waitForFunction(
        () =>
          document
            .querySelector('section')
            ?.querySelector('[data-scene]')
            ?.getAttribute('data-scene') === 'poster',
        undefined,
        { timeout: 4_000 },
      );

      await page.evaluate(() => {
        (window as unknown as { __testLoseExt?: WEBGL_lose_context }).__testLoseExt?.restoreContext();
      });

      await page.waitForFunction(
        () =>
          document
            .querySelector('section')
            ?.querySelector('[data-scene]')
            ?.getAttribute('data-scene') === 'live',
        undefined,
        { timeout: 6_000 },
      );
    }

    // 20-navigation WebGL context + geometry/texture leak check (6000 ms ceiling per transition)
    const hopRoutes = ['/en/how-it-works', '/en/about', '/en/why-huurbaken', '/en'] as const;
    for (let i = 0; i < 20; i += 1) {
      const next = hopRoutes[i % hopRoutes.length];
      await page
        .locator(`header a[href*="${next === '/en' ? '/en' : next.slice(3)}"]`)
        .first()
        .click();
      await waitForMotionIdle(page, 6_000);
      await expect(page.locator('html')).not.toHaveAttribute('data-watchdog');
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.5));
      await page.waitForTimeout(80);
    }

    const webglStats = await page.evaluate(
      () =>
        (
          window as unknown as {
            __huurbakenWebGL?: {
              activeContextIds: string[];
              maxObservedContexts: number;
              memoryByScene: Record<string, { geometries: number; textures: number }>;
            };
          }
        ).__huurbakenWebGL,
    );

    expect(webglStats).toBeTruthy();
    expect(webglStats!.maxObservedContexts).toBeLessThanOrEqual(2);
    expect(webglStats!.activeContextIds.length).toBeLessThanOrEqual(2);
    for (const mem of Object.values(webglStats!.memoryByScene)) {
      expect(mem.geometries).toBeLessThan(80);
      expect(mem.textures).toBeLessThan(40);
    }
  });
});
