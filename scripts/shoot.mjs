// Screenshot lessons against a running dev server and report console errors.
// Usage: pnpm shoot <module id> [...more] [--theme dark|light] [--width 1360] [--out dir] [--base url] [--scale 1]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  console.error('Playwright is not installed. It is only needed for this script: npm i -g playwright');
  process.exit(1);
}

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args.splice(i, 2)[1];
};
const theme = option('theme', 'dark');
const width = Number(option('width', 1360));
const out = option('out', join(tmpdir(), 'studio-shots'));
const base = option('base', 'http://localhost:3000');
const scale = Number(option('scale', 1));
mkdirSync(out, { recursive: true });

const browser = await playwright.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: scale });
let failed = false;

for (const id of args) {
  const page = await context.newPage();
  const problems = [];
  page.on('console', (m) => {
    if (m.type() === 'error' && !/favicon|ERR_|Failed to load resource/.test(m.text())) problems.push(m.text().slice(0, 400));
  });
  page.on('pageerror', (e) => problems.push(`page error: ${e.message.slice(0, 400)}`));
  const url = id.startsWith('/') ? `${base}${id}` : `${base}/learn/${id}`;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForTimeout(1800);
  await page.evaluate((t) => document.documentElement.classList.toggle('dark', t === 'dark'), theme);
  const height = await page.evaluate(() => {
    const s = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(e).overflowY));
    return Math.max(document.documentElement.scrollHeight, ...s.map((e) => e.scrollHeight));
  });
  const name = id.replace(/^\//, '').replaceAll('/', '_') + (theme === 'dark' ? '' : `_${theme}`);
  const shots = Math.min(14, Math.ceil(height / 850));
  await page.mouse.move(width / 3, 450);
  for (let i = 0; i < shots; i++) {
    await page.waitForTimeout(i ? 900 : 300);
    await page.screenshot({ path: join(out, `${name}_${i}.png`) });
    await page.mouse.wheel(0, 850);
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (overflow > 2) problems.push(`page is ${overflow}px wider than the screen`);
  console.log(`${id}: ${shots} shots → ${join(out, name)}_*.png${problems.length ? `\n  ${[...new Set(problems)].join('\n  ')}` : ' · no errors'}`);
  failed ||= problems.length > 0;
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
