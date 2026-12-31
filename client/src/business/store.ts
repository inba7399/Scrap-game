/** Indian Business: everything the screens show, and everything they can ask for.
 *  The session and the table (3D view) write the signals, the screens read them; the screens call `act`. */
import { computed, signal } from '@preact/signals';
import type { BusinessRoom, BusinessSeat, RoomSettings } from '../../../shared/business/protocol.ts';
import type { Action, GameEvent, GameState, Offer } from '../../../shared/business/types.ts';
import { PLAYER_COLORS } from '../../../shared/business/types.ts';
import type { Rate } from '../pace.ts';

export type Quality = 'auto' | 'low' | 'medium' | 'high';
export interface Settings { name: string; token: number; music: number; sfx: number; quality: Quality; /** Phones: pictures a second. */ rate: Rate; rumble: boolean; /** 1 normal, 2 quick, 3 no waiting. */ speed: number; /** The camera goes to where something happens. */ follow: boolean; seenHelp: boolean }
const BASE: Settings = { name: '', token: 0, music: 0.5, sfx: 0.8, quality: 'auto', rate: 'full', rumble: true, speed: 1, follow: true, seenHelp: false };
const read = (key: string) => { try { return JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<Settings>; } catch { return {}; } };
export const settings = signal<Settings>({ ...BASE, name: read('ss-settings').name ?? '', ...read('ib-settings') });
export const setSettings = (s: Partial<Settings>) => { settings.value = { ...settings.value, ...s }; try { localStorage.setItem('ib-settings', JSON.stringify(settings.value)); } catch { /* private mode */ } };

export const loading = signal({ f: 0, ready: false });
/** null: the title screen. */ export const room = signal<BusinessRoom | null>(null);
/** The game as it looks on the table right now: it changes only when the picture has shown what happened. */ export const game = signal<GameState | null>(null);
/** What is being shown at this moment, null when the table is quiet. Buttons wait until it is quiet. */ export const showing = signal<GameEvent | null>(null);
/** Our seat, 0 without a room. When several people share this device it is the one who has to do something. */ export const me = signal(0);
/** Seats played by people at this device. */ export const mine = signal<number[]>([]);
/** A game on this device that can go on, null: none. Written by the session. */ export const saved = signal<{ names: string[]; round: number } | null>(null);
export const line = signal<'none' | 'connecting' | 'open' | 'lost'>('none');
export const offline = signal(false); export const ping = signal(0); export const fps = signal(0);
export const toasts = signal<{ id: number; text: string }[]>([]);
/** deed: look at one title deed (`looked`). mine: my deeds, to build, sell and mortgage. trade: make an offer (`draft`). */
export const panel = signal<'none' | 'menu' | 'settings' | 'help' | 'deed' | 'mine' | 'trade' | 'log'>('none');
export const looked = signal(-1); export const draft = signal<Offer | null>(null);
export const device = signal<'keys' | 'pad' | 'touch'>('keys');
/** Seconds left to decide, -1: no limit. */ export const left = signal(-1);
/** Newest last: what happened, in words. */ export const log = signal<{ id: number; text: string; color: string }[]>([]);
export const seatOf = (id: number): BusinessSeat | undefined => room.value?.seats.find((q) => q.id === id);
export const mySeat = computed(() => seatOf(me.value));
export const isHost = computed(() => !!room.value && mine.value.includes(room.value.host));
/** We have to do something, and the table is quiet. */ export const myMove = computed(() => !!game.value && !showing.value && mine.value.includes(game.value.asked));
/** Pixels at each side of the window that the screens cover all the time. The table puts the board into the middle of what is left. */ export const edges = signal({ l: 0, t: 0, r: 0, b: 0 });
/** Pictures made from the 3D models: 'token:<id>', 'place:<square>'. Empty until ready. */ export const pictures = signal<Record<string, string>>({});
/** Who has just said what (number of the reaction), by seat. */ export const said = signal<Record<number, { n: number; key: number }>>({});
let n = 0;
/** Somebody reacts: it stands at the player for a moment. */
export function react(id: number, what: number) { const key = ++n; said.value = { ...said.value, [id]: { n: what, key } }; setTimeout(() => { if (said.value[id]?.key === key) { const { [id]: _, ...rest } = said.value; said.value = rest; } }, 2600); }
export function toast(text: string) { const id = ++n; toasts.value = [...toasts.value.slice(-2), { id, text }]; setTimeout(() => { toasts.value = toasts.value.filter((t) => t.id !== id); }, 3200); }

/** What the screens can ask for. The game fills these in at the start. */
export interface Actions {
  create(): void; join(code: string): void; /** On this device, without internet: 1 to 4 people who pass it around, bots on the other seats. */ solo(people: number): void; /** Goes on with the game in `saved`. */ resume(): void; leave(): void;
  /** Name or token changed; id: another person at this device. */ seat(s?: { id: number; name?: string; token?: number }): void; ready(on: boolean): void; set(s: Partial<RoomSettings>): void; bot(add: boolean): void; kick(id: number): void; start(): void; /** After the game: back to the lobby with the same people. */ again(): void;
  /** One move in the game. */ play(a: Action): void; emote(n: number): void;
  /** Show this square on the table. */ look(square: number): void; /** The whole board, or back to following. */ overview(on: boolean): void;
  /** Back to the window where a game is chosen. */ hub(): void; sound(name: string): void;
}
export const act = {} as Actions;
export const colorOf = (id: number) => PLAYER_COLORS[(id - 1) % PLAYER_COLORS.length]!;
/** 12500 -> ₹12,500; the Indian way: ₹1,25,000. */ export const rupees = (v: number) => `₹${Math.round(v).toLocaleString('en-IN')}`;
