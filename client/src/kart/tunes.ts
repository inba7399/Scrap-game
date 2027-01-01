/** The music of Die-Cast Dash: nine tunes of our own, written down as steps of a scale and played by the band in band.ts.
 *  Bedroom: surf guitar. Garage: blues rock with big drums. Arcade: synths. A bar is mixed into one buffer ahead of time, so playing music costs two sounding nodes, however many instruments there are.
 *  Each bar keeps its echo behind its end and the next one begins on top of it: there is no gap and no seam, not even where the tune begins again. */
import { BAND } from './band.ts';
import { apart, bake, hz, reseed, rnd, type Samples, SR } from './dsp.ts';

const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10] } as const;
/** Patterns: one sign for each step of a bar (8, 12 or 16 of them). Drums and chords: x loud, o normal, - soft, _ goes on, . nothing. Single tones of the chord: r 3 4 5 7 8 (4: a fourth, 7: a small seventh, 6: a sixth, 0: the third an octave up), a: half a tone below the next root. */
interface Groove { bass?: string; /** [instrument, pattern, loudness] */ comp?: [who: string, how: string, g: number][]; drums: Record<string, string> }
/** chords: one for each bar, "1/4" two in one bar. A number is a step of the scale; M and m: major or minor whatever the scale says; b and # in front.
 *  tune: bars between |. 1 to 7 are steps, ' an octave up, , an octave down, # and b in front; "." silence, "_" the note goes on, * behind it: picked twice as fast. */
interface Part { g: string; chords: string; tune?: string; /** Instrument of the tune, "+12" an octave up. */ who?: string; /** Plays along so many steps of the scale higher. */ along?: [who: string, steps: number, g: number]; /** No roll of drums at the end. */ flat?: boolean }
interface Tune { bpm: number; /** Pitch of step 1. */ key: number; scale: keyof typeof SCALES; low: string; vol: number; room: number; /** Echo in time: after so many quarter beats, how loud. */ delay?: [beats: number, g: number]; grooves: Record<string, Groove>; fill: Record<string, string>; parts: Record<string, Part>; form: string }

const surf = { kick: 'x...xo..', snare: '..xo..x.', hat: 'o-o-o-o-' }, rock = { bigkick: 'x..ox...', bigsnare: '..x...x.', hat: 'xoxoxoxo' };
export const TUNES: Record<string, Tune> = {
  // Once round the bedroom: a sunny surf tune.
  bunk: {
    bpm: 164, key: 57, scale: 'mixo', low: 'bass', vol: 1, room: .8, form: 'AZBYCBY',
    grooves: {
      verse: { bass: 'rr558855', comp: [['crunch', '..x...x.', .3]], drums: { ...surf, tamb: '..o...o.' } }, chorus: { bass: 'r.r5.58a', comp: [['crunch', 'x__x__x_', .34], ['organ', 'x___x___', .3]], drums: { kick: 'x..xx.o.', snare: '..xo..x.', ride: 'xoxoxoxo', tamb: 'o-o-o-o-' } },
      dig: { bass: 'r.r.r.r.', comp: [['chug', 'xoxoxoxo', .35]], drums: { toml: 'x..x..x.', tomh: '.o..o..o', kick: 'x...x...' } }, wait: { bass: 'r...r...', comp: [['chug', 'x...x...', .25]], drums: { stick: 'x.x.x.x.', hat: '-o-o-o-o' } },
    }, fill: { snare: 'x-xox-xoxxoxxxxx', toml: '............x.x.', kick: 'x.......x.......' },
    parts: {
      A: { g: 'verse', who: 'twang', chords: '1 1 4 4 7 4 1 5M', tune: "5 5 . 5 6 . 5 3 | 1 . 3 . 5 _ _ . | 6 6 . 6 1' . 6 4 | 6 . 5 . 4 _ _ . | 4 4 . 4 5 . 4 2 | 4 . 6 . 1' _ _ . | 1' . 7 . 5 . 3 5 | 2 _ . 5 5 6 #7 ." },
      Z: { g: 'verse', who: 'twang', along: ['organ', 2, .3], chords: '1 1 4 4 7 4 1/5M 1', tune: "5 5 . 5 6 . 5 3 | 1 . 3 . 5 _ _ . | 6 6 . 6 1' . 6 4 | 6 . 5 . 4 _ _ . | 4 4 . 4 5 . 4 2 | 4 . 6 . 1' _ _ . | 1' . 5 . 5 . 2 #7, | 1 _ _ . 3 5 6 ." },
      B: { g: 'chorus', who: 'twang', chords: '4 4 1 1 2M 2M 5M 5M', tune: "1' _ _ _ 6 . 4 . | 6 _ _ . 6 1' 2' . | 3' _ _ _ 1' . 5 . | 1' _ _ . 5 6 1' . | 2' _ _ 1' 6 _ #4 _ | 6 _ . 6 1' . 2' . | 2'* _ _ _ #7* _ _ _ | 5' 4' 3' 2' 1' #7 6 5" },
      Y: { g: 'chorus', who: 'twang', along: ['twang', 2, .45], chords: '4 4 1 1 7 4 1/5M 1', tune: "1' _ _ _ 6 . 4 . | 6 _ _ . 6 1' 2' . | 3' _ _ _ 1' . 5 . | 1' _ _ . 5 6 1' . | 2' _ . 7 4 . 7 . | 1' _ . 6 4 . 6 . | 5 . 1' . 2' . #7 . | 1' _ _ _ 5 . 1 ." },
      C: { g: 'dig', who: 'twang', chords: '1 1 7 5M', tune: '1 1 3 1 5 1 6 5 | 1 1 3 1 7 6 5 3 | 7, 7, 2 7, 4 7, 5 4 | 5 . 5 . 5* _ _ _' },
    },
  },
  // Over the books: fast and dark, every note picked twice.
  books: {
    bpm: 176, key: 62, scale: 'minor', low: 'bass', vol: 1, room: 1, form: 'AEBCAEBD',
    grooves: {
      gallop: { bass: 'r.rr5.55', comp: [['crunch', 'x.ox.ox.', .26]], drums: { kick: 'x..xx..x', snare: '..x...xo', hat: 'xoxoxoxo' } }, wide: { bass: 'r..r5..5', comp: [['crunch', 'x_______', .32], ['organ', 'x_______', .34]], drums: { kick: 'x..xx...', snare: '..x...x.', ride: 'x-x-x-x-', tamb: '..x...x.' } },
      toms: { bass: 'r...5...', comp: [['pluck', 'r8580858', .5]], drums: { toml: 'x..x..x.', tomh: '..o..o.o', kick: 'x...x...', tamb: 'o.o.o.o.' } }, wait: { bass: 'r.......', comp: [['pluck', 'r.5.8.5.', .3]], drums: { toml: 'x.....o.', stick: '..x...x.' } },
    }, fill: { tomh: 'x.xxx.......xx..', toml: '......x.xxx...xx', kick: 'x.......x.......' },
    parts: {
      A: { g: 'gallop', who: 'twang', chords: '1 1 5M 5M 5M 5M 1 1', tune: '1* _ _ _ 2* _ 3* _ | 5* _ _ _ 4* _ 3* _ | 2* _ _ _ 3* _ 2* _ | #7,* _ _ _ 5,* _ _ _ | 5,* _ #7,* _ 2* _ 4* _ | 4* _ 3* _ 2* _ #7,* _ | 1* _ _ _ 3* _ 2* _ | 1 _ _ . 5, 6, #7, .' },
      E: { g: 'gallop', who: 'twang', along: ['organ+12', 0, .4], chords: '1 1 4 4 5M 5M 1 1', tune: "1* _ 3* _ 5* _ _ _ | 1'* _ _ _ 7* _ 5* _ | 6* _ _ _ 4* _ 6* _ | 1'* _ 7* _ 6* _ 4* _ | 5* _ _ _ #7* _ 2'* _ | 4'* _ 2'* _ #7* _ 5* _ | 1'* _ _ _ 5* _ 3* _ | 1 _ _ . 1 2 3 ." },
      B: { g: 'wide', who: 'twang', chords: '4 1 7 3 6 4 5M 5M', tune: "1' _ _ 6 4 _ 6 _ | 5 _ _ 3 1 _ 3 _ | 4 _ _ 2 7, _ 2 _ | 3 _ _ _ 5 _ 7 _ | 1' _ _ 3' 1' _ 6 _ | 4 _ 6 _ 1' _ 2' _ | 2' _ _ #7 5 _ #7 _ | 2'* _ _ _ #7* _ 5* _" },
      C: { g: 'toms', who: 'twang', chords: '1 1 6 5M', tune: '1 . . 1 5 . 3 . | 1 . . 1 7 . 5 . | 1\' . . 6 3 . 6 . | 5 _ _ _ #7* _ _ _' },
      D: { g: 'toms', who: 'twang', chords: '1 4 5M 1', tune: "1' _ _ 5 3 _ 5 _ | 6 _ _ 4 1 _ 4 _ | 5 _ #7 _ 2' _ 4' _ | 1' _ _ _ . . . ." },
    },
  },
  // Up and down the tyres: a shuffle in twelve bars with a mouth harp.
  spiral: {
    bpm: 140, key: 57, scale: 'mixo', low: 'bass', vol: 1, room: .9, form: 'ASBS',
    grooves: {
      shuffle: { bass: 'r.r3.35.56.5', comp: [['crunch', 'x..o.ox..o.o', .36]], drums: { bigkick: 'x....ox....o', bigsnare: '...x.....x..', hat: 'x.ox.ox.ox.o' } }, drive: { bass: 'r.r8.87.75.5', comp: [['crunch', 'x.ox.ox.ox.o', .36], ['organ', 'x__x__x__x__', .24]], drums: { bigkick: 'x..x..x..x..', bigsnare: '...x.....x.o', ride: 'x.ox.ox.ox.o', bell2: 'x..x..x..x..' } },
      stops: { bass: 'r..........a', comp: [['crunch', 'x_.........x', .5]], drums: { bigkick: 'x..........x', bigsnare: 'x...........', hat: '...x..x..x..' } }, wait: { bass: 'r.....r.....', comp: [['chug', 'x.ox.ox.ox.o', .28]], drums: { hat: 'x.ox.ox.ox.o', bigkick: 'x.....x.....' } },
    }, fill: { bigsnare: 'x.xx.xxxx...', bigtom: '.........xxx', bigkick: 'x.....x.....' },
    parts: {
      A: { g: 'shuffle', who: 'harp+12', chords: '1 1 1 1 4 4 1 1 5M 4 1 5M', tune: "1 . . b3 3 . 5 . . 6 . 5 | . . . 5 . 6 5 . 3 1 . . | 1 . . b3 3 . 5 . . 6 . 1' | 7 _ _ _ _ 5 7 . 5 3 . . | 1' . . 6 . 4 6 . . 4 . 6 | 1' _ _ b3' . 1' 6 . 4 . . . | 1' . . 7 . 5 3 . . 5 . 3 | 1 _ _ _ _ . . . . 3 4 #4 | 5 _ . 5 . 2' #7 . . 5 . . | 4 _ . 4 . 1' 6 . . 4 . . | 1' . . 7 . 5 b3 . 3 1 . . | 5 . . 5 . . 6 . . #7 . ." },
      S: { g: 'drive', who: 'solo', along: ['solo', 2, .35], chords: '1 4 1 1 4 4 1 1 5M 4 1 1', tune: "5 . 5 1' . 1' 5 . . 3 . 5 | 6 . 6 1' . 1' 6 . . 4 . . | 5 . 5 1' . 1' 3' _ _ 1' . . | 7 _ _ 5 . 7 5 _ _ . . . | 1' . 1' b3' . 1' 6 . . 4 . 6 | 1' _ _ _ _ 6 4 . . . . . | 3' . 3' 1' . 5 1' . . 5 . 3 | 5 _ _ _ _ _ . . . 5 . 6 | 2' . 2' #7 . 5 #7 . . 2' . . | 1' . 1' 6 . 4 6 . . 1' . . | 3' _ _ 1' . 5 3 . 5 1' . . | 1' _ _ _ _ _ . . . . . ." },
      B: { g: 'stops', who: 'harp+12', chords: '1 1 1 1 4 4 5M 5M', tune: ". . . 1 b3 3 5 . 6 1' . . | . . . 1' 7 5 7 . 5 3 . . | . . . 5 6 1' 3' . 1' 5 . . | . . . 7 . 5 b3 3 . 1 . . | . . . 4 5 6 1' . b3' 1' . . | . . . 1' b3' 1' 6 . 5 4 . . | . . . 5 6 #7 2' . #7 5 . . | 5 . 5 6 . 6 #7 . #7 2' . ." },
    },
  },
  // Through the shark: a heavy riff that guitar and bass play together.
  shark: {
    bpm: 150, key: 52, scale: 'minor', low: 'bass', vol: 0.92, room: .9, form: 'RRBRHB',
    grooves: {
      riff: { bass: 'r.r3.4.3', comp: [['crunch', 'x..x..x.', .3]], drums: { ...rock, bell2: 'o...o...' } }, flood: { bass: 'r.rr.rr5', comp: [['crunch', 'x__x__x_', .36], ['organ', 'x___x___', .3]], drums: { bigkick: 'x.xx..x.', bigsnare: '..x...x.', ride: 'x.x.x.x.', crash: 'o.......' } },
      deep: { bass: 'r_____5_', comp: [['organ', 'x_______', .42], ['chug', 'x.ox.ox.', .3]], drums: { bigtom: 'x..o..x.', bigkick: 'x.......', bigsnare: '....x...' } }, wait: { bass: 'r.r.r.r.', comp: [['chug', 'x.o.x.o.', .3]], drums: { bigtom: 'x.....oo', hat: 'o.o.o.o.' } },
    }, fill: { bigtom: 'x.xxx.xxx.xx....', bigsnare: '............xxxx', bigkick: 'x.......x.......' },
    parts: {
      R: { g: 'riff', who: 'fuzz+12', along: ['fuzz', 0, .8], chords: '1 1 1 7 1 1 6 5M', tune: '1 . 1 3 . 4 . 3 | 1 . 1 3 . b5 4 3 | 1 . 1 3 . 4 . 5 | 7, . 7, 2 . 4 2 . | 1 . 1 3 . 4 . 3 | 5 . 5 7 . 5 4 3 | 6, . 6, 1 . 3 1 . | 5, . 5, #7, . 2 4 .' },
      B: { g: 'flood', who: 'solo+12', chords: '6 7 1 1 6 7 5M 5M', tune: "3' _ _ 1' 6 _ 1' _ | 2' _ _ 4' 2' _ 7 _ | 1' _ _ 7 5 _ 3 _ | 5 _ _ _ . 5 7 . | 1' _ _ 3' 1' _ 6 _ | 2' _ _ 7 4' _ 2' _ | #7 _ 2' _ 4' _ 2' _ | #7 _ 5 _ #7 2' 4' ." },
      H: { g: 'deep', who: 'solo+12', chords: '1 1 4 5M', tune: "1 _ _ _ 3 _ 5 _ | 7 _ 5 _ 3 _ 1 _ | 4 _ 6 _ 1' _ 6 _ | #7 _ _ _ 5 _ _ ." },
    },
  },
  // The neon loop: four on the floor and a row of sixteenths.
  neon: {
    bpm: 152, key: 66, scale: 'minor', low: 'sbass', vol: 1, room: .9, delay: [.75, .3], form: 'AZBCZB',
    grooves: {
      night: { bass: 'r.rr.rr.r.rr.r8.', comp: [['arp', 'r58058r58058r580', .5], ['stab', '..x...x...x...x.', .22]], drums: { ekick: 'x.x.x.x.', esnare: '..x...x.', hat: '.o.o.o.o', open: '.-.-.-.-' } }, fly: { bass: 'r.rr.rr.r.rr.r8.', comp: [['stab', 'x..x..x.x..x..x.', .32], ['pad', 'x_______________', .45], ['arp', '8.0.8.5.8.0.8.5.', .35]], drums: { ekick: 'x.x.x.x.', esnare: '..x...x.', clap: '..x...x.', open: '.o.o.o.o', hat: 'oooooooo' } },
      air: { bass: 'r...............', comp: [['arp', 'r58058r58058r580', .6], ['pad', 'x_______________', .5]], drums: { ekick: 'x.......', clap: '......x.', hat: 'o-o-o-o-' } }, wait: { bass: 'r.r.r.r.r.r.r.r.', comp: [['arp', 'r.5.8.5.r.5.8.5.', .35]], drums: { ekick: 'x.x.x.x.', hat: '.o.o.o.o' } },
    }, fill: { esnare: 'x...x.x.x.xxxxxx', zap: '........x.......', ekick: 'x...x...x...x...' },
    parts: {
      A: { g: 'night', who: 'lead', chords: '1 6 3 7 1 6 3 7', tune: "5 _ . 5 4 3 . 1 | 3 _ . 1 3 . 4 . | 5 _ . 7 5 3 . 5 | 4 _ _ 2 . 2 3 4 | 5 _ . 5 7 . 1' . | 1' _ . 3' 1' . 6 . | 7 _ . 5 7 . 1' . | 2' _ _ . 7 1' 2' ." },
      Z: { g: 'night', who: 'lead', along: ['chip', 2, .3], chords: '1 6 3 7 1 6 7 1', tune: "5 _ . 5 4 3 . 1 | 3 _ . 1 3 . 4 . | 5 _ . 7 5 3 . 5 | 4 _ _ 2 . 2 3 4 | 5 _ . 5 7 . 1' . | 1' _ . 3' 1' . 6 . | 2' _ . 4' 2' . 7 . | 1' _ _ . 5 7 1' ." },
      B: { g: 'fly', who: 'lead', along: ['chip+12', 0, .22], chords: '6 7 1 1 6 7 3 5M', tune: "3' _ _ 1' _ _ 6 _ | 4' _ _ 2' _ _ 7 _ | 5' _ _ 3' _ _ 1' _ | 3' _ 2' _ 1' _ 5 _ | 3' _ _ 1' _ _ 3' _ | 4' _ _ 2' _ _ 4' _ | 5' _ _ _ 7 _ 3' _ | 2' _ #7 _ 5 _ . ." },
      C: { g: 'air', who: 'chip', chords: '1 6 4 5M', tune: "1' . 5 . 3 . 5 . | 1' . 6 . 3 . 6 . | 1' . 6 . 4 . 6 . | 2' . #7 . 5 . #7 2'" },
    },
  },
  // The one with teeth: toms, a growling bass, and a machine from the next row plays the tune.
  dino: {
    bpm: 158, key: 62, scale: 'minor', low: 'growl', vol: 1, room: .7, delay: [.5, .2], form: 'AABTAB',
    grooves: {
      stomp: { bass: 'r.rr..5.', comp: [['stab', 'x..x....', .36], ['arp', '8.5.8.5.8.5.8.5.', .28]], drums: { boom: 'x.......', ekick: 'x..xx...', clap: '..x...x.', tomh: '.....o.o', toml: '...o....', hat: 'xoxoxoxo' } }, run: { bass: 'r.r8r.r8', comp: [['stab', '.x.x.x.x', .34], ['pad', 'x_______', .5]], drums: { ekick: 'x.x.x.x.', esnare: '..x...x.', open: '.o.o.o.o', tamb: 'oooooooo' } },
      teeth: { bass: 'r..r..r.', comp: [['crunch', 'x..x..x.', .45]], drums: { boom: 'x...x...', toml: 'x..x..x.', tomh: '.o..o..o', clap: '....x...' } }, wait: { bass: 'r.....r.', comp: [['arp', 'r.......8.......', .3]], drums: { toml: 'x..x..x.', boom: 'x.......' } },
    }, fill: { toml: 'x..x..x.x.x.x.xx', tomh: '..x..x...x.x.x..', ekick: 'x.......x.......' },
    parts: {
      A: { g: 'stomp', who: 'chip', along: ['lead', 0, .35], chords: '1 1 4 4 1 6 5M 1', tune: "1 1 . 3 . 1 4 . | 3 . 1 . 5, _ . . | 4 4 . 6 . 4 1' . | 6 . 4 . 1 _ . . | 1 1 . 3 . 1 5 . | 3 . 1 . 6, _ . . | 2 . 4 . #7, . 2 . | 1 . . 5 1' . . ." },
      B: { g: 'run', who: 'lead', along: ['chip', 2, .35], chords: '6 3 7 1 6 3 5M 5M', tune: "1' _ 3' _ 1' 7 6 . | 7 _ 5 _ 3 5 7 . | 2' _ 4' _ 2' 1' 7 . | 1' _ _ _ 5 . 1' . | 3' _ 1' _ 6 1' 3' . | 5' _ 3' _ 7 3' 5' . | 4' _ 2' _ #7 2' 4' . | 2' . #7 . 5 . . ." },
      T: { g: 'teeth', who: 'fuzz', along: ['chip', 0, .4], chords: '1 1 7 5M', tune: '1 . . 1 . . 3 4 | 1 . . 1 . . 5 3 | 7, . . 7, . . 2 4 | 5, . #7, . 2 . 4 .' },
    },
  },
  // Screens.
  menu: {
    bpm: 124, key: 55, scale: 'major', low: 'bass', vol: 1.15, room: 1, form: 'AZBZ',
    grooves: {
      easy: { bass: 'r..55.a.', comp: [['organ', '..x...x.', .3], ['pluck', 'r.5.8.5.', .3]], drums: { kick: 'x..ox...', snare: '..-o..o.', hat: 'o-o-o-o-', tamb: '..o...o.' } }, open: { bass: 'r..58.5.', comp: [['organ', 'x_______', .34], ['crunch', 'x___x___', .16]], drums: { kick: 'x..xx...', snare: '..o...o.', ride: 'o-o-o-o-', tamb: '-o-o-o-o' } },
    }, fill: { snare: 'o...o.o.o.o.oooo', tomh: '........x.......', kick: 'x.......x.......' },
    parts: {
      A: { g: 'easy', who: 'twang', chords: '1 3 4 5 1 6 2 5', tune: "3 _ . 5 _ . 3 . | 7 _ _ 5 3 _ . . | 6 _ . 1' _ . 6 . | 2' _ _ 7 5 _ . . | 5 _ . 1' _ . 5 . | 3' _ _ 1' 6 _ . . | 4 _ 6 _ 1' _ 6 _ | 7 _ 5 _ 2 _ . ." },
      Z: { g: 'easy', who: 'twang', along: ['bell+12', 0, .22], chords: '1 3 4 5 1 6 2/5 1', tune: "3 _ . 5 _ . 3 . | 7 _ _ 5 3 _ . . | 6 _ . 1' _ . 6 . | 2' _ _ 7 5 _ . . | 5 _ . 1' _ . 5 . | 3' _ _ 1' 6 _ . . | 4 _ 6 _ 7 _ 2' _ | 1' _ _ _ _ _ . ." },
      B: { g: 'open', who: 'twang', chords: '4 5 3 6 2 5 1 1', tune: "1' _ 6 4 _ . 6 1' | 2' _ 7 5 _ . 7 2' | 7 _ 5 3 _ . 5 7 | 1' _ _ _ 3' _ . . | 4' _ 2' 6 _ . 2' 4' | 5' _ 4' 2' _ . 7 . | 1' _ _ 5 3 _ 5 _ | 1' _ _ . . . . ." },
    },
  },
  /** The table of points: feet up. */
  results: {
    bpm: 112, key: 60, scale: 'major', low: 'bass', vol: 1.25, room: .9, form: 'AB',
    grooves: { sit: { bass: 'r..3..5..6..', comp: [['piano', '...x.....x..', .5], ['organ', 'x___________', .22]], drums: { kick: 'x.....x.....', snare: '...o.....o..', ride: 'x..x.ox..x.o', hat: '...o.....o..' } } }, fill: { snare: 'o.oo.oo.oooo', kick: 'x.....x.....' },
    parts: { A: { g: 'sit', who: 'twang', chords: '1 6 2 5 1 6 2/5 1', tune: "5 . . 3 . 5 1' . . . . . | 6 . . 3 . 6 1' _ _ . . . | 6 . . 4 . 6 2' . . . . . | 7 . . 5 . 7 2' _ _ . . . | 3' . . 1' . 5 3 . . 5 . . | 3' . . 1' . 6 3 . . 6 . . | 4 . . 6 . . 7 . . 2' . . | 1' _ _ _ _ _ . . . . . ." }, B: { g: 'sit', who: 'piano+12', chords: '4 1 2 3 4 1 5 5', tune: "6 . . 1' . 6 4 . . 6 . . | 5 . . 1' . 5 3 _ _ . . . | 4 . . 6 . 4 2 . . 4 . . | 3 . . 5 . 7 5 _ _ . . . | 6 . . 1' . 6 4' . . 1' . . | 3' . . 1' . 5 1' _ _ . . . | 2' . . 7 . 5 7 . . 2' . . | 5 _ _ _ _ _ . . . 5 6 7" } },
  },
  /** Winners' stand. */
  podium: {
    bpm: 146, key: 62, scale: 'major', low: 'bass', vol: 0.9, room: .9, form: 'AABZ',
    grooves: { cheer: { bass: 'r.rr5.55', comp: [['crunch', 'x__x__x_', .36], ['piano', 'x.x.x.x.', .3]], drums: { bigkick: 'x..xx...', bigsnare: '..x...x.', open: 'o.o.o.o.', tamb: 'oxoxoxox' } }, lift: { bass: 'rrrrrrrr', comp: [['crunch', 'x_______', .4], ['organ', 'x_______', .36]], drums: { bigkick: 'x.x.x.x.', bigsnare: '..x...x.', ride: 'xoxoxoxo', clap: '..x...x.' } } }, fill: { bigsnare: 'x.xxx.xxx.xxxxxx', bigtom: '............x.x.', bigkick: 'x.......x.......' },
    parts: {
      A: { g: 'cheer', who: 'solo', along: ['solo', 2, .5], chords: '1 5 6 4 1 5 4 5', tune: "1' . 1' 1' 3' . 1' . | 7 . 7 7 2' . 7 5 | 3' _ . 1' 6 . 1' . | 1' _ _ _ 6 . 4 . | 5 . 5 5 1' . 3' . | 2' . 2' 2' 7 . 5 . | 6 . 1' . 4' . 1' . | 2' . 7 . 5 6 7 ." },
      B: { g: 'lift', who: 'solo', chords: '4 1 5 6 4 1 2M 5', tune: "4' _ _ 1' 6 _ 1' _ | 3' _ _ 1' 5 _ 1' _ | 2' _ _ 7 5 _ 7 _ | 1' _ _ _ 3' _ _ . | 4' _ _ 1' 6 _ 1' _ | 3' _ _ 1' 5' _ 3' _ | 2' _ 1' _ 6 _ #4 _ | 5 . 5 5 5 6 7 ." },
      Z: { g: 'cheer', who: 'solo', along: ['solo', 2, .5], chords: '1 5 6 4 1 5 4/5 1', tune: "1' . 1' 1' 3' . 1' . | 7 . 7 7 2' . 7 5 | 3' _ . 1' 6 . 1' . | 1' _ _ _ 6 . 4 . | 5 . 5 5 1' . 3' . | 2' . 2' 2' 7 . 5 . | 6 . 1' . 2' . 7 . | 1' _ _ _ . . . ." },
    },
  },
};

/* ---------- reading ---------- */
const step = (s: string, scale: keyof typeof SCALES, more = 0) => { const d = Number(/\d/.exec(s)![0]) - 1 + more, oct = (s.match(/'/g)?.length ?? 0) - (s.match(/,/g)?.length ?? 0), sharp = s[0] === '#' ? 1 : s[0] === 'b' ? -1 : 0, S = SCALES[scale]; return S[((d % 7) + 7) % 7]! + 12 * (Math.floor(d / 7) + oct) + (more ? 0 : sharp); };
export interface Chord { root: number; third: number; fifth: number }
/** "b7M" as half tones above the key. In these scales the seventh step is a small one, except in major; #7 asks for the large one. */
function chordOf(s: string, scale: keyof typeof SCALES): Chord { const m = /^([b#]?)(\d)([Mm]?)$/.exec(s); if (!m) throw new Error('no chord: ' + s); const n = Number(m[2]), a = m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0, root = step(String(n), scale) + a, t = (((step(String(n), scale, 2) - step(String(n), scale)) % 12) + 12) % 12, f = (((step(String(n), scale, 4) - step(String(n), scale)) % 12) + 12) % 12; return { root, third: root + (m[3] === 'M' ? 4 : m[3] === 'm' ? 3 : t), fifth: root + (m[3] ? 7 : f) }; }
export interface Note { /** Half tones above the key. */ n: number; /** When, in bars. */ at: number; /** How long, in bars. */ len: number; fast: boolean; /** Where in the bar: a strong place? */ beat: boolean }
function read(bar: string, scale: keyof typeof SCALES, more = 0): Note[] { const c = bar.trim().split(/\s+/), N = c.length, out: Note[] = []; if (![8, 12, 16].includes(N)) throw new Error(`${N} steps in: ${bar}`); for (let i = 0; i < N; i++) { const s = c[i]!; if (s === '.' || s === '_') continue; let l = 1; while (c[i + l] === '_') l++; out.push({ n: step(s, scale, more), at: i / N, len: l / N, fast: s.endsWith('*'), beat: i % (N / 2) === 0 }); } return out; }

/* ---------- from notes to samples ---------- */
/** Every half octave of an instrument is worked out once, and played a little faster or slower for the notes between. Dropped when another tune begins. */
const made = new Map<string, Samples>(); let owner = '';
export const held = () => { let n = 0; for (const a of made.values()) n += a.byteLength; return n; };
const nearest = (midi: number) => (midi ? Math.round(midi / 6) * 6 : 0);
function recording(name: string, b: number): Samples { const key = `${name}:${b}`; let s = made.get(key); if (!s) { const v = BAND[name]!; made.set(key, (s = apart(key, () => bake(v.dur, v.loud, v.make(hz(b || 60)))))); } return s; }
export interface Bar { left: Samples; right: Samples; /** Seconds until the next bar begins; the rest is echo. */ time: number }
/** Echo behind the end of a bar, in seconds. */ export const TAIL = .9;
class Desk {
  readonly left: Samples; readonly right: Samples; private readonly send: Float32Array;
  constructor(n: number) { this.left = new Float32Array(n); this.right = new Float32Array(n); this.send = new Float32Array(n); }
  /** Adds one note, 0 for a drum. at and len in seconds. */
  add(name: string, midi: number, at: number, len: number, g: number, pan: number) {
    const v = BAND[name]!, b = nearest(v.drum ? 0 : midi), s = recording(name, b), rate = b ? 2 ** ((midi - b) / 12) : 1, i0 = Math.max(0, Math.round(at * SR)), out = 800, n = Math.min(this.left.length - i0, Math.floor((s.length - 2) / rate), v.held ? Math.round(len * SR) + out : Infinity), l = g * Math.min(1, 1 - pan), r = g * Math.min(1, 1 + pan), e = g * v.echo, L = this.left, R = this.right, E = this.send, even = v.held ? Math.max(0, n - out) : n;
    for (let i = 0, p = 0; i < n; i++, p += rate) { const j = p | 0, a = s[j]!, q = (a + (s[j + 1]! - a) * (p - j)) * (i < even ? 1 : (n - i) / out); L[i0 + i]! += q * l; R[i0 + i]! += q * r; E[i0 + i]! += q * e; }
  }
  /** The room: four echoes that run into each other and get duller. Then everything is brought to its loudness, and what would stick out is rounded. */
  finish(size: number, vol: number) {
    const { left: L, right: R, send: E } = this, n = L.length, D = [1116, 1277, 1422, 1617].map((d) => Math.round(d * size * 1.1)), B = D.map((d) => new Float32Array(d)), at = [0, 0, 0, 0], low = [0, 0, 0, 0], back = .78, a1 = new Float32Array(441), a2 = new Float32Array(389); let p1 = 0, p2 = 0; const fade = Math.round(.3 * SR);
    for (let i = 0; i < n; i++) {
      const x = E[i]!; let l = 0, r = 0; for (let q = 0; q < 4; q++) { const b = B[q]!, j = at[q]!, y = b[j]!; low[q] = y + (low[q]! - y) * .35; b[j] = x + low[q]! * back; at[q] = j + 1 === b.length ? 0 : j + 1; l += y; r += q & 1 ? -y : y; }
      const u = a1[p1]!, v = a2[p2]!, w = l - u * .5, z = r - v * .5; a1[p1] = w; a2[p2] = z; p1 = p1 === 440 ? 0 : p1 + 1; p2 = p2 === 388 ? 0 : p2 + 1; const end = i > n - fade ? (n - i) / fade : 1, a = (L[i]! + (u + w * .5) * .22) * vol * end, b = (R[i]! + (v + z * .5) * .22) * vol * end; L[i] = bend(a); R[i] = bend(b);
    }
  }
}
const bend = (v: number) => { const b = Math.abs(v); return b < .75 ? v : Math.sign(v) * (.75 + .22 * Math.tanh((b - .75) / .22)); };
const LEVEL: Record<string, number> = { x: 1, o: .66, '-': .36 }, TONES: Record<string, (c: Chord) => number> = { r: (c) => c.root, 3: (c) => c.third, 4: (c) => c.root + 5, 5: (c) => c.fifth, 6: (c) => c.root + 9, 7: (c) => c.root + 10, 8: (c) => c.root + 12, 0: (c) => c.third + 12 };
const PAN: Record<string, number> = { hat: .28, open: .28, ride: -.3, tamb: -.35, tomh: .25, toml: -.2, bell2: .35, stick: .2, clap: .1, crash: -.15, bigtom: -.15 };
export type Scene = 'menu' | 'race' | 'results' | 'podium';
export const tuneOf = (name: Scene, track = ''): string => (name === 'race' ? (TUNES[track] ? track : 'bunk') : name);
/** How many bars a tune has before it begins again. */
export const barsOf = (name: Scene, track = '') => { const t = TUNES[tuneOf(name, track)]!; return [...t.form].reduce((n, p) => n + t.parts[p]!.chords.split(' ').length, 0); };
export class Song {
  readonly tune: Tune; readonly id: string; readonly bars: { part: string; n: number }[] = []; /** Seconds of a bar. */ readonly time: number;
  constructor(name: Scene, track = '') { this.id = tuneOf(name, track); this.tune = TUNES[this.id]!; this.time = 240 / this.tune.bpm; for (const p of this.tune.form) this.tune.parts[p]!.chords.split(' ').forEach((_, n) => this.bars.push({ part: p, n })); }
  /** Chords of a bar (one or two) and the notes of its tune. */
  score(index: number): { chords: Chord[]; notes: Note[] } { const b = this.bars[index % this.bars.length]!, p = this.tune.parts[b.part]!; return { chords: p.chords.split(' ')[b.n]!.split('/').map((c) => chordOf(c, this.tune.scale)), notes: p.tune ? read(p.tune.split('|')[b.n]!, this.tune.scale) : [] }; }
  /** Mixes a bar. wait: the bars before the start. */
  render(index: number, wait = false): Bar {
    if (owner !== this.id) { made.clear(); owner = this.id; } const t = this.tune, T = this.time, o = new Desk(Math.round((T + TAIL) * SR)), b = wait ? null : this.bars[index % this.bars.length]!, part = b ? t.parts[b.part]! : null, g = t.grooves[part?.g ?? 'wait'] ?? Object.values(t.grooves)[0]!, { chords } = part ? this.score(index) : { chords: [chordOf('1', t.scale)] }, last = !!part && b!.n === part.chords.split(' ').length - 1;
    const next = wait ? chords[0]! : this.score(index + 1).chords[0]!, chord = (at: number) => chords[Math.min(chords.length - 1, Math.floor(at * chords.length + 1e-6))]!, human = (v: number) => v * (.93 + rnd() * .14), bring = (n: number, lo: number) => { let q = t.key + n; while (q >= lo + 12) q -= 12; while (q < lo) q += 12; return q; }; reseed(`${this.id}:${index}:${wait}`);
    const pattern = (p: string, f: (c: string, at: number, len: number) => void) => { const N = p.length; for (let i = 0; i < N; i++) { const c = p[i]!; if (c === '.' || c === '_') continue; let l = 1; while (p[i + l] === '_') l++; f(c, i / N, l / N); } }, tone = (c: string, at: number) => (c === 'a' ? next.root - 1 : TONES[c]!(chord(at)));
    // Tune. A short note leaves a little air before the next one.
    const sing = (who: string, notes: Note[], v: number, pan: number, again: boolean) => { const [name, up] = who.split('+'); for (const n of notes) { const m = t.key + n.n + Number(up ?? 0), at = n.at * T, len = n.len * T; if (n.fast) for (let q = 0, c = Math.round(n.len * 16), d = T / 16; q < c; q++) o.add(name!, m, at + q * d, d * .9, human(v * (q % 2 ? .72 : .95)), pan); else o.add(name!, m, at, len * (n.len < .13 ? .82 : .94), human(v * (n.beat ? 1 : .88)), pan); if (again && t.delay && !n.fast) o.add(name!, m, at + t.delay[0] * T / 4, Math.min(len, T / 8), v * t.delay[1], -.55); } };
    if (part?.tune) { const text = part.tune.split('|')[b!.n]!; sing(part.who!, read(text, t.scale), 1, .06, true); if (part.along) sing(part.along[0], part.along[1] ? read(text, t.scale, part.along[1]) : read(text, t.scale), part.along[2], -.35, false); }
    // Bass, and whoever plays the chords: rock guitars know only the root (the fifth is in their sound), the others play three tones close together in the middle.
    if (g.bass) pattern(g.bass, (c, at, len) => o.add(t.low, bring(tone(c, at), c === '8' ? 40 : 31), at * T, len * T * .92, human(at % .5 ? .62 : .75), 0));
    (g.comp ?? []).forEach(([who, how, loud], n) => { const v = loud * 1.6, pan = n % 2 ? .38 : -.38, heavy = who === 'crunch' || who === 'chug'; pattern(how, (c, at, len) => { const q = chord(at), w = LEVEL[c]; if (w === undefined) o.add(who, bring(0, 50) - t.key + TONES[c]!(q) + (who === 'arp' ? 12 : 0), at * T, len * T, human(v), (at * 16) % 2 ? pan : -pan); else if (heavy) o.add(who, bring(q.root, 40), at * T, len * T * .9, human(v * w), pan); else [q.root, q.third, q.fifth].forEach((m, i) => o.add(who, bring(m, 58), at * T + i * .004, len * T * .9, human(v * w * .7), pan)); }); });
    // Drums. The last bar of a part ends in a roll, the next part begins with a crash.
    const roll = last && !part!.flat; for (const [d, p] of Object.entries(g.drums)) pattern(p, (c, at) => { if (roll && at >= .5 && d !== 'hat' && d !== 'ride') return; o.add(d, 0, at * T, 0, human(LEVEL[c]! * .9), PAN[d] ?? 0); }); if (roll) for (const [d, p] of Object.entries(t.fill)) pattern(p, (c, at) => { if (at >= .5) o.add(d, 0, at * T, 0, human(LEVEL[c]! * (.6 + .4 * at)), PAN[d] ?? 0); }); if (part && b!.n === 0) o.add('crash', 0, 0, 0, .8, -.15);
    o.finish(t.room, t.vol * (wait ? .75 : .5)); return { left: o.left, right: o.right, time: T };
  }
}
