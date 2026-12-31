/** Patchwork Prix: names, numbers and state that the server, the client and the tests share. */
export const HZ = 60;
export const MAX_KARTS = 6;
/** Ticks from the start of the world until GO. The lights go on at 60, 120, 180. */
export const GO_TICK = 240;

export const RACERS = [
  { id: 'badger', name: 'Bramwell', animal: 'Badger', color: '#8c2f33', about: 'Knits his own scarves. Brakes for nobody.' },
  { id: 'fox', name: 'Saffron', animal: 'Fox', color: '#2fa39a', about: 'Quick paws, quicker excuses.' },
  { id: 'hedgehog', name: 'Pip', animal: 'Hedgehog', color: '#d9a326', about: 'Small, round and hard to overtake.' },
  { id: 'owl', name: 'Professor Hoot', animal: 'Owl', color: '#7a5a96', about: 'Has worked out the racing line. Twice.' },
  { id: 'frog', name: 'Lily', animal: 'Frog', color: '#5f9e3a', about: 'Jumps first, looks later.' },
  { id: 'squirrel', name: 'Hazel', animal: 'Squirrel', color: '#c8622c', about: 'Hides spare parts in every corner.' },
] as const;
export type RacerId = (typeof RACERS)[number]['id'];

/** speed, accel, grip, weight: -2..2 around the middle. They add up to 0, so no kart is simply better. */
export const KARTS = [
  { id: 'boiler', name: 'Boiler Baron', about: 'Steam roadster with copper pipes', speed: 2, accel: -2, grip: -1, weight: 1 },
  { id: 'acorn', name: 'Acorn Arrow', about: 'Wind-up racer with an acorn nose', speed: 0, accel: 1, grip: 1, weight: -2 },
  { id: 'patch', name: 'Patch Wagon', about: 'Wooden car, more patch than car', speed: 0, accel: 0, grip: 0, weight: 0 },
  { id: 'teapot', name: 'Tea Express', about: 'Tin teapot on wheels, always hot', speed: 1, accel: -1, grip: -2, weight: 2 },
  { id: 'spool', name: 'Spool Racer', about: 'Sewing box parts and a thimble', speed: -1, accel: 2, grip: 0, weight: -1 },
  { id: 'clog', name: 'Clog Hopper', about: 'One wooden shoe, four good wheels', speed: -1, accel: -1, grip: 2, weight: 0 },
] as const;
export type KartId = (typeof KARTS)[number]['id'];

export const ITEMS = [
  { id: 'key', name: 'Wind-up Key', about: 'One burst of speed' },
  { id: 'keys', name: 'Three Keys', about: 'Three bursts of speed' },
  { id: 'rocket', name: 'Cork Rocket', about: 'Flies straight ahead and bounces off the walls' },
  { id: 'rockets', name: 'Three Rockets', about: 'Three cork rockets' },
  { id: 'seeker', name: 'Seeker Rocket', about: 'Hunts the racer in front of you' },
  { id: 'comet', name: 'Comet Firework', about: 'Hunts the leader and goes off with a big bang' },
  { id: 'jam', name: 'Jam Blob', about: 'A slippery mess, dropped behind or thrown ahead' },
  { id: 'bomb', name: 'Alarm Clock', about: 'Rings, then blows up' },
  { id: 'shield', name: 'Thimble Shield', about: 'Takes one hit for you' },
  { id: 'gold', name: 'Golden Gear', about: 'Fast and untouchable for a while' },
  { id: 'zap', name: 'Static Battery', about: 'Shocks and shrinks everyone else' },
  { id: 'ink', name: 'Ink Bottle', about: 'Splashes ink over everyone ahead' },
] as const;
export type ItemId = (typeof ITEMS)[number]['id'];
/** Item numbers on the wire and in the state: 0 = nothing, n = ITEMS[n - 1]. */
export const itemNo = (id: ItemId) => ITEMS.findIndex((q) => q.id === id) + 1;
export const itemOf = (n: number): ItemId | null => ITEMS[n - 1]?.id ?? null;

export const CLASSES = [
  { id: 'gentle', name: 'Gentle', about: 'For a first drive', top: 21 },
  { id: 'brisk', name: 'Brisk', about: 'The usual', top: 25 },
  { id: 'wild', name: 'Wild', about: 'Hold on to your scarf', top: 29 },
] as const;
/** Points for places 1 to 6. */
export const POINTS = [10, 8, 6, 4, 3, 2] as const;

export const KEY = { GAS: 1, BRAKE: 2, DRIFT: 4, ITEM: 8, BACK: 16 } as const;
/** What a driver does in one tick. steer: -127 (left) .. 127 (right). btn: KEY bits.
 *  DRIFT: a press hops, held in a bend it drifts, pressed on a ramp it is a trick. BACK: use the item backwards (and look back). */
export interface Drive { steer: number; btn: number }
export const NO_DRIVE: Drive = { steer: 0, btn: 0 };

/** Everything about one kart. Plain numbers only, so it can be copied and packed.
 *  Axes: x, y (up), z. yaw 0 looks along +z, forward = (sin yaw, 0, cos yaw); a growing yaw turns LEFT. Right of the kart = (-cos yaw, 0, sin yaw). */
export interface KartState {
  /** Seat number of the driver, 1.. */ id: number; racer: number; kart: number;
  x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number;
  /** Speed along the nose, units a second; negative when backing up. */ speed: number;
  /** Surface normal under the wheels (0,1,0 in the air). */ nx: number; ny: number; nz: number;
  /** 1 on the ground. */ ground: number; /** Ticks in the air. */ air: number;
  /** Where on the track: path number, sample index, distance to the right of the middle line. */ path: number; i: number; d: number;
  /** Distance along the lap, 0..track.length. */ m: number;
  /** Laps finished: starts at 0; -1 before the start line is crossed for the first time. */ lap: number;
  /** Furthest checkpoint of this lap, so a lap cannot be cheated. */ gate: number;
  /** 1 = leading. */ place: number; /** Tick at which the race was finished, 0 while racing. */ done: number;
  /** 1 while driving against the direction of the track. */ wrong: number;
  /** Ticks of driving the wrong way, before `wrong` is set. */ astray: number; /** Ticks of not getting anywhere with a foot on a pedal; the crane comes at 240. */ stuck: number;
  /** Lap distance of the last good place on the road, where the crane puts the kart down. */ back: number;
  /** Smoothed steering, -1..1 (right is positive). */ steer: number;
  /** Drift direction: -1 left, 0 none, 1 right. */ drift: number; /** Ticks of drift charge. */ charge: number; /** Boost ready: 0 none, 1 blue, 2 orange, 3 violet. */ tier: number;
  /** How far the body is turned against the way it moves, radians. For looks. */ slide: number;
  /** Ticks left of each. */ boost: number; /** Strength of the running boost, 0..1. */ push: number; /** After a hop: ticks in which a held DRIFT still becomes a drift. 200: a trick is running, until the landing. */ hop: number;
  spin: number; squash: number; /** Falling or being lifted back by the crane. */ rescue: number; /** Cannot be hit. */ safe: number;
  shield: number; gold: number; zap: number; ink: number;
  /** Driving in the wake of another kart, 0..60. */ draft: number;
  /** Item in hand (number, 0 none), how many uses are left, ticks until the box shows what it is. */ item: number; uses: number; roll: number;
  /** Buttons collected, 0..10. Each makes the kart a little faster. */ buttons: number;
  /** Last input, used to guess on for others. */ in: number; btn: number;
}

export const THING = { ROCKET: 1, SEEKER: 2, COMET: 3, JAM: 4, BOMB: 5 } as const;
/** Rockets, puddles and bombs on the track. */
export interface Thing { id: number; kind: number; owner: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number; path: number; i: number; /** Seat it hunts, 0 none. */ target: number; /** Age in ticks. */ t: number; /** Bounces or state. */ n: number }

/** What just happened, for sound and pictures. pid: seat. */
export type KartEvent =
  | { k: 'light'; n: number } | { k: 'go' }
  | { k: 'start'; pid: number; /** 0 slow, 1 good, 2 perfect; -1 wheels spun */ q: number }
  | { k: 'hop' | 'land' | 'trick' | 'drift' | 'rescue' | 'fall' | 'shieldup' | 'shieldoff' | 'gold' | 'slip'; pid: number }
  | { k: 'tier'; pid: number; n: number }
  | { k: 'boost'; pid: number; by: 'drift' | 'pad' | 'key' | 'trick' | 'start' | 'draft' | 'gold' }
  | { k: 'box'; pid: number; box: number } | { k: 'got'; pid: number; item: number } | { k: 'use'; pid: number; item: number }
  | { k: 'button'; pid: number; n: number }
  | { k: 'wall'; pid: number; x: number; y: number; z: number; f: number }
  | { k: 'bump'; pid: number; other: number; f: number }
  | { k: 'hit'; pid: number; /** Seat that did it, 0 for the track */ by: number; what: 'rocket' | 'seeker' | 'comet' | 'jam' | 'bomb' | 'zap' | 'gold' | 'hazard' | 'squash' }
  | { k: 'blast'; x: number; y: number; z: number; r: number; what: 'rocket' | 'comet' | 'bomb' }
  | { k: 'bounce'; x: number; y: number; z: number }
  | { k: 'zap'; pid: number } | { k: 'ink'; pid: number }
  | { k: 'lap'; pid: number; lap: number; /** Ticks this lap took */ time: number }
  | { k: 'finish'; pid: number; place: number; time: number };

/** The body of a kart as a round box: radius, half of its length beyond the radius, height. Characters and karts are modelled to fit. */
export const BODY = { r: 0.72, half: 0.35, h: 1.5 } as const;
export const GRAVITY = 34;
