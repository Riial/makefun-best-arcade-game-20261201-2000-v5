// Enemy shadow state machines (tune-enemy-ai): PERCEIVE -> WINDUP ->
// STRIKE -> RECOVER, plus STAGGER and the boss EXPOSED window. Every
// transition is logged so the playtest can assert WINDUP always precedes
// STRIKE. Tells are drawn by render.js from this state: growth during
// WINDUP, pips, and a red line to the strike target.

import { MONSTERS } from './contracts.js';
import { SCREEN, clamp } from './lamp.js';
import { heroShadowX } from './puppet.js';

let nextId = 1;

export function spawnShadow(state, kind, side) {
  const def = MONSTERS[kind];
  const x = side < 0 ? SCREEN.x0 + 40 : SCREEN.x1 - 40;
  const e = {
    id: nextId++, kind, def, x, hp: def.hp, maxHp: def.hp,
    st: 'perceive', t: 0, cooldown: 0, face: side < 0 ? 1 : -1,
    grow: 1, squash: 0, strikeCount: 0, phase: 1, dead: false, flashT: 0,
  };
  state.enemies.push(e);
  return e;
}

function setState(state, e, st) {
  state.log.push({ id: e.id, kind: e.kind, from: e.st, to: st, t: state.t });
  if (state.log.length > 400) state.log.shift();
  e.st = st;
  e.t = 0;
}

function targetX(state, e) {
  return e.kind === 'eater' ? state.lamp.x : heroShadowX(state);
}

export function stepShadows(state, dt, events) {
  const heroX = heroShadowX(state);
  for (const e of state.enemies) {
    if (e.dead) continue;
    e.t += dt;
    e.flashT = Math.max(0, e.flashT - dt);
    e.squash = Math.max(0, e.squash - dt * 6);
    if (e.cooldown > 0) e.cooldown -= dt;
    const atk = e.def.attack;
    const tx = targetX(state, e);
    const dist = Math.abs(tx - e.x);
    e.face = tx >= e.x ? 1 : -1;

    switch (e.st) {
      case 'perceive': {
        e.grow += (1 - e.grow) * Math.min(1, dt * 8);
        if (e.kind === 'ninth') {
          // MIRROR: drift to the hero's mirrored position.
          const mirrorX = clamp(1280 - state.hero.x, SCREEN.x0 + 90, SCREEN.x1 - 90);
          const speed = e.phase === 2 ? e.def.phase2.mirrorSpeed : e.def.speed;
          const dx = mirrorX - e.x;
          e.x += clamp(dx, -speed * dt, speed * dt);
          if (Math.abs(dx) < 26 && e.cooldown <= 0) setState(state, e, 'windup');
        } else if (e.kind === 'dancer' && dist > e.def.range + 60) {
          // CIRCLE: approach with a weave.
          e.x += e.face * e.def.speed * dt;
          e.weave = Math.sin(state.t * 5 + e.id) * 14;
        } else if (dist > e.def.range) {
          e.x += e.face * e.def.speed * dt;
        } else if (e.cooldown <= 0) {
          setState(state, e, 'windup');
        }
        break;
      }
      case 'windup': {
        const startup = e.kind === 'ninth' && e.phase === 2 ? e.def.phase2.startup : atk.startup;
        e.grow = 1 + 0.35 * Math.min(1, e.t / startup);
        if (e.t >= startup) {
          setState(state, e, 'strike');
          e.strikeCount = 0;
          events.push({ type: 'strikeStart', e });
        }
        break;
      }
      case 'strike': {
        e.grow = 1.35;
        if (e.kind === 'ogre') {
          if (e.strikeCount === 0) {
            e.strikeCount = 1;
            if (Math.abs(heroX - e.x) < 140) events.push({ type: 'heroHit', e, dmg: atk.damage, cheer: atk.cheerHit });
            else events.push({ type: 'strikeMiss', e });
          }
          if (e.t >= atk.active) { setState(state, e, 'recover'); e.cooldown = atk.cooldown; }
        } else if (e.kind === 'dancer') {
          e.x += e.face * 620 * dt; // lunge path
          if (e.strikeCount === 0 && Math.abs(heroX - e.x) < 62) {
            e.strikeCount = 1;
            events.push({ type: 'heroHit', e, dmg: atk.damage, cheer: atk.cheerHit });
          }
          if (e.t >= atk.active + 0.12) { setState(state, e, 'recover'); e.cooldown = atk.cooldown; }
        } else if (e.kind === 'eater') {
          if (e.strikeCount === 0) {
            e.strikeCount = 1;
            if (Math.abs(state.lamp.x - e.x) < 90) events.push({ type: 'lampBlow', e });
            else events.push({ type: 'strikeMiss', e });
          }
          if (e.t >= atk.active) { setState(state, e, 'recover'); e.cooldown = atk.cooldown; }
        } else if (e.kind === 'ninth') {
          const marks = [0.02, 0.27, 0.52];
          while (e.strikeCount < 3 && e.t >= marks[e.strikeCount]) {
            e.strikeCount++;
            if (Math.abs(heroX - e.x) < 185) events.push({ type: 'heroHit', e, dmg: atk.damage, cheer: atk.cheerHit });
            else events.push({ type: 'strikeMiss', e });
          }
          if (e.t >= atk.active) setState(state, e, 'exposed');
        }
        break;
      }
      case 'exposed': {
        e.grow += (1.1 - e.grow) * Math.min(1, dt * 6);
        const dur = e.phase === 2 ? e.def.phase2.recovery : atk.recovery;
        if (e.t >= dur) { setState(state, e, 'perceive'); e.cooldown = atk.cooldown; }
        break;
      }
      case 'recover': {
        e.grow += (0.85 - e.grow) * Math.min(1, dt * 8);
        if (e.t >= atk.recovery) setState(state, e, 'perceive');
        break;
      }
      case 'stagger': {
        e.grow += (0.8 - e.grow) * Math.min(1, dt * 10);
        if (e.t >= 0.7) { setState(state, e, 'perceive'); e.cooldown = atk.cooldown; }
        break;
      }
    }
    e.x = clamp(e.x, SCREEN.x0 + 30, SCREEN.x1 - 30);
  }
  state.enemies = state.enemies.filter((e) => !e.dead);
}

/** Apply hero swing damage to one enemy. Returns outcome for scoring. */
export function damageShadow(state, e, dmg, events) {
  const wasRecover = e.st === 'recover';
  const exposed = e.st === 'exposed';
  const wasWindup = e.st === 'windup';
  let total = dmg;
  if (wasRecover) total *= 2;
  if (exposed) total *= 4;
  e.hp -= total;
  e.flashT = 0.12;
  e.squash = 1;
  if (e.kind === 'ninth' && e.phase === 1 && e.hp <= e.maxHp / 2 && e.hp > 0) {
    e.phase = 2;
    events.push({ type: 'bossPhase2', e });
  }
  if (e.hp <= 0) {
    e.dead = true;
    return { killed: true, wasRecover, exposed, interrupted: false, total };
  }
  if (wasWindup && e.kind === 'dancer') {
    setState(state, e, 'stagger');
    return { killed: false, wasRecover, exposed, interrupted: true, total };
  }
  return { killed: false, wasRecover, exposed, interrupted: false, total };
}

export function intentOf(e) {
  switch (e.st) {
    case 'windup': return e.kind === 'ninth' ? 'TRIPLE STRIKE!' : 'WINDUP!';
    case 'strike': return 'STRIKING!';
    case 'exposed': return 'HEART OPEN ×4';
    case 'recover': return 'recovering — hit ×2';
    case 'stagger': return 'staggered';
    default: return e.def.intent;
  }
}
