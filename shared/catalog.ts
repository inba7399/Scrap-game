/** Every part a player can draft and place. Shapes are for orientation [0, false]:
 *  the part faces right (+x) and stands upright (+y). Origin is the middle of the footprint. */
export type PartId =
  | 'plank' | 'ibeam' | 'conveyor' | 'spring' | 'sticky' | 'ladder'
  | 'spikes' | 'wire' | 'saw' | 'pendulum' | 'glove' | 'crossbow'
  | 'flame' | 'fan' | 'tnt' | 'laser' | 'dish' | 'gate'
  | 'coin' | 'mystery' | 'hole' | 'crane' | 'terminal'
  | 'cube' | 'stairs' | 'grate' | 'hatch' | 'grease'
  | 'press' | 'flail' | 'snap' | 'tesla' | 'bumper'
  | 'bomb' | 'bigbomb';

export type Group = 'platform' | 'hazard' | 'machine' | 'special' | 'bomb';
/** [quarter turns counter-clockwise, mirrored left-right (applied before turning)] */
export type Orient = readonly [number, boolean];
export interface Box { x: number; y: number; w: number; h: number }

export interface PartDef {
  id: PartId; name: string; group: Group; w: number; h: number;
  orients: readonly Orient[]; solids: readonly Box[];
  /** How often it turns up in a draft. */ weight: number;
  /** How many the player places in one turn. */ count?: number;
  help: string;
}

const ONE: readonly Orient[] = [[0, false]];
const TWO: readonly Orient[] = [[0, false], [1, false]];
const FLIP: readonly Orient[] = [[0, false], [0, true]];
const TURN: readonly Orient[] = [[0, false], [1, false], [2, false], [3, false]];
/** Right, up, left (mirrored, so it never hangs upside down), down. */
const AIM: readonly Orient[] = [[0, false], [1, false], [0, true], [3, false]];
const full = (w: number, h: number): Box[] => [{ x: 0, y: 0, w, h }];

const defs: PartDef[] = [
  { id: 'plank', name: 'Scrap Plank', group: 'platform', w: 3, h: 1, orients: TWO, solids: full(3, 1), weight: 12, help: 'A plain place to stand.' },
  { id: 'ibeam', name: 'I-Beam', group: 'platform', w: 4, h: 1, orients: TWO, solids: full(4, 1), weight: 10, help: 'Long and strong. TNT cannot break it.' },
  { id: 'conveyor', name: 'Conveyor Belt', group: 'platform', w: 3, h: 1, orients: [[0, false], [0, true], [1, false], [1, true]], solids: full(3, 1), weight: 8, help: 'Carries anyone who stands on it.' },
  { id: 'spring', name: 'Tire Spring', group: 'platform', w: 1, h: 1, orients: TURN, solids: [{ x: 0, y: -0.15, w: 1, h: 0.7 }], weight: 8, help: 'Throws you the way it points.' },
  { id: 'sticky', name: 'Sticky Pad', group: 'platform', w: 2, h: 1, orients: TWO, solids: full(2, 1), weight: 6, help: 'Slow to walk on, easy to hang from.' },
  { id: 'ladder', name: 'Scrap Ladder', group: 'platform', w: 1, h: 3, orients: ONE, solids: [], weight: 7, help: 'Hold up or down to climb.' },

  { id: 'cube', name: 'Crushed Car', group: 'platform', w: 2, h: 2, orients: ONE, solids: full(2, 2), weight: 7, help: 'A big block. Good to stand on, good to hide behind.' },
  { id: 'stairs', name: 'Scrap Steps', group: 'platform', w: 2, h: 2, orients: TURN, solids: [{ x: 0, y: -0.5, w: 2, h: 1 }, { x: 0.5, y: 0.5, w: 1, h: 1 }], weight: 7, help: 'Two steps up. Turn it to make a corner.' },
  { id: 'grate', name: 'Weak Grate', group: 'platform', w: 3, h: 1, orients: ONE, solids: full(3, 1), weight: 7, help: 'Falls soon after someone steps on it. Keep moving.' },
  { id: 'hatch', name: 'Trapdoor', group: 'platform', w: 3, h: 1, orients: ONE, solids: [{ x: -1.4, y: 0.25, w: 0.2, h: 0.5 }, { x: 1.4, y: 0.25, w: 0.2, h: 0.5 }], weight: 6, help: 'Opens again and again. Watch the lamp.' },
  { id: 'grease', name: 'Greased Plate', group: 'platform', w: 3, h: 1, orients: ONE, solids: full(3, 1), weight: 6, help: 'No grip. You slide where you were going.' },

  { id: 'spikes', name: 'Rusty Spikes', group: 'hazard', w: 2, h: 1, orients: TURN, solids: [{ x: 0, y: -0.32, w: 2, h: 0.36 }], weight: 9, help: 'Do not touch the points.' },
  { id: 'wire', name: 'Barbed Wire', group: 'hazard', w: 2, h: 1, orients: TWO, solids: [], weight: 6, help: 'Holds you back. Stay too long and it gets you.' },
  { id: 'saw', name: 'Circular Saw', group: 'hazard', w: 2, h: 1, orients: TURN, solids: [{ x: 0, y: -0.32, w: 2, h: 0.36 }], weight: 8, help: 'Always spinning.' },
  { id: 'pendulum', name: 'Wrecking Ball', group: 'hazard', w: 1, h: 1, orients: FLIP, solids: full(1, 1), weight: 8, help: 'Swings below its hook. Time your run.' },
  { id: 'glove', name: 'Spring Glove', group: 'hazard', w: 1, h: 1, orients: AIM, solids: full(1, 1), weight: 8, help: 'Punches whoever walks in front of it.' },
  { id: 'crossbow', name: 'Crossbow Turret', group: 'hazard', w: 1, h: 1, orients: AIM, solids: full(1, 1), weight: 8, help: 'Fires again and again in one direction.' },

  { id: 'press', name: 'Scrap Press', group: 'hazard', w: 2, h: 1, orients: TURN, solids: full(2, 1), weight: 7, help: 'Slams out, then pulls back slowly. Go right after the slam.' },
  { id: 'flail', name: 'Chain Flail', group: 'hazard', w: 1, h: 1, orients: FLIP, solids: full(1, 1), weight: 7, help: 'A spiked ball that goes round and round.' },
  { id: 'snap', name: 'Jaw Trap', group: 'hazard', w: 1, h: 1, orients: TURN, solids: [], weight: 7, help: 'Snaps shut when stepped on. Sprint and you are gone in time.' },

  { id: 'flame', name: 'Flame Pipe', group: 'machine', w: 1, h: 1, orients: AIM, solids: full(1, 1), weight: 7, help: 'Fire on, fire off.' },
  { id: 'fan', name: 'Scrap Fan', group: 'machine', w: 1, h: 2, orients: AIM, solids: full(1, 2), weight: 6, help: 'Blows everyone away from it. Point it up to float.' },
  { id: 'tnt', name: 'TNT Barrel', group: 'machine', w: 1, h: 1, orients: ONE, solids: full(1, 1), weight: 6, help: 'Touch it and run. Breaks parts nearby for good.' },
  { id: 'laser', name: 'Laser Tripwire', group: 'machine', w: 4, h: 1, orients: TWO, solids: [{ x: -1.6, y: 0, w: 0.8, h: 1 }, { x: 1.6, y: 0, w: 0.8, h: 1 }], weight: 6, help: 'Cross while the beam is off.' },
  { id: 'dish', name: 'Teleporter Dish', group: 'machine', w: 1, h: 1, orients: ONE, solids: [], weight: 5, count: 2, help: 'You place two. In one, out of the other.' },
  { id: 'gate', name: 'Signal Gate', group: 'machine', w: 4, h: 1, orients: FLIP, solids: [{ x: -1.5, y: 0, w: 1, h: 1 }], weight: 6, help: 'Red: the arm is down and holds you. Green: it is gone.' },

  { id: 'tesla', name: 'Tesla Coil', group: 'machine', w: 1, h: 1, orients: ONE, solids: full(1, 1), weight: 6, help: 'Shocks everything around it. It hums first.' },
  { id: 'bumper', name: 'Pinball Bumper', group: 'machine', w: 1, h: 1, orients: ONE, solids: [], weight: 7, help: 'Bounces you off, whichever way you hit it.' },

  { id: 'coin', name: 'Gear Coin', group: 'special', w: 1, h: 1, orients: ONE, solids: [], weight: 5, help: 'Carry it to the goal for 2 more bolts.' },
  { id: 'mystery', name: 'Mystery Crate', group: 'special', w: 1, h: 1, orients: ONE, solids: full(1, 1), weight: 5, help: 'Turns into another part when the race starts.' },
  { id: 'hole', name: 'Gravity Hole', group: 'special', w: 1, h: 1, orients: ONE, solids: [], weight: 4, help: 'Pulls everyone in. The middle is the end.' },
  { id: 'crane', name: 'Magnet Crane', group: 'special', w: 6, h: 1, orients: ONE, solids: full(6, 1), weight: 5, help: 'Grabs you and carries you along. Jump to let go.' },
  { id: 'terminal', name: 'Checkpoint Terminal', group: 'special', w: 1, h: 1, orients: ONE, solids: [], weight: 4, help: 'Touch it. Your next crash sends you back here, once.' },

  { id: 'bomb', name: 'Small Bomb', group: 'bomb', w: 1, h: 1, orients: ONE, solids: [], weight: 6, help: 'Put it on a part to blow that part up.' },
  { id: 'bigbomb', name: 'Big Bomb', group: 'bomb', w: 3, h: 3, orients: ONE, solids: [], weight: 4, help: 'Blows up every part it touches, 3 by 3 cells.' },
];

export const PARTS = Object.fromEntries(defs.map((d) => [d.id, d])) as Record<PartId, PartDef>;
export const PART_IDS = defs.map((d) => d.id);

/** Timing and reach of the moving parts, in ticks and cells. The renderer reads these too. */
export const FX = {
  conveyorSpeed: 5, springSpeed: 24, springSide: 19,
  wireSlow: 0.32, wireTime: 64,
  sawX: 0.28, sawY: 0.28, sawR: 0.78,
  ballLen: 3.3, ballR: 0.62, ballSwing: 1.2, ballPeriod: 156,
  gloveReach: 3, gloveOut: 5, gloveFull: 11, gloveHold: 22, gloveBack: 52, gloveCool: 74, gloveForce: 21,
  bowPeriod: 132, bowSpeed: 15, bowMax: 40,
  flameLen: 3, flameOn: 78, flamePeriod: 168, flameWarn: 20,
  fanLen: 7, fanSpeed: 7, fanLift: 10,
  tntFuse: 50, tntR: 2.4,
  laserOn: 82, laserPeriod: 156, laserWarn: 18,
  dishCool: 45,
  gateDown: 160, gatePeriod: 280, gateWarn: 34, gateSwing: 14,
  coinBolts: 2,
  holeR: 4.6, holeCore: 0.48, holePull: 64,
  craneTravel: 2.2, cranePeriod: 320, craneDrop: 1.5, craneReach: 2.3, craneCool: 32,
  respawn: 45,
  grateWait: 38, grip: 0.1,
  hatchShut: 150, hatchPeriod: 240, hatchWarn: 34, hatchSwing: 9,
  pressLen: 3.5, pressPeriod: 168, pressWarn: 26, pressDown: 7, pressHold: 18, pressUp: 52, pressTall: 0.5, pressWide: 1.7,
  teslaR: 2.1, teslaOn: 40, teslaPeriod: 180, teslaWarn: 36,
  flailLen: 2.5, flailR: 0.4, flailPeriod: 138,
  snapWait: 11, snapBite: 8, snapShut: 62, snapCool: 96,
  bumperR: 0.52, bumperForce: 16,
} as const;

/** Parts that TNT cannot break. */
export const TOUGH: ReadonlySet<PartId> = new Set<PartId>(['ibeam']);
/** Parts that are used up while building: they clear the way and leave nothing behind. */
export const isBomb = (id: PartId) => PARTS[id].group === 'bomb';
