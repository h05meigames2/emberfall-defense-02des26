// EMBERFALL entry point: game loop, phase machine and demo hooks.
// One job: wire input + world + render together and keep the frame loop alive.
// Demo hooks (?demo=play / ?demo=over / ?demo=title) exist so the game can be
// screenshotted in each of its states; they change no rules of play.

import { createWorld, startGame, startWave, updateWorld } from './world.js';
import { renderGame } from './render.js';
import { createInput, consumePress, clearPresses } from './input.js';
import { ensureAudio, toggleMute, playGameOverSound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const world = createWorld();

function readDemoMode() {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('demo') || '';
  } catch (_err) {
    return '';
  }
}

function applyDemoMode(mode) {
  if (mode === 'play') {
    startGame(world);
    startWave(world, 3);
    // Pre-seed a busy mid-wave scene so the first frame is already dense.
    world.score = 2450;
    world.kills = 17;
    world.combo = 4;
    world.bestCombo = 4;
    world.comboTimer = 2.0;
    world.shotsFired = 96;
    // A demo shield keeps the lighthouse alive while the cover is shot.
    world.shieldSeconds = 9;
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 300 + Math.random() * 140;
      world.wisps.push({
        kind: i % 5 === 0 ? 'brute' : i % 3 === 0 ? 'ember' : 'wisp',
        x: 480 + Math.cos(angle) * dist,
        y: 300 + Math.sin(angle) * dist * 0.8,
        vx: 0,
        vy: 0,
        radius: i % 5 === 0 ? 24 : i % 3 === 0 ? 10 : 15,
        hp: i % 5 === 0 ? 5 : i % 3 === 0 ? 1 : 2,
        maxHp: i % 5 === 0 ? 5 : i % 3 === 0 ? 1 : 2,
        speed: 70,
        score: 150,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: 20,
        born: world.time,
        hitFlash: 0,
      });
    }
    world.waveSpawned = 18;
    world.waveToSpawn = 21;
  } else if (mode === 'over') {
    world.phase = 'gameover';
    world.score = 12450;
    world.finalScore = 12450;
    world.finalWave = 7;
    world.wave = 7;
    world.kills = 83;
    world.bestCombo = 5;
    world.shotsFired = 412;
    world.integrity = 0;
  }
}

applyDemoMode(readDemoMode());

let lastTime = performance.now();
let wasPlaying = world.phase === 'playing';

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  if (consumePress(input, 'KeyM')) {
    toggleMute();
  }

  if (world.phase === 'title') {
    if (consumePress(input, 'MouseClick') || consumePress(input, 'Enter') || consumePress(input, 'Space')) {
      ensureAudio();
      startGame(world);
    }
    world.time += dt;
  } else if (world.phase === 'playing') {
    ensureAudio();
    updateWorld(world, input, dt);
    if (world.phase === 'gameover' && wasPlaying) {
      playGameOverSound();
    }
    if (consumePress(input, 'KeyR')) {
      startGame(world);
    }
  } else if (world.phase === 'gameover') {
    world.time += dt;
    updateWorld(world, input, dt);
    if (consumePress(input, 'KeyR') || consumePress(input, 'MouseClick')) {
      ensureAudio();
      startGame(world);
    }
  }

  wasPlaying = world.phase === 'playing';
  clearPresses(input);
  renderGame(ctx, world);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
