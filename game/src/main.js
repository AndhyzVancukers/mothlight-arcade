// main.js — the game itself: the loop, the state machine (title, playing,
// game over), the scoring and combo rules, the wave ladder, and the reason
// every death is shown. It wires input, audio, entities and render together.

import {
  GAME_WIDTH, GAME_HEIGHT, COLORS, START_LIVES, DEW_POINTS, FIREFLY_POINTS,
  COMBO_WINDOW, COMBO_STEP, MAX_MULTIPLIER, dewQuotaForWave,
} from './config.js';
import { InputTracker } from './input.js';
import { AudioEngine } from './audio.js';
import {
  createMoth, createDew, createFirefly, spawnWaveEntities, updateMoth, startDash,
  updateDew, updateFirefly, updateBat, updateSpider, updateParticles,
  createParticle, circlesOverlap, applyHit,
} from './entities.js';
import {
  drawBackground, drawWeb, drawDew, drawFirefly, drawBat, drawSpider,
  drawMoth, drawParticles, drawHUD, drawTitle, drawGameOver,
} from './render.js';
import { applyShotQuery } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const input = new InputTracker(canvas);
const audio = new AudioEngine();

const stars = [];
for (let i = 0; i < 90; i++) {
  stars.push({
    x: Math.random() * GAME_WIDTH,
    y: Math.random() * (GAME_HEIGHT * 0.55),
    size: Math.random() < 0.85 ? 2 : 3,
    twinkle: 0.6 + Math.random() * 1.8,
    phase: Math.random() * Math.PI * 2,
  });
}

const state = {
  mode: 'title',
  score: 0,
  lives: START_LIVES,
  wave: 1,
  bestWave: 1,
  dewCollected: 0,
  dewQuota: dewQuotaForWave(1),
  totalDew: 0,
  combo: 0,
  comboTimer: 0,
  multiplier: 1,
  moth: createMoth(),
  dew: [],
  firefly: null,
  bats: [],
  spiders: [],
  webs: [],
  particles: [],
  time: 0,
  shake: 0,
  banner: '',
  bannerTime: 0,
  deathReason: '',
  deathTime: 0,
  seed: (Math.random() * 1e9) | 0,
  dashCooldown: 0,
};

function startGame() {
  state.mode = 'playing';
  state.score = 0;
  state.lives = START_LIVES;
  state.wave = 1;
  state.bestWave = 1;
  state.dewCollected = 0;
  state.dewQuota = dewQuotaForWave(1);
  state.totalDew = 0;
  state.combo = 0;
  state.comboTimer = 0;
  state.multiplier = 1;
  state.moth = createMoth();
  state.particles = [];
  state.deathReason = '';
  state.deathTime = 0;
  state.shake = 0;
  loadWave(1);
  showBanner('WAVE 1 — Kumpulkan embun!');
}

function loadWave(wave) {
  const pack = spawnWaveEntities(wave, state.seed);
  state.dew = pack.dew;
  state.bats = pack.bats;
  state.spiders = pack.spiders;
  state.webs = pack.webs;
  state.firefly = pack.firefly;
  state.dewCollected = 0;
  state.dewQuota = dewQuotaForWave(wave);
}

function nextWave() {
  state.wave += 1;
  state.bestWave = Math.max(state.bestWave, state.wave);
  loadWave(state.wave);
  audio.waveClear();
  showBanner('WAVE ' + state.wave + ' — Lebih cepat, lebih ramai!');
}

function showBanner(text) {
  state.banner = text;
  state.bannerTime = 2.4;
}

function showDeath(reason) {
  state.deathReason = reason;
  state.deathTime = 3;
}

function addScore(base) {
  const gained = base * state.multiplier;
  state.score += gained;
  return gained;
}

function bumpCombo() {
  state.combo += 1;
  state.comboTimer = COMBO_WINDOW;
  state.multiplier = Math.min(1 + Math.floor(state.combo / COMBO_STEP), MAX_MULTIPLIER);
}

function loseLife(reason) {
  if (state.moth.invulnerable > 0 || state.mode !== 'playing') return;
  state.lives -= 1;
  state.combo = 0;
  state.multiplier = 1;
  state.comboTimer = 0;
  applyHit(state.moth);
  state.shake = 14;
  audio.hit();
  state.particles.push(...createParticle(state.moth.x, state.moth.y, COLORS.danger, 26, 260));
  if (state.lives <= 0) {
    state.mode = 'gameover';
    showDeath(reason);
    audio.gameOver();
    announce('Game over. Skor akhir ' + state.score + ', wave ' + state.bestWave + '.');
  } else {
    showDeath(reason);
    announce(reason + ' Nyawa tersisa ' + state.lives + '.');
  }
}

function mothInWeb() {
  for (const web of state.webs) {
    const dx = state.moth.x - web.x;
    const dy = state.moth.y - web.y;
    if (dx * dx + dy * dy < web.radius * web.radius) return true;
  }
  return false;
}

function updatePlaying(dt) {
  const moth = state.moth;
  const dir = input.moveDirection();
  updateMoth(moth, dir, dt, mothInWeb());
  if (input.consumeDash()) {
    const scale = canvas.width / canvas.getBoundingClientRect().width;
    const tx = input.mouse.x * scale;
    const ty = input.mouse.y * scale;
    if (startDash(moth, tx, ty)) {
      audio.dash();
      state.particles.push(...createParticle(moth.x, moth.y, COLORS.mothGlow, 10, 160));
    }
  }
  state.dashCooldown = Math.max(0, moth.dashCooldown);

  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
      state.multiplier = 1;
    }
  }

  for (const drop of state.dew) updateDew(drop, state.time);
  if (state.firefly) updateFirefly(state.firefly, dt, state.time);
  for (const bat of state.bats) updateBat(bat, dt, state.time);
  for (const spider of state.spiders) updateSpider(spider, dt, state.time);
  updateParticles(state.particles, dt);

  // Dew: collect it, chain the combo, watch the quota.
  for (let i = state.dew.length - 1; i >= 0; i--) {
    const drop = state.dew[i];
    if (circlesOverlap(moth, { x: drop.x, y: drop.y + drop.bob, radius: drop.radius })) {
      state.dew.splice(i, 1);
      bumpCombo();
      addScore(DEW_POINTS);
      state.dewCollected += 1;
      state.totalDew += 1;
      audio.collect(state.combo);
      state.particles.push(...createParticle(drop.x, drop.y, COLORS.dew, 12, 150));
      state.dew.push(createDew(Math.random));
      if (state.dewCollected >= state.dewQuota) nextWave();
    }
  }

  // The golden firefly: fast, worth five dew, and it flees.
  if (state.firefly && circlesOverlap(moth, state.firefly)) {
    addScore(FIREFLY_POINTS);
    audio.firefly();
    state.particles.push(...createParticle(state.firefly.x, state.firefly.y, COLORS.firefly, 22, 220));
    state.firefly = createFirefly(Math.random);
  }

  // Hunters: a bat clips the wing, a spider drops onto it.
  if (moth.invulnerable <= 0) {
    for (const bat of state.bats) {
      if (circlesOverlap(moth, bat)) {
        loseLife('Sayapmu tersenggol kelelawar!');
        break;
      }
    }
    if (state.mode === 'playing') {
      for (const spider of state.spiders) {
        if (circlesOverlap(moth, spider)) {
          loseLife('Laba-laba menjatuhkanmu dari benangnya!');
          break;
        }
      }
    }
  }

  if (state.bannerTime > 0) state.bannerTime -= dt;
  if (state.deathTime > 0) state.deathTime -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 40);
}

function announce(text) {
  statusLine.textContent = text;
}

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT);
  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;
  canvas.style.width = Math.floor(GAME_WIDTH * scale) + 'px';
  canvas.style.height = Math.floor(GAME_HEIGHT * scale) + 'px';
}

function draw() {
  ctx.save();
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  if (state.mode === 'title') {
    drawTitle(ctx, state.time, stars);
    drawMoth(ctx, { ...state.moth, x: GAME_WIDTH / 2, y: 480, flap: state.time * 10, invulnerable: 0, facing: 1 }, state.time);
  } else {
    drawBackground(ctx, state.time, stars);
    for (const web of state.webs) drawWeb(ctx, web, state.time);
    for (const drop of state.dew) drawDew(ctx, drop, state.time);
    if (state.firefly) drawFirefly(ctx, state.firefly, state.time);
    for (const bat of state.bats) drawBat(ctx, bat);
    for (const spider of state.spiders) drawSpider(ctx, spider);
    drawMoth(ctx, state.moth, state.time);
    drawParticles(ctx, state.particles);
    drawHUD(ctx, state);
    if (state.mode === 'gameover') drawGameOver(ctx, state);
  }
  ctx.restore();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;

  if (state.mode === 'title') {
    if (input.consumeAnyKey()) {
      audio.unlock();
      startGame();
    }
  } else if (state.mode === 'playing') {
    if (input.consumeRestart()) {
      startGame();
    } else {
      updatePlaying(dt);
    }
  } else if (state.mode === 'gameover') {
    updateParticles(state.particles, dt);
    if (state.deathTime > 0) state.deathTime -= dt;
    if (input.consumeRestart() || input.consumeDash()) {
      audio.unlock();
      startGame();
    }
  }
  if (input.pressed.has('KeyM')) {
    input.pressed.delete('KeyM');
    audio.toggleMute();
  }
  draw();
  requestAnimationFrame(frame);
}

// Debug hooks for the screenshot driver and the play-test: staging states
// (?shot=...) and a read-only view of the game for automated checks.
window.__moth = {
  get mode() { return state.mode; },
  get score() { return state.score; },
  get lives() { return state.lives; },
  get wave() { return state.wave; },
  get dewCollected() { return state.dewCollected; },
  get multiplier() { return state.multiplier; },
  get deathReason() { return state.deathReason; },
  mothPosition() { return { x: state.moth.x, y: state.moth.y }; },
  dewPositions() { return state.dew.map((d) => ({ x: d.x, y: d.y })); },
  batPositions() { return state.bats.map((b) => ({ x: b.x, y: b.y })); },
  teleport(x, y) { state.moth.x = x; state.moth.y = y; state.moth.vx = 0; state.moth.vy = 0; },
  forceHit(reason) { state.moth.invulnerable = 0; loseLife(reason); },
  start() { audio.unlock(); startGame(); },
};

resizeCanvas();
window.addEventListener('resize', resizeCanvas);
applyShotQuery(state, { startGame, loadWave, showBanner, showDeath }, stars);
requestAnimationFrame(frame);
