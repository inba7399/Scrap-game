/** Numbers that the client and the server must agree on. Lengths are in grid cells, times in ticks. */
export const TPS = 60;
export const DT = 1 / TPS;
export const MS_PER_TICK = 1000 / TPS;
export const MAX_PLAYERS = 6;
export const PROTOCOL = 2;

/** Half size of a player's body. */
export const HW = 0.36;
export const HH = 0.6;

export const MOVE = {
  /** Normal pace and the pace with the sprint button held. */ run: 6.3, sprint: 9.4,
  accel: 85, decel: 95, /** Slowing down from a sprint to a run. */ ease: 34, airAccel: 58, airDecel: 26,
  gravUp: 46, gravCut: 105, gravDown: 60, fallMax: 21,
  /** Holding down in the air. */ dive: 48, diveMax: 27,
  /** Forgiveness: a head that clips a corner slides past it, feet that just miss an edge still make it. */ nudge: 0.3, ledge: 0.3,
  jump: 17.7, coyote: 6, buffer: 7,
  slide: 4.6, wallX: 9.2, wallY: 16.2, wallLock: 8, wallCoyote: 6,
  climb: 5.6,
} as const;

/** Buttons of one input tick. */
export const BTN = { JUMP: 1, GADGET: 2, SPRINT: 4 } as const;

/** Phase lengths in seconds. */
export const PHASE_TIME = { vote: 15, draft: 14, build: 35, ready: 3.2, run: 75, score: 6.5, results: 30 } as const;

export const PLAYER_COLORS = ['#ff5a4a', '#ffb52e', '#4fc3ff', '#7ddc4a', '#d783ff', '#ff8ac2'] as const;
