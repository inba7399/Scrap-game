// Saves the menu pictures (parts, characters, courses) that a PC draws by itself, so that phones only have to load them.
// node tools/build-pictures.mjs [address]   The game must be running. Needs an installed Chrome.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const page = await b.newPage({ viewport: { width: 960, height: 540 } }); await page.goto((process.argv[2] ?? 'http://localhost:8787') + '/?debug', { waitUntil: 'commit' });
  await page.waitForFunction(() => window.pictures && Object.keys(window.pictures.value).length > 0, null, { timeout: 40000 });
  // Done when nothing new has come for three seconds.
  let n = 0, still = 0; while (still < 6) { await page.waitForTimeout(500); const k = await page.evaluate(() => Object.keys(window.pictures.value).length); still = k === n ? still + 1 : 0; n = k; }
  const all = await page.evaluate(() => window.pictures.value); writeFileSync('client/public/pics.json', JSON.stringify(Object.fromEntries(Object.entries(all).sort(([p], [q]) => (p < q ? -1 : 1)))));
  console.log(n, 'pictures,', Math.round(JSON.stringify(all).length / 1024), 'KB');
} finally { await b.close(); }
