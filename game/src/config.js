// config.js — every number that tunes Mothlight lives here, so balancing the
// game means editing this one file and nothing else. All distances are in
// logical pixels on a 960x600 field; the canvas scales to the window.

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 600;

// The moth: a lantern moth, quick but light, so it accelerates fast and
// drifts a little when you let go of the keys.
export const MOTH_RADIUS = 15;
export const MOTH_TOP_SPEED = 330;
export const MOTH_ACCEL = 2400;
export const MOTH_DRAG = 5.2;

// The dash: a short burst toward the mouse cursor, on a short cooldown.
export const DASH_SPEED = 880;
export const DASH_TIME = 0.16;
export const DASH_COOLDOWN = 1.05;

export const START_LIVES = 3;
export const INVULNERABLE_TIME = 1.6;

// Scoring: dew is the safe staple, the golden firefly is the risky prize.
export const DEW_POINTS = 10;
export const FIREFLY_POINTS = 50;
export const COMBO_WINDOW = 2.5;
export const COMBO_STEP = 4;
export const MAX_MULTIPLIER = 5;

// A wave ends when its dew quota is collected; the next wave adds enemies.
export function dewQuotaForWave(wave) {
  return 6 + wave * 2;
}
export function batCountForWave(wave) {
  return Math.min(1 + wave, 7);
}
export function spiderCountForWave(wave) {
  return Math.min(Math.floor(wave / 2), 4);
}
export function webCountForWave(wave) {
  return Math.min(Math.floor((wave + 1) / 2), 3);
}
export function batSpeedForWave(wave) {
  return 120 + wave * 22;
}

// The night garden palette: deep indigo sky, warm lantern gold for the
// things that help you, cold red for the things that hunt you.
export const COLORS = {
  skyTop: '#0d1030',
  skyBottom: '#1c1445',
  grass: '#14291f',
  dew: '#8fe3ff',
  dewGlow: '#bff1ff',
  firefly: '#ffd94a',
  fireflyGlow: '#fff3b0',
  mothBody: '#f7e8c8',
  mothWing: '#ffe9a8',
  mothGlow: '#ffcf5e',
  bat: '#3a2b4d',
  batWing: '#241a33',
  batEye: '#ff5a5a',
  spider: '#1a1210',
  spiderEye: '#ff6b6b',
  web: '#c9d6e8',
  hudText: '#fff6d8',
  hudDim: '#9d94c7',
  danger: '#ff5a5a',
};

// A tiny seeded generator so screenshots can stage the exact same garden
// every time (?shot=...&seed=N) while real play stays unpredictable.
export function createSeededRandom(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
