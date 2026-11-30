// Cinderwild: the entry point. Wires input, the world and the renderer into a
// requestAnimationFrame loop, owns the title / play / paused / over screens,
// and stages a screenshot scene when the page opens with ?shot=<name>.
import { CANVAS } from './config.js';
import { createInput, endFrame, keyPressed } from './input.js';
import { makeDecor, render, cameraFor } from './render.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { stageShot } from './shots.js';
import { sounds, toggleMute, unlockAudio } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : 20261130;

const canvas = document.getElementById('game');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;
const ctx = canvas.getContext('2d');

const world = createWorld(seed);
const decor = makeDecor(seed);
const input = createInput(canvas);

let screen = 'title';
let lastTime = performance.now();
let muted = false;

function updateMouseWorld() {
  const camera = cameraFor(world);
  input.mouseWorldX = input.mouseX + camera.x;
  input.mouseWorldY = input.mouseY + camera.y;
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  updateMouseWorld();
  if (screen === 'play') {
    if (keyPressed(input, 'p')) {
      screen = 'paused';
    } else {
      stepWorld(world, dt, input);
      if (world.gameOver) screen = 'over';
    }
  } else if (screen === 'paused') {
    if (keyPressed(input, 'p')) screen = 'play';
  } else if (screen === 'over') {
    if (keyPressed(input, 'r')) {
      resetWorld(world, seed);
      screen = 'play';
    }
  }
  if (keyPressed(input, 'm')) {
    muted = toggleMute();
  }
  render(ctx, world, decor, screen, now / 1000);
  endFrame(input);
  requestAnimationFrame(loop);
}

canvas.addEventListener('mousedown', () => {
  unlockAudio();
  if (screen === 'title') {
    sounds.click();
    screen = 'play';
  }
});
window.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === ' ' && screen === 'title') {
    unlockAudio();
    screen = 'play';
  }
});

// Screenshot mode: stage the scene synchronously, draw one frame, and stop.
// The frame the headless browser captures is the staged game, rendered live.
if (shotName !== null) {
  screen = stageShot(shotName, world);
  updateMouseWorld();
  render(ctx, world, decor, screen, world.time);
  document.title = `Cinderwild — shot ${shotName}`;
  window.__cinderwild = { world, screen: 'shot', shot: shotName };
} else {
  window.__cinderwild = { world, get screen() { return screen; } };
  requestAnimationFrame(loop);
}
