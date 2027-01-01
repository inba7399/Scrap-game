// Takes the pictures of the Business Game's figures for the buttons, the players and the shelf, from client/modelslab.html.
// With `npm run dev` running: node tools/business-pictures.mjs [icons] [faces] [hero] [shelf] (nothing: all). CDP=9333 uses a browser that already runs.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const SIZE = 160, FACE = 128, want = process.argv.slice(2), on = (k) => !want.length || want.includes(k), out = 'client/public/business'; mkdirSync(out, { recursive: true });
const cdp = process.env.CDP, b = cdp ? await chromium.connectOverCDP(`http://127.0.0.1:${cdp}`) : await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const ctx = await b.newContext({ viewport: { width: 900, height: 700 } }), page = await ctx.newPage(); let sum = 0;
const save = (file, url) => { const d = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(file, d); sum += d.length; console.log(file, `${(d.length / 1024).toFixed(1)} KB`); };
try {
  await page.goto(`${process.env.URL ?? 'http://localhost:5180'}/modelslab.html?idle`); await page.waitForFunction(() => window.lab?.ready, null, { timeout: 30000 });
  if (on('icons')) { for (const n of await page.evaluate(() => lab.icons)) save(`${out}/${n}.webp`, await page.evaluate(([n, s]) => lab.icon(n, s), [n, SIZE])); console.log('icons together', `${(sum / 1024).toFixed(0)} KB`); }
  if (on('faces')) save(`${out}/faces.webp`, await page.evaluate((s) => lab.faces(s), FACE));
  if (on('hero')) save(`${out}/hero.webp`, await page.evaluate(() => lab.hero?.()));
  if (on('shelf')) save('client/public/hub/business.webp', await page.evaluate(() => lab.shelf?.()));
} catch (e) { console.log('FAILED', String(e).split('\n')[0]); } finally { await ctx.close(); if (!cdp) await b.close(); } process.exit(0);
