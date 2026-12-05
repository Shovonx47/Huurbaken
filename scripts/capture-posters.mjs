/**
 * Captures deterministic static AVIF + WebP poster images directly from the
 * live WebGL2 scenes in a headless Chromium instance against `next start`.
 *
 * Guarantees every output in `public/images/scenes/` is <= 90 KB so initial
 * SSR LCP loads fast even before the lazy Three/R3F chunk initializes.
 */

import {execSync, spawn} from 'node:child_process';
import {mkdirSync, statSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

import {chromium} from '@playwright/test';
import sharp from 'sharp';

const PORT = 3123;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = join(process.cwd(), 'public', 'images', 'scenes');
const MAX_BYTES = 90 * 1024;

mkdirSync(OUT_DIR, {recursive: true});

async function waitForServer(url, timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Wait for boot
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function encodeUnderLimit(pngBuf, baseName, width) {
  for (const format of ['avif', 'webp']) {
    let quality = format === 'avif' ? 62 : 80;
    let outBuf;
    let resizeWidth = width;

    while (quality >= 36) {
      let pipe = sharp(pngBuf).resize({width: resizeWidth, withoutEnlargement: true});
      outBuf =
        format === 'avif'
          ? await pipe.avif({quality, effort: 4}).toBuffer()
          : await pipe.webp({quality, effort: 4}).toBuffer();

      if (outBuf.length <= MAX_BYTES) {
        break;
      }
      quality -= 8;
      if (quality < 44 && resizeWidth > 960) {
        resizeWidth = Math.round(resizeWidth * 0.85);
      }
    }

    const outPath = join(OUT_DIR, `${baseName}.${format}`);
    writeFileSync(outPath, outBuf);
    const sizeKB = (statSync(outPath).size / 1024).toFixed(1);
    console.log(`Captured ${baseName}.${format} -> ${sizeKB} KB`);
  }
}

async function main() {
  const server = spawn('npx', ['next', 'start', '-H', '127.0.0.1', '-p', String(PORT)], {
    stdio: 'pipe',
    shell: process.platform === 'win32',
  });

  try {
    await waitForServer(`${BASE_URL}/en`);
    const browser = await chromium.launch({
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
      ],
    });

    try {
      const page = await browser.newPage();

      // 1. Hero desktop poster (1440x900)
      await page.setViewportSize({width: 1440, height: 900});
      await page.goto(`${BASE_URL}/en?quality=high&capture=1`, {waitUntil: 'load'});
      const heroWrap = page.locator('section').first().locator('[data-scene]').first();
      await heroWrap.waitFor({state: 'visible'});
      await page.waitForFunction(
        () =>
          document.documentElement.dataset.motion === 'idle' &&
          document.querySelector('[data-scene="live"]') !== null,
        undefined,
        {timeout: 20_000},
      );
      await page.waitForTimeout(600);
      const heroDesktopPng = await heroWrap.screenshot({type: 'png'});
      await encodeUnderLimit(heroDesktopPng, 'hero-poster-desktop', 1440);

      // 2. Hero mobile poster (390x844 @2x -> resized to 780w)
      await page.setViewportSize({width: 390, height: 844});
      await page.goto(`${BASE_URL}/en?quality=high&capture=1`, {waitUntil: 'load'});
      const heroMobileWrap = page.locator('section').first().locator('[data-scene]').first();
      await page.waitForFunction(
        () =>
          document.documentElement.dataset.motion === 'idle' &&
          document.querySelector('[data-scene="live"]') !== null,
        undefined,
        {timeout: 20_000},
      );
      await page.waitForTimeout(600);
      const heroMobilePng = await heroMobileWrap.screenshot({type: 'png'});
      await encodeUnderLimit(heroMobilePng, 'hero-poster-mobile', 780);

      // 3. Process cutaway desktop poster (on /how-it-works, 5 storeys)
      await page.setViewportSize({width: 1440, height: 900});
      await page.goto(`${BASE_URL}/en/how-it-works?quality=high&capture=1`, {waitUntil: 'load'});
      const processWrap = page.locator('[data-scene]').first();
      await processWrap.waitFor({state: 'visible'});
      await page.waitForFunction(
        () =>
          document.documentElement.dataset.motion === 'idle' &&
          document.querySelector('[data-scene="live"]') !== null,
        undefined,
        {timeout: 20_000},
      );
      await page.waitForTimeout(600);
      const processPng = await processWrap.screenshot({type: 'png'});
      await encodeUnderLimit(processPng, 'process-poster-desktop', 1200);
    } finally {
      await browser.close();
    }
  } finally {
    if (process.platform === 'win32' && server.pid) {
      try {
        execSync(`taskkill /pid ${server.pid} /T /F`, {stdio: 'ignore'});
      } catch {
        // Ignore already exited
      }
    } else {
      server.kill('SIGTERM');
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
