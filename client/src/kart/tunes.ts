/** The music of Patchwork Prix: original tunes for a toy orchestra. Written as steps of a scale, so that one melody can be
 *  played in another key, another mood and by other instruments on every track. A bar is mixed into one buffer ahead of time:
 *  playing music then costs two sounding nodes, however many instruments there are. */
import { BAND, bake, SR } from './sounds.ts';

const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10] } as const;
type Scale = keyof typeof SCALES;
/** One part of a tune, bar by bar. chords: number of the scale step; M: with a major third whatever the scale says.
 *  tune: eighths; 1 to 7 are steps, ' an octave higher, , an octave lower, # sharp; "." silence, "_" the note goes on. */
interface Part { chords: string; tune: string }
const RACE: Record<string, Part> = {
  A: { chords: '1 1 6 6 2 5M 1 5M', tune: "1 . 3 5 . 6 5 . | 3 5 . 1' . 7 6 5 | 6 . 1' 3' . 2' 1' . | 6 1' . 6 . 5 3 . | 4 . 6 2' . 1' 6 . | 5 . 7 2' . 4' 3' 2' | 3' . 1' 5 . 6 5 3 | 5 _ . . 5 6 7 ." },
  Z: { chords: '1 1 6 6 2 5M 1 1', tune: "1 . 3 5 . 6 5 . | 3 5 . 1' . 7 6 5 | 6 . 1' 3' . 2' 1' . | 6 1' . 6 . 5 3 . | 4 . 6 2' . 1' 6 . | 5 . 7 2' . 4' 3' 2' | 3' . 2' . 1' . 7 . | 1' _ _ . 5 . 1' ." },
  B: { chords: '4 1 2 5M 4 3 2 5M', tune: "6 _ _ 4 6 _ 1' _ | 5 _ _ 3 5 _ _ . | 4 _ _ 2 4 _ 6 _ | 5 _ _ _ . 5 6 7 | 1' _ _ 6 1' _ 4' _ | 3' _ _ 7 3' _ _ . | 2' . 1' . 6 . 4 . | 5 . 6 . 7 . 2' ." },
  C: { chords: '6 3 4 5M', tune: "6 7 1' 7 6 5 3 5 | 5 6 7 6 5 3 2 3 | 4 5 6 5 4 3 1 3 | 5 . 5 . 5 6 7 1'" },
  /** While everybody waits for the lights. */ V: { chords: '1 1', tune: '. . . . . . . . | . . . . . . 5, 7,' },
};
const MENU: Record<string, Part> = {
  A: { chords: '1 5M 6 3 4 1 2 5M', tune: "5, _ 3 _ 2 1 | 7, _ 2 _ 5, _ | 6, _ 1 _ 3 _ | 7, _ _ 6, 5, _ | 6, _ 4 _ 3 2 | 1 _ 3 _ 5 _ | 4 _ 6 _ 2' 1' | 7 _ _ _ 5 6" },
  Z: { chords: '1 5M 6 3 4 1 5M 1', tune: "5, _ 3 _ 2 1 | 7, _ 2 _ 5, _ | 6, _ 1 _ 3 _ | 7, _ _ 6, 5, _ | 6, _ 4 _ 3 2 | 1 _ 3 _ 5 _ | 7, _ 5, 6, 7, 2 | 1 _ _ _ . ." },
  B: { chords: '4 4 1 6 2M 5M 1 5M', tune: "4' _ _ 3' 2' 1' | 6 _ 1' _ 4' _ | 3' _ _ 2' 1' 7 | 1' _ 6 _ _ . | 2' _ _ 1' 7 6 | 7 _ 2' _ 5 _ | 3' _ 1' _ 5 _ | 4 _ 3 _ 2 _" },
};
const PARTY: Record<string, Part> = {
  A: { chords: '1 6 2 5M 1 4 5M 1', tune: "5 . 5 6 5 . 3 . | 1' . 1' 7 6 . 5 . | 4 . 4 6 2' . 1' . | 7 . 6 . 5 _ _ . | 5 . 5 6 5 . 1' . | 6 . 4' . 3' . 2' . | 7 . 2' . 5 6 7 . | 1' . 5 . 1' _ _ ." },
  B: { chords: '4 1 5M 1 4 1 2M 5M', tune: "1' _ 6 . 4 . 6 . | 5 _ 3 . 1 . 3 . | 2 . 4 . 5 . 7 . | 1' _ _ _ 5 . . . | 1' _ 6 . 4 . 6 . | 5 _ 3 . 5 . 1' . | 2' . 1' . 7 . 6 . | 5 . . 5 5 6 7 ." },
};
type Comp = 'offbeat' | 'stride' | 'arp' | 'pulse' | 'waltz';
export interface Style {
  /** Beats a minute, key (0 = c), scale. */ bpm: number; key: number; scale: Scale; /** 0.5 is even; more: long, short. */ swing: number;
  /** Who plays the tune, from repeat to repeat, and who plays along a third below or an octave above. */ lead: string[]; also: string;
  comp: string; how: Comp; bass: 'two' | 'walk' | 'gallop' | 'waltz'; /** x loud, o normal, - soft; 8 or 16 to a bar (menu: 6). */ drums: Record<string, string>;
}
interface Tune { parts: Record<string, Part>; form: string; /** Eighths in a bar. */ cells: number }
const TUNES: Record<'menu' | 'race' | 'podium', Tune> = { menu: { parts: MENU, form: 'AZBZ', cells: 6 }, race: { parts: RACE, form: 'AZBZCB', cells: 8 }, podium: { parts: PARTY, form: 'AABA', cells: 8 } };
const MENU_STYLE: Style = { bpm: 116, key: 5, scale: 'major', swing: .5, lead: ['box', 'clar', 'box'], also: 'glass', comp: 'pizz', how: 'waltz', bass: 'waltz', drums: { brush: '..o.o.', shake: '......', tri: 'o.....' } };
const PODIUM_STYLE: Style = { bpm: 132, key: 7, scale: 'major', swing: .6, lead: ['kazoo', 'clar', 'box'], also: 'glock', comp: 'pizz', how: 'stride', bass: 'two', drums: { kick: 'x...x...', snap: '..x...x.', brush: 'o.oooo.o', tri: 'o.......' } };
/** Every track has its own band. */
export const STYLES: Record<string, Style> = {
  meadow: { bpm: 146, key: 7, scale: 'major', swing: .54, lead: ['clar', 'kazoo', 'whistle'], also: 'box', comp: 'pizz', how: 'offbeat', bass: 'two', drums: { kick: 'x...o...', snap: '..x...x.', brush: 'o-o-o-o-o-o-o-o-', hi: '...o..o.' } },
  play: { bpm: 154, key: 0, scale: 'major', swing: .5, lead: ['kazoo', 'piano', 'whistle'], also: 'glock', comp: 'piano', how: 'stride', bass: 'gallop', drums: { kick: 'x..ox...', snap: '..x.-.x---x.-.xo', tri: 'o...-...', shake: 'o-o-o-o-' } },
  piano: { bpm: 142, key: 5, scale: 'major', swing: .6, lead: ['piano', 'clar', 'box'], also: 'glass', comp: 'piano', how: 'stride', bass: 'walk', drums: { kick: 'o...o...', brush: 'o.oo.oo.', snap: '..o...o.' } },
  kitchen: { bpm: 150, key: 2, scale: 'mixo', swing: .5, lead: ['clar', 'whistle', 'kazoo'], also: 'reed', comp: 'reed', how: 'offbeat', bass: 'gallop', drums: { kick: 'x...x...', spoon: 'o-.o-.o.', snap: '..x...x.', pan: '.......o' } },
  clock: { bpm: 140, key: 9, scale: 'dorian', swing: .5, lead: ['box', 'pizz', 'clar'], also: 'glock', comp: 'pizz', how: 'arp', bass: 'two', drums: { tick: 'x...x...', tock: '..x...x.', kick: 'x...o...', brush: '-.o.-.o.-.o.-.oo' } },
  lab: { bpm: 148, key: 4, scale: 'minor', swing: .5, lead: ['glass', 'kazoo', 'clar'], also: 'box', comp: 'pizz', how: 'pulse', bass: 'gallop', drums: { kick: 'x..x..x.', clank: '....o...', snap: '..x...x.', tick: 'o.oo.oo.o.oo.oo.' } },
  attic: { bpm: 138, key: 0, scale: 'minor', swing: .57, lead: ['whistle', 'glass', 'clar'], also: 'box', comp: 'pizz', how: 'offbeat', bass: 'walk', drums: { kick: 'x...o...', brush: 'o-ooo-oo', lo: '...o....', hi: '......o.', snap: '..o...o.' } },
};

/* ---------- from notes to samples ---------- */
const made = new Map<string, Float32Array<ArrayBuffer>>();
/** Every half octave of an instrument is worked out once, and played a little faster or slower for the notes between. */
const nearest = (midi: number) => (midi ? Math.round(midi / 6) * 6 : 60);
function recording(name: string, b: number) { const key = `${name}:${b}`, [dur, , , make] = BAND[name]!; let s = made.get(key); if (!s) made.set(key, (s = bake(dur, make(440 * 2 ** ((b - 69) / 12))))); return s; }
export interface Bar { left: Float32Array<ArrayBuffer>; right: Float32Array<ArrayBuffer>; /** Seconds until the next bar begins; the rest is echo. */ time: number }
/** Adds one note, 0 for a drum. at and len in seconds. */
function add(o: Bar, name: string, midi: number, at: number, len: number, g: number, pan: number) {
  const b = nearest(midi); 
  const s = recording(name, b), rate = midi ? 2 ** ((midi - b) / 12) : 1, i0 = Math.max(0, Math.round(at * SR)), out = 700, [, level, held] = BAND[name]!, n = Math.min(o.left.length - i0, Math.floor((s.length - 2) / rate), held ? Math.round(len * SR) + out : Infinity), l = g * level * Math.min(1, 1 - pan), r = g * level * Math.min(1, 1 + pan), L = o.left, R = o.right;
  // Drums need no other pitch; the rest is read between two samples, and held notes fade at the end.
  const even = held ? Math.max(0, n - out) : n; let i = 0, p = 0;
  if (rate === 1) for (; i < even; i++) { const v = s[i]!; L[i0 + i]! += v * l; R[i0 + i]! += v * r; } else for (; i < even; i++, p += rate) { const j = p | 0, a = s[j]!, v = a + (s[j + 1]! - a) * (p - j); L[i0 + i]! += v * l; R[i0 + i]! += v * r; }
  for (p = i * rate; i < n; i++, p += rate) { const j = p | 0, a = s[j]!, v = (a + (s[j + 1]! - a) * (p - j)) * ((n - i) / out); L[i0 + i]! += v * l; R[i0 + i]! += v * r; }
}
/** Half tones above the key note of a step written like 5' or #4, */
function step(s: string, scale: Scale, major: boolean) { const d = Number(/\d/.exec(s)![0]), up = (s.match(/'/g)?.length ?? 0) - (s.match(/,/g)?.length ?? 0); return tone(d - 1, scale, major) + up * 12 + (s.includes('#') ? 1 : 0); }
/** The seventh step is sharp where the chord is the fifth with a major third. */
const tone = (i: number, scale: Scale, major = false) => { const n = ((i % 7) + 7) % 7; return SCALES[scale][n]! + 12 * Math.floor(i / 7) + (major && n === 6 && SCALES[scale][6] === 10 ? 1 : 0); };

/** How many bars a tune has before it begins again. */
export const barsOf = (name: keyof typeof TUNES) => [...TUNES[name].form].reduce((n, p) => n + TUNES[name].parts[p]!.chords.split(' ').length, 0);
export class Song {
  readonly bars: { part: string; n: number; rep: number }[] = []; private readonly tune: Tune; readonly style: Style;
  constructor(readonly name: 'menu' | 'race' | 'podium', track = '') {
    this.tune = TUNES[name]; this.style = name === 'menu' ? MENU_STYLE : name === 'podium' ? PODIUM_STYLE : STYLES[track] ?? STYLES.meadow!; const seen = new Map<string, number>();
    [...this.tune.form].forEach((p) => { const base = p === 'Z' ? 'A' : p, rep = seen.get(base) ?? 0; seen.set(base, rep + 1); this.tune.parts[p]!.chords.split(' ').forEach((_, n) => this.bars.push({ part: p, n, rep })); });
  }
  /** Mixes a bar. wait: the bars before the start. */
  render(index: number, wait = false): Bar { const time = this.tune.cells * 30 / this.style.bpm, n = Math.round((time + 1.1) * SR), o: Bar = { left: new Float32Array(n), right: new Float32Array(n), time }; this.play(o, index, wait); return o; }
  private play(o: Bar, index: number, wait: boolean) {
    const st = this.style, C = this.tune.cells, eighth = 30 / st.bpm, b = wait ? { part: 'V', n: index % 2, rep: 0 } : this.bars[index % this.bars.length]!, part = this.tune.parts[b.part]!;
    const when = (cell: number) => (Math.floor(cell / 2) * 2 + (cell % 2 ? st.swing * 2 : 0)) * eighth, word = part.chords.split(' ')[b.n]!, root = Number(word[0]) - 1, major = word.includes('M'), last = b.n === part.chords.split(' ').length - 1;
    const third = () => { const h = tone(root + 2, st.scale) - tone(root, st.scale); return tone(root, st.scale) + (major ? 4 : h); }, chord = [tone(root, st.scale), third(), tone(root + 4, st.scale)], wild = (v: number) => v * (.9 + Math.random() * .2), key = 60 + st.key;
    // The tune. Middle register: a high key is played an octave lower.
    const low = st.key > 6 ? -12 : 0, lead = b.part === 'C' ? st.lead[2]! : b.part === 'B' ? st.lead[(b.rep + 1) % 3]! : st.lead[b.rep % 3]!, cells = part.tune.split('|')[b.n]!.trim().split(/\s+/), high = lead === 'box' || lead === 'glock' || lead === 'piano' || lead === 'whistle' || lead === 'glass' ? 12 : 0;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i]!; if (c === '.' || c === '_') continue; let l = 1; while (cells[i + l] === '_') l++; const len = when(i + l) - when(i) - (l === 1 ? eighth * .25 : .03), m = key + low + step(c, st.scale, major), g = i % 4 ? .82 : 1;
      add(o, lead, m + high, when(i), len, wild(g), .12); if (b.rep > 0 && this.name !== 'podium') add(o, st.also, m + 12, when(i), len, wild(g * .3), -.5); else if (this.name === 'podium') add(o, st.also, m + 12, when(i), len, wild(g * .35), .5);
    }
    // Chords
    const near = (n: number) => { let q = key + n; while (q > 71) q -= 12; while (q < 57) q += 12; return q; }, strike = function (cell: number, g: number, len = .7) { for (const [i, n] of chord.entries()) add(o, st.comp, near(n), when(cell) + i * .006, eighth * len, wild(g), -.3); }, quiet = wait ? .5 : b.part === 'C' ? .7 : 1;
    if (st.how === 'offbeat') for (const c of [1, 3, 5, 7]) strike(c, (c % 4 === 3 ? .5 : .38) * quiet); else if (st.how === 'stride') for (const c of [2, 6]) strike(c, .5 * quiet, 1.2); else if (st.how === 'waltz') for (const c of [2, 4]) strike(c, .3, 1.4);
    else if (st.how === 'arp') for (const [c, q] of [0, 1, 2, 3, 2, 1, 2, 1].entries()) { add(o, st.comp, near(chord[q % 3]!) + (q > 2 ? 12 : 0), when(c), eighth, wild((c % 4 ? .5 : .7) * quiet), c % 2 ? .35 : -.35); } else { for (let c = 0; c < 8; c++) add(o, st.comp, near(chord[0]!) + (c % 3 === 2 ? 12 : 0), when(c), eighth, wild((c % 3 ? .4 : .65) * quiet), -.3); strike(4, .35 * quiet); }
    // Bass
    const deep = (n: number) => { let q = key - 24 + n; while (q > 50) q -= 12; while (q < 36) q += 12; return q; }, [r, t3, t5] = chord as [number, number, number], walk: [number, number, number][] = st.bass === 'two' ? [[0, r, 1], [4, t5, .85]] : st.bass === 'walk' ? [[0, r, 1], [2, t3, .75], [4, t5, .9], [6, last ? t3 : t5 + 2, .75]] : st.bass === 'waltz' ? [[0, b.n % 2 ? t5 : r, .75]] : [[0, r, 1], [3, r, .6], [4, t5, .9], [6, r, .7], [7, t5, .5]];
    for (const [c, n, g] of walk) { add(o, 'bass', deep(n), when(c), eighth * 1.6, wild(g * (wait ? .8 : 1)), 0); }
    // Drums, with a little roll at the end of each part
    for (const [d, p] of Object.entries(st.drums)) { if (b.part === 'C' && (d === 'snap' || d === 'kick') && b.n < 2) continue; if (wait && d === 'snap') continue; const per = p.length / C; for (const [i, c] of [...p].entries()) { const g = c === 'x' ? .9 : c === 'o' ? .6 : c === '-' ? .3 : 0; if (!g) continue; add(o, d, 0, per === 2 ? (i / 2) * eighth : when(i), 0, wild(g * (wait ? .7 : 1)), d === 'hi' || d === 'tri' || d === 'spoon' ? .4 : d === 'lo' || d === 'tock' || d === 'shake' ? -.4 : 0); } }
    if (last && C === 8 && !wait) for (let i = 0; i < 6; i++) add(o, 'snap', 0, (6.5 + i / 4) * eighth, 0, .3 + i * .09, -.1); if (b.n === 0 && !wait && C === 8) add(o, 'cym', 0, 0, 0, .5, .2);
  }
}
