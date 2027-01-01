/** Die-Cast Dash: everything the screens show, and everything they can ask for.
 *  The game and the network write the signals, the screens read them; the screens call `act`. */
import { computed, signal } from '@preact/signals';
import type { KartRoom, KartSeat, RoomSettings } from '../../../shared/kart/protocol.ts';
import { CARS, PAINTS } from '../../../shared/kart/types.ts';
import type { Rate } from '../pace.ts';

export type Quality = 'auto' | 'low' | 'medium' | 'high';
export type Steering = 'tilt' | 'stick' | 'buttons';
export interface Settings {
  name: string; paint: number; car: number; music: number; sfx: number; quality: Quality; /** Phones: pictures a second. */ rate: Rate; rumble: boolean; shake: boolean;
  /** Phones: how to steer. */ steering: Steering; /** 0.5 .. 2 */ tiltSense: number; tiltFlip: boolean; /** Gas by itself. Always on for touch unless switched off. */ autoGas: boolean; /** Helps to stay on the road. */ assist: boolean; touchFlip: boolean; touchSize: number;
  pads: Record<string, Partial<Record<string, number>>>; seenHelp: boolean;
}
const BASE: Settings = { name: '', paint: 0, car: 0, music: 0.6, sfx: 0.8, quality: 'auto', rate: 'full', rumble: true, shake: true, steering: 'tilt', tiltSense: 1, tiltFlip: false, autoGas: true, assist: false, touchFlip: false, touchSize: 1, pads: {}, seenHelp: false };
const read = (key: string) => { try { return JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<Settings>; } catch { return {}; } };
const start: Settings = { ...BASE, name: read('ss-settings').name ?? '', ...read('pp-settings') };
/** What an older version left there may be out of range. */ if (!CARS[start.car]) start.car = 0; if (!PAINTS[start.paint]) start.paint = 0;
export const settings = signal<Settings>(start);
export const setSettings = (s: Partial<Settings>) => { settings.value = { ...settings.value, ...s }; try { localStorage.setItem('pp-settings', JSON.stringify(settings.value)); } catch { /* private mode */ } };

export const loading = signal({ f: 0, ready: false });
/** null: the title screen. */ export const room = signal<KartRoom | null>(null);
/** Our seat number, 0 without a room. */ export const me = signal(0);
export const line = signal<'none' | 'connecting' | 'open' | 'lost'>('none');
export const offline = signal(false); export const ping = signal(0); export const fps = signal(0);
export const toasts = signal<{ id: number; text: string }[]>([]);
/** What lies on top of the screen. garage: car and lacquer. tracks: track and speed. rules: the cup. */
export type Panel = 'none' | 'pause' | 'settings' | 'help' | 'garage' | 'tracks' | 'rules';
export const panel = signal<Panel>('none');
export const device = signal<'keys' | 'pad' | 'touch'>('keys');
/** Seconds left in this phase, ten times a second. */ export const left = signal(0);
export const seatOf = (id: number): KartSeat | undefined => room.value?.seats.find((q) => q.id === id);
export const mySeat = computed(() => room.value?.seats.find((q) => q.id === me.value));
export const isHost = computed(() => !!room.value && room.value.host === me.value);

/** The race as our driver sees it. Written about 20 times a second, single fields as signals so that only what changes is drawn again. */
export const hud = {
  place: signal(1), of: signal(6), lap: signal(1), laps: signal(3), /** Units a second. */ speed: signal(0), top: signal(25), /** Gold wheels collected, 0..10. */ wheels: signal(0),
  /** Item number in hand (0 none), uses left, rolling: it is still being drawn. */ item: signal(0), uses: signal(0), rolling: signal(false),
  /** 0..3 drift boost that is ready. */ tier: signal(0), boost: signal(false), draft: signal(false), wrong: signal(false),
  /** Ticks left of the force field, of Overdrive, and of being small after a storm. */ shield: signal(0), gold: signal(0), zap: signal(0),
  /** Race time in ticks, and our best lap. */ time: signal(0), best: signal(0),
  /** 0: no light, 1..3: lights, 4: GO. -1: hidden. */ light: signal(-1), done: signal(false),
  /** A rocket hunts us: distance in units, 0 none. */ alarm: signal(0),
};
/** For the little map: one entry per car, positions in track units. Written every frame, not a signal; the map draws itself on a canvas. */
export const map = { karts: [] as { id: number; x: number; z: number; yaw: number; place: number; out: boolean }[], things: [] as { kind: number; x: number; z: number }[] };
/** Newest first: who did what to whom. */ export const feed = signal<{ id: number; text: string; color: string }[]>([]);
/** Pictures taken of the real models: 'car:<n>', 'track:<id>'. What is missing is drawn (ui/art.ts, ui/map.ts). */ export const pictures = signal<Record<string, string>>({});
let n = 0;
export function toast(text: string) { const id = ++n; toasts.value = [...toasts.value.slice(-2), { id, text }]; setTimeout(() => { toasts.value = toasts.value.filter((t) => t.id !== id); }, 3200); }

/** What the screens can ask for. The game fills these in at the start. */
export interface Actions {
  create(): void; join(code: string): void; /** On this device only, against bots, without internet. */ solo(): void; leave(): void;
  /** Car, lacquer or name changed. */ seat(): void; ready(on: boolean): void; set(s: Partial<RoomSettings>): void; bot(add: boolean): void; kick(id: number): void; start(): void; vote(track: string): void; next(): void; emote(n: number): void;
  /** Back to the window where a game is chosen. */ hub(): void; pause(on: boolean): void; sound(name: string): void;
}
export const act = {} as Actions;
/** Everybody in a room has another lacquer, so its colour stands for the driver everywhere: names, dots on the map, tables. Black would be lost on our dark panels. */
export const paintColor = (n: number) => (PAINTS[n]?.id === 'black' ? '#5d6a85' : (PAINTS[n] ?? PAINTS[0]).color);
export const colorOf = (id: number) => paintColor(seatOf(id)?.paint ?? 0);
