/** Die-Cast Dash: names, numbers and state that the server, the client and the tests share. */
export const HZ = 60;
export const MAX_KARTS = 6;
/** Ticks from the start of the world until GO. The lights go on at 60, 120, 180. */
export const GO_TICK = 240;

/** Colours of the lacquer, and how a bot in this colour is called. Everybody in a room has another one, so that cars can be told apart. */
export const PAINTS = [
  { id: 'red', name: 'Candy Red', color: '#c8141e', bot: 'Rusty' }, { id: 'blue', name: 'Electric Blue', color: '#1670d8', bot: 'Bolt' }, { id: 'yellow', name: 'Taxi Yellow', color: '#f2b90f', bot: 'Sunny' }, { id: 'green', name: 'Lizard Green', color: '#35a51f', bot: 'Lizzy' },
  { id: 'purple', name: 'Grape', color: '#6a2bb8', bot: 'Plum' }, { id: 'black', name: 'Midnight', color: '#23262e', bot: 'Shadow' }, { id: 'orange', name: 'Sunset', color: '#f0601a', bot: 'Ember' }, { id: 'silver', name: 'Chrome', color: '#c3ccd6', bot: 'Chromo' },
] as const;
export type PaintId = (typeof PAINTS)[number]['id'];

/** Die-cast toy cars. speed, accel, grip, weight: -2..2 around the middle. They add up to 0, so no car is simply better. */
export const CARS = [
  { id: 'blaze', name: 'Blaze 77', about: 'Muscle car with a blower as big as its heart', speed: 2, accel: -1, grip: -1, weight: 0 },
  { id: 'twin', name: 'Twin Comet', about: 'Low coupe, two engines, no patience', speed: 1, accel: 1, grip: 0, weight: -2 },
  { id: 'hauler', name: 'Bone Hauler', about: 'Chopped hot-rod pickup, all engine', speed: 0, accel: -2, grip: 0, weight: 2 },
  { id: 'arrow', name: 'Violet Arrow', about: 'Open wheels and a wing: glued to the track', speed: 0, accel: 0, grip: 2, weight: -2 },
  { id: 'gecko', name: 'Gecko GT', about: 'Small, round and quick off the line', speed: -1, accel: 2, grip: 0, weight: -1 },
  { id: 'ratty', name: 'Ratty Rod', about: 'Built from leftovers, hard to push around', speed: -1, accel: -1, grip: 0, weight: 2 },
  { id: 'wasp', name: 'Wasp', about: 'Six legs on four wheels', speed: -1, accel: 0, grip: 2, weight: -1 },
  { id: 'fin', name: 'Silver Fin', about: 'Long tail fins for the long straight', speed: 2, accel: -2, grip: 0, weight: 0 },
] as const;
export type CarId = (typeof CARS)[number]['id'];

/** What can float in a bubble on the track. Everybody sees what is inside before taking it; how strong it is depends on the place in the race. */
export const BUBBLES = [
  { id: 'turbo', color: '#ffc21a' }, { id: 'zap', color: '#35b6ff' }, { id: 'rocket', color: '#b455ff' }, { id: 'fire', color: '#ff6a1a' }, { id: 'shield', color: '#38d56b' }, { id: 'slime', color: '#a4ea1e' },
] as const;
export type BubbleId = (typeof BUBBLES)[number]['id'];
/** bubble: where it comes from. In each group from weak (for the leader) to strong (for the last). */
export const ITEMS = [
  { id: 'turbo', bubble: 'turbo', name: 'Turbo', about: 'Blue flames: one burst of speed' },
  { id: 'turbos', bubble: 'turbo', name: 'Triple Turbo', about: 'Three bursts of speed' },
  { id: 'drive', bubble: 'turbo', name: 'Overdrive', about: 'Fast and untouchable for a while' },
  { id: 'zap', bubble: 'zap', name: 'Lightning', about: 'Jumps over to the nearest car in front of you' },
  { id: 'storm', bubble: 'zap', name: 'Thunderstorm', about: 'Strikes everybody else and makes them small' },
  { id: 'rocket', bubble: 'rocket', name: 'Rocket', about: 'Flies straight ahead and bounces off the rims' },
  { id: 'rockets', bubble: 'rocket', name: 'Three Rockets', about: 'Three to fire one by one' },
  { id: 'seeker', bubble: 'rocket', name: 'Hunter Rocket', about: 'Finds the car in front of you' },
  { id: 'fire', bubble: 'fire', name: 'Fireball', about: 'Rolls down the track and blows up' },
  { id: 'comet', bubble: 'fire', name: 'Comet', about: 'Hunts the leader and goes off with a big bang' },
  { id: 'shield', bubble: 'shield', name: 'Force Field', about: 'Takes one hit for you' },
  { id: 'slime', bubble: 'slime', name: 'Slime', about: 'A slippery puddle, dropped behind or thrown ahead' },
  { id: 'slimes', bubble: 'slime', name: 'Triple Slime', about: 'Three puddles' },
] as const;
export type ItemId = (typeof ITEMS)[number]['id'];
/** Item numbers on the wire and in the state: 0 = nothing, n = ITEMS[n - 1]. */
export const itemNo = (id: ItemId) => ITEMS.findIndex((q) => q.id === id) + 1;
export const itemOf = (n: number): ItemId | null => ITEMS[n - 1]?.id ?? null;

export const CLASSES = [
  { id: 'gentle', name: 'Gentle', about: 'For a first drive', top: 21 },
  { id: 'brisk', name: 'Brisk', about: 'The usual', top: 25 },
  { id: 'wild', name: 'Wild', about: 'Hold on to your hubcaps', top: 29 },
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
  /** Seat number of the driver, 1.. */ id: number; paint: number; car: number;
  x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number;
  /** Speed along the nose, units a second; negative when backing up. */ speed: number;
  /** Surface normal under the wheels (0,1,0 in the air). */ nx: number; ny: number; nz: number;
  /** 1 on the ground. */ ground: number; /** Ticks in the air. */ air: number;
  /** Where on the track: path number, sample index, distance to the right of the middle line. */ path: number; i: number; d: number;
  /** Distance along the lap, 0..track.length. */ m: number;
  /** Number of the loop (place in Path.loops + 1) that holds the car just now, 0: none. There yaw is the one it would have if the loop were rolled out flat, and speed counts along the track. See "Loops" in drive.ts. */ loop: number; /** Distance along the path. Only kept while in a loop. */ s: number;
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
  shield: number; gold: number; zap: number;
  /** Driving in the wake of another kart, 0..60. */ draft: number;
  /** Item in hand (number, 0 none), how many uses are left, ticks until the box shows what it is. */ item: number; uses: number; roll: number;
  /** Buttons collected, 0..10. Each makes the kart a little faster. */ buttons: number;
  /** Last input, used to guess on for others. */ in: number; btn: number;
}

export const THING = { ROCKET: 1, SEEKER: 2, COMET: 3, SLIME: 4, FIRE: 5 } as const;
/** Rockets, puddles and bombs on the track. */
export interface Thing { id: number; kind: number; owner: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number; path: number; i: number; /** Seat it hunts, 0 none. */ target: number; /** Age in ticks. */ t: number; /** Bounces or state. */ n: number }

/** What just happened, for sound and pictures. pid: seat. */
export type KartEvent =
  | { k: 'light'; n: number } | { k: 'go' }
  | { k: 'start'; pid: number; /** 0 slow, 1 good, 2 perfect; -1 wheels spun */ q: number }
  | { k: 'hop' | 'land' | 'trick' | 'drift' | 'rescue' | 'fall' | 'shieldup' | 'shieldoff' | 'gold' | 'slip' | /** Drives into a loop. */ 'loop'; pid: number }
  | { k: 'tier'; pid: number; n: number }
  /** Rubs along the rim: told every 6 ticks while it does. side: 1 right, -1 left. f: how fast, 0..1. */ | { k: 'scrape'; pid: number; side: number; f: number }
  /** Drives into pins (number of the hazard) at this speed: for the picture and the sound only, and again each time. */ | { k: 'pins'; pid: number; n: number; vx: number; vz: number }
  | { k: 'boost'; pid: number; by: 'drift' | 'pad' | 'wheels' | 'turbo' | 'trick' | 'start' | 'draft' | 'gold' }
  | { k: 'box'; pid: number; box: number } | { k: 'got'; pid: number; item: number } | { k: 'use'; pid: number; item: number }
  | { k: 'button'; pid: number; n: number }
  | { k: 'wall'; pid: number; x: number; y: number; z: number; f: number }
  | { k: 'bump'; pid: number; other: number; f: number }
  | { k: 'hit'; pid: number; /** Seat that did it, 0 for the track */ by: number; what: 'rocket' | 'seeker' | 'comet' | 'slime' | 'fire' | 'zap' | 'storm' | 'gold' | 'hazard' | 'squash' }
  | { k: 'blast'; x: number; y: number; z: number; r: number; what: 'rocket' | 'comet' | 'fire' }
  | { k: 'bounce'; x: number; y: number; z: number }
  /** Lightning jumps from pid to a seat; to 0: nobody near enough, it stays in the hand. */ | { k: 'zap'; pid: number; to: number } | { k: 'storm'; pid: number }
  | { k: 'lap'; pid: number; lap: number; /** Ticks this lap took */ time: number }
  | { k: 'finish'; pid: number; place: number; time: number };

/** The body of a kart as a round box: radius, half of its length beyond the radius, height. Characters and karts are modelled to fit. */
export const BODY = { r: 0.72, half: 0.35, h: 1.5 } as const;
export const GRAVITY = 34;
