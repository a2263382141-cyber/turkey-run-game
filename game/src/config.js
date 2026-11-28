// Tom's Great Escape — tuning and stage definitions.
// One job: every number the game balances on, in one place.
export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;
export const GROUND_Y = 452;

export const TURKEY_X = 190;
export const TURKEY_WIDTH = 64;
export const TURKEY_HEIGHT = 58;
export const TURKEY_SLIDE_HEIGHT = 30;

export const GRAVITY = 2400;
export const JUMP_VELOCITY = -900;
export const DOUBLE_JUMP_VELOCITY = -780;
export const SLIDE_SECONDS = 0.7;

export const ESCAPE_DISTANCE_M = 1000;
export const PIXELS_PER_METER = 12;

export const START_LIVES = 3;
export const START_FARMER_GAP_M = 26;
export const FARMER_CATCH_GAP_M = 0;
export const FARMER_WARN_GAP_M = 8;
export const FARMER_EQUILIBRIUM_M = 18;
export const STUMBLE_GAP_LOSS_M = 8;
export const CORN_GAP_GAIN_M = 1.2;
export const TOSS_GAP_GAIN_M = 6;
export const TOSS_PAUSE_SECONDS = 2.2;

export const SCORE_PER_METER = 1;
export const SCORE_CORN = 10;
export const SCORE_GOLDEN_CORN = 50;
export const SCORE_STAGE_BONUS = 250;

export const INVINCIBLE_SECONDS = 1.4;

// Stages: the run grows harder from the farmyard to the kitchen.
export const STAGES = [
  {
    id: 'farmyard',
    name: 'THE FARMYARD',
    fromM: 0,
    toM: 300,
    skyTop: '#f7b733',
    skyBottom: '#fc4a1a',
    ground: '#8a5a2b',
    grass: '#7da13c',
    speed: 265,
    spawnGapMin: 300,
    spawnGapMax: 520,
    obstacles: ['fence', 'haybale', 'pumpkin', 'puddle', 'line'],
    banner: 'Run, Tom, run! The farmer is coming!',
  },
  {
    id: 'barn',
    name: 'THE BARN',
    fromM: 300,
    toM: 650,
    skyTop: '#5d2a6b',
    skyBottom: '#c94b4b',
    ground: '#6b4423',
    grass: '#5d7a2e',
    speed: 295,
    spawnGapMin: 270,
    spawnGapMax: 470,
    obstacles: ['crate', 'pitchfork', 'haybale', 'pumpkin', 'line'],
    banner: 'Through the barn — mind the pitchforks!',
  },
  {
    id: 'kitchen',
    name: 'THE KITCHEN',
    fromM: 650,
    toM: 1000,
    skyTop: '#3d2b1f',
    skyBottom: '#8a4b2d',
    ground: '#4a3226',
    grass: '#6b4a2f',
    speed: 330,
    spawnGapMin: 240,
    spawnGapMax: 430,
    obstacles: ['oven', 'cleaver', 'rollingpin', 'hotpan', 'shelf'],
    banner: 'The kitchen! Double-jump the oven, dodge the cleaver!',
  },
];

// Obstacle shapes: width/height in px. A hanging obstacle (hangBottom) dangles
// from above: its solid part stops hangBottom px above the ground, so a
// standing turkey runs into it and a sliding turkey passes underneath.
export const OBSTACLES = {
  fence: { w: 34, h: 62, jump: true, slide: false, damage: 1 },
  haybale: { w: 74, h: 46, jump: true, slide: false, damage: 1 },
  pumpkin: { w: 52, h: 40, jump: true, slide: false, damage: 1 },
  puddle: { w: 96, h: 14, jump: true, slide: false, damage: 1 },
  crate: { w: 58, h: 58, jump: true, slide: false, damage: 1 },
  pitchfork: { w: 26, h: 78, jump: true, slide: false, damage: 1 },
  oven: { w: 110, h: 118, jump: true, slide: false, damage: 1 },
  rollingpin: { w: 84, h: 26, jump: true, slide: false, damage: 1 },
  hotpan: { w: 92, h: 16, jump: true, slide: false, damage: 1 },
  cleaver: { w: 30, h: 96, jump: true, slide: false, damage: 1 },
  line: { w: 120, h: 110, jump: false, slide: true, hangBottom: 34, damage: 1 },
  shelf: { w: 120, h: 110, jump: false, slide: true, hangBottom: 34, damage: 1 },
};
