// DOM HUD: the 8 one-frame blocks — progression, WIN/LOSE, score+best+
// chain, performance checklist, named shadow intents, oil/wick economy,
// control legend, and the centre event banner. Text updates are cached
// so the DOM is only touched when a value actually changes.

import { MONSTERS } from './contracts.js';
import { totalQuota, nightQuota, onBeat } from './nights.js';
import { breakdown } from './scoring.js';
import { intentOf } from './shadows.js';

const cache = new Map();
function setText(id, text) {
  if (cache.get(id) === text) return;
  cache.set(id, text);
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}
function setHTML(id, html) {
  if (cache.get(id) === html) return;
  cache.set(id, html);
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}
function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

let eventTimer = null;
export function showEvent(text, ms = 1600) {
  const el = document.getElementById('event');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(eventTimer);
  eventTimer = setTimeout(() => el.classList.remove('show'), ms);
}

export function popScore() {
  const el = document.getElementById('score');
  el.classList.add('pop');
  setTimeout(() => el.classList.remove('pop'), 130);
}

export function renderHud(state) {
  const boss = state.enemies.find((e) => e.kind === 'ninth');
  const prog = state.night === 9
    ? `NIGHT 9/9 · <span class="phase">NINTH SHADOW ${boss ? boss.phase : 2}/2</span>`
    : `NIGHT ${state.night}/9 · DAWN ${Math.max(0, Math.ceil(state.nightTimer))}s`;
  setHTML('progression', prog);
  setHTML('winlose', '<b>WIN</b> finish 9 nights · <i>LOSE</i> Cheer hits 0');
  setText('score', fmt(state.score.score));
  setText('best', `BEST ${fmt(state.score.best)}`);
  setText('chain', `ON THE BEAT ×${state.score.chain}`);
  document.getElementById('beatDot').classList.toggle('on', onBeat(state));
  document.getElementById('hpFill').style.width = `${Math.max(0, state.hero.hp)}%`;
  setText('cheerLine', `CHEER ${Math.round(state.cheer)}%`);

  const total = totalQuota();
  const nightsDone = state.night - 1;
  const objs = [
    [`NIGHTS ${nightsDone}/9`, nightsDone >= 8],
    [`SHADOWS FELLED ${state.stats.felled}/${total}`, state.stats.felled >= total - 1],
    [`NO BLOWOUT ${state.stats.blowouts === 0 ? '1/1' : '0/1'}`, state.stats.blowouts === 0],
    [`BEST CHAIN ×${state.score.maxChain}`, state.score.maxChain >= 8],
    [`RELICS ${state.relics.length}/3`, state.relics.length >= 3],
  ];
  setHTML('objList', objs.map(([t, done]) =>
    `<div class="obj ${done ? 'done' : ''}"><span>${t}</span>${done ? '<span class="tick">✓</span>' : ''}</div>`).join(''));

  setText('shadowTitle', `SHADOWS ${state.enemies.length}`);
  const rows = state.enemies.slice(0, 5).map((e) => {
    const intent = intentOf(e);
    const hot = e.st === 'windup' || e.st === 'strike' || e.st === 'exposed';
    return `<div class="shRow"><img src="assets/${e.kind}.png" alt=""><span class="nm">${e.def.name}</span><span class="intent ${hot ? 'hot' : ''}">— ${intent}</span></div>`;
  }).join('');
  setHTML('shadowList', rows || '<div class="shRow"><span class="intent">the screen is quiet…</span></div>');

  document.getElementById('oilFill').style.width = `${state.lamp.oil}%`;
  setText('oilNum', `${Math.round(state.lamp.oil)}`);
  document.getElementById('wickFill').style.width = `${Math.min(100, state.lamp.wick * 4)}%`;
  setText('wickNum', state.lamp.flicker ? 'TRIM!' : 'OK');
  setText('shadowNum', `×${state.lamp.s.toFixed(1)}`);
}

export function showGameOver(state) {
  const b = breakdown(state.score);
  document.getElementById('overTitle').textContent = state.won ? 'DAWN — THE PERFORMANCE TRIUMPHS' : 'THE PERFORMANCE ENDS';
  document.getElementById('overSub').textContent = state.won
    ? 'The Ninth Shadow falls. The crowd roars.'
    : state.loseReason || 'The screen goes dark.';
  document.getElementById('breakdown').innerHTML =
    `Shadow strikes <b>${fmt(b.strikes)}</b> · Recover kills <b>${fmt(b.recover)}</b> · ` +
    `On-the-beat <b>${fmt(b.beat)}</b> · Interrupts <b>${fmt(b.interrupt)}</b> · Night roars <b>${fmt(b.nights)}</b><br>` +
    `FINAL SCORE <b>${fmt(b.total)}</b> · BEST CHAIN ×${state.score.maxChain} · SHADOWS FELLED ${state.stats.felled}`;
  document.getElementById('overOverlay').classList.remove('hidden');
}

export function hideOverlays() {
  document.getElementById('titleOverlay').classList.add('hidden');
  document.getElementById('overOverlay').classList.add('hidden');
}

export { MONSTERS, nightQuota };
