import { describe, expect, it } from 'vitest';
import { act as asks, game as shown, me, mine, room as told, setSettings, showing, line, log } from '../client/src/business/store.ts';
import { LocalLink } from '../client/src/business/net/link.ts';
import { Session } from '../client/src/business/session.ts';
import type { TableApi } from '../client/src/business/view/api.ts';
import { lasts } from '../shared/business/pace.ts';
import { CHAT, type BusinessClientMsg, type BusinessServerMsg } from '../shared/business/protocol.ts';
import { BEHIND, cleanAction, cleanLine, cleanName, type Kept, TableRoom, TIME } from '../shared/business/room.ts';
import { understand } from '../shared/business/sentences.ts';
import type { Action, GameState, Step } from '../shared/business/types.ts';
import { Rng } from '../shared/rng.ts';

/** A room with a clock of its own. People are connection numbers. */
function table(seed = 1, kept: Kept | null = null) {
  const got: Record<number, BusinessServerMsg[]> = {}, rng = new Rng(seed), room = new TableRoom('TEST', (c, d) => { (got[c] ??= []).push(JSON.parse(d) as BusinessServerMsg); }, { random: () => rng.next(), kept }); let t = 1000;
  const o = {
    room, got, now: () => t, join: (c: number, token = 'token-' + c, piece = c - 1) => room.join(c, token, 'P' + c, piece, t), say: (c: number, m: BusinessClientMsg) => room.message(c, m, t),
    go(ms: number, stop?: () => boolean) { for (const end = t + ms; t < end;) { t += 50; room.tick(t); if (stop?.()) return true; } return false; },
    start(s = {}) { o.say(1, { t: 'set', s }); for (const c of room.conns.values()) o.say(c.id, { t: 'ready', on: true }); o.say(1, { t: 'start' }); room.tick(t); },
    play: (c: number, a: unknown, n = room.n) => o.say(c, { t: 'play', n, a: a as Action }), seat: (c: number) => room.seat(room.conns.get(c)?.seat ?? -1), g: () => room.game!.state,
    of: <T extends BusinessServerMsg['t']>(c: number, k: T) => (got[c] ?? []).filter((m): m is Extract<BusinessServerMsg, { t: T }> => m.t === k), steps: (c: number) => o.of(c, 'steps').flatMap((m) => m.steps), asked: (c: number) => o.g().asked === o.seat(c)?.id,
  }; return o;
}
const settle = () => new Promise((r) => setTimeout(r, 0));

describe('business room: lobby', () => {
  it('four fit, the fifth does not, tokens stay different', () => {
    const g = table(); for (let i = 1; i <= 4; i++) expect(g.join(i, 'token-' + i, 0)).toBeNull(); expect(g.join(5)).toMatchObject({ code: 'full' }); expect(g.room.s.seats.map((q) => q.id)).toEqual([1, 2, 3, 4]); expect(new Set(g.room.s.seats.map((q) => q.token)).size).toBe(4);
    g.say(2, { t: 'seat', piece: 0 }); expect(g.seat(2)!.token).not.toBe(0); expect(g.of(2, 'no')[0]!.why).toBe('Arjun is taken.'); g.say(2, { t: 'seat', piece: 5, name: '  Zoë<> ' }); expect(g.seat(2)).toMatchObject({ token: 5, name: 'Zoë' });
  });
  it('bots give way to people and swap tokens with them', () => {
    const g = table(); g.join(1); for (let i = 0; i < 6; i++) g.say(1, { t: 'bot', add: true }); expect(g.room.s.seats.length).toBe(4); expect(new Set(g.room.s.seats.map((q) => q.name)).size).toBe(4); expect(g.join(2, 'token-2', 0)).toBeNull(); expect(g.room.s.seats.filter((q) => q.bot).length).toBe(2);
    const b = g.room.s.seats.find((q) => q.bot)!; g.say(2, { t: 'seat', piece: b.token }); expect(new Set(g.room.s.seats.map((q) => q.token)).size).toBe(4); g.say(1, { t: 'bot', add: false }); expect(g.room.s.seats.length).toBe(3);
  });
  it('only the host decides, only with values that exist, and only when everybody is ready', () => {
    const g = table(); g.join(1); g.join(2); g.say(2, { t: 'set', s: { cash: 50_000 } }); g.say(2, { t: 'start' }); g.say(2, { t: 'kick', id: 1 }); expect(g.room.s).toMatchObject({ phase: 'lobby', settings: { cash: 35_000 } });
    g.say(1, { t: 'set', s: { cash: 1e9, minutes: 7, clock: 2, bots: 9, fill: 'yes' as unknown as boolean } }); expect(g.room.s.settings).toEqual({ cash: 35_000, minutes: 0, clock: 60, fill: true, bots: 1 }); g.say(1, { t: 'set', s: { cash: 40_000, minutes: 45, clock: 0, bots: 2, fill: false } }); expect(g.room.s.settings).toEqual({ cash: 40_000, minutes: 45, clock: 0, fill: false, bots: 2 });
    g.say(1, { t: 'start' }); expect(g.room.s.phase).toBe('lobby'); expect(g.of(1, 'no').length).toBe(1); g.say(2, { t: 'ready', on: true }); g.say(1, { t: 'start' }); expect(g.room.s.phase).toBe('play'); expect(g.room.s.seats.length).toBe(2);
    const h = table(); h.join(1); h.start({ fill: false }); expect(h.room.s.phase).toBe('lobby'); expect(h.of(1, 'no')[0]!.why).toContain('two players'); h.start({ fill: true }); expect(h.room.s.seats.length).toBe(4);
  });
  it('a kicked person is out, the host passes on and comes back, a lost line keeps the chair for a moment', () => {
    const g = table(); g.join(1); g.join(2); g.join(3); g.say(1, { t: 'kick', id: 2 }); expect(g.of(2, 'error')[0]).toMatchObject({ code: 'kicked' }); expect(g.room.s.seats.map((q) => q.id)).toEqual([1, 3]);
    g.room.drop(1, g.now()); expect(g.room.s.host).toBe(3); g.go(5000); expect(g.join(11, 'token-1')).toBeNull(); expect(g.seat(11)!.id).toBe(1); expect(g.room.s.seats.length).toBe(2); g.room.drop(11, g.now()); g.go(TIME.lobby * 1000 + 200); expect(g.room.s.seats.map((q) => q.id)).toEqual([3]);
  });
});

describe('business room: chat', () => {
  const said = (g: ReturnType<typeof table>, c: number) => g.of(c, 'chat').map((m) => `${m.id}:${m.text}`);
  it('everybody reads what somebody says, in the lobby and in the game, with the seat of the one who said it', () => {
    const g = table(); g.join(1); g.join(2); g.say(2, { t: 'chat', text: '  Namaste!  ' }); expect(said(g, 1)).toEqual(['2:Namaste!']); expect(said(g, 2)).toEqual(['2:Namaste!']); g.start({ clock: 0 }); g.go(1000); g.say(1, { t: 'chat', text: 'शुभकामनाएँ 🙏🏽 <b>all</b>' }); expect(said(g, 2).at(-1)).toBe('1:शुभकामनाएँ 🙏🏽 <b>all</b>'); // the screens show it as text, never as HTML
    g.say(7, { t: 'chat', text: 'not at this table' }); expect(said(g, 1)).toHaveLength(2); g.room.drop(2, g.now()); g.go(500); g.say(1, { t: 'chat', text: 'still there?' }); expect(said(g, 2)).toHaveLength(2); expect(said(g, 1)).toHaveLength(3);
  });
  it('a line has an end, and no control characters, line breaks or tricks with the direction', () => {
    expect(cleanLine('a'.repeat(500))).toHaveLength(CHAT); expect([...cleanLine('🛺'.repeat(500))]).toHaveLength(CHAT); expect(cleanLine('one\n\ntwo\tthree\u0000\u0007\u2028four')).toBe('one two three four'); expect(cleanLine('abc\u202edcba\u2066x\u200f')).toBe('abcdcbax'); expect(cleanLine('a' + '\u0301'.repeat(300)).length).toBeLessThan(8); expect(cleanLine('\ud800hi\udc00')).toBe('hi');
    for (const ok of ['मैं ज़रूर ख़रीदूँगा', 'क्ष्म्य श्रीँ', '👨‍👩‍👧‍👦 ❤️ 1️⃣', '₹500?', '...', 'तமிழ்']) expect(cleanLine(ok)).toBe(ok); for (const no of ['', '   ', '\n', '\u200b\u200d', '\u0301', null, 5, {}, ['x'], undefined]) expect(cleanLine(no)).toBe(''); expect(cleanLine('x'.repeat(1e6))).toHaveLength(CHAT);
    expect(cleanName('🛺'.repeat(20))).toBe('🛺'.repeat(14)); expect(cleanName('\u202eevil\u0000<i>')).toBe('evili'); expect(cleanName('\u200e')).toBe('Player'); expect(cleanName('मीरा')).toBe('मीरा');
    const g = table(); g.join(1); g.join(2); for (const text of ['', '\n\n', null, 7, {}, ['a']]) { g.say(1, { t: 'chat', text } as never); g.go(500); } expect(said(g, 2)).toEqual([]);
  });
  it('too fast is not sent, whether typed or picked, and does not stop anybody else', () => {
    const g = table(); g.join(1); g.join(2); for (let i = 0; i < 20; i++) g.say(1, { t: 'chat', text: 'spam ' + i }); g.say(1, { t: 'emote', n: 1 }); g.say(2, { t: 'chat', text: 'hello' }); expect(said(g, 2)).toEqual(['1:spam 0', '2:hello']); expect(g.of(2, 'emote')).toEqual([]); g.go(450); g.say(1, { t: 'chat', text: 'again' }); expect(said(g, 2).at(-1)).toBe('1:again'); g.go(450); g.say(1, { t: 'emote', n: 1 }); g.say(1, { t: 'emote', n: 99 }); expect(g.of(2, 'emote')).toEqual([{ t: 'emote', id: 1, n: 1 }]);
  });
});

describe('business room: play', () => {
  it('everybody is told the same, in order, and bots wait for the pictures', () => {
    const g = table(5); g.join(1); g.join(2); g.start({ clock: 0 }); const at: { t: number; long: number }[] = []; let seen = 0;
    expect(g.of(1, 'game').length).toBe(1); expect(g.of(1, 'game')[0]!.s.phase).toBe('order');
    g.go(240_000, () => { for (const c of [1, 2]) if (g.asked(c)) g.play(c, { a: g.g().phase === 'buy' ? 'buy' : g.g().phase === 'auction' ? 'fold' : g.g().phase === 'end' ? 'end' : 'throw' }); const m = g.of(1, 'steps'); for (; seen < m.length; seen++) at.push({ t: g.now(), long: m[seen]!.steps.reduce((a, q) => a + lasts(q.e), 0) }); return seen > 40; });
    expect(seen).toBeGreaterThan(40); const m = g.of(1, 'steps'); expect(g.of(2, 'steps')).toEqual(m); let n = 0; for (const q of m) { n += q.steps.length; expect(q.n).toBe(n); }
    // A bot never moves before what happened was seen, and never lets people wait long afterwards.
    let bots = 0, quiet = 0; for (const [i, q] of at.entries()) { const first = m[i]!.steps[0]!.e, id = first.k === 'dice' ? first.id : 0; if (id > 2) { bots++; expect(q.t).toBeGreaterThanOrEqual(quiet + 300); expect(q.t).toBeLessThan(quiet + 1600); } quiet = Math.min(Math.max(quiet, q.t), q.t + BEHIND) + q.long; } expect(bots).toBeGreaterThan(5);
  });
  it('only the one who is asked can move, and only knowing what has happened', () => {
    const g = table(2); g.join(1); g.join(2); g.start({ clock: 0, fill: false }); expect(g.g().asked).toBe(1); const n0 = g.room.n; g.play(2, { a: 'throw' }); expect(g.room.n).toBe(n0); expect(g.of(2, 'no').length).toBe(1); g.play(1, { a: 'throw' }); expect(g.room.n).toBeGreaterThan(n0);
    g.play(2, { a: 'throw' }, n0); expect(g.of(2, 'no').at(-1)!.why).toContain('Too late'); g.play(2, { a: 'throw' }, 1e9); g.play(2, { a: 'throw' }, NaN); expect(g.of(2, 'no').length).toBe(4); g.play(2, { a: 'throw' }); expect(g.of(2, 'no').length).toBe(4);
    // The same button pressed twice must not throw twice, not even after a double.
    g.go(60_000, () => { const c = g.asked(1) ? 1 : 2, p = g.g().phase; if (p !== 'roll') { g.play(c, { a: p === 'buy' ? 'pass' : p === 'auction' ? 'fold' : p === 'order' ? 'throw' : 'end' }); return false; } const n = g.room.n; g.play(c, { a: 'throw' }, n); const after = g.room.n, no = g.of(c, 'no').length; g.play(c, { a: 'throw' }, n); expect(g.room.n).toBe(after); expect(g.of(c, 'no').length).toBe(no + 1); return g.g().round > 12; }); expect(g.g().round).toBeGreaterThan(12);
  });
  it('when the time is over a bot decides this one thing', () => {
    const g = table(3); g.join(1); g.join(2); g.start({ clock: 20, fill: false }); expect(g.room.s.ends).toBe(g.now() + 20_000); expect(g.go(19_000, () => g.room.n > 0)).toBe(false); expect(g.go(1200, () => g.room.n > 0)).toBe(true); expect(g.steps(1)[0]!.e).toMatchObject({ k: 'dice', id: 1 }); expect(g.g().asked).toBe(2); g.room.tick(g.now()); expect(g.room.s.ends).toBeGreaterThan(g.now() + 20_000); expect(g.seat(1)!.bot).toBe(false);
  });
  it('somebody loses the line: a bot goes on, and the person gets the seat back', () => {
    const g = table(4); g.join(1); g.join(2); g.start({ clock: 0, fill: false }); g.play(1, { a: 'throw' }); expect(g.g().asked).toBe(2); g.room.drop(2, g.now()); expect(g.go(TIME.grace * 1000 - 200, () => g.g().asked !== 2)).toBe(false); g.go(6000, () => g.g().order[2] !== undefined); expect(g.g().order[2]).toBeDefined();
    expect(g.join(12, 'token-2')).toBeNull(); expect(g.seat(12)).toMatchObject({ id: 2, bot: false, online: true }); expect(g.of(12, 'game')[0]!.n).toBe(g.room.n);
    // Leaving in earnest, or a page that is loaded again: the same.
    g.room.leave(12); expect(g.room.seat(2)).toMatchObject({ bot: true, name: 'P2' }); g.go(20_000, () => g.g().asked === 1 && g.g().round > 1); expect(g.join(13, 'token-2')).toBeNull(); expect(g.room.seat(2)).toMatchObject({ bot: false }); g.room.drop(13, g.now()); g.go(TIME.keep * 1000 + 500); expect(g.room.seat(2)!.bot).toBe(true); expect(g.join(14, 'token-2')).toBeNull(); expect(g.seat(14)!.id).toBe(2);
  });
  it('a kicked person does not come back into the same game, a friend who is late takes the place of a bot', () => {
    const g = table(6); g.join(1); g.join(2); g.start({}); g.say(1, { t: 'kick', id: 2 }); expect(g.of(2, 'error')[0]).toMatchObject({ code: 'kicked' }); expect(g.room.seat(2)!.bot).toBe(true); expect(g.join(22, 'token-2')).toMatchObject({ code: 'kicked' });
    expect(g.join(3)).toBeNull(); expect(g.seat(3)).toMatchObject({ name: 'P3', bot: false }); expect(g.join(4)).toBeNull(); expect(g.join(5)).toMatchObject({ code: 'full' }); expect(g.room.s.seats.length).toBe(4);
  });
  it('nobody there: the table waits', () => {
    const g = table(7); g.join(1); g.start({}); g.go(3000); g.room.drop(1, g.now()); const n = g.room.n; g.go(90_000); expect(g.room.n).toBe(n); expect(g.room.humans).toBe(0); expect(g.join(9, 'token-1')).toBeNull(); g.go(20_000); expect(g.seat(9)!.id).toBe(1);
  });
  it('an offer has a limit even where nothing else has one', () => {
    const g = table(8); g.join(1); g.join(2); g.start({ clock: 0, fill: false, minutes: 30 }); expect(g.go(200_000, () => { const s = g.g(), c = g.asked(1) ? 1 : 2; if (s.phase === 'roll' && c === 1) return true; g.play(c, { a: s.phase === 'buy' ? 'buy' : s.phase === 'auction' ? 'fold' : s.phase === 'end' ? 'end' : 'throw' }); return false; })).toBe(true);
    const mineNow = g.g().deeds.findIndex((d) => d?.owner === 1); g.play(1, { a: 'offer', offer: { from: 2, to: 2, give: [mineNow], get: [], cash: -100 } }); expect(g.g().offer).toMatchObject({ from: 1, to: 2 }); expect(g.g().asked).toBe(2); g.play(1, { a: 'throw' }); expect(g.of(1, 'no').length).toBeGreaterThan(0);
    expect(g.go((TIME.answer + 12) * 1000, () => !g.g().offer)).toBe(true); expect(g.g().asked).toBe(1); expect(g.steps(1).some((q) => q.e.k === 'answer')).toBe(true);
  });
  it('junk is no move', () => {
    for (const a of [null, 5, 'throw', {}, { a: 'cheat' }, { a: 'bid' }, { a: 'bid', to: 1.5 }, { a: 'bid', to: 1e300 }, { a: 'bid', to: '900' }, { a: 'build', deed: -1 }, { a: 'build', deed: 36 }, { a: 'lift', deed: 40 }, { a: 'sell', deed: '3' }, { a: 'answer' }, { a: 'answer', yes: 'yes' }, { a: 'offer' }, { a: 'offer', offer: { to: 1, give: [], get: [], cash: 0 } }, { a: 'offer', offer: { to: 2, give: [1, 1], get: [], cash: 0 } }, { a: 'offer', offer: { to: 2, give: Array(1e5).fill(1), get: [], cash: 0 } }, { a: 'offer', offer: { to: 2, give: [], get: [], cash: Infinity } }]) expect(cleanAction(a, 1), JSON.stringify(a)?.slice(0, 60)).toBeNull();
    expect(cleanAction({ a: 'offer', offer: { from: 3, to: 2, give: [1], get: [], cash: 5, extra: 1 } }, 1)).toEqual({ a: 'offer', offer: { from: 1, to: 2, give: [1], get: [], cash: 5 } }); expect(cleanAction({ a: 'throw', dice: [6, 6] }, 1)).toEqual({ a: 'throw' });
  });
  it('a hostile page breaks nothing', () => {
    const g = table(9); g.join(1); g.join(2); g.start({ clock: 0 }); const rng = new Rng(4), ids = ['throw', 'fine', 'buy', 'pass', 'bid', 'fold', 'build', 'sell', 'mortgage', 'lift', 'offer', 'answer', 'withdraw', 'giveup', 'end'], num = () => rng.pick([0, 1, 2, 5, 39, 40, -1, 1e9, NaN, 0.5]);
    g.go(300_000, () => { if (rng.next() < 0.6) g.play(2, { a: rng.pick(ids.filter((k) => k !== 'giveup')), deed: num(), to: num(), yes: rng.next() < 0.5, offer: { from: num(), to: num(), give: [num()], get: [num()], cash: num() } }, rng.pick([g.room.n, g.room.n, num()])); if (g.asked(1)) g.play(1, { a: g.g().phase === 'buy' ? 'pass' : g.g().phase === 'auction' ? 'fold' : g.g().phase === 'end' ? 'end' : 'throw' }); if (g.g().offer?.to === 1) g.play(1, { a: 'answer', yes: false }); return g.room.s.phase !== 'play'; });
    expect(g.g().round).toBeGreaterThan(5); expect(g.room.s.seats.length).toBe(4); for (const p of g.g().players) expect(Number.isInteger(p.cash) && p.cash >= 0).toBe(true); expect(g.of(2, 'steps').length).toBeGreaterThan(20); for (const m of g.of(2, 'no')) expect(understand(m.why), m.why).not.toBe(null);
  }, 30_000);
  it('a whole shorter game with three bots, then again', () => {
    const g = table(11); g.join(1); g.start({ minutes: 30, clock: 10, bots: 2 }); expect(g.of(1, 'game')[0]!.s.players.every((p) => p.cash === 35_000)).toBe(true); expect(g.steps(1).filter((q) => q.e.k === 'deed').length).toBe(8);
    // Our own seat is played by the clock, so this also shows that nobody can stop a game by doing nothing.
    expect(g.go(60 * 60_000, () => g.room.s.phase === 'over')).toBe(true); expect(g.now()).toBeLessThan(40 * 60_000); const s = g.g(), best = s.result[0]!.id; expect(g.room.seat(best)!.wins).toBe(1); g.go(200); expect(g.of(1, 'state').at(-1)!.s.phase).toBe('over');
    g.say(1, { t: 'again' }); expect(g.room.s.phase).toBe('lobby'); expect(g.room.s.seats.map((q) => q.id)).toEqual([1]); g.go(200); g.start({ minutes: 0 }); expect(g.of(1, 'game').length).toBe(2); expect(g.of(1, 'game')[1]!.n).toBeGreaterThan(100); expect(g.go(120_000, () => g.g().round > 0)).toBe(true);
  }, 60_000);
  it('a game that was stored goes on exactly where it was', () => {
    const g = table(12); g.join(1); g.join(2); g.start({ clock: 0 }); g.go(60_000, () => { for (const c of [1, 2]) if (g.asked(c)) g.play(c, { a: g.g().phase === 'buy' ? 'buy' : g.g().phase === 'auction' ? 'fold' : g.g().phase === 'end' ? 'end' : 'throw' }); return g.g().round > 6; });
    const kept = JSON.parse(JSON.stringify(g.room.save(5))) as Kept, h = table(13, kept); expect(h.join(1, 'token-1')).toBeNull(); expect(h.join(2, 'token-2')).toBeNull(); expect(h.g()).toEqual(g.g()); expect(h.seat(2)).toMatchObject({ id: 2, name: 'P2', bot: false }); expect(h.of(1, 'game')[0]!.n).toBe(g.room.n); expect(h.room.s.host).toBe(1);
    const round = h.g().round; expect(h.go(120_000, () => { for (const c of [1, 2]) if (h.asked(c)) h.play(c, { a: h.g().phase === 'buy' ? 'buy' : h.g().phase === 'auction' ? 'fold' : h.g().phase === 'end' ? 'end' : 'throw' }); return h.g().round > round + 4; })).toBe(true);
  });
});

/** A table that only notes what it is asked to show. */
class Paper implements TableApi {
  readonly element = {} as HTMLElement; seen: Step[] = []; set0: (GameState | null)[] = []; speeds: number[] = []; onPick = null; constructor(private readonly ms: () => number) {}
  start() { return Promise.resolve(); } set(s: GameState | null) { this.set0.push(s); } mark() {} debug() { return { draws: 0, triangles: 0, pictures: 0, size: [0, 0] as [number, number], tier: '' }; }
  play(step: Step, _: unknown, speed: number) { this.seen.push(step); this.speeds.push(speed); return new Promise<void>((r) => setTimeout(r, speed > 2 ? 0 : this.ms())); }
}
describe('business session: what the page shows', () => {
  it('two people pass one device round: one thing after the other, the buttons wait, the device belongs to whoever is asked', async () => {
    const box = new Map<string, string>(); Object.assign(globalThis, { localStorage: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k) } });
    setSettings({ name: 'Asha', speed: 3 }); const s = new Session(), t = new Paper(() => 3); s.table = t; asks.solo(2); const link = s.link as LocalLink; link.pump(performance.now()); expect(told.value).toMatchObject({ phase: 'lobby', settings: { clock: 0 } }); expect(told.value!.seats.map((q) => q.name)).toEqual(['Asha', 'Player 2']); expect(mine.value).toEqual([1, 2]);
    asks.seat({ id: 2, name: 'Ravi', token: 4 }); expect(told.value!.seats[1]).toMatchObject({ name: 'Ravi', token: 4 }); asks.start(); s.auto = true;
    const askedOf = new Set<number>(); for (let i = 0, clock = performance.now(); i < 9000 && (shown.value?.round ?? 0) < 9; i++) { clock += 60; link.pump(clock); if (!showing.value && shown.value && mine.value.includes(shown.value.asked)) { expect(me.value).toBe(shown.value.asked); askedOf.add(me.value); } s.beat(); if (i % 4 === 0) await settle(); }
    expect(shown.value!.round).toBeGreaterThanOrEqual(9); expect([...askedOf].sort()).toEqual([1, 2]); expect(log.value.length).toBeGreaterThan(20); expect(t.seen.length).toBe(s.shown); expect(box.has('ib-game')).toBe(true);
    // Closing the page: the game is offered again and goes on with the same people.
    asks.leave(); expect(told.value).toBeNull(); const { saved } = await import('../client/src/business/store.ts'); expect(saved.value).toMatchObject({ names: ['Asha', 'Ravi'] }); const was = saved.value!.round; asks.resume(); (s.link as LocalLink).pump(performance.now()); expect(told.value).toMatchObject({ phase: 'play' }); expect(shown.value!.round).toBe(was); expect(mine.value).toEqual([1, 2]); asks.leave(); expect(line.value).toBe('none');
  }, 30_000);
});
