/** All the ways to play: keyboard (one or two people), any controller, touch.
 *  A racer listens to a "source"; the first racer on a device also hears everything nobody else took. */
import { BTN } from '../../../shared/const.ts';
import type { InputFrame } from '../../../shared/protocol.ts';
import { settings } from '../store.ts';

export type Source = 'any' | 'arrows' | `pad${number}`;
export type Brand = 'xbox' | 'ps' | 'switch' | 'other';
export type Action = 'jump' | 'sprint' | 'gadget' | 'turn' | 'back' | 'menu' | 'emote';
/** Buttons pressed since the last frame, for menus and building. */
export interface Taps { up: boolean; down: boolean; left: boolean; right: boolean; ok: boolean; back: boolean; turn: boolean; turnBack: boolean; menu: boolean; emote: number }
interface PadState { x: number; y: number; jump: boolean; sprint: boolean; gadget: boolean; ok: boolean; back: boolean; turn: boolean; turnBack: boolean; menu: boolean; emote: number; up: boolean; down: boolean; left: boolean; right: boolean }
export type PadMap = Partial<Record<Action, number>>;

const KEYS = {
  left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['Space'], sprint: ['ShiftLeft', 'KeyK'], gadget: ['KeyE', 'KeyF'], turn: ['KeyR', 'KeyE'], turnBack: ['KeyQ'],
};
const ARROWS = { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['Enter', 'Slash', 'NumpadEnter', 'KeyZ'], sprint: ['ShiftRight', 'ControlRight'], gadget: ['Period', 'KeyX'], turn: ['Comma', 'KeyC'], turnBack: [] as string[] };
const down = new Set<string>(), hit = new Set<string>();

export const touch = { on: false, x: 0, y: 0, jump: false, sprint: false, gadget: false, taps: new Set<'turn' | 'ok' | 'menu'>() };
export let lastUsed: 'keys' | 'pad' | 'touch' = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
export let lastPad: number = -1;
const listeners = new Set<() => void>();
export const onDevice = (f: () => void) => { listeners.add(f); return () => listeners.delete(f); };
const use = (k: typeof lastUsed, pad = -1) => { if (k === lastUsed && (k !== 'pad' || pad === lastPad)) return; lastUsed = k; if (k === 'pad') lastPad = pad; listeners.forEach((f) => f()); };

/** Somebody is moving things right now, so the picture should be smooth. */
let movedAt = -1e9;
export const busy = () => performance.now() - movedAt < 1200;
for (const k of ['pointerdown', 'pointermove', 'keydown'] as const) addEventListener(k, () => { movedAt = performance.now(); }, { capture: true, passive: true });
addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'Slash'].includes(e.code)) e.preventDefault();
  if (!e.repeat) { hit.add(e.code); down.add(e.code); }
  use('keys');
});
addEventListener('keyup', (e) => down.delete(e.code));
addEventListener('blur', () => { down.clear(); touch.x = touch.y = 0; touch.jump = touch.sprint = touch.gadget = false; });
addEventListener('pointerdown', (e) => use(e.pointerType === 'mouse' ? 'keys' : 'touch'), true);
addEventListener('gamepadconnected', () => listeners.forEach((f) => f()));
addEventListener('gamepaddisconnected', () => { if (lastUsed === 'pad') lastUsed = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; listeners.forEach((f) => f()); });

export function brandOf(id: string): Brand {
  const s = id.toLowerCase();
  if (/054c|sony|dualsense|dualshock|playstation|ps[345]/.test(s)) return 'ps';
  if (/057e|nintendo|switch|joy-?con|pro controller/.test(s)) return 'switch';
  if (/045e|xbox|xinput|microsoft/.test(s)) return 'xbox';
  return 'other';
}
export const pads = (): Gamepad[] => (navigator.getGamepads ? [...navigator.getGamepads()].filter((p): p is Gamepad => !!p && p.connected) : []);
export const padOf = (s: Source) => (s.startsWith('pad') ? pads().find((p) => p.index === Number(s.slice(3))) : undefined);

const DEFAULT: Record<Action, number[]> = { jump: [0], sprint: [7, 6], gadget: [2, 5], turn: [2, 5], back: [1], menu: [9], emote: [3] };
const now: Record<number, PadState> = {}, before: Record<number, PadState> = {};
let raw: Record<number, boolean[]> = {};
/** Set by the settings screen while it waits for a button. */
export let listen: ((pad: Gamepad, button: number) => void) | null = null;
export const setListen = (f: typeof listen) => { listen = f; };
/** When a press last went to the settings screen: the game must not act on that same press. */
export let heard = -1e9;

function readPad(p: Gamepad): PadState {
  const b = (i: number) => !!p.buttons[i] && (p.buttons[i]!.pressed || p.buttons[i]!.value > 0.45);
  const map = settings.value.pads[p.id] ?? {}, a = (k: Action) => (map[k] !== undefined ? b(map[k]!) : DEFAULT[k].some(b));
  let x = p.axes[0] ?? 0, y = -(p.axes[1] ?? 0), u = b(12), d = b(13), l = b(14), r = b(15);
  // Controllers the browser does not know often report the cross as one "hat" axis.
  if (p.mapping !== 'standard' && p.axes.length > 9 && Math.abs(p.axes[9]!) <= 1.01) { const h = Math.round(((p.axes[9]! + 1) * 7) / 2); u = h === 7 || h <= 1; r = h >= 1 && h <= 3; d = h >= 3 && h <= 5; l = h >= 5 && h <= 7; }
  const len = Math.hypot(x, y), dead = 0.22;
  if (len < dead) x = y = 0; else { const k = Math.min(1, (len - dead) / (0.92 - dead)) / len; x *= k; y *= k; }
  if (l || r) x = r ? 1 : -1; if (u || d) y = u ? 1 : -1;
  return { x, y, jump: a('jump'), sprint: a('sprint'), gadget: a('gadget'), ok: a('jump'), back: a('back'), turn: a('turn'), turnBack: map.turn === undefined && b(4), menu: a('menu'), emote: a('emote') ? 1 : 0, up: y > 0.55, down: y < -0.55, left: x < -0.55, right: x > 0.55 };
}

const claimed = new Set<Source>();
export const claim = (list: Source[]) => { claimed.clear(); list.forEach((s) => claimed.add(s)); };
const mine = (s: Source) => (s === 'any' ? pads().filter((p) => !claimed.has(`pad${p.index}`)).map((p) => p.index) : s === 'arrows' ? [] : [Number(s.slice(3))]);
const sets = (s: Source) => (s === 'arrows' ? [ARROWS] : s === 'any' ? (claimed.has('arrows') ? [KEYS] : [KEYS, ARROWS]) : []);

/** Call once at the start of a frame. */
export function poll() {
  const fresh: Record<number, boolean[]> = {};
  for (const p of pads()) {
    before[p.index] = now[p.index] ?? readPad(p); now[p.index] = readPad(p);
    fresh[p.index] = p.buttons.map((b) => b.pressed);
    const q = now[p.index]!, i = fresh[p.index]!.findIndex((v, k) => v && !raw[p.index]?.[k]);
    if (i >= 0 && listen && raw[p.index]) { heard = performance.now(); listen(p, i); }
    if (i >= 0 || Math.abs(q.x) > 0.5 || Math.abs(q.y) > 0.5) { movedAt = performance.now(); use('pad', p.index); }
  }
  raw = fresh;
}
/** Call once at the end of a frame. */
export function endFrame() { hit.clear(); touch.taps.clear(); }

const any = (codes: string[], set: Set<string>) => codes.some((c) => set.has(c));
export function frame(s: Source): InputFrame {
  let x = 0, y = 0, jump = false, sprint = false, gadget = false;
  for (const k of sets(s)) {
    x += (any(k.right, down) ? 1 : 0) - (any(k.left, down) ? 1 : 0); y += (any(k.up, down) ? 1 : 0) - (any(k.down, down) ? 1 : 0);
    // A quick tap between two frames still counts.
    sprint ||= any(k.sprint, down); jump ||= any(k.jump, down) || any(k.jump, hit); gadget ||= any(k.gadget, down) || any(k.gadget, hit);
  }
  for (const i of mine(s)) { const p = now[i]; if (!p) continue; x += p.x; y += p.y; jump ||= p.jump; sprint ||= p.sprint; gadget ||= p.gadget; }
  if (s === 'any') { x += touch.x; y += touch.y; jump ||= touch.jump; sprint ||= touch.sprint; gadget ||= touch.gadget; }
  // "Always sprint" turns the button around: hold it to go slowly. The stick on the glass has its own way to tell.
  if (settings.value.autoSprint && !(s === 'any' && touch.x)) sprint = !sprint;
  const q = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 127);
  return { mx: q(x), my: q(y), btn: (jump ? BTN.JUMP : 0) | (sprint ? BTN.SPRINT : 0) | (gadget ? BTN.GADGET : 0) };
}
const hold = new Map<string, number>();
/** Arrow keys and sticks repeat while they are held. */
function repeat(key: string, on: boolean, was: boolean, t: number): boolean {
  if (!on) { hold.delete(key); return false; }
  if (!was || !hold.has(key)) { hold.set(key, t + 280); return true; }
  if (t > hold.get(key)!) { hold.set(key, t + 65); return true; }
  return false;
}
export function taps(s: Source): Taps {
  const t = performance.now(), o: Taps = { up: false, down: false, left: false, right: false, ok: false, back: false, turn: false, turnBack: false, menu: false, emote: 0 };
  for (const k of sets(s)) {
    for (const d of ['up', 'down', 'left', 'right'] as const) for (const c of k[d]) o[d] = repeat(c, down.has(c) || hit.has(c), !hit.has(c), t) || o[d];
    o.ok ||= any(k.jump, hit); o.turn ||= any(k.turn, hit); o.turnBack ||= any(k.turnBack, hit);
  }
  for (const i of mine(s)) {
    const p = now[i], b = before[i]; if (!p || !b) continue;
    for (const d of ['up', 'down', 'left', 'right'] as const) o[d] = repeat(`p${i}${d}`, p[d], b[d], t) || o[d];
    for (const k of ['ok', 'back', 'turn', 'turnBack', 'menu'] as const) o[k] ||= p[k] && !b[k];
    if (p.emote && !b.emote) o.emote = 1;
  }
  if (s === 'any') { o.menu ||= hit.has('Escape') || touch.taps.has('menu'); o.back ||= hit.has('Escape') || hit.has('Backspace'); o.ok ||= touch.taps.has('ok'); o.turn ||= touch.taps.has('turn'); for (let n = 1; n <= 4; n++) if (hit.has(`Digit${n}`)) o.emote = n; }
  return o;
}
/** Controllers that nobody uses yet and that just pressed their main button: they want to join. */
export const joiners = (): number[] => pads().filter((p) => !claimed.has(`pad${p.index}`) && now[p.index]?.ok && !before[p.index]?.ok).map((p) => p.index);

export function rumble(s: Source, strong: number, ms: number) {
  if (!settings.value.rumble) return;
  const list = s === 'any' ? mine(s) : padOf(s) ? [padOf(s)!.index] : [];
  for (const p of pads()) if (list.includes(p.index)) void (p as Gamepad & { vibrationActuator?: { playEffect(t: string, o: object): Promise<unknown> } }).vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: Math.min(1, strong * 1.3) })?.catch?.(() => {});
  if (s === 'any' && lastUsed === 'touch') navigator.vibrate?.(Math.min(60, ms * strong));
}
