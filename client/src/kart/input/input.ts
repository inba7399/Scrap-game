/** All the ways to drive: keyboard, any controller, fingers, and the phone as a steering wheel. One driver per device.
 *  Each frame: poll(), then menuFrame() (nav.ts), then drive() once per tick, then endFrame(). */
import { steerHelp } from '../../../../shared/kart/bot.ts';
import { type Drive, GO_TICK, type KartState, KEY } from '../../../../shared/kart/types.ts';
import type { World } from '../../../../shared/kart/world.ts';
import { device, panel, settings } from '../store.ts';
import { steering, tilt } from './tilt.ts';

export type Brand = 'xbox' | 'ps' | 'switch' | 'other';
/** What a controller button can be given. Menus always use the bottom button for yes and the right one for back. */
export type Action = 'gas' | 'brake' | 'drift' | 'item' | 'look' | 'menu';
export interface Taps { up: boolean; down: boolean; left: boolean; right: boolean; ok: boolean; back: boolean; menu: boolean; emote: number }
interface PadState { steer: number; btn: number; ok: boolean; back: boolean; menu: boolean; up: boolean; down: boolean; left: boolean; right: boolean }

const DRIVE_KEYS: [number, string[]][] = [[KEY.GAS, ['KeyW', 'ArrowUp']], [KEY.BRAKE, ['KeyS', 'ArrowDown']], [KEY.DRIFT, ['Space', 'ShiftLeft', 'ShiftRight']], [KEY.ITEM, ['KeyE', 'Enter', 'NumpadEnter']], [KEY.BACK, ['KeyQ', 'KeyC']]];
const LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight'], MENU = { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: LEFT, right: RIGHT } as const, WAYS = ['up', 'down', 'left', 'right'] as const;
const bitOf = new Map(DRIVE_KEYS.flatMap(([bit, codes]) => codes.map((c) => [c, bit] as const)));
const down = new Set<string>(), hit = new Set<string>();
const coarse = matchMedia('(pointer: coarse)').matches;

/** Written by the buttons on the glass (ui/touch.tsx). steer -1..1, btn: KEY bits. */
export const touch = { steer: 0, /** The two arrows: -1, 0, 1. Eased like keys. */ dir: 0, btn: 0, menu: false };
export let lastUsed: 'keys' | 'pad' | 'touch' = coarse ? 'touch' : 'keys';
export let lastPad = -1;
/** Presses that no tick has seen yet, so that a quick tap between two ticks still counts. */
let latch = 0;
export const latchTouch = (bits: number) => { latch |= bits; };
const listeners = new Set<() => void>();
export const onDevice = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const use = (k: typeof lastUsed, pad = -1) => { if (k === lastUsed && (k !== 'pad' || pad === lastPad)) return; lastUsed = k; if (k === 'pad') lastPad = pad; device.value = k; listeners.forEach((f) => f()); };
device.value = lastUsed;

/** Somebody is moving things right now, so the picture should be smooth. */
let movedAt = -1e9;
export const busy = () => performance.now() - movedAt < 1200;
for (const k of ['pointerdown', 'pointermove', 'keydown'] as const) addEventListener(k, () => { movedAt = performance.now(); }, { capture: true, passive: true });
addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  if (!e.repeat) { hit.add(e.code); down.add(e.code); latch |= bitOf.get(e.code) ?? 0; }
  use('keys');
});
addEventListener('keyup', (e) => down.delete(e.code));
const letGo = () => { down.clear(); latch = 0; touch.steer = touch.dir = touch.btn = 0; };
addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
addEventListener('pointerdown', (e) => use(e.pointerType === 'mouse' ? 'keys' : 'touch'), true);
addEventListener('gamepadconnected', () => listeners.forEach((f) => f()));
addEventListener('gamepaddisconnected', () => { if (lastUsed === 'pad') use(coarse ? 'touch' : 'keys'); listeners.forEach((f) => f()); });

export function brandOf(id: string): Brand {
  const s = id.toLowerCase();
  if (/054c|sony|dualsense|dualshock|playstation|ps[345]/.test(s)) return 'ps';
  if (/057e|nintendo|switch|joy-?con|pro controller/.test(s)) return 'switch';
  if (/045e|xbox|xinput|microsoft/.test(s)) return 'xbox';
  return 'other';
}
export const pads = (): Gamepad[] => (navigator.getGamepads ? [...navigator.getGamepads()].filter((p): p is Gamepad => !!p && p.connected) : []);
/** Gas: right trigger or the bottom button. Brake: left trigger or the right button. Drift: both shoulder buttons, whichever thumb is free. */
export const PAD: Record<Action, number[]> = { gas: [7, 0], brake: [6, 1], drift: [5, 4], item: [2], look: [3], menu: [9] };
const BITS: [Action, number][] = [['gas', KEY.GAS], ['brake', KEY.BRAKE], ['drift', KEY.DRIFT], ['item', KEY.ITEM], ['look', KEY.BACK]];
const now: Record<number, PadState> = {}, before: Record<number, PadState> = {};
let raw: Record<number, boolean[]> = {}, live: number[] = [];
/** Set by the settings screen while it waits for a button. */
export let listen: ((pad: Gamepad, button: number) => void) | null = null;
export const setListen = (f: typeof listen) => { listen = f; };
/** When a press last went to the settings screen: the menus must not act on that same press. */
let heard = -1e9;

function readPad(p: Gamepad): PadState {
  const b = (i: number) => !!p.buttons[i] && (p.buttons[i]!.pressed || p.buttons[i]!.value > 0.25), map = settings.value.pads[p.id] ?? {};
  let x = p.axes[0] ?? 0, btn = 0, u = b(12), d = b(13), l = b(14), r = b(15); const y = -(p.axes[1] ?? 0);
  for (const [k, bit] of BITS) if (map[k] !== undefined ? b(map[k]!) : PAD[k].some(b)) btn |= bit;
  // Controllers the browser does not know often report the cross as one "hat" axis.
  if (p.mapping !== 'standard' && p.axes.length > 9 && Math.abs(p.axes[9]!) <= 1.01) { const h = Math.round(((p.axes[9]! + 1) * 7) / 2); u = h === 7 || h <= 1; r = h >= 1 && h <= 3; d = h >= 3 && h <= 5; l = h >= 5 && h <= 7; }
  const dead = 0.13, a = Math.abs(x); x = a < dead ? 0 : Math.sign(x) * Math.min(1, (a - dead) / (0.94 - dead));
  return { steer: l === r ? x : r ? 1 : -1, btn, ok: b(0), back: b(1), menu: map.menu !== undefined ? b(map.menu) : b(9), up: u || y > 0.55, down: d || y < -0.55, left: l || x < -0.55, right: r || x > 0.55 };
}

/** Call once at the start of a frame. */
export function poll() {
  const fresh: Record<number, boolean[]> = {}, list = pads(); live = list.map((p) => p.index);
  for (const p of list) {
    const i = p.index, q = readPad(p); before[i] = now[i] ?? q; now[i] = q; latch |= q.btn & ~before[i]!.btn;
    fresh[i] = p.buttons.map((b) => b.pressed || b.value > 0.5);
    const n = fresh[i]!.findIndex((v, k) => v && !raw[i]?.[k]);
    if (n >= 0 && listen && raw[i]) { heard = performance.now(); listen(p, n); }
    if (n >= 0 || q.left || q.right || q.up || q.down) { movedAt = performance.now(); use('pad', i); }
  }
  raw = fresh;
}
/** Call once at the end of a frame. */
export function endFrame() { hit.clear(); touch.menu = false; }

const any = (codes: readonly string[]) => codes.some((c) => down.has(c));
/** Keys know only left and right: they run to full lock in about an eighth of a second and back faster. Everything else goes through as it is. */
let eased = 0; const out: Drive = { steer: 0, btn: 0 };
/** What the driver does in this tick. The same object every time: copy it if you keep it. w, k, n: the world, our kart and its place in w.karts; without them there is no help with steering. */
export function drive(w?: World, k?: KartState, n = 0): Drive {
  const on = panel.value === 'none', dir = on ? (any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0) || touch.dir : 0;
  const by = (dir && dir * eased >= 0 ? 8 : 15) / 60; eased = dir > eased ? Math.min(dir, eased + by) : Math.max(dir, eased - by);
  let steer = eased, btn = 0;
  if (on) {
    btn = latch; for (const [bit, codes] of DRIVE_KEYS) if (any(codes)) btn |= bit;
    for (const i of live) { btn |= now[i]!.btn; steer += now[i]!.steer; }
    if (lastUsed === 'touch') { btn |= touch.btn; steer += steering.value === 'tilt' ? tilt.value : touch.steer; if (settings.value.autoGas) btn = auto(btn, w ? w.tick - GO_TICK : 1); }
    if (settings.value.assist && w && k) steer = steerHelp(w, k, n, Math.max(-1, Math.min(1, steer)));
  }
  latch = 0; out.steer = Math.round(Math.max(-1, Math.min(1, steer)) * 127); out.btn = btn; return out;
}

/** Gas by itself. Before GO (t < 0) holding it too long would only spin the wheels: there it comes late enough for a good start, and Drift stands in for the gas to try a perfect one. */
const auto = (btn: number, t: number) => (t < 0 ? (btn & KEY.DRIFT || t > -20 ? KEY.GAS : 0) : btn & KEY.BRAKE ? btn : btn | KEY.GAS);

const hold = new Map<string, number>();
/** Arrow keys and sticks repeat while they are held. */
function repeat(key: string, on: boolean, was: boolean, t: number): boolean {
  if (!on) { hold.delete(key); return false; }
  if (!was || !hold.has(key)) { hold.set(key, t + 280); return true; }
  if (t > hold.get(key)!) { hold.set(key, t + 65); return true; }
  return false;
}
/** Presses since the last frame, for menus. */
export function taps(): Taps {
  const t = performance.now(), o: Taps = { up: false, down: false, left: false, right: false, ok: false, back: false, menu: touch.menu, emote: 0 };
  if (listen || t - heard < 250) return o;
  for (const d of WAYS) for (const c of MENU[d]) o[d] = repeat(c, down.has(c) || hit.has(c), !hit.has(c), t) || o[d];
  o.ok = ['Space', 'Enter', 'NumpadEnter'].some((c) => hit.has(c)); o.menu ||= hit.has('Escape'); o.back = hit.has('Escape') || hit.has('Backspace');
  for (let n = 1; n <= 4; n++) if (hit.has(`Digit${n}`)) o.emote = n;
  for (const i of live) {
    const q = now[i]!, b = before[i]!;
    for (const d of WAYS) o[d] = repeat(`p${i}${d}`, q[d], b[d], t) || o[d];
    for (const k of ['ok', 'back', 'menu'] as const) o[k] ||= q[k] && !b[k];
  }
  return o;
}

/** strong 0..1. The controller in use, or the phone itself. */
export function rumble(strong: number, ms: number) {
  if (!settings.value.rumble) return;
  if (lastUsed === 'touch') { try { navigator.vibrate?.(Math.round(Math.min(60, ms * strong))); } catch { /* not allowed */ } return; }
  if (lastUsed !== 'pad') return;
  for (const p of pads()) if (p.index === lastPad) void (p as Gamepad & { vibrationActuator?: { playEffect(t: string, o: object): Promise<unknown> } }).vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: Math.min(1, strong * 1.3) })?.catch?.(() => {});
}
