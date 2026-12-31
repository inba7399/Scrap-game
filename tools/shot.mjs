// Looks at the running game. node tools/shot.mjs <script.mjs> <outdir> [WxH] [touch]
// The script exports default async ({ page, snap, wait, game }) => {}.
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
const [script, out, size = '1280x720', touch] = process.argv.slice(2), [width, height] = size.split('x').map(Number);
if (out) mkdirSync(out, { recursive: true });
const FLAGS = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
// CDP=9333 uses a browser that is already running (node tools/shot.mjs --serve starts one), which is much quicker.
if (script === '--serve') { await chromium.launch({ channel: 'chrome', headless: true, args: [...FLAGS, '--remote-debugging-port=9333'] }); console.log('browser ready on 9333'); await new Promise(() => {}); }
const cdp = process.env.CDP, b = cdp ? await chromium.connectOverCDP(`http://127.0.0.1:${cdp}`) : await chromium.launch({ channel: 'chrome', headless: true, args: FLAGS });
const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: touch ? 2 : 1, hasTouch: !!touch, isMobile: !!touch });
const page = await ctx.newPage(); const seen = new Set();
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text().slice(0, 900); if (!seen.has(t) && seen.size < 12) { seen.add(t); console.log(m.type().toUpperCase(), t); } } });
page.on('pageerror', (e) => console.log('PAGEERROR', String(e.stack ?? e).slice(0, 700)));
const wait = (ms) => page.waitForTimeout(ms), snap = async (n) => { await page.screenshot({ path: `${out}/${n}.jpg`, quality: 82, type: 'jpeg' }); console.log('shot', n); };
const kill = setTimeout(() => { console.log('TIMEOUT'); void ctx.close().finally(() => process.exit(1)); }, Number(process.env.LIMIT ?? 45) * 1000);
try { await page.goto(process.env.URL ?? 'http://localhost:8787/?debug', { waitUntil: 'commit' }); await (await import(pathToFileURL(resolve(script)))).default({ page, ctx, browser: b, snap, wait }); } catch (e) { console.log('FAIL', String(e).slice(0, 600)); }
clearTimeout(kill); await ctx.close(); if (!cdp) await b.close(); process.exit(0);
