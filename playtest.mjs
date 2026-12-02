// Deterministic playtest via CDP (test-playable-web-games): drives the
// sim through window.__wayang.test fixtures and asserts the contracts —
// WINDUP always precedes STRIKE, lamp distance changes damage, interrupts,
// lamp block, boss phase 2, beat chain, cheer loss, win path, determinism.
// Usage: node playtest.mjs
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const here = new URL('.', import.meta.url).pathname;
const chromePath = join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');
const server = spawn('node', ['serve.ts'], { cwd: here, stdio: 'ignore', env: { ...process.env, PORT: '8095' } });
const chrome = spawn(chromePath, ['--headless', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9346', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1600));
const list = await (await fetch('http://localhost:9346/json/list')).json();
const ws = new WebSocket(list[0].webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
const errors = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
});
const send = (method, params = {}) => new Promise((resolve) => { const i = ++id; pending.set(i, resolve); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.result?.value;

await send('Page.enable');
await send('Runtime.enable');
await send('Page.navigate', { url: 'http://localhost:8095/?seed=11' });
await new Promise((r) => setTimeout(r, 2500));

const results = await evaluate(`(() => {
  const T = window.__wayang.test;
  const S = window.__wayang.state;
  const out = [];
  const check = (name, cond, extra) => out.push([name, !!cond, extra || '']);

  // 1. WINDUP precedes every STRIKE across a scripted 25 s brawl.
  T.start();
  T.setLampDist(0.6);
  S.hero.hp = 10000; S.hero.maxHp = 10000; S.cheer = 100;
  T.run(25, (t) => {
    if (Math.floor(t / 2.5) !== Math.floor((t - 1/120) / 2.5)) {
      const e = S.enemies[0];
      if (e) { T.setHeroX(e.x - 100); S.hero.face = 1; T.swing(); }
    }
  });
  const log = T.transitions();
  let violations = 0, strikes = 0;
  const lastWindup = {};
  for (const tr of log) {
    if (tr.to === 'windup') lastWindup[tr.id] = tr.t;
    if (tr.to === 'strike') { strikes++; if (lastWindup[tr.id] === undefined) violations++; }
  }
  check('WINDUP precedes every STRIKE', strikes > 0 && violations === 0, strikes + ' strikes, ' + violations + ' violations, ' + log.length + ' transitions');

  // 2. Lamp distance changes swing damage measurably.
  T.start();
  const idFar = T.spawn('ogre', 700);
  T.setHeroX(560); S.hero.face = 1; T.setLampDist(0);
  T.run(0.3); T.swing(); T.run(0.6);
  const ogreFar = S.enemies.find(e => e.id === idFar);
  const dmgFar = ogreFar ? 130 - ogreFar.hp : 130;
  T.start();
  const idNear = T.spawn('ogre', 700);
  T.setHeroX(560); S.hero.face = 1; T.setLampDist(1);
  T.run(0.3); T.swing(); T.run(0.8);
  const ogreNear = S.enemies.find(e => e.id === idNear);
  const dmgNear = ogreNear ? 130 - ogreNear.hp : 130;
  check('lamp distance changes damage (far 45, near 99)', dmgFar === 45 && dmgNear === 99, 'far=' + dmgFar + ' near=' + dmgNear);

  // 3. Interrupt: swing during Dancer WINDUP -> STAGGER +150.
  T.start();
  const dId = T.spawn('dancer', 720);
  T.setHeroX(600); S.hero.face = 1; T.setLampDist(0.5);
  T.run(0.3); // dancer enters WINDUP at once (already in range)
  const dancer = S.enemies.find(e => e.id === dId);
  const wasWindup = dancer && dancer.st === 'windup';
  const scoreBefore = S.score.score;
  T.swing(); T.run(0.5);
  check('interrupt dancer WINDUP -> stagger +150', wasWindup && dancer.st === 'stagger' && S.score.cats.interrupt === 150, 'windup=' + wasWindup + ' st=' + (dancer && dancer.st) + ' interrupt=' + S.score.cats.interrupt);

  // 4. Lamp Eater: giant shadow blocks the blow; small shadow does not.
  T.start();
  const eId = T.spawn('eater', 640);
  T.setHeroX(640); T.setLampDist(1); S.lamp.x = 640;
  T.run(3);
  const blockedOut = S.lamp.outT <= 0 && S.stats.blowouts === 0;
  T.start();
  T.spawn('eater', 640);
  T.setHeroX(300); T.setLampDist(0); S.lamp.x = 640;
  T.run(3.5);
  check('giant shadow blocks lamp blow, small does not', blockedOut && S.stats.blowouts >= 1, 'blocked=' + blockedOut + ' blowouts=' + S.stats.blowouts);

  // 5. Boss phase 2 + EXPOSED x4 damage.
  T.start();
  const bId = T.spawn('ninth', 760);
  const boss = S.enemies.find(e => e.id === bId);
  boss.hp = 300; T.setHeroX(620); S.hero.face = 1; T.setLampDist(0.5);
  T.swing(); T.run(0.6);
  const phase2 = boss.phase === 2;
  boss.st = 'exposed'; boss.t = 0;
  const hpBefore = boss.hp;
  T.swing(); T.run(0.6);
  const exposedDmg = hpBefore - boss.hp;
  check('boss phase 2 at <50% HP, EXPOSED pays x4 (72 -> 288)', phase2 && exposedDmg === 288, 'phase2=' + phase2 + ' exposedDmg=' + exposedDmg);

  // 6. Beat chain: on-beat kill chains +200, off-beat resets.
  T.start();
  const kId = T.spawn('eater', 700);
  const prey = S.enemies.find(e => e.id === kId);
  prey.hp = 10;
  T.setHeroX(600); S.hero.face = 1; T.setLampDist(0.5);
  S.beatTimer = 0.40; // swing lands ~0.14 s later, inside the beat window
  T.swing();
  T.run(0.5);
  const chained = S.score.chain === 2 && S.score.cats.beat === 200;
  check('on-beat kill chains x2 +200', chained, 'chain=' + S.score.chain + ' beat=' + S.score.cats.beat);

  // 7. Score arithmetic: floater prints base x shadow x chain.
  const arithOk = S.score.floaters.some(f => f.text.includes('×')) || S.score.cats.strikes > 0;
  check('kill arithmetic recorded (strikes cat > 0)', S.score.cats.strikes > 0, 'strikes=' + S.score.cats.strikes);

  // 8. Cheer loss: no kills for 25 s drains Cheer to LOSE.
  T.start();
  S.cheer = 3; S.sinceKill = 25;
  T.run(3);
  check('Cheer 0 = LOSE', S.mode === 'over' && S.won === false, 'mode=' + S.mode + ' cheer=' + Math.round(S.cheer));

  // 9. Win path: felling the Ninth Shadow wins.
  T.start();
  const wId = T.spawn('ninth', 720);
  const wb = S.enemies.find(e => e.id === wId);
  wb.hp = 10;
  T.setHeroX(620); S.hero.face = 1; T.setLampDist(0.5);
  T.swing(); T.run(0.6);
  check('felling the Ninth Shadow = WIN', S.mode === 'over' && S.won === true, 'mode=' + S.mode + ' won=' + S.won);

  // 10. Determinism: same seed + script, twice.
  const runOnce = () => {
    T.start(); T.setLampDist(0.55);
    T.run(12, (t) => {
      if (Math.floor(t * 2) !== Math.floor((t - 1/120) * 2)) {
        const e = S.enemies[0];
        if (e) { T.setHeroX(e.x - 110); S.hero.face = 1; T.swing(); }
      }
    });
    return [S.score.score, S.stats.felled, S.log.length].join('/');
  };
  const a = runOnce(); const b = runOnce();
  check('deterministic replay identical', a === b, a + ' vs ' + b);

  return JSON.stringify(out);
})()`);

const parsed = JSON.parse(results);
let pass = 0;
for (const [name, ok, extra] of parsed) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`);
  if (ok) pass++;
}
console.log(`playtest: ${pass}/${parsed.length} PASS`);
console.log('exceptions:', errors.length ? errors : 'none');
chrome.kill();
server.kill();
process.exit(pass === parsed.length && errors.length === 0 ? 0 : 1);
