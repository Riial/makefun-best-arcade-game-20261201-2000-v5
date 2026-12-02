// Monster contracts (build-game-monster-system): every shadow is a
// serializable definition — role, tell, counterplay, and a full attack
// definition whose numbers drive the state machine in shadows.js.
// Timing lives here, never in animation. WINDUP dwell is always >= 0.6 s
// (tune-enemy-ai): no strike is ever instant, and every strike is preceded
// by a visible tell (growth, pips, or a red line to its target).

export const MONSTERS = {
  ogre: {
    kind: 'ogre', name: 'Shadow Ogre', role: 'bruiser — slow, heavy fist',
    tell: 'shadow swells + red fist line to the hero',
    counterplay: 'small shadow to space out, strike during RECOVER (x2)',
    hp: 130, speed: 46, range: 150, height: 300,
    attack: { startup: 0.9, active: 0.25, recovery: 1.2, cooldown: 3.0,
      contact: 'fist shadow, radius 130', interrupt: 'none — too heavy to stagger',
      damage: 18, cheerHit: 6 },
    intent: 'smashes the hero',
  },
  dancer: {
    kind: 'dancer', name: 'Kris Dancer', role: 'duelist — fast lunge',
    tell: 'keris raised, pips 2-1 above its head',
    counterplay: 'interrupt the WINDUP with a swing (+150), or sidestep the lunge',
    hp: 75, speed: 88, range: 210, height: 270,
    attack: { startup: 0.6, active: 0.2, recovery: 0.8, cooldown: 2.2,
      contact: 'lunge path to hero shadow', interrupt: 'swing hit during WINDUP -> STAGGER +150',
      damage: 12, cheerHit: 6 },
    intent: 'lunges at the hero',
  },
  eater: {
    kind: 'eater', name: 'Lamp Eater', role: 'lamp harasser — blows out the flame',
    tell: 'mouth opens wide, line to the lamp',
    counterplay: 'giant shadow covers the lamp (scale >= 1.8 blocks the blow)',
    hp: 65, speed: 64, range: 80, height: 260,
    attack: { startup: 0.7, active: 0.3, recovery: 0.9, cooldown: 4.0,
      contact: 'breath cone at the lamp', interrupt: 'kill it before the blow lands',
      damage: 0, cheerHit: 4 },
    intent: 'blows out the lamp',
  },
  ninth: {
    kind: 'ninth', name: 'The Ninth Shadow', role: 'boss — mirrors the hero',
    tell: 'three red strike lines, then the heart opens',
    counterplay: 'survive the triple strike, burn the exposed heart (x4)',
    hp: 650, speed: 120, range: 190, height: 430,
    attack: { startup: 1.0, active: 0.75, recovery: 3.0, cooldown: 1.2,
      contact: 'three strikes, radius 170 each', interrupt: 'none — wait for EXPOSED',
      damage: 10, cheerHit: 6 },
    intent: 'mirrors the hero',
    phase2: { startup: 0.8, recovery: 4.0, mirrorSpeed: 170 },
  },
};

export const MONSTER_ORDER = ['ogre', 'dancer', 'eater', 'ninth'];
