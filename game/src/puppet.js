// The hero puppet and its two sticks (design-action-combat verbs):
// left stick moves the body (A/D), right stick swings the weapon arm
// (click). Swing damage and reach scale with the lamp's shadow size;
// a giant shadow hits harder but swings slower. SPACE trims the wick.
// Every verb has startup/active/recovery numbers; input answers the
// same frame (no input buffering delay beyond one sim step).

import { SCREEN, clamp } from './lamp.js';

export const HERO = {
  speed: 300, height: 250,
  swingStartup: 0.08, swingActive: 0.12,
  baseDamage: 45, baseReach: 150,
};

export function makeHero() {
  return {
    x: 420, hp: 100, maxHp: 100, face: 1,
    swingT: -1, swingDur: 0.4, swingHitDone: false,
    trimT: -1, staggerT: 0, squash: 0, walkPhase: 0,
  };
}

/** Shadow centre of the hero on the screen (parallax from lamp x). */
export function heroShadowX(state) {
  const s = state.lamp.sShown;
  return state.hero.x + (640 - state.lamp.x) * 0.05 * (s - 1);
}

export function swingDamage(state) {
  return Math.round(HERO.baseDamage * state.lamp.s);
}

export function swingReach(state) {
  let reach = HERO.baseReach * state.lamp.s;
  if (state.lamp.flicker) reach *= 0.85 + state.rng.next() * 0.3; // wick flicker: shaky aim
  return reach;
}

export function swingDuration(state) {
  // Giant shadow: slower arm. 0.30 s at scale 1.0 -> 0.55 s at scale 2.2.
  return 0.30 + 0.25 * (state.lamp.s - 1) / 1.2;
}

export function stepHero(state, input, dt, events) {
  const h = state.hero;
  if (h.staggerT > 0) h.staggerT -= dt;
  h.squash = Math.max(0, h.squash - dt * 6);

  const busy = h.swingT >= 0 || h.trimT >= 0 || h.staggerT > 0;
  if (!busy) {
    let move = 0;
    if (input.left) move -= 1;
    if (input.right) move += 1;
    if (move !== 0) {
      h.face = move;
      h.x = clamp(h.x + move * HERO.speed * dt, SCREEN.x0 + 70, SCREEN.x1 - 70);
      h.walkPhase += dt * 9;
    }
    if (input.swingQueued) {
      h.swingT = 0;
      h.swingDur = swingDuration(state);
      h.swingHitDone = false;
      events.push({ type: 'swingStart' });
    } else if (input.trimQueued && state.lamp.wick > 4) {
      h.trimT = 0;
    }
  }
  input.swingQueued = false;
  input.trimQueued = false;

  if (h.trimT >= 0) {
    h.trimT += dt;
    if (h.trimT >= 0.4) {
      h.trimT = -1;
      events.push({ type: 'trimDone' });
    }
  }

  if (h.swingT >= 0) {
    h.swingT += dt;
    const activeAt = HERO.swingStartup + HERO.swingActive / 2;
    if (!h.swingHitDone && h.swingT >= activeAt) {
      h.swingHitDone = true;
      events.push({ type: 'swingHit' });
    }
    if (h.swingT >= h.swingDur) h.swingT = -1;
  }
}

/** Arm angle for rendering: rest -> raised -> swept, by swing phase. */
export function armAngle(hero) {
  if (hero.swingT < 0) return -0.5;
  const p = hero.swingT / hero.swingDur;
  if (p < 0.25) return -0.5 - (p / 0.25) * 1.5; // wind back
  if (p < 0.55) return -2.0 + ((p - 0.25) / 0.3) * 2.6; // sweep
  return 0.6 - ((p - 0.55) / 0.45) * 1.1; // recover
}
