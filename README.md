# WAYANG: Shadow of the Ninth Night — 9 Nights, 4 Shadow Kinds, One Lamp

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Riial/makefun-best-arcade-game-20261201-2000-v5/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Riial/makefun-best-arcade-game-20261201-2000-v5/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

You are the dalang. Move the hero puppet, swing its arm, slide the lamp —
and keep the crowd cheering for nine nights.

A shadow-puppet arcade game with a layered model:

- **Two sticks, one hero:** the body stick moves the puppet (A/D), the arm
  stick swings its weapon (click). A swing only lands when the hero's
  *shadow* touches the enemy shadow.
- **The lamp is distance:** slide the mouse to move the oil lamp. Lamp
  close to the screen casts a giant shadow — double damage, slow swings,
  oil burns fast. Lamp far casts a small, quick shadow. A giant shadow
  also covers the lamp against the Lamp Eater.
- **Every strike is announced:** enemy shadows swell, raise pips and draw
  a red line to their target before striking — the Shadow Ogre's smash,
  the Kris Dancer's lunge (interrupt it for +150), the Lamp Eater's blow,
  and the Ninth Shadow's triple strike before its heart opens (×4).
- **Gamelan chain:** kills landed on the beat raise the multiplier to ×8
  and pay +200; off-beat kills reset it. The crowd's Cheer is the clock —
  twenty seconds without a kill and the audience drifts away.
- **Oil and wick:** oil drains faster under a giant shadow; fetch the
  kendi jug to refill, and trim the wick (SPACE) before the flame
  flickers your aim away.
- **Transparent scoring:** every kill prints its arithmetic
  (base × shadow × chain), and game over shows the full breakdown.

Survive nine nights of growing shadow quotas, then face the Ninth Shadow,
which mirrors your every move before baring its heart.

**Controls:** A/D move · mouse lamp · click swing · SPACE trim wick · R restart · M mute.

Play locally: `node serve.ts`, then open http://localhost:8095.
Hand in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
