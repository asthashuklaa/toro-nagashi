export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

// River playable corridor (top/bottom banks frame the scene)
export const RIVER_TOP = 96;
export const RIVER_BOTTOM = 628;
export const RIVER_CENTER_Y = (RIVER_TOP + RIVER_BOTTOM) / 2;

export const PALETTE = {
  deepNight: 0x05101b,
  riverDeep: 0x081a2c,
  riverMid: 0x0e2a3f,
  riverLight: 0x164156,
  moonlight: 0xdfefff,
  mistDark: 0x0a1c2d,
  mistEdge: 0x2c5c6e,
  bankDark: 0x07131e,
  bankMid: 0x112534,
  vermilion: 0xc9382b,
  vermilionBright: 0xe64d3d,
  gold: 0xeeb95a,
  goldBright: 0xffe49e,
  washi: 0xf9efd8,
  woodDark: 0x3b1c12,
  incenseCore: 0xfff5d4,
  incenseGlow: 0x6ce8ca,
  incenseGold: 0xffc663,
  whirlpool: 0x3d8ca3,
  rockDark: 0x1d2b35,
  rockHighlight: 0x3e5666,
};

export const CRESTS = {
  sakura: {
    id: 'sakura',
    label: 'Sakura',
    kanji: '桜',
    color: 0xff80a1,
    glow: 0xffb3c6,
    paper: 0xfff0f2,
    css: '#ff8da8',
    freq: 523.25, // C5
  },
  jade: {
    id: 'jade',
    label: 'Wave',
    kanji: '波',
    color: 0x5be3be,
    glow: 0x9af2db,
    paper: 0xebfff8,
    css: '#6ce8ca',
    freq: 587.33, // D5
  },
  amber: {
    id: 'amber',
    label: 'Flame',
    kanji: '灯',
    color: 0xffb443,
    glow: 0xffd78c,
    paper: 0xfff6e0,
    css: '#ffc663',
    freq: 659.25, // E5
  },
};

export const CREST_LIST = ['sakura', 'jade', 'amber'];

export const PHYSICS = {
  baseFlowX: 46,
  maxLanternSpeed: 215,
  dragPerSec: 1.55,
  lanternRadius: 21,
  incenseInfluenceRadius: 96,
  incenseForce: 340,
  incenseLifeSec: 4.1,
  incenseMaxPoints: 48,
  incenseMinSegment: 14,
  incenseCostPerPx: 0.058,
  incenseRegenPerSec: 19,
  maxIncense: 100,
  rippleRadius: 115,
  rippleForce: 155,
  rippleCost: 7,
  pairDistance: 92,
  pairBonusCooldown: 4.0,
  mistStart: 12,
  mistMax: 100,
  mistBaseRate: 1.45,
};

// Japanese Yo pentatonic scale frequencies (D, E, G, A, B across octaves)
export const YO_SCALE = [
  293.66, 329.63, 392.0, 440.0, 493.88,
  587.33, 659.25, 783.99, 880.0, 987.77,
];
