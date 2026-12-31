/** How many pictures a second are worth drawing. The race gets everything the screen can show;
 *  a menu that is drawn 144 times a second only makes a phone hot. */
export type Rate = 'full' | '60' | '30';
export interface Scene { /** Running, or about to. */ race: boolean; /** Placing a part and touching the screen right now. */ busy: boolean; /** Something hides the whole picture. */ covered: boolean; /** What the player chose. */ rate: Rate; /** What this phone has shown it can hold. */ limit: number }
export const wanted = (s: Scene) => (s.covered ? 10 : Math.min(s.limit, s.rate === 'full' ? Infinity : Number(s.rate), s.race ? Infinity : s.busy ? 60 : 30));

export class Pace {
  /** Infinity: draw whenever the screen can show something, as on a PC. */
  fps = Infinity;
  /** Goes down to 60 and then 30 when the phone cannot keep up: an even 60 looks better than an uneven 100, and a hot phone cools down. */
  limit = Infinity;
  /** Refreshes of this screen in a second, learned from the refreshes we skipped: those have no work in them that could delay the next one. */
  hz = 60;
  private at = -Infinity; private before = -Infinity; private idle = false; private gaps: number[] = [];
  /** Is this screen refresh one to draw on? Skips whole refreshes, so the steps stay even on 60, 90, 120 and 144 Hz. */
  due(t: number): boolean {
    const gap = t - this.before; this.before = t;
    if (this.idle && gap > 3 && gap < 40) { this.gaps.push(gap); if (this.gaps.length >= 25) { this.hz = Math.round(1000 / this.gaps.sort((a, b) => a - b)[12]!); this.gaps = []; } }
    // 4 ms early still counts: that lies well between two refreshes on every common screen.
    this.idle = t - this.at < 1000 / this.fps - 4; if (this.idle) return false;
    this.at = t; return true;
  }
  /** Longer than this between two pictures means we are too slow. */
  get late() { return 1.45 / Math.min(this.fps, this.hz); }
  private chances = 2;
  /** A new race: a phone that had to go down to 30 and holds that easily may try 60 again, twice at most. */
  again(easy: boolean) { if (easy && this.limit === 30 && this.chances-- > 0) this.limit = 60; }
  /** The phone is too slow for what we ask. One step down; false if there is none left before the picture itself gets simpler. */
  ease(): boolean { if (this.fps <= 60 || this.hz <= 66) return false; this.limit = 60; return true; }
}
