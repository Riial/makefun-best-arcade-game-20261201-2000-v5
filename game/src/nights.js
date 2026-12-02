// The nine nights: spawn director, crowd Cheer, kendi refills, and the
// win/lose frame. Level structure per author-game-levels: one flat arena
// (the screen), stable anchors — lamp rail, kendi spots, audience row —
// and threats always enter visibly from the screen edges.

export const NIGHTS = 9;
export const BEAT_INTERVAL = 0.5; // gamelan pulse, 120 bpm
export const BEAT_WINDOW = 0.12;

// Heartwood relics (upgrades): earned at fixed nights, each changes a
// real number — wick growth, beat window, kendi refill.
export const RELICS = [
  { id: 'wick', name: 'GOLDEN WICK', night: 3, desc: 'wick grows half as fast' },
  { id: 'gong', name: 'BRONZE GONG', night: 6, desc: 'beat window +0.05 s' },
  { id: 'kendi', name: 'DEEP KENDI', night: 8, desc: 'kendi refills +50 oil' },
];

export function hasRelic(state, id) { return state.relics.includes(id); }

export function nightQuota(night) {
  if (night >= 9) return 1; // the Ninth Shadow itself
  return 4 + night * 2;
}

export function totalQuota() {
  let sum = 0;
  for (let n = 1; n <= 8; n++) sum += nightQuota(n);
  return sum + 1;
}

function composition(night, rng) {
  const kinds = ['ogre'];
  if (night >= 2) kinds.push('dancer', 'dancer');
  if (night >= 3) kinds.push('eater');
  if (night >= 5) kinds.push('ogre');
  if (night >= 7) kinds.push('dancer', 'eater');
  return rng.pick(kinds);
}

export function makeNightState() {
  return { spawnT: 1.2, quotaLeft: 0, kendiT: 14, trickleT: 6 };
}

export function beginNight(state, night) {
  state.night = night;
  state.nightTimer = 90; // dawn countdown: unfinished quotas flee at 0
  state.nightState.quotaLeft = nightQuota(night);
  state.nightState.spawnT = 1.0;
  state.nightState.trickleT = 6;
  state.enemies = [];
  state.sinceKill = 0;
  for (const relic of RELICS) {
    if (relic.night === night && !state.relics.includes(relic.id)) {
      state.relics.push(relic.id);
      state.events.push({ type: 'relic', relic });
    }
  }
  state.lamp.wickRate = hasRelic(state, 'wick') ? 0.5 : 1;
  if (night === 9) {
    state.events.push({ type: 'spawnBoss' });
    state.nightState.quotaLeft = 0;
  }
}

export function stepNights(state, dt, events) {
  const ns = state.nightState;
  // Dawn timer: when it runs out, unfinished shadows flee (Cheer -10).
  if (state.night < 9 && state.nightTimer > 0) {
    state.nightTimer -= dt;
    if (state.nightTimer <= 0 && (ns.quotaLeft > 0 || state.enemies.length > 0)) {
      ns.quotaLeft = 0;
      state.enemies = [];
      events.push({ type: 'dawnFlee' });
    }
  }
  // Spawn director.
  if (ns.quotaLeft > 0 && state.enemies.length < 4) {
    ns.spawnT -= dt;
    if (ns.spawnT <= 0) {
      ns.spawnT = Math.max(1.1, 2.6 - state.night * 0.18);
      ns.quotaLeft--;
      events.push({ type: 'spawn', kind: composition(state.night, state.rng) });
    }
  }
  // Boss night trickle: an ogre every 6 s keeps pressure on.
  if (state.night === 9 && state.enemies.some((e) => e.kind === 'ninth' && !e.dead)) {
    ns.trickleT -= dt;
    if (ns.trickleT <= 0 && state.enemies.length < 3) {
      ns.trickleT = 6;
      events.push({ type: 'spawn', kind: 'ogre' });
    }
  }
  // Kendi (oil jug) appears on a schedule at a stable anchor spot.
  if (!state.kendi.active) {
    ns.kendiT -= dt;
    if (ns.kendiT <= 0) {
      state.kendi.active = true;
      state.kendi.x = 240 + state.rng.next() * 800;
      state.kendi.t = 0;
      ns.kendiT = 16 + state.rng.next() * 6;
    }
  } else {
    state.kendi.t += dt;
    if (Math.abs(state.hero.x - state.kendi.x) < 46) {
      state.kendi.active = false;
      events.push({ type: 'kendiPickup' });
    } else if (state.kendi.t > 12) {
      state.kendi.active = false;
    }
  }
  // Crowd Cheer: kills feed it, silence starves it.
  state.sinceKill += dt;
  if (state.sinceKill > 20) state.cheer = Math.max(0, state.cheer - 2 * dt);
  // Gamelan beat.
  state.beatTimer = (state.beatTimer + dt) % BEAT_INTERVAL;
}

export function onBeat(state) {
  const window = BEAT_WINDOW + (hasRelic(state, 'gong') ? 0.05 : 0);
  return state.beatTimer <= window || state.beatTimer >= BEAT_INTERVAL - window;
}

export function nightCleared(state) {
  if (state.night === 9) return false; // boss death ends the game directly
  return state.nightState.quotaLeft <= 0 && state.enemies.length === 0;
}
