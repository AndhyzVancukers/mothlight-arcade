// shots.js — staging for screenshots and play-tests, driven only by the
// URL query (?shot=title|play|wave|gameover&seed=N). Real play never passes
// a ?shot= query, so this code never runs for a player; it only arranges the
// garden so a screenshot shows the game at its best, deterministically.

import { createSeededRandom, dewQuotaForWave } from './config.js';
import { createDew, createFirefly, createBat, createSpider, createWeb } from './entities.js';

function stagePlay(state, actions, seed) {
  actions.startGame();
  const rng = createSeededRandom(seed + 101);
  state.score = 120;
  state.combo = 5;
  state.multiplier = 2;
  state.comboTimer = 2.5;
  state.dewCollected = 4;
  state.moth.x = 430;
  state.moth.y = 340;
  state.moth.vx = 120;
  state.dew = [];
  for (let i = 0; i < 8; i++) state.dew.push(createDew(rng));
  state.dew[0].x = 480;
  state.dew[0].y = 330;
  state.firefly = createFirefly(rng);
  state.firefly.x = 640;
  state.firefly.y = 240;
  state.bats = [];
  const bat = createBat(rng, 1);
  bat.x = 700;
  bat.y = 300;
  bat.baseY = 300;
  bat.dir = -1;
  state.bats.push(bat);
  const bat2 = createBat(rng, 1);
  bat2.x = 180;
  bat2.y = 180;
  bat2.baseY = 180;
  bat2.dir = 1;
  state.bats.push(bat2);
  state.spiders = [];
  state.webs = [];
  const web = createWeb(rng);
  web.x = 760;
  web.y = 430;
  state.webs.push(web);
  actions.showBanner('');
  state.bannerTime = 0;
}

function stageWave(state, actions, seed) {
  actions.startGame();
  state.wave = 4;
  state.bestWave = 4;
  state.score = 860;
  state.combo = 9;
  state.multiplier = 3;
  state.comboTimer = 2.5;
  state.dewCollected = 7;
  state.dewQuota = dewQuotaForWave(4);
  state.moth.x = 480;
  state.moth.y = 360;
  state.moth.vx = -90;
  const rng = createSeededRandom(seed + 404);
  state.dew = [];
  for (let i = 0; i < 10; i++) state.dew.push(createDew(rng));
  state.firefly = createFirefly(rng);
  state.firefly.x = 220;
  state.firefly.y = 200;
  state.bats = [];
  for (let i = 0; i < 5; i++) {
    const bat = createBat(rng, 4);
    bat.x = 120 + i * 170;
    bat.y = 150 + (i % 3) * 110;
    bat.baseY = bat.y;
    bat.dir = i % 2 === 0 ? 1 : -1;
    state.bats.push(bat);
  }
  state.spiders = [];
  for (let i = 0; i < 2; i++) {
    const spider = createSpider(rng);
    spider.anchorX = 300 + i * 360;
    spider.x = spider.anchorX;
    spider.y = 200 + i * 80;
    spider.state = 'descend';
    state.spiders.push(spider);
  }
  state.webs = [];
  for (let i = 0; i < 2; i++) {
    const web = createWeb(rng);
    web.x = 200 + i * 480;
    web.y = 440;
    state.webs.push(web);
  }
  actions.showBanner('WAVE 4 — Lebih cepat, lebih ramai!');
  state.bannerTime = 2.4;
}

function stageGameOver(state, actions) {
  actions.startGame();
  state.score = 1240;
  state.bestWave = 5;
  state.wave = 5;
  state.totalDew = 41;
  state.lives = 0;
  state.mode = 'gameover';
  state.deathReason = 'Sayapmu tersenggol kelelawar!';
  state.deathTime = 3;
  state.moth.x = 480;
  state.moth.y = 330;
  actions.showBanner('');
  state.bannerTime = 0;
}

export function applyShotQuery(state, actions, stars) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;
  const seed = Number(params.get('seed') || '1');
  state.seed = seed;
  if (shot === 'title') {
    state.mode = 'title';
  } else if (shot === 'play') {
    stagePlay(state, actions, seed);
  } else if (shot === 'wave') {
    stageWave(state, actions, seed);
  } else if (shot === 'gameover') {
    stageGameOver(state, actions);
  }
}
