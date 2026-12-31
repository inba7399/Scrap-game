// Runs a heavy program when it is its turn, so that this PC stays usable: node tools/turn.mjs <command> [args...]
// At most two heavy programs at a time (SLOTS), and only while enough memory is free (NEED, in MB).
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { freemem } from 'node:os';
import { join } from 'node:path';
const SLOTS = Number(process.env.SLOTS ?? 2), NEED = Number(process.env.NEED ?? 900), dir = 'node_modules/.cache/turns'; mkdirSync(dir, { recursive: true });
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const take = () => { for (let i = 0; i < SLOTS; i++) { const d = join(dir, `slot${i}`); try { mkdirSync(d); writeFileSync(join(d, 'pid'), String(process.pid)); return d; } catch { try { const pid = Number(readFileSync(join(d, 'pid'), 'utf8')); if (pid && !alive(pid)) rmSync(d, { recursive: true, force: true }); } catch { /* being made right now */ } } } return null; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), t0 = Date.now(); let slot = null, told = false;
for (;;) {
  if (freemem() / 1048576 > NEED || Date.now() - t0 > 240_000) slot = take(); if (slot) break;
  if (!told && Date.now() - t0 > 3000) { told = true; console.error(`waiting for my turn (${Math.round(freemem() / 1048576)} MB free)`); } await sleep(300 + Math.random() * 400);
}
const free = () => { if (slot) { rmSync(slot, { recursive: true, force: true }); slot = null; } };
const [cmd, ...args] = process.argv.slice(2), kid = spawn(cmd === 'node' ? process.execPath : cmd, args, { stdio: 'inherit' });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => kid.kill());
process.on('exit', free); kid.on('error', (e) => { console.error(String(e)); free(); process.exit(1); }); kid.on('exit', (c) => { free(); process.exit(c ?? 1); });
