// EMBERFALL world: game state, entities, waves, collisions and scoring.
// One job: the rules of the game. Rendering lives in render.js, input in
// input.js, sound in audio.js — this file only moves numbers and decides.

import { ARENA, PLAYER, LIGHTHOUSE, WISP_KINDS, PICKUPS, SCORING, wavePlan } from './config.js';
import {
  playShootSound,
  playWispPopSound,
  playLighthouseHitSound,
  playPickupSound,
  playWaveHornSound,
} from './audio.js';

export function createWorld() {
  return {
    phase: 'title', // 'title' | 'playing' | 'gameover'
    time: 0,
    score: 0,
    wave: 0,
    integrity: LIGHTHOUSE.maxIntegrity,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    kills: 0,
    shotsFired: 0,
    waveActive: false,
    waveSpawned: 0,
    waveToSpawn: 0,
    spawnTimer: 0,
    spawnInterval: 1,
    speedScale: 1,
    bruteChance: 0,
    emberChance: 0,
    waveBannerTimer: 0,
    waveBannerText: '',
    shieldSeconds: 0,
    rapidSeconds: 0,
    shake: 0,
    flashRed: 0,
    player: {
      x: ARENA.lighthouseX,
      y: ARENA.lighthouseY + 110,
      aimAngle: -Math.PI / 2,
      fireCooldown: 0,
      trail: [],
    },
    wisps: [],
    bullets: [],
    particles: [],
    popups: [],
    pickups: [],
    stars: makeStarfield(),
    finalScore: 0,
    finalWave: 0,
  };
}

function makeStarfield() {
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({
      x: Math.random() * ARENA.width,
      y: Math.random() * ARENA.height,
      r: 0.5 + Math.random() * 1.4,
      twinkle: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.2,
    });
  }
  return stars;
}

function pickWispKind(world) {
  const roll = Math.random();
  if (roll < world.bruteChance) return 'brute';
  if (roll < world.bruteChance + world.emberChance) return 'ember';
  return 'wisp';
}

export function spawnWisp(world) {
  const kind = pickWispKind(world);
  const def = WISP_KINDS[kind];
  const margin = 30;
  const side = Math.floor(Math.random() * 4);
  let x;
  let y;
  if (side === 0) { x = Math.random() * ARENA.width; y = -margin; }
  else if (side === 1) { x = ARENA.width + margin; y = Math.random() * ARENA.height; }
  else if (side === 2) { x = Math.random() * ARENA.width; y = ARENA.height + margin; }
  else { x = -margin; y = Math.random() * ARENA.height; }
  const wobblePhase = Math.random() * Math.PI * 2;
  world.wisps.push({
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: def.radius,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed * world.speedScale * (0.9 + Math.random() * 0.2),
    score: def.score,
    wobblePhase,
    wobbleAmp: 14 + Math.random() * 18,
    born: world.time,
    hitFlash: 0,
  });
}

export function startWave(world, wave) {
  const plan = wavePlan(wave);
  world.wave = wave;
  world.waveActive = true;
  world.waveSpawned = 0;
  world.waveToSpawn = plan.count;
  world.spawnInterval = plan.spawnInterval;
  world.spawnTimer = 0.4;
  world.speedScale = plan.speedScale;
  world.bruteChance = plan.bruteChance;
  world.emberChance = plan.emberChance;
  world.waveBannerText = 'WAVE ' + wave;
  world.waveBannerTimer = 2.2;
  playWaveHornSound();
}

export function startGame(world) {
  const fresh = createWorld();
  Object.assign(world, fresh);
  world.phase = 'playing';
  startWave(world, 1);
}

export function endGame(world) {
  world.phase = 'gameover';
  world.finalScore = world.score;
  world.finalWave = world.wave;
  world.wisps = [];
  world.bullets = [];
  world.pickups = [];
}

function spawnExplosion(world, x, y, color, count, power) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.3 + Math.random() * 0.7) * power;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.35 + Math.random() * 0.45,
      maxLife: 0.8,
      radius: 1.5 + Math.random() * 3,
      color,
    });
  }
}

function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
}

function maybeDropPickup(world, x, y) {
  const roll = Math.random();
  if (roll < 0.03) {
    world.pickups.push({ kind: 'heart', x, y, radius: PICKUPS.heart.radius, born: world.time });
  } else if (roll < 0.09) {
    world.pickups.push({ kind: 'shield', x, y, radius: PICKUPS.shield.radius, born: world.time });
  } else if (roll < 0.16) {
    world.pickups.push({ kind: 'rapid', x, y, radius: PICKUPS.rapid.radius, born: world.time });
  }
}

function awardKill(world, wisp) {
  world.kills += 1;
  world.combo += 1;
  world.comboTimer = SCORING.comboWindowSeconds;
  if (world.combo > world.bestCombo) world.bestCombo = world.combo;
  const mult = Math.min(world.combo, SCORING.comboMax);
  const gained = wisp.score * mult;
  world.score += gained;
  addPopup(world, wisp.x, wisp.y, '+' + gained, mult > 1 ? '#ffe14d' : '#ffe9a8');
  spawnExplosion(world, wisp.x, wisp.y, WISP_KINDS[wisp.kind].color, wisp.kind === 'brute' ? 26 : 12, 170);
  playWispPopSound(wisp.kind);
  maybeDropPickup(world, wisp.x, wisp.y);
}

function damageLighthouse(world, wisp) {
  if (world.shieldSeconds > 0) {
    spawnExplosion(world, wisp.x, wisp.y, '#4dd8ff', 14, 150);
    addPopup(world, wisp.x, wisp.y, 'BLOCKED', '#4dd8ff');
    return;
  }
  world.integrity -= 1;
  world.shake = 0.45;
  world.flashRed = 0.5;
  spawnExplosion(world, ARENA.lighthouseX, ARENA.lighthouseY, '#ff3b30', 30, 220);
  playLighthouseHitSound();
  if (world.integrity <= 0) {
    world.integrity = 0;
    endGame(world);
  }
}

function fireBullet(world) {
  const p = world.player;
  const interval = world.rapidSeconds > 0 ? PLAYER.rapidFireInterval : PLAYER.fireInterval;
  if (p.fireCooldown > 0) return;
  p.fireCooldown = interval;
  const dx = Math.cos(p.aimAngle);
  const dy = Math.sin(p.aimAngle);
  world.bullets.push({
    x: p.x + dx * (PLAYER.radius + 6),
    y: p.y + dy * (PLAYER.radius + 6),
    vx: dx * PLAYER.bulletSpeed,
    vy: dy * PLAYER.bulletSpeed,
    radius: PLAYER.bulletRadius,
    life: PLAYER.bulletLife,
  });
  world.shotsFired += 1;
  playShootSound();
}

function movePlayer(world, input, dt) {
  const p = world.player;
  p.x += input.moveX * PLAYER.speed * dt;
  p.y += input.moveY * PLAYER.speed * dt;
  p.x = Math.max(PLAYER.radius + 4, Math.min(ARENA.width - PLAYER.radius - 4, p.x));
  p.y = Math.max(PLAYER.radius + 4, Math.min(ARENA.height - PLAYER.radius - 4, p.y));
  // The keeper cannot walk through the lighthouse tower.
  const dx = p.x - ARENA.lighthouseX;
  const dy = p.y - ARENA.lighthouseY;
  const dist = Math.hypot(dx, dy);
  const minDist = ARENA.lighthouseRadius + PLAYER.radius + 2;
  if (dist < minDist && dist > 0.001) {
    p.x = ARENA.lighthouseX + (dx / dist) * minDist;
    p.y = ARENA.lighthouseY + (dy / dist) * minDist;
  }
  p.aimAngle = Math.atan2(input.aimY - p.y, input.aimX - p.x);
  p.fireCooldown -= dt;
  if (input.firing) fireBullet(world);
  p.trail.unshift({ x: p.x, y: p.y });
  if (p.trail.length > 10) p.trail.pop();
}

function moveWisps(world, dt) {
  for (const w of world.wisps) {
    const dx = ARENA.lighthouseX - w.x;
    const dy = ARENA.lighthouseY - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    // A sideways wobble keeps the approach readable and dodgeable.
    const wobble = Math.sin(world.time * 2.2 + w.wobblePhase) * w.wobbleAmp;
    const px = -ny * wobble;
    const py = nx * wobble;
    const tx = ARENA.lighthouseX + px - w.x;
    const ty = ARENA.lighthouseY + py - w.y;
    const tdist = Math.hypot(tx, ty) || 1;
    w.vx = (tx / tdist) * w.speed;
    w.vy = (ty / tdist) * w.speed;
    w.x += w.vx * dt;
    w.y += w.vy * dt;
    if (w.hitFlash > 0) w.hitFlash -= dt;
  }
}

function moveBullets(world, dt) {
  for (const b of world.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  world.bullets = world.bullets.filter(
    (b) => b.life > 0 && b.x > -20 && b.x < ARENA.width + 20 && b.y > -20 && b.y < ARENA.height + 20,
  );
}

function collideBulletsWithWisps(world) {
  const deadBullets = new Set();
  const deadWisps = new Set();
  for (let bi = 0; bi < world.bullets.length; bi++) {
    const b = world.bullets[bi];
    for (let wi = 0; wi < world.wisps.length; wi++) {
      if (deadWisps.has(wi)) continue;
      const w = world.wisps[wi];
      const dx = b.x - w.x;
      const dy = b.y - w.y;
      const hit = w.radius + b.radius;
      if (dx * dx + dy * dy < hit * hit) {
        deadBullets.add(bi);
        w.hp -= 1;
        w.hitFlash = 0.12;
        spawnExplosion(world, b.x, b.y, '#ffd27a', 4, 90);
        if (w.hp <= 0) {
          deadWisps.add(wi);
          awardKill(world, w);
        }
        break;
      }
    }
  }
  world.bullets = world.bullets.filter((_, i) => !deadBullets.has(i));
  world.wisps = world.wisps.filter((_, i) => !deadWisps.has(i));
}

function collideWispsWithLighthouse(world) {
  const eaten = new Set();
  for (let i = 0; i < world.wisps.length; i++) {
    const w = world.wisps[i];
    const dx = w.x - ARENA.lighthouseX;
    const dy = w.y - ARENA.lighthouseY;
    const hit = ARENA.lighthouseRadius + w.radius * 0.5;
    if (dx * dx + dy * dy < hit * hit) {
      eaten.add(i);
      damageLighthouse(world, w);
      if (world.phase !== 'playing') return;
    }
  }
  world.wisps = world.wisps.filter((_, i) => !eaten.has(i));
}

function collidePlayerWithPickups(world) {
  const p = world.player;
  const taken = new Set();
  for (let i = 0; i < world.pickups.length; i++) {
    const pk = world.pickups[i];
    const dx = p.x - pk.x;
    const dy = p.y - pk.y;
    const hit = PLAYER.radius + pk.radius + 4;
    if (dx * dx + dy * dy < hit * hit) {
      taken.add(i);
      applyPickup(world, pk.kind);
    }
  }
  world.pickups = world.pickups.filter((_, i) => !taken.has(i));
}

function applyPickup(world, kind) {
  if (kind === 'shield') {
    world.shieldSeconds = PICKUPS.shield.seconds;
    addPopup(world, world.player.x, world.player.y - 24, 'SHIELD UP', '#4dd8ff');
  } else if (kind === 'rapid') {
    world.rapidSeconds = PICKUPS.rapid.seconds;
    addPopup(world, world.player.x, world.player.y - 24, 'RAPID FIRE', '#ffe14d');
  } else if (kind === 'heart') {
    world.integrity = Math.min(LIGHTHOUSE.maxIntegrity + 2, world.integrity + 1);
    addPopup(world, world.player.x, world.player.y - 24, '+1 LIGHT', '#ff5e7a');
  }
  playPickupSound(kind);
}

function updateParticlesAndPopups(world, dt) {
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.92;
    pt.vy *= 0.92;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const pop of world.popups) {
    pop.y -= 34 * dt;
    pop.life -= dt;
  }
  world.popups = world.popups.filter((pop) => pop.life > 0);
}

function updateWaveSpawning(world, dt) {
  if (!world.waveActive) return;
  if (world.waveSpawned < world.waveToSpawn) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      world.spawnTimer = world.spawnInterval;
      world.waveSpawned += 1;
      spawnWisp(world);
    }
  } else if (world.wisps.length === 0) {
    world.waveActive = false;
    const bonus = SCORING.waveClearBonusPerWave * world.wave;
    world.score += bonus;
    addPopup(world, ARENA.lighthouseX, ARENA.lighthouseY - 70, 'WAVE CLEAR +' + bonus, '#7dff9e');
    setTimeout(() => {
      if (world.phase === 'playing') startWave(world, world.wave + 1);
    }, 1400);
  }
}

// Advance one simulation step. dt is clamped by the caller.
export function updateWorld(world, input, dt) {
  world.time += dt;
  if (world.shake > 0) world.shake -= dt;
  if (world.flashRed > 0) world.flashRed -= dt;
  if (world.waveBannerTimer > 0) world.waveBannerTimer -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.shieldSeconds > 0) world.shieldSeconds -= dt;
  if (world.rapidSeconds > 0) world.rapidSeconds -= dt;
  if (world.phase !== 'playing') {
    updateParticlesAndPopups(world, dt);
    return;
  }
  movePlayer(world, input, dt);
  moveWisps(world, dt);
  moveBullets(world, dt);
  collideBulletsWithWisps(world);
  collideWispsWithLighthouse(world);
  if (world.phase !== 'playing') return;
  collidePlayerWithPickups(world);
  updateParticlesAndPopups(world, dt);
  updateWaveSpawning(world, dt);
}

export function wispsRemaining(world) {
  return world.wisps.length + (world.waveToSpawn - world.waveSpawned);
}
