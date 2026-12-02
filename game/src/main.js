// WAYANG boot + game state machine: title -> play -> over.
// Fixed-step simulation (120 Hz); hit-stop and trauma from the game-feel
// tiers freeze/shake visuals only. The dalang moves the hero puppet with
// the body stick, swings with the arm stick, and slides the oil lamp to
// trade shadow size against speed — enemy shadows grow before striking.

import { makeRng } from './random.js';
import { loadAssets } from './assets.js';
import { makeLamp, stepLamp, trimWick, refillOil } from './lamp.js';
import { makeHero, stepHero, heroShadowX, swingDamage, swingReach } from './puppet.js';
import { spawnShadow, stepShadows, damageShadow } from './shadows.js';
import { makeNightState, beginNight, stepNights, onBeat, nightCleared, hasRelic, BEAT_INTERVAL } from './nights.js';
import { makeScore, scoreKill, scoreInterrupt, scoreNightBonus, addFloater, stepFloaters } from './scoring.js';
import { makeFx, burst, addTrauma, addHitStop, stepFx, renderFrame } from './render.js';
import { renderHud, showEvent, popScore, showGameOver, hideOverlays } from './hud.js';
import { makeInput, bindInput } from './input.js';
import { playBeat, playSwing, playHit, playKill, playHurt, playGong, playPickup, playBlowout, setMuted, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 120;

export function makeState(seed) {
  const state = {
    seed, rng: makeRng(seed), t: 0, mode: 'title', won: false, loseReason: '',
    hero: makeHero(), lamp: makeLamp(), enemies: [], log: [], relics: [],
    night: 1, nightState: makeNightState(), cheer: 70, sinceKill: 0, beatTimer: 0,
    kendi: { active: false, x: 0, t: 0 },
    score: makeScore(), stats: { felled: 0, blowouts: 0, onBeatKills: 0 },
    events: [],
  };
  beginNight(state, 1);
  state.events = [];
  return state;
}

function startRun(state) {
  const seed = state.seed;
  Object.assign(state, makeState(seed));
  state.mode = 'play';
  hideOverlays();
  showEvent('NIGHT 1 — THE PERFORMANCE BEGINS');
}

function endRun(state, won, reason) {
  state.mode = 'over';
  state.won = won;
  state.loseReason = reason || '';
  playGong();
  showGameOver(state);
}

function processEvents(state, fx, events) {
  const heroX = heroShadowX(state);
  for (const ev of events) {
    switch (ev.type) {
      case 'spawn': {
        const side = state.rng.next() < 0.5 ? -1 : 1;
        spawnShadow(state, ev.kind, side);
        break;
      }
      case 'spawnBoss': {
        spawnShadow(state, 'ninth', 1);
        showEvent('THE NINTH SHADOW RISES');
        playGong();
        break;
      }
      case 'swingStart': playSwing(); break;
      case 'swingHit': {
        const reach = swingReach(state);
        const dmg = swingDamage(state);
        let hitAny = false;
        for (const e of [...state.enemies]) {
          const dx = e.x - heroX;
          if (Math.sign(dx || state.hero.face) !== state.hero.face) continue;
          if (Math.abs(dx) > reach + 30) continue;
          hitAny = true;
          const out = damageShadow(state, e, dmg, events);
          burst(fx, e.x, 430, '#4A2E1B', out.killed ? 22 : 10, out.killed ? 220 : 140);
          if (out.killed) {
            state.stats.felled++;
            state.sinceKill = 0;
            const beat = onBeat(state);
            if (beat) state.stats.onBeatKills++;
            state.cheer = Math.min(100, state.cheer + (beat ? 8 : 4));
            const { lines } = scoreKill(state.score, {
              shadowScale: state.lamp.s, onBeat: beat, wasRecover: out.wasRecover, exposed: out.exposed,
            });
            lines.forEach((line, i) => addFloater(state.score, e.x, 300 - i * 30, line));
            addHitStop(fx, 0.10); addTrauma(fx, 0.7); popScore();
            playKill(state.score.chain);
            if (e.kind === 'ninth') endRun(state, true);
          } else if (out.interrupted) {
            addFloater(state.score, e.x, 300, scoreInterrupt(state.score));
            addHitStop(fx, 0.05); addTrauma(fx, 0.35); popScore();
            playHit();
          } else {
            addFloater(state.score, e.x, 320, `${out.total}`);
            addHitStop(fx, 0.04);
            playHit();
          }
        }
        if (!hitAny) playSwing();
        break;
      }
      case 'heroHit': {
        state.hero.hp -= ev.dmg;
        state.hero.staggerT = 0.25;
        state.hero.squash = 1;
        state.cheer = Math.max(0, state.cheer - ev.cheer);
        addFloater(state.score, heroX, 280, `-${ev.dmg} SHADOW TORN`, 'bad');
        addTrauma(fx, 0.55);
        playHurt();
        break;
      }
      case 'lampBlow': {
        if (state.lamp.s >= 1.8) {
          addFloater(state.score, state.lamp.x, 480, 'SHADOW COVERS LAMP');
          playHit();
        } else {
          state.lamp.outT = 2;
          state.stats.blowouts++;
          state.cheer = Math.max(0, state.cheer - 4);
          addFloater(state.score, state.lamp.x, 480, 'LAMP BLOWN OUT!', 'bad');
          playBlowout();
        }
        break;
      }
      case 'kendiPickup': {
        const amount = hasRelic(state, 'kendi') ? 50 : 35;
        refillOil(state.lamp, amount);
        addFloater(state.score, state.hero.x, 330, `OIL +${amount}`);
        playPickup();
        break;
      }
      case 'relic': {
        showEvent(`RELIC — ${ev.relic.name}: ${ev.relic.desc}`);
        playGong();
        break;
      }
      case 'dawnFlee': {
        state.cheer = Math.max(0, state.cheer - 10);
        showEvent('DAWN — THE SHADOWS FLEE');
        playGong();
        break;
      }
      case 'trimDone': trimWick(state.lamp); break;
      case 'bossPhase2': showEvent('THE NINTH SHADOW — PHASE 2/2'); playGong(); break;
    }
  }
}

export function stepGame(state, fx, input, dt) {
  if (state.mode !== 'play') return;
  state.t += dt;
  const events = [];
  stepLamp(state.lamp, input, dt);
  stepHero(state, input, dt, events);
  stepShadows(state, dt, events);
  stepNights(state, dt, events);
  processEvents(state, fx, events);
  stepFloaters(state.score, dt);

  if (state.hero.hp <= 0) { endRun(state, false, 'Your shadow tore on the screen.'); return; }
  if (state.cheer <= 0) { endRun(state, false, 'The crowd drifted away into the night.'); return; }
  if (nightCleared(state)) {
    if (state.cheer >= 80) {
      addFloater(state.score, 640, 260, scoreNightBonus(state.score));
      popScore();
    }
    refillOil(state.lamp, 20);
    state.cheer = Math.min(100, state.cheer + 10);
    beginNight(state, state.night + 1);
    processEvents(state, fx, state.events.splice(0));
    showEvent(state.night === 9 ? 'NIGHT 9 — THE NINTH SHADOW' : `NIGHT ${state.night}`);
    playGong();
  }
}

// ---- test hooks (test-playable-web-games: deterministic fixtures) ----
function makeTestHooks(state, fx, input) {
  const run = (seconds, script) => {
    const steps = Math.round(seconds / STEP);
    for (let i = 0; i < steps; i++) {
      if (script) script(i * STEP, i);
      stepGame(state, fx, input, STEP);
    }
  };
  return {
    run,
    start() { startRun(state); },
    spawn(kind, x) {
      const e = spawnShadow(state, kind, x < 640 ? -1 : 1);
      e.x = x;
      return e.id;
    },
    setLampDist(d) { input.mouseIn = true; input.mouseY = 140 + (1 - d) * 420; },
    setHeroX(x) { state.hero.x = x; },
    swing() { input.swingQueued = true; },
    transitions() { return state.log.slice(); },
    summary() {
      return {
        mode: state.mode, won: state.won, night: state.night,
        score: state.score.score, chain: state.score.chain,
        heroHp: state.hero.hp, cheer: Math.round(state.cheer),
        felled: state.stats.felled, enemies: state.enemies.map((e) => ({ kind: e.kind, st: e.st, hp: e.hp, x: Math.round(e.x) })),
        lampS: state.lamp.s, lampOut: state.lamp.outT > 0,
        floaters: state.score.floaters.map((f) => f.text),
      };
    },
  };
}

async function boot() {
  const params = new URLSearchParams(location.search);
  const seed = parseInt(params.get('seed') || '7', 10);
  const shot = params.get('shot');
  const canvas = document.getElementById('game');
  const g = canvas.getContext('2d');
  const assets = await loadAssets();
  const state = makeState(seed);
  const fx = makeFx();
  const input = makeInput();
  bindInput(input, canvas, () => setMuted(!isMuted()));
  document.getElementById('startBtn').addEventListener('click', () => { input.startQueued = true; });
  document.getElementById('restartBtn').addEventListener('click', () => { input.restartQueued = true; });

  window.__wayang = { state, input, fx, stepGame, test: makeTestHooks(state, fx, input) };

  if (shot) {
    stageShot(state, fx, input, stepGame, shot, { startRun });
    renderFrame(g, state, assets, fx);
    renderHud(state);
    window.__shotReady = true;
    return;
  }

  // Fit the 1280x720 frame into the window.
  const frame = document.getElementById('frame');
  const fit = () => {
    const k = Math.min(innerWidth / 1280, innerHeight / 720);
    frame.style.transform = `scale(${k})`;
  };
  addEventListener('resize', fit); fit();

  let last = performance.now(), acc = 0, lastBeat = 0;
  const loop = (now) => {
    requestAnimationFrame(loop);
    let frameDt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (input.startQueued && state.mode === 'title') { input.startQueued = false; startRun(state); }
    if (input.restartQueued && state.mode === 'over') { input.restartQueued = false; startRun(state); }
    if (fx.hitStop > 0) {
      fx.hitStop -= frameDt;
    } else {
      acc += frameDt;
      while (acc >= STEP) {
        stepGame(state, fx, input, STEP);
        acc -= STEP;
      }
    }
    const beatIdx = Math.floor(state.t / BEAT_INTERVAL);
    if (beatIdx !== lastBeat && state.mode === 'play') { lastBeat = beatIdx; playBeat(beatIdx % 4 === 0); }
    stepFx(fx, frameDt);
    renderFrame(g, state, assets, fx);
    renderHud(state);
  };
  requestAnimationFrame(loop);
}

boot();
