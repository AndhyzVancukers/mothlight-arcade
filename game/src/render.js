// render.js — everything the player sees, drawn procedurally on one canvas:
// the indigo night garden, the glowing moth, the red-eyed hunters, and a HUD
// that stays readable when the screenshot is shrunk: a big score on top,
// lantern lives in the corner, the wave number, and a game-over score.

import { GAME_WIDTH, GAME_HEIGHT, COLORS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glowDot(ctx, x, y, radius, color, glowColor) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius * 3);
  g.addColorStop(0, glowColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBackground(ctx, t, stars) {
  const sky = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Stars, twinkling slowly.
  for (const s of stars) {
    const a = 0.35 + 0.35 * Math.sin(t * s.twinkle + s.phase);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe6ff';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  // The moon, high on the right but clear of the HUD's wave counter.
  ctx.fillStyle = '#f4ecd0';
  ctx.beginPath();
  ctx.arc(GAME_WIDTH - 120, 158, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.skyTop;
  ctx.beginPath();
  ctx.arc(GAME_WIDTH - 131, 151, 26, 0, Math.PI * 2);
  ctx.fill();

  // Rolling grass hills along the bottom, with swaying blades.
  ctx.fillStyle = COLORS.grass;
  ctx.beginPath();
  ctx.moveTo(0, GAME_HEIGHT - 70);
  ctx.quadraticCurveTo(GAME_WIDTH * 0.3, GAME_HEIGHT - 110, GAME_WIDTH * 0.6, GAME_HEIGHT - 72);
  ctx.quadraticCurveTo(GAME_WIDTH * 0.85, GAME_HEIGHT - 48, GAME_WIDTH, GAME_HEIGHT - 78);
  ctx.lineTo(GAME_WIDTH, GAME_HEIGHT);
  ctx.lineTo(0, GAME_HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#2c4a35';
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const bx = (i * 53) % GAME_WIDTH;
    const sway = Math.sin(t * 1.4 + i) * 4;
    const baseY = GAME_HEIGHT - 12 - ((i * 37) % 46);
    ctx.beginPath();
    ctx.moveTo(bx, baseY);
    ctx.quadraticCurveTo(bx + sway, baseY - 14, bx + sway * 1.6, baseY - 24);
    ctx.stroke();
  }
}

export function drawWeb(ctx, web, t) {
  const pulse = 0.5 + 0.1 * Math.sin(t * 1.2 + web.phase);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = COLORS.web;
  ctx.lineWidth = 1.4;
  for (let ring = 1; ring <= 3; ring++) {
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const r = (web.radius * ring) / 3;
      const x = web.x + Math.cos(a) * r;
      const y = web.y + Math.sin(a) * r * 0.85;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(web.x, web.y);
    ctx.lineTo(web.x + Math.cos(a) * web.radius, web.y + Math.sin(a) * web.radius * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDew(ctx, dew, t) {
  const y = dew.y + dew.bob;
  glowDot(ctx, dew.x, y, 6, COLORS.dew, 'rgba(143,227,255,0.35)');
  ctx.fillStyle = COLORS.dewGlow;
  ctx.beginPath();
  ctx.arc(dew.x - 2, y - 2, 2, 0, Math.PI * 2);
  ctx.fill();
}

export function drawFirefly(ctx, fly, t) {
  const pulse = 0.7 + 0.3 * Math.sin(t * 6 + fly.phase);
  ctx.save();
  ctx.globalAlpha = pulse;
  glowDot(ctx, fly.x, fly.y, 8, COLORS.firefly, 'rgba(255,217,74,0.45)');
  ctx.restore();
  ctx.fillStyle = '#7a5b00';
  ctx.beginPath();
  ctx.arc(fly.x - 3, fly.y - 1, 1.6, 0, Math.PI * 2);
  ctx.arc(fly.x + 3, fly.y - 1, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBat(ctx, bat) {
  const flap = Math.sin(bat.flap) * 0.55;
  ctx.save();
  ctx.translate(bat.x, bat.y);
  ctx.scale(bat.dir, 1);
  ctx.fillStyle = COLORS.batWing;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.quadraticCurveTo(-26, -16 - flap * 22, -40, -4 - flap * 18);
  ctx.quadraticCurveTo(-26, 4, -8, 4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.quadraticCurveTo(26, -16 - flap * 22, 40, -4 - flap * 18);
  ctx.quadraticCurveTo(26, 4, 8, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.bat;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -8);
  ctx.lineTo(-4, -18);
  ctx.lineTo(0, -9);
  ctx.moveTo(8, -8);
  ctx.lineTo(4, -18);
  ctx.lineTo(0, -9);
  ctx.fill();
  ctx.fillStyle = COLORS.batEye;
  ctx.beginPath();
  ctx.arc(-5, -2, 2.4, 0, Math.PI * 2);
  ctx.arc(5, -2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSpider(ctx, spider) {
  ctx.save();
  ctx.strokeStyle = 'rgba(201,214,232,0.8)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(spider.anchorX, spider.threadTop);
  ctx.lineTo(spider.x, spider.y);
  ctx.stroke();
  ctx.translate(spider.x, spider.y);
  ctx.strokeStyle = COLORS.spider;
  ctx.lineWidth = 2;
  for (let leg = 0; leg < 4; leg++) {
    const spread = -0.9 + leg * 0.6;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(-16, -8 + leg * 6);
    ctx.moveTo(6, 0);
    ctx.lineTo(16, -8 + leg * 6);
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.spider;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.spiderEye;
  ctx.beginPath();
  ctx.arc(-4, 4, 2, 0, Math.PI * 2);
  ctx.arc(4, 4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawMoth(ctx, moth, t) {
  const blink = moth.invulnerable > 0 && Math.floor(t * 14) % 2 === 0;
  ctx.save();
  ctx.translate(moth.x, moth.y);
  if (blink) ctx.globalAlpha = 0.35;
  const flap = Math.sin(moth.flap) * 0.75;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 52);
  glow.addColorStop(0, 'rgba(255,207,94,0.5)');
  glow.addColorStop(1, 'rgba(255,207,94,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(moth.facing, 1);
  ctx.fillStyle = COLORS.mothWing;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * flap * 0.5 - side * 0.25);
    ctx.beginPath();
    ctx.ellipse(-2, side * 13, 17, 9, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180,120,40,0.55)';
    ctx.beginPath();
    ctx.arc(-8, side * 15, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.mothWing;
    ctx.restore();
  }
  ctx.fillStyle = COLORS.mothBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.mothBody;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(10, -3);
  ctx.quadraticCurveTo(18, -10, 22, -8);
  ctx.moveTo(10, 3);
  ctx.quadraticCurveTo(18, 10, 22, 8);
  ctx.stroke();
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.arc(8, -2, 1.8, 0, Math.PI * 2);
  ctx.arc(8, 2, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawParticles(ctx, parts) {
  for (const p of parts) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// One little lantern per life, top-left, glowing while it lasts.
export function drawLantern(ctx, x, y, lit) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 22);
    g.addColorStop(0, 'rgba(255,207,94,0.55)');
    g.addColorStop(1, 'rgba(255,207,94,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = lit ? '#ffd94a' : '#3a3450';
  roundRect(ctx, -7, -10, 14, 20, 4);
  ctx.fill();
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(-9, -13, 18, 4);
  ctx.fillRect(-9, 10, 18, 4);
  ctx.restore();
}

export function drawHUD(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.shadowColor = 'rgba(255,207,94,0.65)';
  ctx.shadowBlur = 14;
  ctx.fillText(String(state.score).padStart(6, '0'), GAME_WIDTH / 2, 48);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('SKOR', GAME_WIDTH / 2, 66);

  ctx.textAlign = 'left';
  for (let i = 0; i < 3; i++) {
    drawLantern(ctx, 34 + i * 34, 34, i < state.lives);
  }
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('NYAWA', 22, 62);

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('WAVE ' + state.wave, GAME_WIDTH - 22, 42);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('EMBUN ' + state.dewCollected + '/' + state.dewQuota, GAME_WIDTH - 22, 62);

  if (state.multiplier > 1) {
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.firefly;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('KOMBO x' + state.multiplier, GAME_WIDTH / 2, 94);
  }

  if (state.dashCooldown > 0 && state.dashCooldown < 1.05) {
    const w = 90;
    const frac = 1 - state.dashCooldown / 1.05;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, GAME_WIDTH / 2 - w / 2, 104, w, 6, 3);
    ctx.fill();
    ctx.fillStyle = COLORS.mothGlow;
    roundRect(ctx, GAME_WIDTH / 2 - w / 2, 104, w * frac, 6, 3);
    ctx.fill();
  }

  if (state.banner) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, state.bannerTime * 2);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 38px Georgia, serif';
    ctx.shadowColor = 'rgba(255,207,94,0.8)';
    ctx.shadowBlur = 18;
    ctx.fillText(state.banner, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  // The death reason shows while playing; the game-over screen says it
  // itself, so it is not repeated there.
  if (state.deathReason && state.mode === 'playing') {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, state.deathTime * 2);
    ctx.fillStyle = COLORS.danger;
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(state.deathReason, GAME_WIDTH / 2, GAME_HEIGHT - 110);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawTitle(ctx, t, stars) {
  drawBackground(ctx, t, stars);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.shadowColor = 'rgba(255,207,94,0.9)';
  ctx.shadowBlur = 30;
  ctx.fillText('MOTHLIGHT', GAME_WIDTH / 2, 190);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillStyle = '#e8ddff';
  ctx.fillText('Seekor ngengat lentera di taman malam', GAME_WIDTH / 2, 232);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('Kumpulkan embun cahaya  •  Kejar kunang-kunang emas  •  Hindari kelelawar & laba-laba', GAME_WIDTH / 2, 300);
  ctx.fillText('WASD / Panah bergerak  •  Klik mouse = dash  •  R = restart  •  M = bisu', GAME_WIDTH / 2, 330);
  const pulse = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.firefly;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('Klik atau tekan tombol apa saja untuk mulai', GAME_WIDTH / 2, 420);
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,8,24,0.72)';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.shadowColor = 'rgba(255,90,90,0.7)';
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', GAME_WIDTH / 2, 180);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('Skor akhir: ' + state.score, GAME_WIDTH / 2, 250);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#e8ddff';
  ctx.fillText('Wave terbaik: ' + state.bestWave + '   •   Embun dikumpulkan: ' + state.totalDew, GAME_WIDTH / 2, 292);
  if (state.deathReason) {
    ctx.fillStyle = COLORS.danger;
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText(state.deathReason, GAME_WIDTH / 2, 334);
  }
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.firefly;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('Tekan R atau klik untuk main lagi', GAME_WIDTH / 2, 420);
  ctx.globalAlpha = 1;
  ctx.restore();
}
