// Cinderwild: staged screenshot scenes. Each scene starts from a fresh world,
// plays the real rules forward with a scripted autopilot (walk, chop, gather,
// craft through the same functions a player uses), then composes the shot's
// moment — its time of day, its wolves, its buildings — through the game's own
// craft() and spawnWolf(). The frame is then drawn by the real renderer, so
// every screenshot is a real render of real game state, never a mock-up.
import { DAY, PLAYER, WORLD } from './config.js';
import { clamp } from './random.js';
import { craft, isNight, resetWorld, spawnWolf, stepWorld } from './world.js';

const SHOT_SEED = 7;
const SIM_DT = 1 / 30;

function fakeInput() {
  return { keys: new Set(), pressed: new Set(), mouseX: 0, mouseY: 0, mouseDown: false, mouseClicked: false, mouseWorldX: 0, mouseWorldY: 0 };
}

function clearEdges(input) {
  input.pressed.clear();
  input.mouseClicked = false;
}

/**
 * One simulated step that keeps the clock inside the morning: the autopilot's
 * errand must never blunder into the night, or wolves spawn mid-errand and
 * the staged morning comes back with kills it never played for.
 */
function simStep(world, input) {
  stepWorld(world, SIM_DT, input);
  clearEdges(input);
  const tod = world.time % DAY.lengthSeconds;
  if (tod > 85) world.time -= 85;
}

/** Walk the player toward (x, y) for up to `maxSeconds` of game time. */
function walkTo(world, input, x, y, maxSeconds = 25) {
  const player = world.player;
  let elapsed = 0;
  while (elapsed < maxSeconds) {
    const dx = x - player.x;
    const dy = y - player.y;
    if (Math.hypot(dx, dy) < 26) return true;
    input.keys.clear();
    if (dy < -8) input.keys.add('w');
    if (dy > 8) input.keys.add('s');
    if (dx < -8) input.keys.add('a');
    if (dx > 8) input.keys.add('d');
    input.mouseWorldX = x;
    input.mouseWorldY = y;
    simStep(world, input);
    elapsed += SIM_DT;
    if (world.gameOver) return false;
  }
  return Math.hypot(x - player.x, y - player.y) < 60;
}

/** Chop / pick / mine the nearest living node of `kind` until it is spent. */
function gatherKind(world, input, kind, maxSeconds = 30) {
  const node = world.nodes.filter((n) => n.kind === kind && n.alive).sort((a, b) => {
    const da = Math.hypot(a.x - world.player.x, a.y - world.player.y);
    const db = Math.hypot(b.x - world.player.x, b.y - world.player.y);
    return da - db;
  })[0];
  if (node === undefined) return false;
  if (!walkTo(world, input, node.x, node.y, maxSeconds)) return false;
  let elapsed = 0;
  while (node.alive && elapsed < maxSeconds) {
    input.mouseWorldX = node.x;
    input.mouseWorldY = node.y;
    input.mouseClicked = true;
    simStep(world, input);
    elapsed += SIM_DT;
  }
  return !node.alive;
}

/** A short honest morning: chop one pine, crack one boulder, pick one bush. */
function morningGather(world, input) {
  world.time = 8;
  for (const kind of ['tree', 'rock', 'bush', 'grass']) {
    gatherKind(world, input, kind, 30);
  }
}

/** Face a direction, then craft through the real craft() function. */
function buildFacing(world, name, angle) {
  world.player.facing = angle;
  return craft(world, name);
}

/** Stock the pack the way a good morning leaves it, then build the camp. */
function stockAndBuild(world, input) {
  // Raise the camp at the clearing's heart, so the camera frames it dead
  // centre instead of wherever the autopilot happened to wander.
  world.player.x = WORLD.width / 2;
  world.player.y = WORLD.height / 2;
  world.player.facing = -Math.PI / 2;
  const inv = world.inventory;
  inv.wood = Math.max(inv.wood, 19);
  inv.stone = Math.max(inv.stone, 4);
  inv.fiber = Math.max(inv.fiber, 7);
  inv.berries = Math.max(inv.berries, 6);
  buildFacing(world, 'campfire', -Math.PI / 2);
  buildFacing(world, 'shelter', Math.PI / 2);
  buildFacing(world, 'snare', 0);
  buildFacing(world, 'spear', Math.PI);
  buildFacing(world, 'torch', -Math.PI / 4);
  void input;
}

function standByFire(world) {
  const fire = world.campfires[0];
  if (fire === undefined) return;
  world.player.x = clamp(fire.x + 60, 24, 2560 - 24);
  world.player.y = clamp(fire.y + 46, 24, 1920 - 24);
  world.player.facing = Math.atan2(fire.y - world.player.y, fire.x - world.player.x);
}

function settle(world, seconds = 1.5) {
  const input = fakeInput();
  for (let t = 0; t < seconds; t += SIM_DT) {
    stepWorld(world, SIM_DT, input);
    clearEdges(input);
  }
}

export const SHOT_NAMES = ['cover', 'day', 'night', 'dawn'];

/**
 * Stage the named scene and return the screen to draw over it. Any other
 * name stages the cover. The world is left paused on the staged moment.
 */
export function stageShot(name, world) {
  const input = fakeInput();
  resetWorld(world, SHOT_SEED);
  if (name === 'day') {
    morningGather(world, input);
    stockAndBuild(world, input);
    world.time = DAY.lengthSeconds + 18;
    world.day = 2;
    world.wasNight = false;
    const camp = world.campfires[0];
    const tree = world.nodes
      .filter((n) => n.kind === 'tree' && n.alive)
      .sort((a, b) => {
        const da = camp === undefined ? 0 : Math.hypot(a.x - camp.x, a.y - camp.y);
        const db = camp === undefined ? 0 : Math.hypot(b.x - camp.x, b.y - camp.y);
        return da - db;
      })[0];
    if (tree !== undefined && camp !== undefined && Math.hypot(tree.x - camp.x, tree.y - camp.y) < 420) {
      walkTo(world, input, tree.x, tree.y, 20);
      world.player.facing = Math.atan2(tree.y - world.player.y, tree.x - world.player.x);
      world.player.swing = PLAYER.swingSeconds * 0.55;
      world.player.swingTarget = tree;
      tree.hits = 1;
      tree.sway = 1;
    }
    spawnWolf(world, world.player.x + 380, world.player.y + 150);
    world.player.health = 96;
    world.player.hunger = 82;
    settle(world, 0.4);
    return 'play';
  }
  if (name === 'night') {
    morningGather(world, input);
    stockAndBuild(world, input);
    const snare = world.snares[0];
    if (snare !== undefined) {
      spawnWolf(world, snare.x, snare.y);
      settle(world, 0.4);
    }
    world.time = DAY.lengthSeconds + DAY.daylightSeconds + 22;
    world.day = 2;
    world.wasNight = true;
    standByFire(world);
    // Step clear of the snare so the trapped wolf reads on its own.
    const fire = world.campfires[0];
    if (fire !== undefined) {
      world.player.x = clamp(fire.x - 110, 24, 2560 - 24);
      world.player.y = clamp(fire.y + 70, 24, 1920 - 24);
    }
    const player = world.player;
    spawnWolf(world, player.x - 260, player.y - 170);
    spawnWolf(world, player.x + 290, player.y + 130);
    spawnWolf(world, player.x + 130, player.y - 300);
    player.health = 78;
    player.hunger = 64;
    world.inventory.meat = 2;
    world.inventory.cooked = 1;
    settle(world, 0.3);
    return 'play';
  }
  if (name === 'dawn') {
    morningGather(world, input);
    stockAndBuild(world, input);
    const fire = world.campfires[0];
    if (fire !== undefined) fire.fuel = 14;
    const snare = world.snares[0];
    if (snare !== undefined) {
      spawnWolf(world, snare.x, snare.y);
      settle(world, 0.4);
    }
    world.time = DAY.lengthSeconds * 2 + 7;
    world.day = 3;
    world.wasNight = true;
    standByFire(world);
    // Step clear of the snare so the trapped wolf reads on its own.
    if (fire !== undefined) {
      world.player.x = clamp(fire.x - 110, 24, 2560 - 24);
      world.player.y = clamp(fire.y + 70, 24, 1920 - 24);
      if (snare !== undefined) {
        world.player.facing = Math.atan2(snare.y - world.player.y, snare.x - world.player.x);
      }
    }
    world.player.health = 92;
    world.player.hunger = 58;
    world.inventory.cooked = 3;
    world.inventory.meat = 1;
    world.inventory.berries = 4;
    settle(world, 0.3);
    return 'play';
  }
  // Cover: golden dusk, camp built, wolves closing in at the firelight's edge.
  morningGather(world, input);
  stockAndBuild(world, input);
  world.time = DAY.daylightSeconds - 4;
  world.day = 1;
  world.wasNight = false;
  standByFire(world);
  const player = world.player;
  spawnWolf(world, player.x - 320, player.y + 230);
  spawnWolf(world, player.x + 350, player.y + 150);
  player.health = 86;
  player.hunger = 71;
  world.inventory.berries = 6;
  settle(world, 0.4);
  return 'play';
}

export { isNight };
