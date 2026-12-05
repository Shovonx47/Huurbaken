/**
 * Generates public/og/{locale}.png (1200x630) for every locale.
 *
 * Uses the fonts Next.js already self-hosts in `.next/static/media` (the
 * @font-face rules of the production CSS are inlined as data URIs), the palette
 * from src/app/globals.css and the localized home headline. The wordmark is set
 * as text; the logo symbol is not used, per AGENTS.md.
 *
 * Requires a production build first. Usage: npm run og:generate
 */
import fs from 'node:fs';
import path from 'node:path';

import {chromium} from '@playwright/test';

const LOCALES = ['nl', 'en', 'de', 'fr', 'it', 'es'];
const WIDTH = 1200;
const HEIGHT = 630;

function walk(dir, extension, files = []) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, extension, files);
    else if (entry.name.endsWith(extension)) files.push(full);
  }
  return files;
}

/** Collects the production @font-face rules for Fraunces and Instrument Sans. */
function fontCss() {
  const cssFiles = walk('.next/static', '.css');
  const rules = new Set();

  for (const file of cssFiles) {
    const css = fs.readFileSync(file, 'utf8');
    for (const match of css.matchAll(/@font-face\{[^}]*\}/g)) {
      const rule = match[0];
      if (!/font-family:(Fraunces|Instrument Sans)[;}]/.test(rule)) continue;
      if (rule.includes('Fallback')) continue;
      rules.add(rule);
    }
  }

  if (rules.size === 0) {
    throw new Error('No brand @font-face rules found. Run `npm run build` first.');
  }

  return [...rules]
    .map((rule) =>
      rule.replace(/url\(([^)]+\.woff2)\)/g, (_match, url) => {
        const absolute = path.resolve('.next/static/css', url);
        const data = fs.readFileSync(absolute).toString('base64');
        return `url(data:font/woff2;base64,${data})`;
      }),
    )
    .join('\n');
}

function headlineFor(locale) {
  const messages = JSON.parse(fs.readFileSync(`messages/${locale}.json`, 'utf8'));
  return {
    eyebrow: messages.home.eyebrow,
    headline: messages.home.headline,
  };
}

/** Keeps the <em> highlight but escapes everything else. */
function headlineHtml(value) {
  return value
    .split(/(<em>.*?<\/em>)/g)
    .map((part) =>
      part.startsWith('<em>')
        ? `<em>${part.slice(4, -5).replace(/[<>&]/g, '')}</em>`
        : part.replace(/[<>&]/g, ''),
    )
    .join('');
}

function documentFor(locale) {
  const {eyebrow, headline} = headlineFor(locale);
  const discipline = eyebrow.split('·')[1]?.trim() ?? '';

  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8" />
<style>
${fontCss()}
* { box-sizing: border-box; margin: 0; }
html, body { width: ${WIDTH}px; height: ${HEIGHT}px; }
body {
  background: #10303A;
  color: #F5F1E8;
  font-family: 'Instrument Sans', system-ui, sans-serif;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 64px 72px 56px;
  position: relative;
  overflow: hidden;
}
.glow {
  position: absolute;
  width: 520px;
  height: 520px;
  right: -120px;
  top: -140px;
  background: radial-gradient(circle, rgba(233,162,59,0.20) 0%, rgba(233,162,59,0) 68%);
}
.top { display: flex; align-items: flex-start; justify-content: space-between; position: relative; }
.wordmark { font-size: 30px; font-weight: 600; letter-spacing: -0.01em; }
.eyebrow { margin-top: 76px; color: #CFC8B8; font-size: 17px; letter-spacing: 0.16em; text-transform: uppercase; }
h1 {
  margin-top: 22px;
  max-width: 900px;
  font-family: 'Fraunces', Georgia, serif;
  font-weight: 400;
  font-size: 74px;
  line-height: 1.05;
  letter-spacing: -0.015em;
}
h1 em { font-style: normal; color: #E9A23B; }
.bottom { display: flex; align-items: center; justify-content: space-between; border-top: 1px solid rgba(245,241,232,0.22); padding-top: 22px; font-size: 17px; color: #CFC8B8; }
.window { display: grid; grid-template-columns: repeat(2, 34px); grid-template-rows: repeat(2, 34px); gap: 6px; padding: 7px; border: 1px solid rgba(245,241,232,0.28); border-radius: 2px; }
.window span { background: rgba(245,241,232,0.08); border-radius: 1px; }
.window span.lit { background: #E9A23B; }
</style>
</head>
<body>
<div class="glow"></div>
<div class="top">
  <div>
    <div class="wordmark">Huurbaken</div>
    <p class="eyebrow">${eyebrow.replace(/[<>&]/g, '')}</p>
  </div>
  <div class="window" aria-hidden="true"><span></span><span class="lit"></span><span></span><span></span></div>
</div>
<h1>${headlineHtml(headline)}</h1>
<div class="bottom"><span>Berlin</span><span>${discipline}</span></div>
</body>
</html>`;
}

fs.mkdirSync('public/og', {recursive: true});

const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: WIDTH, height: HEIGHT}, deviceScaleFactor: 1});

for (const locale of LOCALES) {
  await page.setContent(documentFor(locale), {waitUntil: 'load'});
  await page.evaluate(() => document.fonts.ready);
  const target = path.join('public/og', `${locale}.png`);
  await page.screenshot({path: target, type: 'png'});
  const size = fs.statSync(target).size;
  console.log(`${target} ${(size / 1024).toFixed(1)} KB`);
  if (size > 300 * 1024) {
    throw new Error(`${target} is over 300 KB`);
  }
}

await browser.close();
