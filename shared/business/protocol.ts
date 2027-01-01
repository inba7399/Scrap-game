/** What browser and server say to each other in the Business Game. Everything is JSON: a move every few seconds, not 60 a second. Owner: online. */
import type { Action, GameState, Step } from './types.ts';

/** Raise it whenever messages, GameState or the rules change: old pages are then told to reload. */
export const BUSINESS_PROTOCOL = 2;
/** Longest line in the chat. */ export const CHAT = 120;
export interface RoomSettings {
  /** Money at the start: 30 000, 35 000, 40 000 or 50 000. */ cash: number; /** Shorter game in minutes: 0 (until one is left), 30, 45, 60, 90. */ minutes: number;
  /** Seconds to decide, 0: no limit. When they are over a bot decides this once. */ clock: number; /** Bots fill the free places. */ fill: boolean; /** 0 easy, 1 normal, 2 hard. */ bots: number;
}
/** No two seats have the same token. The seat number 1..4 is also the colour and the place at the table. */
export interface BusinessSeat { id: number; name: string; token: number; bot: boolean; online: boolean; ready: boolean; wins: number }
export interface BusinessRoom {
  game: 'business'; code: string; phase: 'lobby' | 'play' | 'over'; host: number; settings: RoomSettings; seats: BusinessSeat[];
  /** Server time in ms at which the time to decide is over, 0: no limit. */ ends: number;
}
export type BusinessClientMsg =
  | { t: 'create' | 'join'; v: number; code?: string; token: string; name: string; piece: number }
  | { t: 'seat'; name?: string; piece?: number } | { t: 'ready'; on: boolean } | { t: 'set'; s: Partial<RoomSettings> } | { t: 'bot'; add: boolean } | { t: 'kick'; id: number }
  | { t: 'start' } | { t: 'again' } | { t: 'leave' } | { t: 'emote'; n: number } /** Typed into the chat, at most CHAT letters. */ | { t: 'chat'; text: string } | { t: 'ping'; c: number }
  /** n: number of the last step this page has got, so that a move made for an older state is not played. */ | { t: 'play'; n: number; a: Action };
export type BusinessServerMsg =
  | { t: 'welcome'; code: string; me: number } | { t: 'state'; s: BusinessRoom; now: number }
  /** What just happened, in order; n: number of the last one. */ | { t: 'steps'; n: number; steps: Step[] }
  /** Whole game without pictures: after joining and after a lost line. */ | { t: 'game'; n: number; s: GameState }
  | { t: 'no'; why: string } | { t: 'emote'; id: number; n: number } | { t: 'chat'; id: number; text: string } | { t: 'pong'; c: number; s: number }
  | { t: 'error'; code: 'full' | 'nocode' | 'version' | 'kicked' | 'moved'; msg: string };
