/** Everything the screens show. The game writes, the UI reads. */
import { computed, signal } from '@preact/signals';
import type { RoomState, Seat } from '../../shared/protocol.ts';
import type { Source, PadMap } from './input/input.ts';
import type { Rate } from './pace.ts';

export type Quality = 'auto' | 'low' | 'medium' | 'high';
export interface Settings { name: string; ch: number; music: number; sfx: number; quality: Quality; rumble: boolean; shake: boolean; /** Sprint without holding the button. */ autoSprint: boolean; /** Phones: pictures a second in the race. */ rate: Rate; touchSize: number; touchFlip: boolean; pads: Record<string, PadMap>; seenHelp: boolean }
const BASE: Settings = { name: '', ch: 0, music: 0.6, sfx: 0.8, quality: 'auto', rumble: true, shake: true, autoSprint: false, rate: 'full', touchSize: 1, touchFlip: false, pads: {}, seenHelp: false };
const load = (): Settings => { try { return { ...BASE, ...(JSON.parse(localStorage.getItem('ss-settings') ?? '{}') as Partial<Settings>) }; } catch { return BASE; } };
export const settings = signal<Settings>(load());
export const setSettings = (s: Partial<Settings>) => { settings.value = { ...settings.value, ...s }; try { localStorage.setItem('ss-settings', JSON.stringify(settings.value)); } catch { /* private mode */ } };

export const loading = signal({ done: 0, total: 1, ready: false });
/** 'title' until we are in a room. */
export const room = signal<RoomState | null>(null);
export const mine = signal<number[]>([]);
/** Which device moves which of our racers. */
export const sources = signal<Record<number, Source>>({});
export const line = signal<'none' | 'connecting' | 'open' | 'lost'>('none');
export const offline = signal(false);
export const ping = signal(0);
export const fps = signal(0);
export const toasts = signal<{ id: number; text: string }[]>([]);
/** Highlighted card of each of our racers while voting and drafting. */
export const cursors = signal<Record<number, number>>({});
/** Our parts while building: is the spot free? */
export const ghosts = signal<Record<number, { ok: boolean }>>({});
export const panel = signal<'none' | 'pause' | 'settings' | 'help' | 'full'>('none');
export const device = signal<'keys' | 'pad' | 'touch'>('keys');
/** Seconds left in this phase, and in the race. Updated ten times a second. */
export const left = signal(0);
export const countdown = signal<number | 'GO!' | null>(null);
/** Newest first: who did what to whom during the race. */
export const feed = signal<{ id: number; text: string; color: string }[]>([]);
/** Position of each racer in the race: 0..1 along the way, and how it stands. */
export const progress = signal<Record<number, { p: number; st: number; back: boolean }>>({});
export const seatOf = (id: number): Seat | undefined => room.value?.seats.find((q) => q.id === id);
export const isHost = computed(() => !!room.value && mine.value.includes(room.value.host));
let n = 0;
export function toast(text: string) { const id = ++n; toasts.value = [...toasts.value.slice(-2), { id, text }]; setTimeout(() => { toasts.value = toasts.value.filter((t) => t.id !== id); }, 3200); }
/** Pictures made by the renderer from the real 3D models: `part:<id>`, `char:<index>`, `level:<id>`. Empty until loaded. */
export const pictures = signal<Record<string, string>>({});
