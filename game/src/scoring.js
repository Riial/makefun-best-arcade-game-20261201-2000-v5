// Transparent score model: every kill prints its arithmetic
// (base x shadow-size x chain), risk bonuses are separate lines, and the
// game-over breakdown sums exactly to the final score. Max 3 floaters.

export const KILL_BASE = 80;
export const BEAT_BONUS = 200;
export const INTERRUPT_BONUS = 150;
export const NIGHT_BONUS = 800;

export function makeScore() {
  return {
    score: 0, best: 0, chain: 1, maxChain: 1,
    cats: { strikes: 0, recover: 0, beat: 0, interrupt: 0, nights: 0 },
    floaters: [],
  };
}

function fmt(n) { return n.toLocaleString('en-US'); }

/** Score a kill. Returns the floater text lines to show. */
export function scoreKill(score, { shadowScale, onBeat, wasRecover, exposed }) {
  const lines = [];
  if (onBeat) {
    score.chain = Math.min(8, score.chain + 1);
    score.maxChain = Math.max(score.maxChain, score.chain);
  } else {
    score.chain = 1;
  }
  const sTxt = shadowScale.toFixed(1);
  let pts = Math.round(KILL_BASE * shadowScale * score.chain);
  score.cats.strikes += pts;
  let line = `${KILL_BASE}×${sTxt}×${score.chain} = ${fmt(pts)}`;
  if (wasRecover) {
    score.cats.recover += pts; // the x2 half is the recover bonus
    line = `${KILL_BASE}×${sTxt}×${score.chain} +RECOVER ×2 = ${fmt(pts * 2)}`;
    pts *= 2;
  }
  if (exposed) line += ' · HEART ×4';
  lines.push(line);
  if (onBeat) {
    score.cats.beat += BEAT_BONUS;
    pts += BEAT_BONUS;
    lines.push(`ON THE BEAT +${BEAT_BONUS}`);
  }
  score.score += pts;
  score.best = Math.max(score.best, score.score);
  return { pts, lines };
}

export function scoreInterrupt(score) {
  score.cats.interrupt += INTERRUPT_BONUS;
  score.score += INTERRUPT_BONUS;
  score.best = Math.max(score.best, score.score);
  return `INTERRUPT +${INTERRUPT_BONUS}`;
}

export function scoreNightBonus(score) {
  score.cats.nights += NIGHT_BONUS;
  score.score += NIGHT_BONUS;
  score.best = Math.max(score.best, score.score);
  return `CROWD ROARS +${NIGHT_BONUS}`;
}

export function addFloater(score, x, y, text, kind = 'kill') {
  score.floaters.push({ x, y, text, kind, t: 0, life: 1.5 });
  while (score.floaters.length > 3) score.floaters.shift();
}

export function stepFloaters(score, dt) {
  for (const f of score.floaters) { f.t += dt; f.y -= 26 * dt; }
  score.floaters = score.floaters.filter((f) => f.t < f.life);
}

export function breakdown(score) {
  const c = score.cats;
  const total = c.strikes + c.recover + c.beat + c.interrupt + c.nights;
  return { ...c, total };
}
