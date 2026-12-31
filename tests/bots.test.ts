import { describe, expect, it } from 'vitest';
import { TARGET } from '../shared/protocol.ts';
import { make } from './match.ts';

describe('bots', () => {
  it('play a whole match on their own and someone wins', () => {
    const { room, until, bytes, now } = make(11); room.join(1, 'a', 'Me', 0, 0); for (let i = 0; i < 3; i++) room.message(1, { t: 'bot', add: true }, 0);
    room.message(1, { t: 'set', s: { length: 'short', level: 'freight' } }, 0); room.message(1, { t: 'start' }, now()); room.botBudget = 12;
    let homes = 0, seen = ''; const t0 = now();
    const ok = until((s) => { if (s.phase !== seen) { seen = s.phase; if (seen === 'score') homes += s.awards.filter((a) => a.kind === 'goal' || a.kind === 'easy').length; } return s.phase === 'results' || s.round > 9; }, 1_500_000);
    console.log(`bots: ${room.s.round} rounds, ${homes} finishes, scores ${room.s.seats.map((q) => q.score)}, ${Math.round((now() - t0) / 1000)} s of play, ${Math.round(bytes() / 1024)} KB sent`);
    expect(ok).toBe(true); expect(homes).toBeGreaterThan(2); if (room.s.phase === 'results') expect(room.s.seats.find((q) => q.id === room.s.winner)!.score).toBeGreaterThanOrEqual(TARGET.short);
  }, 150_000);
});
