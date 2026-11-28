// Gobble Dash — tuning and stage definitions.
// One job: every number the game balances on lives here, so tuning never
// means hunting through the draw code.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const TURKEY_X = 300;
export const PX_PER_M = 50; // world pixels per metre of escape distance

export const GRAVITY = 2600; // px / s^2
export const JUMP_VELOCITY = -980; // px / s
export const DOUBLE_JUMP_VELOCITY = -860;
export const RUN_SPEED_START = 360; // px / s
export const RUN_SPEED_MAX = 640;

// The whole escape is 2400 m: farmyard, barn, kitchen, then the woods.
export const ESCAPE_DISTANCE_M = 2400;

export const STAGES = [
  {
    id: 'farmyard',
    name: 'FARMYARD',
    fromM: 0,
    toM: 800,
    skyTop: '#f7b267',
    skyBottom: '#f4845f',
    ground: '#8a5a2b',
    grass: '#7fae4c',
    speed: 360,
    gapMin: 420, // px between hazards, at the low end
    gapMax: 620,
    kinds: ['fence', 'bale', 'pumpkin', 'corn', 'hay'],
  },
  {
    id: 'barn',
    name: 'THE BARN',
    fromM: 800,
    toM: 1600,
    skyTop: '#7c4a2d',
    skyBottom: '#c97b4a',
    ground: '#6b4423',
    grass: '#a9803e',
    speed: 460,
    gapMin: 380,
    gapMax: 560,
    kinds: ['bale', 'crate', 'knife', 'corn', 'hay', 'pumpkin'],
  },
  {
    id: 'kitchen',
    name: 'THE KITCHEN',
    fromM: 1600,
    toM: 2400,
    skyTop: '#5b3a4e',
    skyBottom: '#b65c4e',
    ground: '#4a2c33',
    grass: '#c9a227',
    speed: 560,
    gapMin: 340,
    gapMax: 500,
    kinds: ['oven', 'knife', 'crate', 'corn', 'hay', 'pan'],
  },
];

export const FARMER = {
  startGap: 300, // px behind the turkey when the run begins
  catchGap: 0, // gap at or below this means caught
  maxGap: 430, // farmer this far back gives up the chase and searches
  stumbleLoss: 52, // gap lost when the turkey trips
  cornGain: 12, // gap regained per corn cob eaten
  hideGain: 60, // gap regained when a hide works
  lungeWarnMs: 650, // telegraph before the farmer lunges
  lungeGain: 80, // gap the lunge closes if the turkey does not jump
};

export const PLAYER = {
  lives: 3,
  width: 74,
  height: 62,
  hideSeconds: 1.6, // how long a haystack hide lasts
  stumbleSeconds: 0.9, // slow, flashing time after a hit
  mercySeconds: 1.4, // invulnerable time after a hit
};

// Deterministic random numbers, so a screenshot scene can be re-staged.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
