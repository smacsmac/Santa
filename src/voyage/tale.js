// Short scenes on board: casting off, and what comes after the battle.
import { tr } from '../core/lang.js';
import { keep } from '../core/save.js';

const wait = function* (n) { for (let i = 0; i < n; i++) yield; };
/** A line in a bubble; the next press hurries it along. */
function* say(S, who, str) { S.bubble = { who, str: tr(str), t: 0 }; const n = 70 + tr(str).length * 2.2; for (let i = 0; i < n; i++) { yield; if (S.next && i > 10) break; } S.bubble = null; yield* wait(8); }

export const TALE = {
  *cast(S) {
    const { boat } = S;
    S.dark = 1; boat.z = -170;
    S.card = { t: 0, over: tr('LEVEL 1'), title: tr('THE BOAT'), under: tr('THE NEXT AFTERNOON...'), life: 150 };
    for (let i = 0; i < 150; i++) { S.dark = Math.max(0, S.dark - 0.025); boat.z += (0 - boat.z) * 0.026; yield; if (S.next && i > 40) break; }
    boat.z = 0; S.dark = 0;
    yield* wait(24);
    S.card = null;
    yield* say(S, 'helm', 'FULL SPEED TO THE NORTH POLE!');
    yield* say(S, 'gun', S.solo ? 'YOU STEER, I THROW THE SNOWBALLS!' : 'YOU STEER, I WATCH FOR PIRATES!');
  },
  *beaten(S) {
    const { boat } = S;
    S.music(null);
    boat.lane = 1;
    yield* wait(50);
    S.bubble = { who: 'boss', str: tr('BRRR! I SHALL BE BACK... TONIGHT!'), t: 0 };
    yield* wait(150);
    S.bubble = null;
    S.sting('win');
    boat.cheer = 200;
    yield* wait(170);
    S.boss = null; S.bossOn = false;
    S.music('sunset');
    yield* say(S, 'gun', 'WHAT A SUNSET...');
    yield* say(S, 'helm', 'WE ARE HALFWAY HOME!');
    keep({ voyage: { v: 2, at: 4, sweets: S.sweets, time: S.time, tally: { ...S.tally } } });
    S.shout = { text: tr('HOLD ON TIGHT!'), t: 0 };
    S.sound('ignite'); S.sound('fuel');
    boat.boost = 200;
    yield* wait(56);
    // One last leap, and the whole world swings round to the side
    boat.boost = 0; boat.lane = 1; S.sound('boing'); S.sound('surge'); boat.spray(S, 30);
    for (let i = 0; i <= 44; i++) {
      const k = i / 44;
      S.lift = 150 * Math.sin(k * Math.PI * 0.5);
      boat.h = S.lift; boat.vh = 0;
      S.whip = Math.max(0, (k - 0.3) / 0.7) ** 1.4;
      S.yaw = (S.yaw ?? 0) + 34 * S.whip;
      boat.spin = Math.cos(Math.max(0, (k - 0.35) / 0.65) * 1.52);
      if (i === 20) S.sound('swish');
      yield;
    }
    S.game.cut('deck', { flip: true, resume: { sweets: S.sweets, time: S.time, tally: S.tally } });
    for (;;) yield;
  },
};
