import {expect, test, type Page} from '@playwright/test';

import {COMPANY} from '../src/content/company';
import {LOCALES, LOCALE_META, ROUTES} from '../src/i18n/config';
import {messagesFor} from './phase4-helpers';

const SITE_ORIGIN = 'http://localhost:3000';

async function waitForMotionIdle(page: Page, timeout = 8_000) {
  await page.waitForFunction(() => document.documentElement.dataset.motion === 'idle', undefined, {
    timeout,
  });
}

function pagePath(locale: string, path: string) {
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

test.describe('SEO endpoints', () => {
  test('robots.txt allows crawling and points at the sitemap', async ({request}) => {
    const response = await request.get('/robots.txt');
    expect(response.status()).toBe(200);

    const body = await response.text();
    expect(body).toContain('User-Agent: *');
    expect(body).toContain('Allow: /');
    expect(body).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);
  });

  test('the web app manifest carries the brand name, icons and tokens', async ({request}) => {
    const response = await request.get('/manifest.webmanifest');
    expect(response.status()).toBe(200);

    const manifest = (await response.json()) as {
      name: string;
      short_name: string;
      start_url: string;
      theme_color: string;
      background_color: string;
      icons: {src: string; sizes: string; type: string}[];
    };

    expect(manifest.name).toBe(COMPANY.brandName);
    expect(manifest.short_name).toBe(COMPANY.brandName);
    expect(manifest.start_url).toBe('/');
    expect(manifest.theme_color).toBe('#10303A');
    expect(manifest.background_color).toBe('#F5F1E8');
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(
      expect.arrayContaining(['192x192', '512x512']),
    );
  });

  test('sitemap lists every indexable page and locale with alternates and lastModified', async ({
    request,
  }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.status()).toBe(200);

    const xml = await response.text();
    const urlEntries = xml.match(/<url>/g) ?? [];
    // Eight indexable routes (all but /styleguide and /thank-you) in six locales.
    expect(urlEntries).toHaveLength(8 * LOCALES.length);

    for (const locale of LOCALES) {
      for (const route of Object.values(ROUTES)) {
        if (route === ROUTES.styleguide || route === ROUTES.thankYou) {
          expect(xml).not.toContain(pagePath(locale, route));
          continue;
        }
        expect(xml).toContain(`${SITE_ORIGIN}${pagePath(locale, route)}</loc>`);
      }
    }

    expect(xml).toContain('<lastmod>');
    for (const locale of LOCALES) {
      expect(xml).toContain(`hreflang="${LOCALE_META[locale].hreflang}"`);
    }
    expect(xml).toContain('hreflang="x-default"');
    expect(xml).not.toContain('/impressum');
  });

  test('each locale share image exists, is under 300 KB and the right size', async ({request}) => {
    for (const locale of LOCALES) {
      const response = await request.get(`/og/${locale}.png`);
      expect(response.status(), `missing /og/${locale}.png`).toBe(200);
      const body = await response.body();
      expect(body.byteLength, `/og/${locale}.png over 300 KB`).toBeLessThan(300 * 1024);
      // PNG signature and IHDR dimensions (bytes 16-23).
      expect(body.subarray(1, 4).toString('ascii')).toBe('PNG');
      expect(body.readUInt32BE(16)).toBe(1200);
      expect(body.readUInt32BE(20)).toBe(630);
    }
  });
});

test.describe('Sharing and structured data in the rendered head', () => {
  for (const locale of LOCALES) {
    test(`Open Graph, Twitter and canonical tags are complete in ${locale}`, async ({page}) => {
      await page.goto(`/${locale}?quality=low`, {waitUntil: 'load'});
      await waitForMotionIdle(page);

      const head = await page.evaluate(() => {
        const meta = (selector: string) =>
          Array.from(document.querySelectorAll(selector)).map((el) => el.getAttribute('content'));
        return {
          ogLocale: meta('meta[property="og:locale"]'),
          ogAlternates: meta('meta[property="og:locale:alternate"]'),
          ogType: meta('meta[property="og:type"]'),
          ogImage: meta('meta[property="og:image"]'),
          ogImageAlt: meta('meta[property="og:image:alt"]'),
          ogUrl: meta('meta[property="og:url"]'),
          twitterCard: meta('meta[name="twitter:card"]'),
          twitterImage: meta('meta[name="twitter:image"]'),
          canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
        };
      });

      expect(head.ogLocale).toEqual([LOCALE_META[locale].ogLocale]);
      expect(head.ogAlternates).toHaveLength(LOCALES.length - 1);
      expect(head.ogType).toEqual(['website']);
      expect(head.ogImage?.[0]).toContain(`/og/${locale}.png`);
      expect(head.ogImageAlt?.[0]?.length ?? 0).toBeGreaterThan(10);
      expect(head.ogUrl?.[0]).toBe(`${SITE_ORIGIN}/${locale}`);
      expect(head.twitterCard).toEqual(['summary_large_image']);
      expect(head.twitterImage?.[0]).toContain(`/og/${locale}.png`);
      expect(head.canonical).toBe(`${SITE_ORIGIN}/${locale}`);
    });
  }

  test('every JSON-LD block parses and the organisation block is complete', async ({page}) => {
    await page.goto('/en?quality=low', {waitUntil: 'load'});

    const blocks = await page.evaluate(() =>
      Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map((el) => {
        try {
          return {ok: true as const, data: JSON.parse(el.textContent || '') as Record<string, unknown>};
        } catch {
          return {ok: false as const, data: null};
        }
      }),
    );

    expect(blocks.length).toBeGreaterThanOrEqual(2);
    for (const block of blocks) {
      expect(block.ok, 'JSON-LD block is not valid JSON').toBe(true);
    }

    const organization = blocks.find((block) => block.data?.['@type'] === 'Organization')
      ?.data as Record<string, unknown> | undefined;
    expect(organization).toBeTruthy();
    expect(organization?.legalName).toBe(COMPANY.legalName);
    expect(organization?.url).toBe(SITE_ORIGIN);
    expect(organization?.logo).toBe(`${SITE_ORIGIN}/icons/icon-512.png`);
    expect((organization?.address as Record<string, string>)?.addressCountry).toBe('NL');
  });
});

test.describe('Localized 404', () => {
  for (const locale of LOCALES) {
    test(`an unknown path inside /${locale} renders the localized 404`, async ({page}) => {
      const response = await page.goto(`/${locale}/deze-pagina-bestaat-niet`, {waitUntil: 'load'});
      expect(response?.status()).toBe(404);

      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveText(messagesFor(locale).notFound.title);
      expect(await page.evaluate(() => document.documentElement.lang)).toBe(
        LOCALE_META[locale].htmlLang,
      );
      await expect(page.locator('header nav')).toBeVisible();
      await expect(page.locator('footer')).toBeVisible();

      const robots = await page
        .locator('meta[name="robots"]')
        .getAttribute('content')
        .catch(() => null);
      expect(robots).toContain('noindex');

      const text = await page.locator('body').innerText();
      expect(text).not.toContain('Error:');
      expect(text).not.toContain('at Object.');
    });
  }

  test('an unknown locale prefix and an unknown root path both return a clean 404', async ({
    page,
  }) => {
    const unknownLocale = await page.goto('/zz/deze-pagina-bestaat-niet', {waitUntil: 'load'});
    expect(unknownLocale?.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText(messagesFor('nl').notFound.title);
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('nl');

    const unknownRoot = await page.goto('/deze-pagina-bestaat-niet', {waitUntil: 'load'});
    expect(unknownRoot?.status()).toBe(404);
    await expect(page.locator('h1')).toHaveCount(1);
  });
});

test.describe('Accessibility in the browser', () => {
  for (const locale of LOCALES) {
    test(`landmarks, heading order and accessible names in ${locale}`, async ({page}) => {
      await page.goto(`/${locale}?quality=low`, {waitUntil: 'load'});
      await waitForMotionIdle(page);

      const structure = await page.evaluate(() => {
        const headings = Array.from(document.querySelectorAll('main h1, main h2, main h3, main h4'))
          .map((el) => Number(el.tagName.slice(1)))
          .filter((level) => level > 0);

        const interactive = Array.from(document.querySelectorAll('a[href], button'))
          .filter((el) => (el as HTMLElement).offsetParent !== null || el.tagName === 'A')
          .map((el) => {
            const label =
              el.getAttribute('aria-label') ||
              el.getAttribute('title') ||
              (el as HTMLElement).innerText ||
              el.querySelector('[aria-label]')?.getAttribute('aria-label') ||
              el.querySelector('img')?.getAttribute('alt') ||
              el.querySelector('svg title')?.textContent ||
              '';
            return {tag: el.tagName, label: label.trim()};
          });

        return {
          header: document.querySelectorAll('header').length,
          main: document.querySelectorAll('main').length,
          footer: document.querySelectorAll('footer').length,
          h1: document.querySelectorAll('h1').length,
          headings,
          interactive,
          navLabels: Array.from(document.querySelectorAll('nav')).map((nav) =>
            nav.getAttribute('aria-label'),
          ),
        };
      });

      expect(structure.header).toBe(1);
      expect(structure.main).toBe(1);
      expect(structure.footer).toBe(1);
      expect(structure.h1).toBe(1);
      expect(structure.headings[0]).toBe(1);

      for (let index = 1; index < structure.headings.length; index += 1) {
        expect(
          structure.headings[index] - structure.headings[index - 1],
          `heading level jumps on /${locale}`,
        ).toBeLessThanOrEqual(1);
      }

      for (const navLabel of structure.navLabels) {
        expect(navLabel?.trim().length ?? 0).toBeGreaterThan(0);
      }

      for (const element of structure.interactive) {
        expect(element.label.length, `Unnamed ${element.tag} on /${locale}`).toBeGreaterThan(0);
      }
    });
  }

  test('mobile menu traps focus, closes with Escape and restores the trigger', async ({page}) => {
    await page.setViewportSize({width: 375, height: 812});
    await page.goto('/nl?quality=low', {waitUntil: 'load'});
    await waitForMotionIdle(page);

    const menuOpen = messagesFor('nl').common.menuOpen;
    const trigger = page.getByRole('button', {name: menuOpen});
    await trigger.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('navigation')).toBeVisible();
    // Base UI moves focus into the modal popup once it has mounted.
    await page.waitForFunction(() => Boolean(document.activeElement?.closest('[role="dialog"]')));

    for (let index = 0; index < 12; index += 1) {
      await page.keyboard.press('Tab');
      expect(
        await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]'))),
        'focus escaped the mobile menu',
      ).toBe(true);
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('the language menu lists six languages and switches locale', async ({page}) => {
    await page.setViewportSize({width: 1280, height: 900});
    await page.goto('/nl?quality=low', {waitUntil: 'load'});
    await waitForMotionIdle(page);

    await page.locator('header button[aria-haspopup="menu"]').click();
    const menuItems = page.getByRole('menuitem');
    await expect(menuItems).toHaveCount(6);
    await menuItems.filter({hasText: 'Deutsch'}).click();

    await page.waitForURL(/\/de(\?|$)/);
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('de');
  });

  test('the FAQ accordion exposes its expanded state and answer', async ({page}) => {
    await page.goto('/en/faq?quality=low', {waitUntil: 'load'});

    const buttons = page.locator('main button[aria-expanded]');
    await expect(buttons).toHaveCount(12);
    const second = buttons.nth(1);
    await expect(second).toHaveAttribute('aria-expanded', 'false');
    await second.click();
    await expect(second).toHaveAttribute('aria-expanded', 'true');

    const controls = await second.getAttribute('aria-controls');
    expect(controls).toBeTruthy();
    await expect(page.locator(`#${controls}`)).toBeVisible();
  });

  test('reflow at 320 px and text spacing overrides lose no content', async ({page}) => {
    for (const path of ['/nl', '/nl/faq', '/de/get-an-offer']) {
      await page.setViewportSize({width: 320, height: 800});
      await page.goto(`${path}?quality=low`, {waitUntil: 'load'});
      await page.evaluate(() => document.fonts.ready);

      const reflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(reflow.scrollWidth, `overflow at 320 px on ${path}`).toBeLessThanOrEqual(
        reflow.innerWidth,
      );

      await page.addStyleTag({
        content: `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
                  p { margin-bottom: 2em !important; }`,
      });

      const spaced = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(spaced.scrollWidth, `text spacing overflow on ${path}`).toBeLessThanOrEqual(
        spaced.innerWidth,
      );
    }
  });

  test('every keyboard stop shows a visible focus indicator and targets are large enough', async ({
    page,
  }) => {
    await page.setViewportSize({width: 1280, height: 900});
    await page.goto('/en?quality=low', {waitUntil: 'load'});
    await waitForMotionIdle(page);

    for (let index = 0; index < 20; index += 1) {
      await page.keyboard.press('Tab');
      const focus = await page.evaluate(() => {
        const element = document.activeElement;
        if (!element || element === document.body) return null;
        const style = window.getComputedStyle(element);
        return {
          tag: element.tagName,
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          boxShadow: style.boxShadow,
        };
      });

      if (!focus) continue;
      const hasOutline = focus.outlineStyle !== 'none' && focus.outlineWidth !== '0px';
      const hasShadow = focus.boxShadow !== 'none';
      expect(hasOutline || hasShadow, `no focus indicator on ${focus.tag}`).toBe(true);
    }

    const smallTargets = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button, header a[href], footer a[href]'))
        .filter((el) => window.getComputedStyle(el).display !== 'inline')
        .map((el) => {
          const rect = el.getBoundingClientRect();
          return {
            label: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          };
        })
        .filter((target) => target.width > 0 && target.height > 0)
        .filter((target) => target.width < 24 || target.height < 24),
    );

    expect(smallTargets).toEqual([]);
  });

  test('reduced motion removes the canvases and marks the document', async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto('/nl?quality=low', {waitUntil: 'load'});

    expect(await page.evaluate(() => document.documentElement.dataset.reducedMotion)).toBe('true');
    expect(await page.evaluate(() => document.querySelectorAll('canvas').length)).toBe(0);
  });

  test('the skip link is the first keyboard stop and jumps to the main content', async ({
    page,
  }) => {
    await page.goto('/en?quality=low', {waitUntil: 'load'});
    await page.keyboard.press('Tab');

    const skipLink = page.getByRole('link', {name: messagesFor('en').common.skipToContent});
    await expect(skipLink).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });
});

test.describe('Forced colours', () => {
  test.use({forcedColors: 'active'});

  test('text, header and focus stay legible with forced colours', async ({page}) => {
    await page.goto('/nl?quality=low', {waitUntil: 'load'});
    await waitForMotionIdle(page);

    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('h1')).toBeVisible();
    expect((await page.locator('h1').innerText()).length).toBeGreaterThan(5);

    await page.keyboard.press('Tab');
    const focus = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return null;
      const style = window.getComputedStyle(element);
      return {outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth};
    });
    expect(focus).toBeTruthy();
    expect(focus!.outlineStyle).not.toBe('none');
    expect(focus!.outlineWidth).not.toBe('0px');
  });
});

test.describe('Production security headers', () => {
  test('HSTS and the baseline headers are sent on every page', async ({request}) => {
    const response = await request.get('/en');
    const headers = response.headers();

    expect(headers['strict-transport-security']).toBe(
      'max-age=31536000; includeSubDomains',
    );
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['permissions-policy']).toContain('camera=()');
  });
});
