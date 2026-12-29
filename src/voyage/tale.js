// Short scenes on board: casting off, and the evening after the battle.
import { tr } from '../core/lang.js';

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
    boat.cheer = 9999;
    S.finish();
    // Into the evening
    S.card = { t: 0, title: tr('HALFWAY!'), rows: [['CANDY', S.sweets], ['PIRATES', S.tally.pirate], ['PRESENTS', S.tally.gift], ['TIME', S.clockText]] };
    for (let i = 0; ; i++) { S.leaving = Math.min(1, i / 420); boat.z = 620 * S.leaving ** 1.6; boat.x += ((S.sea.sun[0] - 320) * 0.9 * S.leaving - boat.x) * 0.02; if (i === 240) S.card.under = tr('THE NIGHT IS COMING...'); if (i > 230 && S.next) break; yield; }
    S.sound('confirm');
    S.card = { t: 0, title: tr('TO BE CONTINUED...'), life: 9999 };
    for (let i = 0; i < 200; i++) { S.dark = Math.min(1, i / 130); if (S.next && i > 40) break; yield; }
    S.game.go('title', { menu: true });
    for (;;) yield;
  },
};
