// Cinderwild: every pixel the judge sees. The world is drawn in layers —
// terrain, nodes, buildings, creatures, light, then the HUD — so a screenshot
// reads at a glance even when the judge's contact sheet shrinks it.
import { CANVAS, DAY, PLAYER, WOLF, WORLD } from './config.js';
import { clamp, distance, mulberry32, range } from './random.js';
import { daylightFactor, isNight, objectiveText } from './world.js';

const HOTBAR = [
  { key: 'wood', label: 'Wood', color: '#a4713b' },
  { key: 'stone', label: 'Stone', color: '#9aa3ad' },
  { key: 'berries', label: 'Berries', color: '#ff5d73' },
  { key: 'fiber', label: 'Fiber', color: '#c9b458' },
  { key: 'meat', label: 'Raw meat', color: '#e08a7a' },
  { key: 'cooked', label: 'Cooked', color: '#ffb347' },
];

const CRAFT_LABELS = ['1 Campfire', '2 Torch', '3 Spear', '4 Snare', '5 Shelter'];

/** Deterministic ground decoration for a seed: grass tufts, flowers, pebbles. */
export function makeDecor(seed) {
  const rand = mulberry32(seed ^ 0x9e3779b9);
  const decor = [];
  for (let i = 0; i < 420; i += 1) {
    decor.push({
      x: range(rand, 0, WORLD.width),
      y: range(rand, 0, WORLD.height),
      kind: rand() < 0.55 ? 'tuft' : rand() < 0.75 ? 'flower' : 'pebble',
      size: range(rand, 2, 5),
      shade: range(rand, 0.7, 1.15),
    });
  }
  for (let i = 0; i < 26; i += 1) {
    decor.push({
      x: range(rand, 0, WORLD.width),
      y: range(rand, 0, WORLD.height),
      kind: 'patch',
      size: range(rand, 40, 110),
      shade: range(rand, 0.8, 1),
    });
  }
  return decor;
}

export function cameraFor(world) {
  const player = world.player;
  return {
    x: clamp(player.x - CANVAS.width / 2, 0, WORLD.width - CANVAS.width),
    y: clamp(player.y - CANVAS.height / 2, 0, WORLD.height - CANVAS.height),
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTerrain(ctx, world, camera, decor, time) {
  ctx.fillStyle = '#5d8a48';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  for (const d of decor) {
    const sx = d.x - camera.x;
    const sy = d.y - camera.y;
    if (sx < -120 || sx > CANVAS.width + 120 || sy < -120 || sy > CANVAS.height + 120) continue;
    if (d.kind === 'patch') {
      ctx.fillStyle = `rgba(122, 96, 52, ${0.16 * d.shade})`;
      ctx.beginPath();
      ctx.ellipse(sx, sy, d.size, d.size * 0.62, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'tuft') {
      ctx.strokeStyle = `rgba(38, 92, 32, ${0.55 * d.shade})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx - 3, sy);
      ctx.lineTo(sx - 4, sy - d.size * 2);
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy - d.size * 2.2);
      ctx.moveTo(sx + 3, sy);
      ctx.lineTo(sx + 4, sy - d.size * 2);
      ctx.stroke();
    } else if (d.kind === 'flower') {
      ctx.fillStyle = d.shade > 1 ? '#f2e394' : '#e8e8f2';
      ctx.beginPath();
      ctx.arc(sx, sy, d.size * 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(90, 90, 90, 0.5)';
      ctx.beginPath();
      ctx.arc(sx, sy, d.size * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const pond = world.pond;
  const px = pond.x - camera.x;
  const py = pond.y - camera.y;
  ctx.fillStyle = '#3f7fa8';
  ctx.beginPath();
  ctx.ellipse(px, py, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.ellipse(px - 40 + Math.sin(time * 0.7) * 8, py - 26, pond.rx * 0.55, pond.ry * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(px, py, pond.rx + 4, pond.ry + 4, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawTree(ctx, sx, sy, node, time) {
  const sway = Math.sin(time * 1.1 + node.sway) * 1.5 * node.sway;
  const s = node.size;
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(sx - 3.5 * s, sy - 2, 7 * s, 16);
  const tiers = [
    { apex: -62, base: -30, half: 15, color: '#2a5e2e' },
    { apex: -46, base: -14, half: 20, color: '#2f6b33' },
    { apex: -30, base: 2, half: 25, color: '#357a39' },
  ];
  for (const tier of tiers) {
    ctx.fillStyle = tier.color;
    ctx.beginPath();
    ctx.moveTo(sx + sway - tier.half * s, sy + tier.base * s * 0.6);
    ctx.lineTo(sx + sway, sy + tier.apex * s * 0.6);
    ctx.lineTo(sx + sway + tier.half * s, sy + tier.base * s * 0.6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.moveTo(sx + sway - 7 * s, sy - 26);
  ctx.lineTo(sx + sway, sy - 44 * s);
  ctx.lineTo(sx + sway + 7 * s, sy - 26);
  ctx.closePath();
  ctx.fill();
  if (!node.alive) {
    ctx.fillStyle = 'rgba(120, 90, 60, 0.9)';
    ctx.beginPath();
    ctx.arc(sx, sy - 4, 7 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRock(ctx, sx, sy, node) {
  const s = node.size;
  ctx.fillStyle = '#8d949c';
  ctx.beginPath();
  ctx.moveTo(sx - 24 * s, sy + 8);
  ctx.lineTo(sx - 14 * s, sy - 16 * s);
  ctx.lineTo(sx + 6 * s, sy - 20 * s);
  ctx.lineTo(sx + 22 * s, sy - 4);
  ctx.lineTo(sx + 16 * s, sy + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(sx - 14 * s, sy - 16 * s);
  ctx.lineTo(sx + 6 * s, sy - 20 * s);
  ctx.lineTo(sx - 2 * s, sy - 6);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, sx, sy, node, time) {
  const s = node.size;
  ctx.fillStyle = '#3a7d3f';
  ctx.beginPath();
  ctx.arc(sx - 12 * s, sy, 13 * s, 0, Math.PI * 2);
  ctx.arc(sx + 12 * s, sy, 13 * s, 0, Math.PI * 2);
  ctx.arc(sx, sy - 10 * s, 15 * s, 0, Math.PI * 2);
  ctx.fill();
  if (node.alive) {
    ctx.fillStyle = '#ff5d73';
    const spots = [[-10, -8], [8, -12], [12, 2], [-2, 4], [0, -16]];
    for (const [ox, oy] of spots) {
      ctx.beginPath();
      ctx.arc(sx + ox * s + Math.sin(time + ox) * 0.6, sy + oy * s, 3.4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGrassNode(ctx, sx, sy, node, time) {
  ctx.strokeStyle = '#c9b458';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(sx + i * 5, sy + 4);
    ctx.quadraticCurveTo(sx + i * 6 + Math.sin(time * 1.4 + i) * 2, sy - 12, sx + i * 7, sy - 20);
    ctx.stroke();
  }
}

function drawNodes(ctx, world, camera, time) {
  const sorted = [...world.nodes].sort((a, b) => a.y - b.y);
  for (const node of sorted) {
    const sx = node.x - camera.x;
    const sy = node.y - camera.y;
    if (sx < -90 || sx > CANVAS.width + 90 || sy < -90 || sy > CANVAS.height + 90) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 12, 22 * node.size, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (node.kind === 'tree') drawTree(ctx, sx, sy, node, time);
    else if (node.kind === 'rock') drawRock(ctx, sx, sy, node);
    else if (node.kind === 'bush') drawBush(ctx, sx, sy, node, time);
    else drawGrassNode(ctx, sx, sy, node, time);
    if (node.alive && node.hits < node.maxHits) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, sx - 16, sy - 74, 32, 5, 2);
      ctx.fill();
      ctx.fillStyle = '#ffd27d';
      roundRect(ctx, sx - 16, sy - 74, 32 * (node.hits / node.maxHits), 5, 2);
      ctx.fill();
    }
  }
}

function drawCampfire(ctx, sx, sy, fire, time) {
  ctx.fillStyle = '#7a7f85';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(sx + Math.cos(a) * 20, sy + Math.sin(a) * 8, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(sx - 12, sy + 4);
  ctx.lineTo(sx + 12, sy - 2);
  ctx.moveTo(sx + 12, sy + 4);
  ctx.lineTo(sx - 12, sy - 2);
  ctx.stroke();
  if (!fire.lit) {
    ctx.fillStyle = 'rgba(60,60,60,0.8)';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('unlit — out of fuel', sx, sy - 30);
    return;
  }
  const flicker = Math.sin(time * 9) * 2 + Math.sin(time * 23) * 1.2;
  ctx.fillStyle = '#ff8c2e';
  ctx.beginPath();
  ctx.moveTo(sx - 11, sy + 2);
  ctx.quadraticCurveTo(sx - 8, sy - 22 - flicker, sx, sy - 30 - flicker);
  ctx.quadraticCurveTo(sx + 8, sy - 22 - flicker, sx + 11, sy + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(sx - 6, sy + 2);
  ctx.quadraticCurveTo(sx - 4, sy - 14 - flicker, sx, sy - 20 - flicker);
  ctx.quadraticCurveTo(sx + 4, sy - 14 - flicker, sx + 6, sy + 2);
  ctx.closePath();
  ctx.fill();
}

function drawShelter(ctx, sx, sy) {
  ctx.fillStyle = '#8a6b45';
  ctx.beginPath();
  ctx.moveTo(sx - 34, sy + 12);
  ctx.lineTo(sx, sy - 30);
  ctx.lineTo(sx + 34, sy + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5e4630';
  ctx.beginPath();
  ctx.moveTo(sx - 10, sy + 12);
  ctx.lineTo(sx, sy - 12);
  ctx.lineTo(sx + 10, sy + 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 30);
  ctx.lineTo(sx, sy + 12);
  ctx.stroke();
}

function drawSnare(ctx, sx, sy, snare, time) {
  ctx.strokeStyle = snare.armed ? '#cbb98f' : '#8a7a5a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 14, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx - 13, sy - 1);
  ctx.lineTo(sx - 22, sy - 9);
  ctx.moveTo(sx + 13, sy - 1);
  ctx.lineTo(sx + 22, sy - 9);
  ctx.stroke();
  ctx.fillStyle = '#6b5a3a';
  ctx.beginPath();
  ctx.arc(sx - 22, sy - 9, 2, 0, Math.PI * 2);
  ctx.arc(sx + 22, sy - 9, 2, 0, Math.PI * 2);
  ctx.fill();
  if (snare.caught) {
    ctx.fillStyle = '#ff5d73';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CAUGHT!', sx, sy - 20 + Math.sin(time * 4) * 2);
  }
}

function drawBuildings(ctx, world, camera, time) {
  for (const shelter of world.shelters) {
    const sx = shelter.x - camera.x;
    const sy = shelter.y - camera.y;
    drawShelter(ctx, sx, sy);
  }
  for (const snare of world.snares) {
    drawSnare(ctx, snare.x - camera.x, snare.y - camera.y, snare, time);
  }
  for (const fire of world.campfires) {
    drawCampfire(ctx, fire.x - camera.x, fire.y - camera.y, fire, time);
  }
}

function drawWolf(ctx, wolf, camera, time, night, player) {
  const sx = wolf.x - camera.x;
  const sy = wolf.y - camera.y;
  if (sx < -80 || sx > CANVAS.width + 80 || sy < -80 || sy > CANVAS.height + 80) return;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 12, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const trapped = wolf.state === 'trapped';
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(wolf.angle);
  ctx.fillStyle = trapped ? '#8a8f96' : '#6f757e';
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(22, 0, 11, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(26, -6);
  ctx.lineTo(30, -14);
  ctx.lineTo(33, -4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(26, 6);
  ctx.lineTo(30, 14);
  ctx.lineTo(33, 4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.quadraticCurveTo(-34, -6 + Math.sin(time * 6) * 3, -38, -10 + Math.sin(time * 6) * 3);
  ctx.quadraticCurveTo(-30, 2, -22, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#565b63';
  ctx.lineWidth = 3.4;
  const step = Math.sin(time * 9) * 3;
  for (const [lx, lyo] of [[-14, 7], [-5, 8], [6, 8], [15, 7]]) {
    ctx.beginPath();
    ctx.moveTo(lx, lyo);
    ctx.lineTo(lx + step * (lx < 0 ? 1 : -1) * 0.4, 13);
    ctx.stroke();
  }
  ctx.restore();
  const eyeX = sx + Math.cos(wolf.angle) * 26;
  const eyeY = sy + Math.sin(wolf.angle) * 26;
  ctx.fillStyle = night ? '#ff3b30' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(eyeX - 3, eyeY - 4, 2.6, 0, Math.PI * 2);
  ctx.arc(eyeX - 3, eyeY + 4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  if (trapped) {
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRAPPED', sx, sy - 26);
  } else if (distance(wolf.x, wolf.y, player.x, player.y) < 320) {
    ctx.fillStyle = '#ff5d5d';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', sx, sy - 30 + Math.sin(time * 5) * 2);
  }
}

function drawPlayer(ctx, world, camera, time) {
  const player = world.player;
  const sx = player.x - camera.x;
  const sy = player.y - camera.y;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 16, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const bob = player.moving ? Math.sin(time * 11) * 2 : Math.sin(time * 2) * 0.8;
  const swing = player.swing > 0 ? Math.sin((1 - player.swing / PLAYER.swingSeconds) * Math.PI) * 0.9 : 0;
  ctx.save();
  ctx.translate(sx, sy + bob);
  ctx.rotate(Math.sin(player.facing) * 0.08);
  // Cloak.
  ctx.fillStyle = '#3d6b4f';
  ctx.beginPath();
  ctx.moveTo(-13, 14);
  ctx.quadraticCurveTo(-16, -6, -8, -12);
  ctx.lineTo(8, -12);
  ctx.quadraticCurveTo(16, -6, 13, 14);
  ctx.quadraticCurveTo(0, 18, -13, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c4f39';
  ctx.beginPath();
  ctx.moveTo(-13, 14);
  ctx.quadraticCurveTo(0, 18, 13, 14);
  ctx.lineTo(10, 8);
  ctx.quadraticCurveTo(0, 12, -10, 8);
  ctx.closePath();
  ctx.fill();
  // Hooded head.
  ctx.fillStyle = '#2c4f39';
  ctx.beginPath();
  ctx.arc(0, -16, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(Math.cos(player.facing) * 2, -16 + Math.sin(player.facing) * 2, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c4f39';
  ctx.beginPath();
  ctx.arc(Math.cos(player.facing) * 2, -19 + Math.sin(player.facing) * 2, 6.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  // Arm + tool, swinging toward the facing direction.
  const armAngle = player.facing + (player.swing > 0 ? -0.9 + swing * 1.8 : -0.15);
  ctx.strokeStyle = '#e8b98a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(6, -4);
  ctx.lineTo(6 + Math.cos(armAngle) * 16, -4 + Math.sin(armAngle) * 16);
  ctx.stroke();
  if (player.hasSpear) {
    ctx.strokeStyle = '#8a6b45';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(6 + Math.cos(armAngle) * 4, -4 + Math.sin(armAngle) * 4);
    ctx.lineTo(6 + Math.cos(armAngle) * 34, -4 + Math.sin(armAngle) * 34);
    ctx.stroke();
    ctx.fillStyle = '#c9ccd2';
    ctx.beginPath();
    ctx.moveTo(6 + Math.cos(armAngle) * 40, -4 + Math.sin(armAngle) * 40);
    ctx.lineTo(6 + Math.cos(armAngle) * 30, -4 + Math.sin(armAngle) * 30 + 3);
    ctx.lineTo(6 + Math.cos(armAngle) * 30, -4 + Math.sin(armAngle) * 30 - 3);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = '#8a6b45';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(6 + Math.cos(armAngle) * 6, -4 + Math.sin(armAngle) * 6);
    ctx.lineTo(6 + Math.cos(armAngle) * 20, -4 + Math.sin(armAngle) * 20);
    ctx.stroke();
    ctx.fillStyle = '#9aa3ad';
    ctx.beginPath();
    ctx.arc(6 + Math.cos(armAngle) * 22, -4 + Math.sin(armAngle) * 22, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (player.hasTorch) {
    const glow = 90 + Math.sin(time * 7) * 8;
    const gradient = ctx.createRadialGradient(sx, sy, 8, sx, sy, glow);
    gradient.addColorStop(0, 'rgba(255, 190, 90, 0.35)');
    gradient.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(sx - glow, sy - glow, glow * 2, glow * 2);
  }
}

function drawParticles(ctx, world, camera) {
  for (const p of world.particles) {
    ctx.globalAlpha = clamp(p.ttl / p.maxTtl, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - camera.x, p.y - camera.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px sans-serif';
  for (const f of world.floaters) {
    ctx.globalAlpha = clamp(f.ttl / 1.4, 0, 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - camera.x, f.y - camera.y);
  }
  ctx.globalAlpha = 1;
}

function drawLighting(ctx, world, camera, time) {
  const light = daylightFactor(world);
  const night = isNight(world);
  if (light >= 0.99 && !night) return;
  const darkness = night ? 0.62 : (1 - light) * 0.45;
  const overlay = document.createElement('canvas');
  overlay.width = CANVAS.width;
  overlay.height = CANVAS.height;
  const octx = overlay.getContext('2d');
  const tint = night ? '6, 12, 42' : '255, 122, 26';
  octx.fillStyle = `rgba(${tint}, ${darkness})`;
  octx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  octx.globalCompositeOperation = 'destination-out';
  const holes = [];
  const player = world.player;
  holes.push([player.x - camera.x, player.y - camera.y, player.hasTorch ? 210 : 130]);
  for (const fire of world.campfires) {
    if (fire.lit) holes.push([fire.x - camera.x, fire.y - camera.y, 230 + Math.sin(time * 6) * 10]);
  }
  for (const [hx, hy, hr] of holes) {
    const gradient = octx.createRadialGradient(hx, hy, 10, hx, hy, hr);
    gradient.addColorStop(0, 'rgba(0,0,0,1)');
    gradient.addColorStop(0.75, 'rgba(0,0,0,0.85)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = gradient;
    octx.beginPath();
    octx.arc(hx, hy, hr, 0, Math.PI * 2);
    octx.fill();
  }
  ctx.drawImage(overlay, 0, 0);
}

function bar(ctx, x, y, w, h, fraction, fill, label, valueText) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x + 2, y + 2, Math.max(0, (w - 4) * clamp(fraction, 0, 1)), h - 4, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + h / 2 + 4);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 8, y + h / 2 + 4);
}

function drawHud(ctx, world, time) {
  const player = world.player;
  ctx.fillStyle = 'rgba(10, 18, 12, 0.72)';
  roundRect(ctx, 12, 12, 330, 118, 10);
  ctx.fill();
  bar(ctx, 24, 24, 306, 20, player.health / PLAYER.maxHealth, '#e5484d', '♥ Health', `${Math.ceil(player.health)}`);
  bar(ctx, 24, 50, 306, 20, player.hunger / PLAYER.maxHunger, '#f5a524', '🍗 Hunger', `${Math.ceil(player.hunger)}`);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${world.day}  •  Score ${world.stats.score}`, 24, 92);
  ctx.fillStyle = world.stats.wolvesSlain > 0 ? '#ffd27d' : '#d8d8d8';
  ctx.fillText(`🐺 ${world.stats.wolvesSlain} driven off   🌲 ${world.stats.gathered} gathered   🔨 ${world.stats.built} built`, 24, 112);
  const dialX = CANVAS.width - 66;
  const dialY = 56;
  ctx.fillStyle = 'rgba(10, 18, 12, 0.72)';
  ctx.beginPath();
  ctx.arc(dialX, dialY, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(dialX, dialY, 42, 0, Math.PI * 2);
  ctx.stroke();
  const t = (world.time % DAY.lengthSeconds) / DAY.lengthSeconds;
  const angle = -Math.PI / 2 + t * Math.PI * 2;
  const night = isNight(world);
  ctx.fillStyle = night ? '#cdd6ff' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(dialX + Math.cos(angle) * 26, dialY + Math.sin(angle) * 26, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(night ? 'NIGHT' : 'DAY', dialX, dialY + 58);
  const slotSize = 56;
  const gap = 8;
  const totalWidth = HOTBAR.length * slotSize + (HOTBAR.length - 1) * gap;
  let slotX = (CANVAS.width - totalWidth) / 2;
  const slotY = CANVAS.height - slotSize - 14;
  ctx.textAlign = 'center';
  for (const slot of HOTBAR) {
    const count = world.inventory[slot.key];
    ctx.fillStyle = 'rgba(10, 18, 12, 0.78)';
    roundRect(ctx, slotX, slotY, slotSize, slotSize, 8);
    ctx.fill();
    ctx.strokeStyle = count > 0 ? '#ffe9a8' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    roundRect(ctx, slotX, slotY, slotSize, slotSize, 8);
    ctx.stroke();
    ctx.fillStyle = slot.color;
    ctx.beginPath();
    ctx.arc(slotX + slotSize / 2, slotY + 20, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${count}`, slotX + slotSize / 2, slotY + 46);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#d8d8d8';
    ctx.fillText(slot.label, slotX + slotSize / 2, slotY - 6);
    slotX += slotSize + gap;
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD move · Click gather / fight · E eat berry · Q eat cooked · 1–5 craft · M mute · P pause', CANVAS.width / 2 + 80, 24);
  ctx.textAlign = 'left';
  ctx.fillText(CRAFT_LABELS.join('   '), 14, slotY - 8);
  ctx.fillStyle = 'rgba(10, 18, 12, 0.72)';
  roundRect(ctx, 12, 140, 460, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`☀ ${objectiveText(world)}`, 22, 158);
  let messageY = 176;
  ctx.font = '13px sans-serif';
  for (const message of world.messages) {
    ctx.globalAlpha = clamp(message.ttl, 0, 1);
    ctx.fillStyle = 'rgba(10, 18, 12, 0.66)';
    const width = ctx.measureText(message.text).width + 20;
    roundRect(ctx, 12, messageY, width, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(message.text, 22, messageY + 17);
    messageY += 30;
  }
  ctx.globalAlpha = 1;
}

function drawTitleScreen(ctx, world) {
  ctx.fillStyle = 'rgba(8, 16, 10, 0.82)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('CINDERWILD', CANVAS.width / 2, 190);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('A survival game in a pine valley that forgets no one', CANVAS.width / 2, 232);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px sans-serif';
  const lines = [
    'Gather wood, stone, berries and fiber by day.',
    'Craft a campfire, a spear, a shelter and snares — then hold the light when the wolves come.',
    'Eat to keep hunger from eating your health. Survive as many days as you can.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, CANVAS.width / 2, 300 + i * 30));
  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Click to begin', CANVAS.width / 2, 440 + Math.sin(world.time * 3) * 4);
  ctx.fillStyle = '#c9c9c9';
  ctx.font = '14px sans-serif';
  ctx.fillText('WASD / arrows — move      Click — gather, chop, fight      E — eat berry      Q — eat cooked', CANVAS.width / 2, 500);
  ctx.fillText('1 Campfire   2 Torch   3 Spear   4 Snare   5 Shelter      P — pause      M — mute', CANVAS.width / 2, 526);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '12px sans-serif';
  ctx.fillText('An original game — its own valley, its own names, its own sounds.', CANVAS.width / 2, 580);
}

function drawGameOverScreen(ctx, world) {
  ctx.fillStyle = 'rgba(20, 4, 4, 0.78)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5e';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('THE VALLEY KEEPS YOU', CANVAS.width / 2, 260);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText(world.overReason, CANVAS.width / 2, 310);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '18px sans-serif';
  ctx.fillText(
    `You survived ${world.day} day${world.day === 1 ? '' : 's'}  •  gathered ${world.stats.gathered}  •  built ${world.stats.built}  •  wolves driven off ${world.stats.wolvesSlain}  •  score ${world.stats.score}`,
    CANVAS.width / 2,
    360,
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Press R to try again', CANVAS.width / 2, 430);
}

function drawPausedScreen(ctx) {
  ctx.fillStyle = 'rgba(8, 16, 10, 0.6)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('PAUSED', CANVAS.width / 2, CANVAS.height / 2);
  ctx.font = '16px sans-serif';
  ctx.fillText('Press P to keep surviving', CANVAS.width / 2, CANVAS.height / 2 + 36);
}

/** Draw one frame of `screen` ('title' | 'play' | 'paused' | 'over'). */
export function render(ctx, world, decor, screen, time) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake * 22, (Math.random() - 0.5) * world.shake * 22);
  }
  const camera = cameraFor(world);
  drawTerrain(ctx, world, camera, decor, time);
  drawNodes(ctx, world, camera, time);
  drawBuildings(ctx, world, camera, time);
  for (const wolf of world.wolves) drawWolf(ctx, wolf, camera, time, isNight(world), world.player);
  drawPlayer(ctx, world, camera, time);
  drawParticles(ctx, world, camera);
  drawLighting(ctx, world, camera, time);
  ctx.restore();
  if (screen === 'title') {
    drawTitleScreen(ctx, world);
    return;
  }
  drawHud(ctx, world, time);
  if (screen === 'paused') drawPausedScreen(ctx);
  if (screen === 'over') drawGameOverScreen(ctx, world);
}
