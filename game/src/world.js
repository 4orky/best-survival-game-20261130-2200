// Cinderwild: the world and its rules. Generation, gathering, crafting,
// building, wolves, hunger and the day-night clock all live here; rendering
// only draws the state this file owns, so a screenshot stages a real game.
import { DAY, FOOD, GATHER, PLAYER, RECIPES, SCORE, WOLF, WORLD } from './config.js';
import { clamp, distance, mulberry32, pick, range, rangeInt } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_GRASS = 'grass';

const NODE_RADIUS = { tree: 20, rock: 22, bush: 18, grass: 12 };
const NODE_HITS = { tree: GATHER.treeHits, rock: GATHER.rockHits, bush: GATHER.bushHits, grass: GATHER.fiberHits };
const NODE_YIELD = {
  tree: { wood: GATHER.treeWood },
  rock: { stone: GATHER.rockStone },
  bush: { berries: GATHER.bushBerries },
  grass: { fiber: 2 },
};
const NODE_LABEL = { tree: 'Pine', rock: 'Boulder', bush: 'Berry bush', grass: 'Tall grass' };

export function createWorld(seed = 20261130) {
  const world = {
    seed,
    rand: mulberry32(seed),
    time: 34,
    day: 1,
    wasNight: false,
    player: null,
    inventory: null,
    nodes: [],
    campfires: [],
    shelters: [],
    snares: [],
    wolves: [],
    particles: [],
    floaters: [],
    messages: [],
    stats: null,
    gameOver: false,
    overReason: '',
    cookTimer: 0,
    spawnTimer: 4,
    shake: 0,
  };
  resetWorld(world, seed);
  return world;
}

export function resetWorld(world, seed = world.seed) {
  world.seed = seed;
  world.rand = mulberry32(seed);
  world.time = 34;
  world.day = 1;
  world.wasNight = false;
  world.player = {
    x: WORLD.width / 2,
    y: WORLD.height / 2,
    facing: -Math.PI / 2,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    swing: 0,
    swingTarget: null,
    moving: false,
    hasSpear: false,
    hasTorch: false,
  };
  world.inventory = { wood: 0, stone: 0, berries: 2, fiber: 0, meat: 0, cooked: 0 };
  world.campfires = [];
  world.shelters = [];
  world.snares = [];
  world.wolves = [];
  world.particles = [];
  world.floaters = [];
  world.messages = [];
  world.stats = { gathered: 0, built: 0, wolvesSlain: 0, score: 0 };
  world.gameOver = false;
  world.overReason = '';
  world.cookTimer = 0;
  world.spawnTimer = 4;
  world.shake = 0;
  world.nodes = generateNodes(world);
  world.pond = { x: WORLD.width * 0.24, y: WORLD.height * 0.3, rx: 260, ry: 150 };
  world.clearing = { x: WORLD.width / 2, y: WORLD.height / 2, radius: 170 };
  pushMessage(world, 'Day 1 — gather wood and stone before dark', 6);
  pushMessage(world, 'Chop pines, pick berries, then craft a campfire (key 1)', 6);
}

function farFromSpawn(rand, x, y) {
  return distance(x, y, WORLD.width / 2, WORLD.height / 2) > 190;
}

function generateNodes(world) {
  const rand = world.rand;
  const nodes = [];
  const kinds = [
    [KIND_TREE, 78],
    [KIND_ROCK, 30],
    [KIND_BUSH, 26],
    [KIND_GRASS, 64],
  ];
  for (const [kind, count] of kinds) {
    for (let i = 0; i < count; i += 1) {
      const x = range(rand, 60, WORLD.width - 60);
      const y = range(rand, 60, WORLD.height - 60);
      if (!farFromSpawn(rand, x, y)) continue;
      if (inPond(world, x, y)) continue;
      if (nodes.some((n) => distance(n.x, n.y, x, y) < 46)) continue;
      nodes.push({
        kind,
        x,
        y,
        hits: NODE_HITS[kind],
        maxHits: NODE_HITS[kind],
        alive: true,
        respawn: 0,
        sway: rand() * Math.PI * 2,
        size: range(rand, 0.85, 1.2),
      });
    }
  }
  return nodes;
}

function inPond(world, x, y) {
  const pond = world.pond ?? { x: WORLD.width * 0.24, y: WORLD.height * 0.3, rx: 260, ry: 150 };
  const dx = (x - pond.x) / pond.rx;
  const dy = (y - pond.y) / pond.ry;
  return dx * dx + dy * dy < 1.15;
}

export function isNight(world) {
  return (world.time % DAY.lengthSeconds) >= DAY.daylightSeconds;
}

export function timeOfDay(world) {
  return (world.time % DAY.lengthSeconds) / DAY.lengthSeconds;
}

export function daylightFactor(world) {
  const t = world.time % DAY.lengthSeconds;
  if (t < DAY.dawnSeconds) return t / DAY.dawnSeconds;
  if (t < DAY.daylightSeconds - DAY.duskSeconds) return 1;
  if (t < DAY.daylightSeconds) return 1 - (t - (DAY.daylightSeconds - DAY.duskSeconds)) / DAY.duskSeconds;
  return 0;
}

export function pushMessage(world, text, seconds = 4) {
  world.messages.push({ text, ttl: seconds });
  if (world.messages.length > 3) world.messages.shift();
}

export function addFloater(world, x, y, text, color = '#ffffff') {
  world.floaters.push({ x, y, text, color, ttl: 1.4 });
}

export function burst(world, x, y, color, count = 10, speed = 90) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rand() * Math.PI * 2;
    const v = range(world.rand, speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 30,
      ttl: range(world.rand, 0.4, 0.9),
      maxTtl: 0.9,
      color,
      size: range(world.rand, 2, 5),
    });
  }
}

export function spawnWolf(world, x, y) {
  world.wolves.push({
    x, y,
    health: WOLF.maxHealth,
    biteCooldown: 0,
    state: 'hunt',
    trapTimer: 0,
    growled: false,
    angle: 0,
  });
}

function nearestNode(world, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const node of world.nodes) {
    if (!node.alive) continue;
    const d = distance(x, y, node.x, node.y) - NODE_RADIUS[node.kind];
    if (d < bestDistance) {
      bestDistance = d;
      best = node;
    }
  }
  return best;
}

function nearestWolf(world, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const wolf of world.wolves) {
    const d = distance(x, y, wolf.x, wolf.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = wolf;
    }
  }
  return best;
}

function nearestCampfire(world, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const fire of world.campfires) {
    if (!fire.lit) continue;
    const d = distance(x, y, fire.x, fire.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = fire;
    }
  }
  return best;
}

function nearShelter(world, x, y) {
  return world.shelters.some((s) => distance(x, y, s.x, s.y) < 130);
}

function canAfford(world, recipe) {
  return Object.entries(recipe).every(([key, cost]) => key === 'label' || key === 'key' || (world.inventory[key] ?? 0) >= cost);
}

function payRecipe(world, recipe) {
  for (const [key, cost] of Object.entries(recipe)) {
    if (key === 'label' || key === 'key') continue;
    world.inventory[key] -= cost;
  }
}

/** Craft and place a building or tool right in front of the player. */
export function craft(world, name) {
  const recipe = RECIPES[name];
  if (recipe === undefined) return false;
  if (!canAfford(world, recipe)) {
    pushMessage(world, `Need more for ${recipe.label}`, 2.5);
    return false;
  }
  const player = world.player;
  const px = player.x + Math.cos(player.facing) * 70;
  const py = player.y + Math.sin(player.facing) * 70;
  payRecipe(world, recipe);
  if (name === 'torch') {
    player.hasTorch = true;
    pushMessage(world, 'Torch lit — the dark keeps its distance', 3);
  } else if (name === 'spear') {
    player.hasSpear = true;
    pushMessage(world, 'Wooden spear ready — click a wolf to strike', 3);
  } else if (name === 'campfire') {
    world.campfires.push({ x: px, y: py, lit: true, fuel: 100 });
    world.stats.built += 1;
    pushMessage(world, 'Campfire built — its light holds the wolves back', 4);
  } else if (name === 'shelter') {
    world.shelters.push({ x: px, y: py });
    world.stats.built += 1;
    pushMessage(world, 'Shelter raised — rest near it to recover health', 4);
  } else if (name === 'snare') {
    world.snares.push({ x: px, y: py, armed: true, caught: false, timer: 0 });
    world.stats.built += 1;
    pushMessage(world, 'Snare set — something may blunder into it tonight', 4);
  }
  burst(world, px, py, '#ffd27d', 14, 110);
  return true;
}

export function eatBerry(world) {
  if (world.inventory.berries <= 0) {
    pushMessage(world, 'No berries — pick a berry bush', 2.5);
    return false;
  }
  world.inventory.berries -= 1;
  world.player.hunger = clamp(world.player.hunger + FOOD.berryHunger, 0, PLAYER.maxHunger);
  addFloater(world, world.player.x, world.player.y - 30, `+${FOOD.berryHunger} hunger`, '#ff9db1');
  return true;
}

export function eatCooked(world) {
  if (world.inventory.cooked <= 0) {
    pushMessage(world, 'No cooked meat — cook raw meat at a campfire', 2.5);
    return false;
  }
  world.inventory.cooked -= 1;
  world.player.hunger = clamp(world.player.hunger + FOOD.cookedMeatHunger, 0, PLAYER.maxHunger);
  addFloater(world, world.player.x, world.player.y - 30, `+${FOOD.cookedMeatHunger} hunger`, '#ffb347');
  return true;
}

function strike(world) {
  const player = world.player;
  if (player.swing > 0) return;
  const wolf = nearestWolf(world, player.x, player.y, PLAYER.reach + WOLF.radius);
  if (wolf !== null) {
    player.swing = PLAYER.swingSeconds;
    player.swingTarget = wolf;
    const damage = player.hasSpear ? 15 : 7;
    wolf.health -= damage;
    wolf.x += Math.cos(player.facing) * 14;
    wolf.y += Math.sin(player.facing) * 14;
    burst(world, wolf.x, wolf.y, '#ff6b5e', 10, 120);
    addFloater(world, wolf.x, wolf.y - 24, `-${damage}`, '#ff6b5e');
    if (wolf.health <= 0) {
      world.wolves = world.wolves.filter((w) => w !== wolf);
      world.inventory.meat += 2;
      world.stats.wolvesSlain += 1;
      world.stats.score += SCORE.wolfPerPoint;
      pushMessage(world, 'Wolf driven off — +2 raw meat', 3);
      burst(world, wolf.x, wolf.y, '#c9c9c9', 18, 130);
    }
    return;
  }
  const node = nearestNode(world, player.x, player.y, PLAYER.reach);
  if (node !== null) {
    player.swing = PLAYER.swingSeconds;
    player.swingTarget = node;
    node.hits -= 1;
    node.sway = 1;
    burst(world, node.x, node.y - 10, node.kind === KIND_TREE ? '#7ec850' : node.kind === KIND_ROCK ? '#b8b8b8' : '#ff5d73', 8, 80);
    if (node.hits <= 0) {
      node.alive = false;
      node.respawn = GATHER.respawnSeconds;
      const yield_ = NODE_YIELD[node.kind];
      for (const [key, amount] of Object.entries(yield_)) {
        world.inventory[key] += amount;
        world.stats.gathered += amount;
        world.stats.score += amount * SCORE.woodPerPoint;
        addFloater(world, node.x, node.y - 26, `+${amount} ${key}`, '#ffe9a8');
      }
    }
  }
}

function stepWolves(world, dt) {
  const player = world.player;
  const night = isNight(world);
  const wanted = night ? Math.min(1 + world.day, 4) : 0;
  if (night) {
    world.spawnTimer -= dt;
    if (world.wolves.length < wanted && world.spawnTimer <= 0) {
      world.spawnTimer = 6;
      const angle = world.rand() * Math.PI * 2;
      spawnWolf(
        world,
        clamp(player.x + Math.cos(angle) * WOLF.spawnDistance, 40, WORLD.width - 40),
        clamp(player.y + Math.sin(angle) * WOLF.spawnDistance, 40, WORLD.height - 40),
      );
      pushMessage(world, 'A wolf is closing in — stay near the fire!', 3);
    }
  } else if (world.wolves.length > 0 && world.time % DAY.lengthSeconds < 4) {
    world.wolves = [];
  }
  for (const wolf of [...world.wolves]) {
    wolf.biteCooldown -= dt;
    if (wolf.state === 'trapped') {
      wolf.trapTimer -= dt;
      if (wolf.trapTimer <= 0) {
        world.wolves = world.wolves.filter((w) => w !== wolf);
        world.inventory.meat += 2;
        world.stats.wolvesSlain += 1;
        world.stats.score += SCORE.wolfPerPoint;
        pushMessage(world, 'The snare caught a wolf — +2 raw meat', 3);
        burst(world, wolf.x, wolf.y, '#c9c9c9', 16, 120);
      }
      continue;
    }
    const fire = nearestCampfire(world, wolf.x, wolf.y, WOLF.fearOfFireRadius);
    const dPlayer = distance(wolf.x, wolf.y, player.x, player.y);
    const speed = night ? WOLF.nightSpeed : WOLF.speed;
    let tx = player.x;
    let ty = player.y;
    if (fire !== null) {
      // Circle the firelight's edge instead of charging through it: the fire
      // is what keeps a camper alive, so a wolf inside its fear radius
      // orbits and never closes on anyone sheltering beside it.
      const angle = Math.atan2(wolf.y - fire.y, wolf.x - fire.x) + dt * 0.5;
      tx = fire.x + Math.cos(angle) * (WOLF.fearOfFireRadius + 26);
      ty = fire.y + Math.sin(angle) * (WOLF.fearOfFireRadius + 26);
    }
    const d = distance(wolf.x, wolf.y, tx, ty);
    if (d > 1) {
      wolf.x += ((tx - wolf.x) / d) * speed * dt;
      wolf.y += ((ty - wolf.y) / d) * speed * dt;
      wolf.angle = Math.atan2(ty - wolf.y, tx - wolf.x);
    }
    if (!wolf.growled && dPlayer < 260) {
      wolf.growled = true;
    }
    for (const snare of world.snares) {
      if (snare.armed && distance(wolf.x, wolf.y, snare.x, snare.y) < 26) {
        snare.armed = false;
        snare.caught = true;
        wolf.state = 'trapped';
        wolf.trapTimer = 2.5;
        pushMessage(world, 'A wolf blundered into your snare!', 3);
        break;
      }
    }
    if (dPlayer < PLAYER.radius + WOLF.radius + 4 && wolf.biteCooldown <= 0) {
      wolf.biteCooldown = WOLF.biteCooldownSeconds;
      player.health -= WOLF.damage;
      world.shake = 0.35;
      addFloater(world, player.x, player.y - 30, `-${WOLF.damage}`, '#ff6b5e');
      pushMessage(world, 'The wolf bites! Drive it off or run to the fire', 2.5);
      if (player.health <= 0) {
        player.health = 0;
        world.gameOver = true;
        world.overReason = `The wolves of Cinderwild caught you on day ${world.day}.`;
      }
    }
  }
}

function stepPlayer(world, dt, input) {
  const player = world.player;
  let mx = 0;
  let my = 0;
  if (input.keys.has('w') || input.keys.has('arrowup')) my -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) my += 1;
  if (input.keys.has('a') || input.keys.has('arrowleft')) mx -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) mx += 1;
  player.moving = mx !== 0 || my !== 0;
  if (player.moving) {
    const length = Math.hypot(mx, my);
    player.x = clamp(player.x + (mx / length) * PLAYER.speed * dt, 24, WORLD.width - 24);
    player.y = clamp(player.y + (my / length) * PLAYER.speed * dt, 24, WORLD.height - 24);
    player.facing = Math.atan2(my, mx);
    for (const node of world.nodes) {
      if (!node.alive) continue;
      const r = NODE_RADIUS[node.kind] + PLAYER.radius - 6;
      const d = distance(player.x, player.y, node.x, node.y);
      if (d < r && d > 0.01) {
        player.x = node.x + ((player.x - node.x) / d) * r;
        player.y = node.y + ((player.y - node.y) / d) * r;
      }
    }
  }
  if (input.mouseClicked || input.keys.has(' ')) {
    const angle = Math.atan2(input.mouseWorldY - player.y, input.mouseWorldX - player.x);
    if (input.mouseClicked && distance(input.mouseWorldX, input.mouseWorldY, player.x, player.y) > 30) player.facing = angle;
    strike(world);
  }
  if (player.swing > 0) {
    player.swing -= dt;
    if (player.swing <= 0) player.swingTarget = null;
  }
  for (const key of ['1', '2', '3', '4', '5']) {
    if (input.pressed.has(key)) {
      const names = ['campfire', 'torch', 'spear', 'snare', 'shelter'];
      craft(world, names[Number(key) - 1]);
    }
  }
  if (input.pressed.has('e')) eatBerry(world);
  if (input.pressed.has('q')) eatCooked(world);
}

function stepClock(world, dt) {
  const before = world.time;
  world.time += dt;
  world.day = Math.floor(world.time / DAY.lengthSeconds) + 1;
  const night = isNight(world);
  if (night && !world.wasNight) {
    pushMessage(world, `Night ${world.day} — the wolves are out. Keep the fire between you and them.`, 5);
  }
  if (!night && world.wasNight) {
    world.stats.score += SCORE.dayPerPoint;
    pushMessage(world, `Dawn of day ${world.day} — you survived the night (+${SCORE.dayPerPoint})`, 5);
  }
  world.wasNight = night;
  void before;
}

function stepNeeds(world, dt) {
  const player = world.player;
  player.hunger = clamp(player.hunger - PLAYER.hungerDrainPerSecond * dt, 0, PLAYER.maxHunger);
  if (player.hunger <= 0) {
    player.health -= PLAYER.starveDamagePerSecond * dt;
    if (player.health <= 0) {
      player.health = 0;
      world.gameOver = true;
      world.overReason = `Hunger took you on day ${world.day} — the valley keeps what it is owed.`;
    }
  } else if (nearShelter(world, player.x, player.y) && player.health < PLAYER.maxHealth) {
    player.health = clamp(player.health + PLAYER.healPerSecondAtShelter * dt, 0, PLAYER.maxHealth);
  }
  const fire = nearestCampfire(world, player.x, player.y, 150);
  if (fire !== null && world.inventory.meat > 0) {
    world.cookTimer += dt;
    if (world.cookTimer >= 2.5) {
      world.cookTimer = 0;
      world.inventory.meat -= 1;
      world.inventory.cooked += 1;
      addFloater(world, fire.x, fire.y - 34, 'Cooked +1', '#ffb347');
    }
  } else {
    world.cookTimer = 0;
  }
  for (const fireItem of world.campfires) {
    if (fireItem.lit) fireItem.fuel = Math.max(0, fireItem.fuel - dt * 0.55);
    if (fireItem.fuel <= 0) fireItem.lit = false;
  }
  for (const node of world.nodes) {
    if (!node.alive) {
      node.respawn -= dt;
      if (node.respawn <= 0) {
        node.alive = true;
        node.hits = node.maxHits;
      }
    }
    if (node.sway > 0) node.sway = Math.max(0, node.sway - dt * 3);
  }
}

function stepParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
    p.ttl -= dt;
  }
  world.particles = world.particles.filter((p) => p.ttl > 0);
  for (const f of world.floaters) {
    f.y -= 34 * dt;
    f.ttl -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.ttl > 0);
  for (const m of world.messages) m.ttl -= dt;
  world.messages = world.messages.filter((m) => m.ttl > 0);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
}

/** Advance the whole game by `dt` seconds. Input is the shared input object. */
export function stepWorld(world, dt, input) {
  if (world.gameOver) return;
  stepClock(world, dt);
  stepPlayer(world, dt, input);
  stepWolves(world, dt);
  stepNeeds(world, dt);
  stepParticles(world, dt);
}

export function objectiveText(world) {
  if (world.campfires.length === 0) return 'Gather wood + stone, then craft a campfire (key 1) before night';
  if (world.shelters.length === 0) return 'Build a shelter (key 5) — rest near it to heal';
  if (!world.player.hasSpear) return 'Craft a spear (key 3) — the wolves come at night';
  return `Survive the night — day ${world.day}, ${world.stats.wolvesSlain} wolves driven off`;
}

export function scoreText(world) {
  return world.stats.score;
}

export { pick, rangeInt, range };
