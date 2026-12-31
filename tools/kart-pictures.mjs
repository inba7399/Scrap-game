// Takes the pictures of the tracks for the menus from the running game. With `npm run dev` running: node tools/kart-pictures.mjs [track ...]
// CDP=9333 uses a browser that already runs (node tools/shot.mjs --serve).
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
/** Tick at which each picture is taken: a good view of the world with karts in it. */
const AT = { meadow: 620, play: 700, piano: 700, kitchen: 700, clock: 700, lab: 700, attic: 700 };
const want = process.argv.slice(2), out = 'client/public/kart/pics', file = 'client/public/kart/pics.json', list = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}; mkdirSync(out, { recursive: true });
const cdp = process.env.CDP, b = cdp ? await chromium.connectOverCDP(`http://127.0.0.1:${cdp}`) : await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
for (const id of want.length ? want : Object.keys(AT)) {
  const ctx = await b.newContext({ viewport: { width: 960, height: 540 } }), page = await ctx.newPage(), [track, at] = id.split('@');
  try {
    await page.goto(`${process.env.URL ?? 'http://localhost:5180'}/kart?auto`); await page.waitForFunction(() => window.game && window.store.loading.value.ready, null, { timeout: 25000 });
    await page.evaluate((t) => { store.setSettings({ quality: 'high' }); store.act.solo(); setTimeout(() => { store.act.set({ races: 1, track: t }); store.act.ready(true); store.act.start(); }, 300); }, track);
    await page.waitForFunction((t) => (game.shot?.tick ?? 0) > t, Number(at ?? AT[track]), { timeout: 45000 }); await page.addStyleTag({ content: '#ui{display:none!important}' }); await page.waitForTimeout(60);
    // Half the size in WebP is enough for a card and weighs little.
    const png = (await page.screenshot({ type: 'png' })).toString('base64'), webp = await page.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = 560; c.height = 315; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 560, 315); return c.toDataURL('image/webp', 0.8).split(',')[1]; }, png);
    writeFileSync(`${out}/${track}.webp`, Buffer.from(webp, 'base64')); list[`track:${track}`] = `/kart/pics/${track}.webp`; console.log(track, (webp.length * 0.75 / 1024).toFixed(0), 'KB');
  } catch (e) { console.log(track, 'FAILED', String(e).split('\n')[0]); } finally { await ctx.close(); }
}
// Read again before writing: another run may have added its pictures meanwhile.
writeFileSync(file, JSON.stringify({ ...(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}), ...list })); if (!cdp) await b.close(); process.exit(0);
