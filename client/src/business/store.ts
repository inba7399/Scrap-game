/** Business Game: everything the screens show, and everything they can ask for.
 *  The session and the table (3D view) write the signals, the screens read them; the screens call `act`. */
import { computed, signal } from '@preact/signals';
import type { BusinessRoom, BusinessSeat, RoomSettings } from '../../../shared/business/protocol.ts';
import type { Action, GameEvent, GameState, Offer } from '../../../shared/business/types.ts';
import { PLAYER_COLORS } from '../../../shared/business/types.ts';
import type { Rate } from '../pace.ts';

export type Lang = 'en' | 'hi';
export type Quality = 'auto' | 'low' | 'medium' | 'high';
export interface Settings { name: string; token: number; music: number; sfx: number; quality: Quality; /** Phones: pictures a second. */ rate: Rate; rumble: boolean; /** 1 normal, 2 quick, 3 no waiting. */ speed: number; /** Language of all texts, the board included. */ lang: Lang; seenHelp: boolean }
const BASE: Settings = { name: '', token: 0, music: 0.5, sfx: 0.8, quality: 'auto', rate: 'full', rumble: true, speed: 1, lang: 'en', seenHelp: false };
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
/** deed: look at one title deed (`looked`). build, sell, mortgage, redeem: the buttons under the board. trade: make an offer (`draft`). owned: everything one player owns. */
export const panel = signal<'none' | 'menu' | 'settings' | 'help' | 'deed' | 'build' | 'sell' | 'mortgage' | 'redeem' | 'trade' | 'owned' | 'log' | 'chat'>('none');
export const looked = signal(-1); export const draft = signal<Offer | null>(null);
export const device = signal<'keys' | 'pad' | 'touch'>('keys');
/** Seconds left to decide, -1: no limit. */ export const left = signal(-1);
/** Newest last: what happened. The screens put it into words, so that it follows the language. */ export const log = signal<{ id: number; e: GameEvent }[]>([]);
/** Newest last: what people typed or picked (n: number of a ready-made sentence, -1: typed). Only in rooms on the internet. */ export const chat = signal<{ id: number; seat: number; text: string; n: number }[]>([]); /** Lines that came while the chat was closed. */ export const unread = signal(0);
export const seatOf = (id: number): BusinessSeat | undefined => room.value?.seats.find((q) => q.id === id);
export const mySeat = computed(() => seatOf(me.value));
export const isHost = computed(() => !!room.value && mine.value.includes(room.value.host));
/** We have to do something, and the table is quiet. */ export const myMove = computed(() => !!game.value && !showing.value && mine.value.includes(game.value.asked));
/** The board with everything on it (view/stage.ts). The screens put this element into their place for the board; it fills that place and follows its size. null: still loading. */ export const stage = signal<HTMLElement | null>(null);
/** Who has just said what (number of the reaction), by seat. */ export const said = signal<Record<number, { n: number; key: number }>>({});
let n = 0;
/** Somebody reacts: it stands at the player for a moment. */
export function react(id: number, what: number) { const key = ++n; said.value = { ...said.value, [id]: { n: what, key } }; setTimeout(() => { if (said.value[id]?.key === key) { const { [id]: _, ...rest } = said.value; said.value = rest; } }, 2600); }
export function toast(text: string) { const id = ++n; toasts.value = [...toasts.value.slice(-2), { id, text }]; setTimeout(() => { toasts.value = toasts.value.filter((t) => t.id !== id); }, 3200); }

/** What the screens can ask for. The game fills these in at the start. */
export interface Actions {
  create(): void; join(code: string): void; /** On this device, without internet: 1 to 4 people who pass it around, bots on the other seats. */ solo(people: number): void; /** Goes on with the game in `saved`. */ resume(): void; leave(): void;
  /** Name or token changed; id: another person at this device. */ seat(s?: { id: number; name?: string; token?: number }): void; ready(on: boolean): void; set(s: Partial<RoomSettings>): void; bot(add: boolean): void; kick(id: number): void; start(): void; /** After the game: back to the lobby with the same people. */ again(): void;
  /** One move in the game. */ play(a: Action): void; /** A ready-made sentence. */ emote(n: number): void; chat(text: string): void;
  /** Back to the window where a game is chosen. */ hub(): void; sound(name: string): void;
}
export const act = {} as Actions;
export const colorOf = (id: number) => PLAYER_COLORS[(id - 1) % PLAYER_COLORS.length]!;
/** 12500 -> ₹12,500; the Indian way: ₹1,25,000. */ export const rupees = (v: number) => `₹${Math.round(v).toLocaleString('en-IN')}`;
