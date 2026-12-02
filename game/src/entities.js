// entities.js — everything that lives in the garden: the moth, the dew it
// gathers, the golden firefly, the bats and spiders that hunt it, the webs
// that slow it, and the sparkle particles. Plain objects, no classes, so the
// game loop can create and discard them cheaply every wave.

import {
  GAME_WIDTH, GAME_HEIGHT, MOTH_RADIUS, MOTH_TOP_SPEED, MOTH_ACCEL, MOTH_DRAG,
  DASH_SPEED, DASH_TIME, DASH_COOLDOWN, INVULNERABLE_TIME,
  batCountForWave, spiderCountForWave, webCountForWave, batSpeedForWave,
  createSeededRandom,
} from './config.js';

export function createMoth() {
  return {
    x: GAME_WIDTH / 2,
    y: GAME_HEIGHT / 2 + 60,
    vx: 0,
    vy: 0,
    radius: MOTH_RADIUS,
    facing: 1,
    flap: 0,
    dashTime: 0,
    dashCooldown: 0,
    dashX: 0,
    dashY: 0,
    invulnerable: 0,
  };
}

export function createDew(rng) {
  return {
    x: 40 + rng() * (GAME_WIDTH - 80),
    y: 90 + rng() * (GAME_HEIGHT - 180),
    radius: 9,
    phase: rng() * Math.PI * 2,
    bob: 0,
  };
}

export function createFirefly(rng) {
  return {
    x: 60 + rng() * (GAME_WIDTH - 120),
    y: 100 + rng() * (GAME_HEIGHT - 220),
    radius: 11,
    vx: 0,
    vy: 0,
    wander: rng() * Math.PI * 2,
    phase: rng() * Math.PI * 2,
    speed: 150 + rng() * 60,
  };
}

export function createBat(rng, wave) {
  const fromLeft = rng() < 0.5;
  return {
    x: fromLeft ? -40 : GAME_WIDTH + 40,
    y: 70 + rng() * (GAME_HEIGHT - 220),
    radius: 20,
    dir: fromLeft ? 1 : -1,
    speed: batSpeedForWave(wave) * (0.85 + rng() * 0.3),
    baseY: 0,
    phase: rng() * Math.PI * 2,
    amp: 30 + rng() * 45,
    flap: rng() * Math.PI * 2,
  };
}

export function createSpider(rng) {
  const x = 50 + rng() * (GAME_WIDTH - 100);
  return {
    x,
    anchorX: x,
    y: -20,
    radius: 15,
    threadTop: 0,
    speed: 34 + rng() * 22,
    swayPhase: rng() * Math.PI * 2,
    state: 'descend',
    pause: 0,
  };
}

export function createWeb(rng) {
  return {
    x: 80 + rng() * (GAME_WIDTH - 160),
    y: 110 + rng() * (GAME_HEIGHT - 240),
    radius: 46 + rng() * 22,
    phase: rng() * Math.PI * 2,
  };
}

export function createParticle(x, y, color, count, speed) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, max: 0.9, color, size: 2 + Math.random() * 3 });
  }
  return parts;
}

export function circlesOverlap(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}

// A fresh wave: dew to collect, bats crossing, spiders dropping, webs waiting.
export function spawnWaveEntities(wave, seed) {
  const rng = createSeededRandom(seed + wave * 7919);
  const dew = [];
  const dewCount = 7 + wave;
  for (let i = 0; i < dewCount; i++) dew.push(createDew(rng));
  const bats = [];
  for (let i = 0; i < batCountForWave(wave); i++) {
    const bat = createBat(rng, wave);
    bat.baseY = bat.y;
    bats.push(bat);
  }
  const spiders = [];
  for (let i = 0; i < spiderCountForWave(wave); i++) spiders.push(createSpider(rng));
  const webs = [];
  for (let i = 0; i < webCountForWave(wave); i++) webs.push(createWeb(rng));
  const firefly = wave >= 1 ? createFirefly(rng) : null;
  return { dew, bats, spiders, webs, firefly };
}

// The moth answers the keys in the same frame: accelerate, drag, clamp.
export function updateMoth(moth, dir, dt, inWeb) {
  const accel = inWeb ? MOTH_ACCEL * 0.45 : MOTH_ACCEL;
  const top = inWeb ? MOTH_TOP_SPEED * 0.45 : MOTH_TOP_SPEED;
  if (moth.dashTime > 0) {
    moth.dashTime -= dt;
    moth.vx = moth.dashX * DASH_SPEED;
    moth.vy = moth.dashY * DASH_SPEED;
  } else {
    moth.vx += dir.x * accel * dt;
    moth.vy += dir.y * accel * dt;
    const drag = Math.exp(-MOTH_DRAG * dt);
    moth.vx *= drag;
    moth.vy *= drag;
    const speed = Math.hypot(moth.vx, moth.vy);
    if (speed > top) {
      moth.vx = (moth.vx / speed) * top;
      moth.vy = (moth.vy / speed) * top;
    }
  }
  moth.x += moth.vx * dt;
  moth.y += moth.vy * dt;
  if (moth.x < moth.radius) { moth.x = moth.radius; moth.vx = Math.abs(moth.vx) * 0.4; }
  if (moth.x > GAME_WIDTH - moth.radius) { moth.x = GAME_WIDTH - moth.radius; moth.vx = -Math.abs(moth.vx) * 0.4; }
  if (moth.y < moth.radius + 56) { moth.y = moth.radius + 56; moth.vy = Math.abs(moth.vy) * 0.4; }
  if (moth.y > GAME_HEIGHT - moth.radius) { moth.y = GAME_HEIGHT - moth.radius; moth.vy = -Math.abs(moth.vy) * 0.4; }
  if (Math.abs(moth.vx) > 20) moth.facing = moth.vx > 0 ? 1 : -1;
  moth.flap += dt * (8 + Math.hypot(moth.vx, moth.vy) / 28);
  if (moth.dashCooldown > 0) moth.dashCooldown -= dt;
  if (moth.invulnerable > 0) moth.invulnerable -= dt;
}

// Start a dash toward a point (the mouse cursor, in logical coordinates).
export function startDash(moth, targetX, targetY) {
  if (moth.dashCooldown > 0 || moth.dashTime > 0) return false;
  const dx = targetX - moth.x;
  const dy = targetY - moth.y;
  const len = Math.hypot(dx, dy);
  if (len < 4) return false;
  moth.dashX = dx / len;
  moth.dashY = dy / len;
  moth.dashTime = DASH_TIME;
  moth.dashCooldown = DASH_COOLDOWN;
  return true;
}

export function updateDew(dew, t) {
  dew.bob = Math.sin(t * 2 + dew.phase) * 3;
}

export function updateFirefly(fly, dt, t) {
  fly.wander += (Math.random() - 0.5) * 3.2 * dt;
  fly.vx = Math.cos(fly.wander) * fly.speed;
  fly.vy = Math.sin(fly.wander * 1.3) * fly.speed * 0.7;
  fly.x += fly.vx * dt;
  fly.y += fly.vy * dt;
  if (fly.x < 30 || fly.x > GAME_WIDTH - 30) fly.wander = Math.PI - fly.wander;
  if (fly.y < 80 || fly.y > GAME_HEIGHT - 30) fly.wander = -fly.wander;
  fly.x = Math.max(24, Math.min(GAME_WIDTH - 24, fly.x));
  fly.y = Math.max(76, Math.min(GAME_HEIGHT - 24, fly.y));
  fly.phase = t;
}

// A bat crosses the garden on a sine wave, flapping all the way.
export function updateBat(bat, dt, t) {
  bat.x += bat.dir * bat.speed * dt;
  bat.phase += dt * 2.2;
  bat.y = bat.baseY + Math.sin(bat.phase) * bat.amp;
  bat.flap += dt * 14;
  if (bat.x < -60) { bat.x = GAME_WIDTH + 50; bat.baseY = 70 + Math.random() * (GAME_HEIGHT - 220); }
  if (bat.x > GAME_WIDTH + 60) { bat.x = -50; bat.baseY = 70 + Math.random() * (GAME_HEIGHT - 220); }
}

// A spider drops on its thread, sways, waits, then climbs back up.
export function updateSpider(spider, dt, t) {
  spider.swayPhase += dt * 1.6;
  spider.x = spider.anchorX + Math.sin(spider.swayPhase) * 26;
  if (spider.state === 'descend') {
    spider.y += spider.speed * dt;
    if (spider.y > GAME_HEIGHT - 90) { spider.state = 'wait'; spider.pause = 1.4; }
  } else if (spider.state === 'wait') {
    spider.pause -= dt;
    if (spider.pause <= 0) spider.state = 'climb';
  } else {
    spider.y -= spider.speed * 1.6 * dt;
    if (spider.y < -30) {
      spider.y = -20;
      spider.anchorX = 50 + Math.random() * (GAME_WIDTH - 100);
      spider.state = 'descend';
    }
  }
  spider.threadTop = 0;
}

export function updateParticles(parts, dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    if (p.life <= 0) parts.splice(i, 1);
  }
}

// Mark the moth hit: brief invulnerability so one bat cannot eat two lives.
export function applyHit(moth) {
  moth.invulnerable = INVULNERABLE_TIME;
  moth.vx = -moth.vx * 0.5;
  moth.vy = -moth.vy * 0.5;
}
