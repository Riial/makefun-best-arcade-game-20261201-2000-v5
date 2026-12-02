// The oil lamp: the dalang's second instrument. Mouse X slides the lamp
// along its rail; mouse Y sets its distance to the screen. Lamp close =
// giant shadow (damage up, swings slow, oil burns fast); lamp far = small
// quick shadow. Oil drains, the wick grows and flickers, a kendi jug
// refills. The lamp is always drawn as a visible emitter (author-game-
// levels: local light attaches to a visible source).

export const SCREEN = { x0: 96, x1: 1184, y0: 118, y1: 596, groundY: 560 };
export const SCALE_MIN = 1.0;
export const SCALE_MAX = 2.2;
export const SCALE_OUT = 0.7; // lamp blown out: dim, small shadow

export function makeLamp() {
  return {
    x: 640, dist: 0.45, // 0 = far from screen, 1 = pressed close
    s: 1.54, sShown: 1.54, // shadow scale (target / overshoot-animated)
    oil: 100, wick: 0, wickRate: 1, outT: 0, flicker: 0,
  };
}

export function lampScale(lamp) {
  if (lamp.outT > 0 || lamp.oil <= 0) return SCALE_OUT;
  return SCALE_MIN + (SCALE_MAX - SCALE_MIN) * lamp.dist;
}

export function stepLamp(lamp, input, dt) {
  if (input.mouseIn) {
    lamp.x = clamp(input.mouseX, SCREEN.x0 + 60, SCREEN.x1 - 60);
    // Mouse higher on the frame = lamp pushed closer to the screen.
    lamp.dist = clamp(1 - (input.mouseY - 140) / 420, 0, 1);
  }
  lamp.s = lampScale(lamp);
  // Shadow scale chases with a back-ease overshoot (game-feel: scale pop).
  const k = Math.min(1, dt * 10);
  lamp.sShown += (lamp.s - lamp.sShown) * k;
  if (lamp.outT > 0) lamp.outT -= dt;
  if (lamp.oil > 0 && lamp.outT <= 0) {
    lamp.oil = Math.max(0, lamp.oil - (1.0 + 1.6 * (lamp.s - 1)) * dt);
    lamp.wick += dt * (lamp.wickRate || 1);
  }
  lamp.flicker = lamp.wick > 25 ? 1 : 0;
}

/** Trim the wick (SPACE verb): 0.4 s channel handled by puppet.js. */
export function trimWick(lamp) { lamp.wick = 0; }

export function refillOil(lamp, amount = 35) {
  lamp.oil = Math.min(100, lamp.oil + amount);
  if (lamp.oil > 0) lamp.outT = 0;
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
