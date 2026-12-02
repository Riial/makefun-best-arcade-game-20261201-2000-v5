// Screenshot staging (?shot=cover|lamp|telegraph|over&seed=N). Each scene
// builds a real mid-game state with the actual simulation objects, then
// steps a few frames so the capture is a genuine render at peak tension —
// the same seed always gives the same frame.

import { spawnShadow } from './shadows.js';
import { beginNight } from './nights.js';
import { addFloater } from './scoring.js';
import { showEvent, showGameOver, hideOverlays } from './hud.js';

const STEP = 1 / 120;

function settle(state, fx, input, stepGame, seconds = 0.06) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) stepGame(state, fx, input, STEP);
}

function setScore(state, cats, chain) {
  state.score.cats = { ...cats };
  state.score.score = Object.values(cats).reduce((a, b) => a + b, 0);
  state.score.best = state.score.score;
  state.score.chain = chain;
  state.score.maxChain = Math.max(state.score.maxChain, chain);
}

function setLamp(state, input, x, dist, oil) {
  input.mouseIn = true;
  input.mouseX = x;
  input.mouseY = 140 + (1 - dist) * 420;
  state.lamp.x = x;
  state.lamp.dist = dist;
  state.lamp.oil = oil;
  state.lamp.s = 1 + 1.2 * dist;
  state.lamp.sShown = state.lamp.s;
}

/** Cover: Night 9/9, Ninth Shadow phase 2 EXPOSED, giant hero shadow
 *  mid-swing, Ogre winding up, chain x8 on the beat. */
function stageCover(state, fx, input, stepGame, hooks) {
  hooks.startRun(state);
  beginNight(state, 9);
  state.events = [];
  const boss = spawnShadow(state, 'ninth', 1);
  boss.x = 900; boss.phase = 2; boss.hp = 290; boss.st = 'exposed'; boss.t = 1.1; boss.grow = 1.1;
  const ogre = spawnShadow(state, 'ogre', -1);
  ogre.x = 300; ogre.st = 'windup'; ogre.t = 0.62; ogre.grow = 1.24;
  const dancer = spawnShadow(state, 'dancer', 1);
  dancer.x = 1080; dancer.st = 'perceive';
  state.hero.x = 560; state.hero.face = 1; state.hero.hp = 82;
  state.hero.swingT = 0.16; state.hero.swingDur = 0.5; state.hero.swingHitDone = true;
  setLamp(state, input, 560, 0.85, 38);
  state.relics = ['wick', 'gong', 'kendi'];
  state.cheer = 71;
  state.beatTimer = 0.02;
  state.stats.felled = 104;
  setScore(state, { strikes: 380000, recover: 21400, beat: 24000, interrupt: 6000, nights: 7500 }, 8);
  addFloater(state.score, 815, 252, '80×2.0×8 = 1,280');
  addFloater(state.score, 815, 220, 'ON THE BEAT +200');
  showEvent('ON THE BEAT ×8 — HEART EXPOSED!', 60000);
  settle(state, fx, input, stepGame);
}

/** Lamp: Night 2, lamp far = small quick shadow, kendi waiting, Dancer
 *  winding up — the distance mechanic in one frame. */
function stageLamp(state, fx, input, stepGame, hooks) {
  hooks.startRun(state);
  beginNight(state, 2);
  state.nightTimer = 73;
  state.nightState.quotaLeft = 3;
  const dancer = spawnShadow(state, 'dancer', 1);
  dancer.x = 860; dancer.st = 'windup'; dancer.t = 0.3; dancer.grow = 1.18;
  const ogre = spawnShadow(state, 'ogre', -1);
  ogre.x = 240; ogre.st = 'perceive';
  state.hero.x = 430; state.hero.face = 1; state.hero.hp = 100;
  setLamp(state, input, 430, 0.12, 57);
  state.kendi.active = true; state.kendi.x = 660;
  state.cheer = 64;
  state.stats.felled = 9;
  setScore(state, { strikes: 20100, recover: 1600, beat: 1800, interrupt: 300, nights: 800 }, 3);
  addFloater(state.score, 475, 300, 'SMALL SHADOW — FAST SWINGS');
  showEvent('LAMP FAR — SMALL, QUICK SHADOW', 60000);
  settle(state, fx, input, stepGame);
}

/** Telegraph: Night 4 — Ogre swelling with its fist line, Dancer
 *  interrupted mid-WINDUP, Eater closing on the lamp. */
function stageTelegraph(state, fx, input, stepGame, hooks) {
  hooks.startRun(state);
  beginNight(state, 4);
  state.nightTimer = 58;
  state.nightState.quotaLeft = 5;
  const ogre = spawnShadow(state, 'ogre', -1);
  ogre.x = 330; ogre.st = 'windup'; ogre.t = 0.55; ogre.grow = 1.21;
  const dancer = spawnShadow(state, 'dancer', 1);
  dancer.x = 780; dancer.st = 'stagger'; dancer.t = 0.2; dancer.hp = 30;
  const eater = spawnShadow(state, 'eater', 1);
  eater.x = 1010; eater.st = 'perceive';
  state.hero.x = 640; state.hero.face = 1; state.hero.hp = 88;
  state.hero.swingT = 0.2; state.hero.swingDur = 0.42; state.hero.swingHitDone = true;
  setLamp(state, input, 640, 0.55, 73);
  state.relics = ['wick'];
  state.cheer = 78;
  state.stats.felled = 38;
  setScore(state, { strikes: 81200, recover: 5400, beat: 6600, interrupt: 1500, nights: 1600 }, 5);
  addFloater(state.score, 780, 300, 'INTERRUPT +150');
  showEvent('EVERY STRIKE IS ANNOUNCED', 60000);
  settle(state, fx, input, stepGame);
}

/** Game over: dawn after the Ninth Shadow falls — transparent breakdown. */
function stageOver(state, fx, input, stepGame, hooks) {
  hooks.startRun(state);
  beginNight(state, 9);
  state.events = [];
  state.enemies = [];
  state.hero.x = 560; state.hero.face = 1; state.hero.hp = 64;
  setLamp(state, input, 560, 0.6, 44);
  state.relics = ['wick', 'gong', 'kendi'];
  state.cheer = 88;
  state.stats.felled = 105;
  setScore(state, { strikes: 402300, recover: 18200, beat: 21600, interrupt: 4500, nights: 6400 }, 8);
  state.mode = 'over';
  state.won = true;
  hideOverlays();
  document.getElementById('event').classList.remove('show');
  showGameOver(state);
  settle(state, fx, input, stepGame, 0.02);
  showGameOver(state);
}

export function stageShot(state, fx, input, stepGame, name, hooks) {
  if (name === 'cover') stageCover(state, fx, input, stepGame, hooks);
  else if (name === 'lamp') stageLamp(state, fx, input, stepGame, hooks);
  else if (name === 'telegraph') stageTelegraph(state, fx, input, stepGame, hooks);
  else if (name === 'over') stageOver(state, fx, input, stepGame, hooks);
  else stageCover(state, fx, input, stepGame, hooks);
}
