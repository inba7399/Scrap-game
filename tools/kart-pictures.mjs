// Takes the small pictures of the cars and the tracks for the menus from the real models: client/public/kart/pics.json, read by pictures() in view.ts.
// With `npm run dev` running: node tools/kart-pictures.mjs [cars] [tracks] [car:<n>] [track:<id>[@<tick>]] ...   Without names: everything.
// CDP=9333 uses a browser that already runs (node tools/shot.mjs --serve). OUT=<folder> writes somewhere else, to look at first.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
/** Cars in the order of CARS in shared/kart/types.ts, each in the colour that suits it. */
const CARS = [['blaze', 0], ['twin', 1], ['hauler', 2], ['arrow', 3], ['gecko', 4], ['ratty', 5], ['wasp', 6], ['fin', 7]];
/** Tick at which each track is taken: a good view of it with cars in the picture. */
const AT = { bunk: 620, books: 1490, spiral: 1485, shark: 4090, neon: 810, dino: 1530 };
const args = process.argv.slice(2), want = args.flatMap((a) => (a === 'cars' ? CARS.map((_, i) => `car:${i}`) : a === 'tracks' ? Object.keys(AT).map((t) => `track:${t}`) : [a])), all = want.length ? want : [...CARS.map((_, i) => `car:${i}`), ...Object.keys(AT).map((t) => `track:${t}`)];
const out = process.env.OUT ?? 'client/public/kart', file = join(out, 'pics.json'), list = {}, base = process.env.URL ?? 'http://localhost:5180'; mkdirSync(join(out, 'pics'), { recursive: true });
const cdp = process.env.CDP, b = cdp ? await chromium.connectOverCDP(`http://127.0.0.1:${cdp}`) : await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const shot = async (page) => (await page.screenshot({ type: 'png' })).toString('base64'), save = (name, as, webp) => { writeFileSync(join(out, 'pics', `${as}.webp`), Buffer.from(webp, 'base64')); list[name] = `/kart/pics/${as}.webp`; console.log(name, (webp.length * 0.75 / 1024).toFixed(0), 'KB'); };
let bad = 0;
for (const name of all) {
  const [kind, rest] = name.split(':'), car = kind === 'car', ctx = await b.newContext({ viewport: car ? { width: 1200, height: 800 } : { width: 960, height: 540 } }), page = await ctx.newPage();
  try {
    if (car) {
      const [id, paint] = CARS[Number(rest)]; await page.goto(`${base}/kartlab.html?model=cars.${id}&paint=${paint}&cut=1&yaw=38&h=0.34&dist=3.9`); await page.waitForFunction(() => window.lab?.ready, null, { timeout: 30000 }); await page.addStyleTag({ content: '#say{display:none!important}body{background:#000!important}' });
      // In front of black, in front of white, and white alone: what the white shows through is how clear the picture is there.
      const look = async (white, there) => { await page.evaluate(([w, t]) => { lab.pipe.back.setScalar(w ? 8 : 0); lab.rig.root.visible = t; }, [white, there]); await page.waitForTimeout(250); return shot(page); }, black = await look(0, true), white = await look(1, true), none = await look(1, false);
      save(name, `car-${id}`, await page.evaluate(async (three) => {
        const read = async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height); }, [B, W, N] = await Promise.all(three.map(read)), w = B.width, h = B.height, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), o = x.createImageData(w, h); let x0 = w, x1 = 0, y0 = h, y1 = 0;
        for (let i = 0; i < w * h; i++) { const q = i * 4; let a = 1 - (W.data[q] + W.data[q + 1] + W.data[q + 2] - B.data[q] - B.data[q + 1] - B.data[q + 2]) / (N.data[q] + N.data[q + 1] + N.data[q + 2]); a = a < 0.06 ? 0 : a > 0.94 ? 1 : a; for (let k = 0; k < 3; k++) o.data[q + k] = a ? B.data[q + k] / a : 0; o.data[q + 3] = a * 255; if (a > 0.3) { const X = i % w, Y = (i / w) | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } }
        // The car fills the picture, whatever its size.
        x.putImageData(o, 0, 0); const k = Math.min(312 / (x1 - x0), 206 / (y1 - y0)), t = document.createElement('canvas'); t.width = 320; t.height = 214; const y = t.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(c, x0, y0, x1 - x0, y1 - y0, 160 - ((x1 - x0) * k) / 2, 107 - ((y1 - y0) * k) / 2, (x1 - x0) * k, (y1 - y0) * k); return t.toDataURL('image/webp', 0.86).split(',')[1];
      }, [black, white, none]));
    } else if (kind === 'track') {
      const [id, at] = rest.split('@'); await page.goto(`${base}/kartlab.html?race=${id}&from=${at ?? AT[id] ?? 620}&q=high`); await page.waitForFunction(() => window.lab?.ready, null, { timeout: 40000 }); await page.addStyleTag({ content: 'body>*:not(canvas#view){display:none!important}' }); await page.waitForTimeout(900);
      // Half the size in WebP is enough for a card and weighs little.
      save(name, id, await page.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = 560; c.height = 315; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 560, 315); return c.toDataURL('image/webp', 0.8).split(',')[1]; }, await shot(page)));
    } else throw new Error('only car:<n> and track:<id>');
  } catch (e) { bad++; console.log(name, 'FAILED', String(e).split('\n')[0]); } finally { await ctx.close(); }
}
// Read before writing: what was not taken this time stays. Names of things that are gone are dropped.
const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}; for (const k in old) if (!existsSync(join(out, old[k].replace('/kart/', '')))) delete old[k];
writeFileSync(file, JSON.stringify({ ...old, ...list })); if (!cdp) await b.close(); process.exit(bad ? 1 : 0);
