// EMBERFALL renderer: every pixel the player sees, drawn on one canvas.
// One job: turn world state into a readable neon scene. No logic lives here.

import { ARENA, PLAYER, WISP_KINDS, PICKUPS, COLORS } from './config.js';
import { wispsRemaining } from './world.js';

function drawBackground(ctx, world) {
  const g = ctx.createRadialGradient(
    ARENA.lighthouseX, ARENA.lighthouseY, 40,
    ARENA.lighthouseX, ARENA.lighthouseY, 620,
  );
  g.addColorStop(0, '#131a3d');
  g.addColorStop(0.55, '#0a1030');
  g.addColorStop(1, COLORS.background);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  for (const s of world.stars) {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(world.time * s.speed + s.twinkle));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillStyle = COLORS.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Faint ember rain drifting down the night, purely decorative.
  ctx.save();
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 24; i++) {
    const x = (i * 97 + world.time * 12) % ARENA.width;
    const y = (i * 173 + world.time * 34) % ARENA.height;
    ctx.fillStyle = i % 3 === 0 ? '#ffb347' : '#ff5e3a';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
}

function drawLighthouseBeam(ctx, world) {
  const cx = ARENA.lighthouseX;
  const cy = ARENA.lighthouseY;
  const angle = world.time * 0.55;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  const beam = ctx.createLinearGradient(0, 0, ARENA.lighthouseGlow + 90, 0);
  beam.addColorStop(0, 'rgba(255, 233, 168, 0.30)');
  beam.addColorStop(1, 'rgba(255, 233, 168, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(ARENA.lighthouseGlow + 90, -46);
  ctx.lineTo(ARENA.lighthouseGlow + 90, 46);
  ctx.closePath();
  ctx.fill();
  ctx.rotate(Math.PI);
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(ARENA.lighthouseGlow + 90, -46);
  ctx.lineTo(ARENA.lighthouseGlow + 90, 46);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Warm halo around the tower.
  const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, ARENA.lighthouseGlow);
  halo.addColorStop(0, 'rgba(255, 190, 90, 0.28)');
  halo.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, ARENA.lighthouseGlow, 0, Math.PI * 2);
  ctx.fill();

  if (world.shieldSeconds > 0) {
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(world.time * 6);
    ctx.strokeStyle = '#4dd8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, ARENA.lighthouseRadius + 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawLighthouseTower(ctx, world) {
  const cx = ARENA.lighthouseX;
  const cy = ARENA.lighthouseY;
  const flicker = 0.85 + 0.15 * Math.sin(world.time * 9);
  ctx.save();
  // Tower body: striped keeper's tower.
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy + 34);
  ctx.lineTo(cx - 18, cy - 26);
  ctx.lineTo(cx + 18, cy - 26);
  ctx.lineTo(cx + 26, cy + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff5e3a';
  ctx.beginPath();
  ctx.moveTo(cx - 23, cy + 12);
  ctx.lineTo(cx - 20, cy - 8);
  ctx.lineTo(cx + 20, cy - 8);
  ctx.lineTo(cx + 23, cy + 12);
  ctx.closePath();
  ctx.fill();
  // Lamp room and flame.
  ctx.fillStyle = '#2a2f45';
  ctx.fillRect(cx - 16, cy - 44, 32, 18);
  const flame = ctx.createRadialGradient(cx, cy - 34, 2, cx, cy - 34, 18);
  flame.addColorStop(0, `rgba(255, 246, 200, ${flicker})`);
  flame.addColorStop(0.5, `rgba(255, 180, 60, ${0.8 * flicker})`);
  flame.addColorStop(1, 'rgba(255, 90, 0, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.arc(cx, cy - 34, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(cx, cy - 34, 6, 0, Math.PI * 2);
  ctx.fill();
  // Base rock.
  ctx.fillStyle = '#3a3f5c';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 36, 46, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWisp(ctx, world, w) {
  const def = WISP_KINDS[w.kind];
  const flicker = 0.8 + 0.2 * Math.sin(world.time * 11 + w.wobblePhase * 3);
  const glow = ctx.createRadialGradient(w.x, w.y, 1, w.x, w.y, w.radius * 2.4);
  glow.addColorStop(0, def.color);
  glow.addColorStop(0.45, def.glow);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.globalAlpha = flicker;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(w.x, w.y, w.radius * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Hot core.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(w.x, w.y, Math.max(3, w.radius * 0.42), 0, Math.PI * 2);
  ctx.fill();
  // Eyes: the nearest threat must read at a glance.
  ctx.fillStyle = '#1a0b00';
  const eyeOff = w.radius * 0.34;
  const eyeR = Math.max(1.6, w.radius * 0.13);
  ctx.beginPath();
  ctx.arc(w.x - eyeOff, w.y - eyeOff * 0.5, eyeR, 0, Math.PI * 2);
  ctx.arc(w.x + eyeOff, w.y - eyeOff * 0.5, eyeR, 0, Math.PI * 2);
  ctx.fill();
  // Hit flash and health pips for tough wisps.
  if (w.hitFlash > 0) {
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (w.maxHp > 1) {
    ctx.fillStyle = '#0b0b18';
    ctx.fillRect(w.x - w.radius, w.y - w.radius - 10, w.radius * 2, 4);
    ctx.fillStyle = '#ff5e7a';
    ctx.fillRect(w.x - w.radius, w.y - w.radius - 10, (w.radius * 2 * w.hp) / w.maxHp, 4);
  }
  ctx.restore();
}

function drawPlayerKeeper(ctx, world) {
  const p = world.player;
  ctx.save();
  // Lantern trail behind the keeper.
  for (let i = 0; i < p.trail.length; i++) {
    const t = p.trail[i];
    ctx.globalAlpha = 0.28 * (1 - i / p.trail.length);
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(t.x, t.y, PLAYER.radius * (1 - i / (p.trail.length * 1.6)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Glow.
  const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 46);
  glow.addColorStop(0, 'rgba(255, 210, 122, 0.5)');
  glow.addColorStop(1, 'rgba(255, 210, 122, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 46, 0, Math.PI * 2);
  ctx.fill();
  // Keeper body.
  ctx.fillStyle = '#2f6db3';
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#bfe0ff';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Lantern gun barrel toward the aim.
  const bx = p.x + Math.cos(p.aimAngle) * (PLAYER.radius + 10);
  const by = p.y + Math.sin(p.aimAngle) * (PLAYER.radius + 10);
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(p.aimAngle) * PLAYER.radius, p.y + Math.sin(p.aimAngle) * PLAYER.radius);
  ctx.lineTo(bx, by);
  ctx.stroke();
  // Face: two bright eyes toward the aim.
  ctx.fillStyle = '#ffffff';
  const ex = Math.cos(p.aimAngle);
  const ey = Math.sin(p.aimAngle);
  const px = -ey;
  const py = ex;
  ctx.beginPath();
  ctx.arc(p.x + ex * 5 + px * 5, p.y + ey * 5 + py * 5, 2.4, 0, Math.PI * 2);
  ctx.arc(p.x + ex * 5 - px * 5, p.y + ey * 5 - py * 5, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBullets(ctx, world) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const b of world.bullets) {
    const tx = b.x - b.vx * 0.028;
    const ty = b.y - b.vy * 0.028;
    ctx.strokeStyle = 'rgba(255, 233, 168, 0.35)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPickups(ctx, world) {
  for (const pk of world.pickups) {
    const def = PICKUPS[pk.kind];
    const bob = Math.sin(world.time * 4 + pk.born * 5) * 3;
    const y = pk.y + bob;
    const pulse = 1 + 0.12 * Math.sin(world.time * 6);
    ctx.save();
    const glow = ctx.createRadialGradient(pk.x, y, 1, pk.x, y, 30);
    glow.addColorStop(0, def.color);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pk.x, y, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b0b18';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pk.x, y, pk.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pk.kind === 'shield' ? 'S' : pk.kind === 'rapid' ? 'R' : '+', pk.x, y + 0.5);
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPopups(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pop of world.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.font = 'bold 16px Verdana, sans-serif';
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}

function drawHearts(ctx, x, y, count, maxCount) {
  ctx.save();
  for (let i = 0; i < maxCount; i++) {
    const hx = x + i * 26;
    const lit = i < count;
    ctx.fillStyle = lit ? '#ff5e7a' : 'rgba(255, 94, 122, 0.22)';
    ctx.beginPath();
    ctx.moveTo(hx, y + 7);
    ctx.bezierCurveTo(hx - 9, y - 2, hx - 5, y - 10, hx, y - 4);
    ctx.bezierCurveTo(hx + 5, y - 10, hx + 9, y - 2, hx, y + 7);
    ctx.fill();
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  const w = ARENA.width;
  ctx.save();
  // Top bar: score dead centre, lives top-left, wave top-right.
  ctx.textBaseline = 'top';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', w / 2 - 62, 10);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.scoreText;
  ctx.font = 'bold 34px Verdana, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), w / 2, 20);

  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('LIGHT', 18, 10);
  drawHearts(ctx, 26, 30, world.integrity, Math.max(3, world.integrity));

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('WAVE', w - 18, 10);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 34px Verdana, sans-serif';
  ctx.fillText(String(world.wave), w - 18, 20);

  // Second row: combo, wisps left, active timers.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px Verdana, sans-serif';
  let lineY = 66;
  if (world.combo >= 2) {
    ctx.fillStyle = '#ffe14d';
    ctx.fillText('COMBO x' + Math.min(world.combo, 5) + '  (' + world.combo + ' KILLS)', 18, lineY);
    lineY += 18;
  }
  if (world.shieldSeconds > 0) {
    ctx.fillStyle = '#4dd8ff';
    ctx.fillText('SHIELD ' + Math.ceil(world.shieldSeconds) + 's', 18, lineY);
    lineY += 18;
  }
  if (world.rapidSeconds > 0) {
    ctx.fillStyle = '#ffe14d';
    ctx.fillText('RAPID ' + Math.ceil(world.rapidSeconds) + 's', 18, lineY);
    lineY += 18;
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText('WISPS LEFT: ' + wispsRemaining(world), w - 18, 66);
  ctx.fillText('KILLS: ' + world.kills, w - 18, 84);

  // Wave banner.
  if (world.waveBannerTimer > 0) {
    ctx.globalAlpha = Math.min(1, world.waveBannerTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 44px Verdana, sans-serif';
    ctx.fillText(world.waveBannerText, w / 2, 150);
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('DEFEND THE LIGHTHOUSE', w / 2, 202);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawTitleScreen(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 6, 15, 0.62)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 72px Verdana, sans-serif';
  ctx.fillText('EMBERFALL', ARENA.width / 2, 130);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText('PENJAGA MERCUSUAR TERAKHIR', ARENA.width / 2, 210);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillText('The last lighthouse burns in the dark. Fire wisps swarm from the night —', ARENA.width / 2, 262);
  ctx.fillText('hold the line, chain your kills, and keep the light alive.', ARENA.width / 2, 286);
  ctx.fillStyle = '#e8e2d4';
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillText('WASD / ARROWS — MOVE      MOUSE — AIM      CLICK / HOLD — SHOOT', ARENA.width / 2, 340);
  ctx.fillText('Pick up SHIELD, RAPID FIRE and +1 LIGHT. Chain kills for COMBO x5.', ARENA.width / 2, 368);
  const blink = 0.55 + 0.45 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText('CLICK TO START', ARENA.width / 2, 440);
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText('SCORE top centre · LIGHT (lives) top-left · WAVE top-right · R restarts', ARENA.width / 2, 500);
  ctx.restore();
}

function drawGameOverScreen(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 6, 15, 0.72)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff3b30';
  ctx.font = 'bold 54px Verdana, sans-serif';
  ctx.fillText('THE LIGHT HAS FALLEN', ARENA.width / 2, 120);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '18px Verdana, sans-serif';
  ctx.fillText('The wisps swallowed the last lighthouse…', ARENA.width / 2, 182);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', ARENA.width / 2, 226);
  ctx.fillStyle = COLORS.scoreText;
  ctx.font = 'bold 64px Verdana, sans-serif';
  ctx.fillText(String(world.finalScore).padStart(6, '0'), ARENA.width / 2, 302);
  ctx.fillStyle = '#e8e2d4';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText('WAVE REACHED: ' + world.finalWave + '    ·    WISPS BURNED: ' + world.kills, ARENA.width / 2, 352);
  ctx.fillText('BEST COMBO: x' + Math.min(world.bestCombo, 5) + '    ·    SHOTS FIRED: ' + world.shotsFired, ARENA.width / 2, 384);
  const blink = 0.55 + 0.45 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText('PRESS R TO RESTART', ARENA.width / 2, 452);
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function renderGame(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawBackground(ctx, world);
  drawLighthouseBeam(ctx, world);
  drawPickups(ctx, world);
  drawLighthouseTower(ctx, world);
  for (const w of world.wisps) drawWisp(ctx, world, w);
  if (world.phase !== 'title') drawPlayerKeeper(ctx, world);
  drawBullets(ctx, world);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  if (world.phase === 'playing') drawHud(ctx, world);
  if (world.phase === 'title') drawTitleScreen(ctx, world);
  if (world.phase === 'gameover') {
    drawHud(ctx, world);
    drawGameOverScreen(ctx, world);
  }
  if (world.flashRed > 0) {
    ctx.globalAlpha = Math.min(0.35, world.flashRed);
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
