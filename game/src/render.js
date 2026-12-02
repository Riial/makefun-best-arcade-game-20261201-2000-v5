// Rendering: the kelir screen, leather puppets and their cast shadows,
// telegraphs (growth, red lines, pips), the lamp emitter, audience
// silhouettes, gamelan pots, particles and score floaters. Juice tiers
// (game-feel): trauma shake (trauma^2), squash on hit, scale overshoot —
// visuals only, the simulation never reads them back.

import { SCREEN } from './lamp.js';
import { heroShadowX, armAngle } from './puppet.js';
import { onBeat } from './nights.js';

export function makeFx() {
  return { particles: [], trauma: 0, hitStop: 0, rings: [] };
}

export function addTrauma(fx, amount) { fx.trauma = Math.min(1, fx.trauma + amount); }
export function addHitStop(fx, seconds) { fx.hitStop = Math.max(fx.hitStop, seconds); }

export function burst(fx, x, y, color, n = 14, speed = 160) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (i % 3) * 0.37;
    fx.particles.push({
      x, y, vx: Math.cos(a) * speed * (0.4 + (i % 5) / 6), vy: Math.sin(a) * speed * 0.7 - 60,
      life: 0.55, t: 0, color, size: 3 + (i % 4),
    });
  }
}

export function stepFx(fx, dt) {
  fx.trauma = Math.max(0, fx.trauma - dt * 1.6);
  for (const p of fx.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt;
  }
  fx.particles = fx.particles.filter((p) => p.t < p.life);
}

function drawSprite(g, img, cx, baseY, height, face, squash = 0, alpha = 1) {
  if (!img) return;
  const w = height * (img.width / img.height);
  const sx = 1 + 0.14 * squash, sy = 1 - 0.18 * squash;
  g.save();
  g.globalAlpha = alpha;
  g.translate(cx, baseY);
  g.scale(face * sx, sy);
  g.drawImage(img, -w / 2, -height, w, height);
  g.restore();
}

function plate(g, x, y, text, fg = '#FFF3D6', bg = 'rgba(36,20,8,.88)') {
  g.font = '700 14px Georgia, serif';
  const w = g.measureText(text).width + 16;
  g.fillStyle = bg;
  g.strokeStyle = '#8a6a35';
  g.lineWidth = 1.5;
  g.beginPath();
  g.roundRect(x - w / 2, y - 12, w, 24, 6);
  g.fill(); g.stroke();
  g.fillStyle = fg;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, x, y + 1);
}

function dashedLine(g, x0, y0, x1, y1, color) {
  g.save();
  g.strokeStyle = color; g.lineWidth = 3; g.setLineDash([9, 7]);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.setLineDash([]);
  const a = Math.atan2(y1 - y0, x1 - x0);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x1 - Math.cos(a - 0.42) * 14, y1 - Math.sin(a - 0.42) * 14);
  g.lineTo(x1 - Math.cos(a + 0.42) * 14, y1 - Math.sin(a + 0.42) * 14);
  g.closePath(); g.fill();
  g.restore();
}

export function renderFrame(g, state, assets, fx) {
  const { hero, lamp } = state;
  const s = lamp.sShown;
  const shake = fx.trauma * fx.trauma * 14;
  const shx = Math.sin(state.t * 61) * shake, shy = Math.cos(state.t * 53) * shake * 0.7;
  g.save();
  g.translate(shx, shy);

  // Screen + frame background.
  if (assets.bg) g.drawImage(assets.bg, 0, 0, 1280, 720);
  else { g.fillStyle = '#F3E3C2'; g.fillRect(0, 0, 1280, 720); }

  // Lamp light on the screen: flat amber wash, brighter when lamp close.
  const lit = lamp.outT > 0 || lamp.oil <= 0 ? 0.05 : 0.10 + 0.16 * lamp.dist;
  g.fillStyle = `rgba(232,163,61,${lit})`;
  g.fillRect(SCREEN.x0, SCREEN.y0, SCREEN.x1 - SCREEN.x0, SCREEN.y1 - SCREEN.y0);
  if (lamp.outT > 0 || lamp.oil <= 0) {
    g.fillStyle = 'rgba(23,12,4,.45)';
    g.fillRect(SCREEN.x0, SCREEN.y0, SCREEN.x1 - SCREEN.x0, SCREEN.y1 - SCREEN.y0);
  }

  // Kayon (tree of life) centre: warm carved wood tone, softer than the
  // near-black cast shadows so the hero's shadow reads against it.
  drawSprite(g, assets.kayon, 640, SCREEN.groundY + 8, 400, 1, 0, 0.5);

  // Ground line: the banana-trunk rail puppets stand in.
  g.fillStyle = '#3a2410';
  g.fillRect(SCREEN.x0, SCREEN.groundY + 2, SCREEN.x1 - SCREEN.x0, 10);
  g.fillStyle = '#5d3a20';
  g.fillRect(SCREEN.x0, SCREEN.groundY + 2, SCREEN.x1 - SCREEN.x0, 3);

  const heroSX = heroShadowX(state);

  // Enemy shadows (they ARE shadows on the screen).
  for (const e of state.enemies) {
    const hgt = e.def.height * e.grow * (0.85 + 0.25 * (s - 1));
    const yOff = e.kind === 'dancer' ? (e.weave || 0) : 0;
    const img = e.flashT > 0 ? assets.flash[e.kind] : assets.shadow[e.kind];
    drawSprite(g, img, e.x, SCREEN.groundY + yOff, hgt, e.face, e.squash, 0.94);
    // HP sliver for tanky shadows.
    if (e.hp < e.maxHp) {
      const w = 64;
      g.fillStyle = 'rgba(36,20,8,.8)';
      g.fillRect(e.x - w / 2, SCREEN.groundY - hgt - 14, w, 7);
      g.fillStyle = e.kind === 'ninth' ? '#B03A2E' : '#C9A227';
      g.fillRect(e.x - w / 2, SCREEN.groundY - hgt - 14, w * Math.max(0, e.hp / e.maxHp), 7);
    }
    if (e.st === 'exposed') {
      // Flat gold heart disc (no glow): the weak point, drawn as a seal.
      const hy = SCREEN.groundY - hgt * 0.55;
      g.fillStyle = '#C9A227';
      g.beginPath(); g.arc(e.x, hy, 20 + Math.sin(state.t * 6) * 2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#B03A2E';
      g.beginPath(); g.arc(e.x, hy, 9, 0, Math.PI * 2); g.fill();
      plate(g, e.x, hy - 44, 'HEART OPEN ×4', '#FFD98A');
    }
  }

  // Hero shadow (cast, scaled by lamp distance), then the leather puppet.
  drawSprite(g, assets.shadow.hero, heroSX, SCREEN.groundY + 4, 250 * s * 0.82, hero.face, hero.squash, 0.9);
  drawSprite(g, assets.hero, hero.x, SCREEN.groundY, 250, hero.face, hero.squash, 1);

  // Two control sticks: body stick tilts with movement, arm stick swings.
  g.strokeStyle = '#2A1608'; g.lineWidth = 4; g.lineCap = 'round';
  const bodyTopX = hero.x, bodyTopY = SCREEN.groundY - 120;
  g.beginPath(); g.moveTo(hero.x - hero.face * 26, 716); g.lineTo(bodyTopX, bodyTopY); g.stroke();
  const ang = armAngle(hero);
  const handX = hero.x + hero.face * Math.cos(ang) * 96;
  const handY = SCREEN.groundY - 168 + Math.sin(ang) * 60;
  g.beginPath(); g.moveTo(hero.x + hero.face * 40, 716); g.lineTo(handX, handY); g.stroke();
  // Stick handles (dalang grips at frame bottom).
  g.fillStyle = '#5d3a20';
  g.beginPath(); g.arc(hero.x - hero.face * 26, 712, 9, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(hero.x + hero.face * 40, 712, 9, 0, Math.PI * 2); g.fill();

  // Telegraphs: growth is already visible; add line + pips + label.
  for (const e of state.enemies) {
    if (e.st !== 'windup') continue;
    const hgt = e.def.height * e.grow * (0.85 + 0.25 * (s - 1));
    const fromY = SCREEN.groundY - hgt * 0.72;
    const tx = e.kind === 'eater' ? lamp.x : heroSX;
    const ty = e.kind === 'eater' ? 636 : SCREEN.groundY - 150;
    dashedLine(g, e.x, fromY, tx, ty, '#B03A2E');
    const startup = e.kind === 'ninth' && e.phase === 2 ? e.def.phase2.startup : e.def.attack.startup;
    const left = Math.max(0, startup - e.t);
    const pips = Math.ceil(left / (startup / 3));
    const pipY = Math.max(168, SCREEN.groundY - hgt - 30);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i < pips ? '#B03A2E' : 'rgba(36,20,8,.35)';
      g.beginPath(); g.arc(e.x - 16 + i * 16, pipY, 6, 0, Math.PI * 2); g.fill();
    }
    const label = e.kind === 'ninth' ? 'TRIPLE STRIKE!' : e.kind === 'eater' ? 'BLOW!' : e.kind === 'dancer' ? 'LUNGE!' : 'SMASH!';
    plate(g, e.x, Math.max(142, SCREEN.groundY - hgt - 56), label, '#FF9A7A');
  }

  // Kendi (oil jug pickup).
  if (state.kendi.active) {
    const bob = Math.sin(state.t * 4) * 3;
    drawSprite(g, assets.kendi, state.kendi.x, SCREEN.groundY + bob, 96, 1, 0, 1);
    plate(g, state.kendi.x, SCREEN.groundY - 116 + bob, 'OIL +35', '#FFD98A');
  }

  // The lamp emitter on its rail (always visible).
  drawSprite(g, assets.lamp, lamp.x, 664, 110, 1, 0, 1);
  if (lamp.outT <= 0 && lamp.oil > 0) {
    const fl = lamp.flicker ? (Math.sin(state.t * 31) * 3) : Math.sin(state.t * 7) * 1.2;
    g.fillStyle = '#E8A33D';
    g.beginPath();
    g.ellipse(lamp.x + 16 + fl, 560, 7, 13 + fl, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#FFF3D6';
    g.beginPath(); g.ellipse(lamp.x + 16 + fl, 564, 3.5, 7, 0, 0, Math.PI * 2); g.fill();
  } else {
    plate(g, lamp.x, 540, 'LAMP OUT!', '#FF9A7A');
  }

  // Audience silhouettes along the bottom of the screen.
  const bounce = Math.min(6, state.cheer / 14);
  g.fillStyle = '#241408';
  for (let i = 0; i < 22; i++) {
    const hx = 130 + i * 48;
    const hy = 618 + Math.abs(Math.sin(state.t * 3 + i * 1.7)) * -bounce;
    g.beginPath(); g.arc(hx, hy, 13, 0, Math.PI * 2); g.fill();
    g.fillRect(hx - 15, hy + 8, 30, 16);
  }

  // Gamelan pots + beat ring (bottom centre).
  for (let i = 0; i < 5; i++) {
    const px = 560 + i * 40;
    g.fillStyle = '#8a6a35';
    g.beginPath(); g.ellipse(px, 700, 16, 9, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#C9A227';
    g.beginPath(); g.arc(px, 696, 4, 0, Math.PI * 2); g.fill();
  }
  const beatR = 10 + (onBeat(state) ? 5 : 0);
  g.strokeStyle = onBeat(state) ? '#E8A33D' : '#8a6a35';
  g.lineWidth = 3;
  g.beginPath(); g.arc(640, 664, beatR, 0, Math.PI * 2); g.stroke();

  // Particles.
  for (const p of fx.particles) {
    g.globalAlpha = 1 - p.t / p.life;
    g.fillStyle = p.color;
    g.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  g.globalAlpha = 1;

  // Score floaters (max 3, pill plates).
  for (const f of state.score.floaters) {
    const a = f.t < 0.12 ? f.t / 0.12 : f.t > f.life - 0.3 ? (f.life - f.t) / 0.3 : 1;
    g.save(); g.globalAlpha = Math.max(0, a);
    plate(g, f.x, f.y, f.text, f.kind === 'bad' ? '#FF9A7A' : '#FFD98A');
    g.restore();
  }

  g.restore();
}
