/** Steering by turning the phone like a steering wheel. The first half is plain maths without a browser (tests/kart-input.test.ts). */
import { computed, signal } from '@preact/signals';
import { settings } from '../store.ts';

const RAD = Math.PI / 180, clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** Where the sky is, length 1. In the phone's own axes: x to its right edge, y to its upper edge, z out of the glass, all as if it were held upright. */
export interface Up { x: number; y: number; z: number }
/** deviceorientation: beta and gamma in degrees. The compass angle does not matter. */
export const upFromAngles = (beta: number, gamma: number): Up => ({ x: -Math.cos(beta * RAD) * Math.sin(gamma * RAD), y: Math.sin(beta * RAD), z: Math.cos(beta * RAD) * Math.cos(gamma * RAD) });
/** devicemotion: accelerationIncludingGravity. iPhones report it the other way round. null: free fall or no sensor. */
export function upFromGravity(x: number, y: number, z: number, iphone: boolean): Up | null { const l = Math.hypot(x, y, z) * (iphone ? -1 : 1); return Math.abs(l) > 2 ? { x: x / l, y: y / l, z: z / l } : null; }
/** The same in the axes of the picture: x to the right of the picture, y to its upper edge. angle: screen.orientation.angle. */
export function toScreen(u: Up, angle: number): Up { const c = Math.cos(angle * RAD), s = Math.sin(angle * RAD); return { x: c * u.x - s * u.y, y: s * u.x + c * u.y, z: u.z }; }
/** How much the phone is held like a wheel (1) and how much like a tray (0), from the height of the glass normal. */
export const wheelness = (z: number) => { const f = clamp((0.94 - Math.abs(z)) / 0.17, 0, 1); return f * f * (3 - 2 * f); };
/** Turned to the right in degrees. As a wheel: the turn of the picture on the glass. As a tray: how far its right edge is down. hold: see wheelness. */
export function rollOf(u: Up, hold: number): number {
  const tray = Math.atan2(-u.x, Math.hypot(u.y, u.z)) / RAD; if (hold <= 0) return tray;
  return tray + (Math.atan2(-u.x, u.y) / RAD - tray) * hold;
}
export const LOCK = 32, DEAD = 1.5;
/** Degrees to steering, -1..1: a small rest zone, finer in the middle, all of it at LOCK degrees (less with more sensitivity). */
export function steerOf(deg: number, sense: number): number { const x = clamp((Math.abs(deg) - DEAD) / (LOCK / clamp(sense, 0.3, 3) - DEAD), 0, 1); return Math.sign(deg) * x ** 1.25 || 0; }

/* ---------- the sensor ---------- */
/** off: not asked for yet. ask: no numbers yet, and this browser wants a tap before it gives any. wait: no numbers yet. */
export type TiltState = 'off' | 'ask' | 'wait' | 'on' | 'refused' | 'missing' | 'insecure';
type Asks = { requestPermission?: () => Promise<string> };
export const tiltState = signal<TiltState>('off');
/** What really steers on this phone: without a working sensor the stick takes over by itself. */
export const steering = computed(() => (settings.value.steering === 'tilt' && !['on', 'wait'].includes(tiltState.value) ? 'stick' : settings.value.steering));
/** Where the switch is. Brave keeps it off for every page, other browsers only if somebody said no once. */
const HOW = () => (iphone() ? 'Close this tab, open the page again and choose Allow.' : 'Tap the sign beside the address, then Permissions or Site settings, allow Motion sensors and load the page again.');
/** What to tell the player, or nothing. */
export const tiltNote = computed(() => (settings.value.steering !== 'tilt' ? '' : ({ off: '', ask: '', wait: '', on: '', refused: `The motion sensor is switched off for this page, so you steer with the stick. ${HOW()}`, missing: `No signal from the motion sensor, so you steer with the stick. ${HOW()}`, insecure: 'Tilt steering needs a secure page (https). Here you steer with the stick.' })[tiltState.value]));
/** -1..1, and the turn in degrees against the neutral position for the gauge. */
export const tilt = { value: 0, angle: 0 };

let raw = 0, zero = 0, hold = -1, smooth = 0, at = 0, seenAngles = -1e9, turned = -1, listening = false, timer = 0;
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** How far the picture is turned against the phone. The old property is the reliable one on iPhones. */
const angleNow = () => { const w = (window as unknown as { orientation?: number }).orientation; return ((((iphone() ? w : undefined) ?? screen.orientation?.angle ?? w ?? 0) % 360) + 360) % 360; };
const events = () => [window.DeviceOrientationEvent, window.DeviceMotionEvent] as unknown as (Asks | undefined)[];

function take(up: Up, slow: number) {
  const t = performance.now(), dt = Math.min(0.1, (t - at) / 1000); if (dt < 0.013) return; at = t; // 60 a second is plenty
  const a = angleNow(), u = toScreen(up, a); if (a !== turned) { turned = a; zero = 0; hold = -1; }
  const w = wheelness(u.z), first = hold < 0; if (first) hold = w; else hold += (w - hold) * (1 - Math.exp(-dt / (Math.abs(raw - zero) < 10 ? 1 : 6)));
  raw = rollOf(u, hold);
  // Nobody holds a phone perfectly level: while driving about straight, the middle follows very slowly.
  if (Math.abs(raw - zero) < 6) { const z = zero + (raw - zero) * (1 - Math.exp(-dt / 15)); if (Math.abs(z) <= Math.max(12, Math.abs(zero))) zero = z; }
  const deg = (raw - zero) * (settings.value.tiltFlip ? -1 : 1); smooth = first ? deg : smooth + (deg - smooth) * (1 - Math.exp(-dt / slow));
  tilt.angle = smooth; tilt.value = steerOf(smooth, settings.value.tiltSense); if (tiltState.value !== 'on') tiltState.value = 'on';
}
function onAngles(e: DeviceOrientationEvent) { if (e.beta === null || e.gamma === null || (!e.beta && !e.gamma)) return; seenAngles = performance.now(); take(upFromAngles(e.beta, e.gamma), 0.022); }
/** Only when the other event brings nothing: this one feels every shake, so it is smoothed a little more. */
function onMotion(e: DeviceMotionEvent) { if (performance.now() - seenAngles < 500) return; const g = e.accelerationIncludingGravity; if (!g || g.x === null || g.y === null || g.z === null) return; const u = upFromGravity(g.x, g.y, g.z, iphone()); if (u) take(u, 0.045); }
/** Numbers that come are the best answer: take() then says 'on', whatever was the state before. */
function listen(state: 'ask' | 'wait') {
  if (!listening) { listening = true; addEventListener('deviceorientation', onAngles); addEventListener('devicemotion', onMotion); }
  tiltState.value = state; clearTimeout(timer); if (state === 'wait') timer = window.setTimeout(() => { if (tiltState.value === 'wait') tiltState.value = 'missing'; }, 2500);
}
let asking = false, tapped = false;
/** Call at the start on phones, and when somebody chooses tilt. */
export function startTilt() {
  if (tiltState.value === 'on' || tiltState.value === 'wait') return;
  if (!isSecureContext) { tiltState.value = 'insecure'; return; }
  if (!events().some(Boolean)) { tiltState.value = 'missing'; return; }
  // Having the question does not mean that it must be asked: Chrome has it too since 2026 and gives the numbers without it. So listen in any case.
  if (!events().some((e) => e?.requestPermission)) { listen('wait'); return; }
  listen('ask');
  // iPhones give nothing before a tap. Any tap will do, nobody has to find a button for it. Before everything else, because going to full screen uses the tap up.
  if (!tapped) { tapped = true; addEventListener('click', () => { if (tiltState.value === 'ask' && settings.value.steering === 'tilt') void askTilt(); }, true); }
}
/** Must run inside a tap: only then an iPhone shows its question. */
export async function askTilt(): Promise<boolean> {
  if (!isSecureContext || !events().some(Boolean)) { startTilt(); return false; } if (asking) return false; asking = true;
  try {
    const said = await Promise.all(events().map((e) => e?.requestPermission?.())), ok = said.every((q) => q === undefined) || said.includes('granted');
    if ((tiltState.value as TiltState) === 'on') return true; if (ok) listen('wait'); else tiltState.value = 'refused'; return ok;
  } catch { if (tiltState.value !== 'on') tiltState.value = 'ask'; return false; } // it did not count as a tap: the next one will
  finally { asking = false; }
}
/** "This is straight ahead": the way the phone is held right now. */
export function centreTilt() { zero = clamp(raw, -30, 30); hold = -1; smooth = 0; tilt.angle = tilt.value = 0; }
/** While the start lights are on: take over a slightly crooked hold, but not a wheel that is already turned for the first bend. */
export function settleTilt() { if (tiltState.value === 'on' && Math.abs(raw) < 14) zero += (raw - zero) * 0.5; }
/** For the demo page: pretend the phone is turned. */
export function fakeTilt(deg: number) { tiltState.value = 'on'; tilt.angle = deg; tilt.value = steerOf(deg, settings.value.tiltSense); }
