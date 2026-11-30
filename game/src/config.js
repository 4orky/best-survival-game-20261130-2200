// Cinderwild: tuning constants. One place holds every number the world, the
// render and the screenshots agree on, so a balance change is a one-line edit.
export const CANVAS = { width: 1280, height: 720 };

export const WORLD = { width: 2560, height: 1920, tile: 64 };

export const PLAYER = {
  radius: 16,
  speed: 205,
  reach: 92,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrainPerSecond: 0.55,
  starveDamagePerSecond: 2.2,
  swingSeconds: 0.34,
  healPerSecondAtShelter: 1.6,
};

// A full day is 150 s: 95 s of daylight, 55 s of night. Night is when the
// wolves come, so the clock is the game's real pressure.
export const DAY = {
  lengthSeconds: 150,
  daylightSeconds: 95,
  dawnSeconds: 10,
  duskSeconds: 12,
};

export const WOLF = {
  radius: 15,
  speed: 148,
  nightSpeed: 168,
  damage: 9,
  biteCooldownSeconds: 0.9,
  maxHealth: 30,
  fearOfFireRadius: 150,
  spawnDistance: 560,
};

export const GATHER = {
  treeWood: 3,
  treeHits: 3,
  rockStone: 3,
  rockHits: 3,
  bushBerries: 4,
  bushHits: 2,
  fiberHits: 1,
  respawnSeconds: 45,
};

export const FOOD = {
  berryHunger: 16,
  cookedMeatHunger: 42,
  rawMeatHunger: 12,
  rawMeatHealth: -4,
};

export const RECIPES = {
  campfire: { wood: 5, stone: 3, label: 'Campfire', key: '1' },
  torch: { wood: 2, fiber: 1, label: 'Torch', key: '2' },
  spear: { wood: 3, stone: 1, label: 'Wooden spear', key: '3' },
  snare: { wood: 1, fiber: 2, label: 'Snare trap', key: '4' },
  shelter: { wood: 8, fiber: 4, label: 'Shelter', key: '5' },
};

export const CRAFT_KEYS = ['1', '2', '3', '4', '5'];

export const SCORE = {
  woodPerPoint: 1,
  wolfPerPoint: 25,
  dayPerPoint: 100,
};
