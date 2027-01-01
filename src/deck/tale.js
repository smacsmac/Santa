// The scenes of the second half: the world tips over, a knight comes aboard,
// and everybody looks at the stars.
import { tr } from '../core/lang.js';
import { keep, saved } from '../core/save.js';
import { HEROES } from '../stage/heroes.js';
import { BX, clamp } from './view.js';

const wait = function* (n) { for (let i = 0; i < n; i++) yield; };
function* say(S, who, str) { S.bubble = { who, str: tr(str), t: 0 }; const n = 70 + tr(str).length * 2.2; for (let i = 0; i < n; i++) { yield; if (S.next && i > 10) break; } S.bubble = null; yield* wait(8); }
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/** Whatever was still in the way goes, so nobody gets hurt in the middle of a sentence. */
const calm = (S) => { S.items = S.items.filter((q) => q.x < BX - 100 || q.name === 'pole'); S.items2.length = 0; S.balls.length = 0; S.boat.sub = 0; };

export const TALE = {
  /** The camera has swung round to the side: the boat comes out of the turn and lands. */
  *arrive(S) {
    const b = S.boat;
    S.tilt = 1; b.h = 168; b.vh = 0; b.spin = 0.04; b.x = 480; S.whip = 1;
    for (let i = 0; i <= 74; i++) {
      const k = i / 74;
      b.spin = Math.min(1, 0.04 + smooth(i / 26)); S.whip = Math.max(0, 1 - i / 40); S.tilt = 1 - smooth(i / 70);
      b.h = 168 + Math.sin(k * 2.6) * 26 - 80 * k * k; b.vh = 0; b.x = 480 + (BX - 480) * smooth(k);
      yield;
    }
    S.tilt = 0; b.spin = 1; b.x = BX; b.h = Math.max(b.h, 60); b.vh = -2;
    for (let i = 0; i < 60 && b.h > 0; i++) yield;
    S.shake(6); S.sound('surge'); S.spray(BX, 40, 6);
    yield* wait(20);
    yield* say(S, 'gun', S.solo ? 'I GUARD THE STERN. YOU STEER!' : 'I GUARD THE STERN!');
    yield* say(S, 'helm', 'AND NOW THIS BOAT CAN DIVE!');
  },
  *freed(S) {
    const cage = S.foes.find((f) => f.kind === 'prison'), b = S.boat;
    calm(S);
    for (const f of S.foes) if (f !== cage && !f.out) f.struck(S, 9);
    S.sound('glass'); S.shake(8); S.flash = 0.5;
    S.puff(cage.x + 30, 60, '#ffe890', 26);
    S.music(null);
    yield* wait(30);
    for (let i = 0; i < 60 && b.h !== 0; i++) yield;
    yield* say(S, 'cage', 'FREE AT LAST! MAKE ROOM, I AM COMING!');
    // One great leap from the raft to the boat
    const x0 = cage.x - 22, h0 = cage.h + 10;
    cage.knight = false;
    S.sound('jump'); S.sound('swish');
    for (let i = 0; i <= 44; i++) { const k = i / 44; S.leaper = { x: x0 + (BX - 18 - x0) * k, h: h0 + (28 - h0) * k + 4 * 118 * k * (1 - k), a: i }; yield; }
    S.leaper = null; S.aboard = true;
    S.sound('land'); S.sound('star'); S.heave = 4; cage.away = true;
    const who = S.third, robin = who === 'knight'; S.met = !saved().knight; // somebody else sits in there when Robin himself came to the rescue
    keep({ knight: true });
    S.sting('princess');
    b.cheer = 120;
    yield* wait(70);
    yield* say(S, 'mate', robin ? 'THANK YOU! I AM ROBIN, KNIGHT OF THE NORTH!' : 'THANK YOU! THEY CAUGHT ME WHILE I WAS NAPPING!');
    yield* say(S, 'mate', robin ? 'NO SNOWBALL GETS PAST MY SHIELD!' : 'DID YOU KEEP A SEAT FOR ME?');
    yield* say(S, 'helm', robin ? 'WELCOME ABOARD, ROBIN!' : 'WELCOME ABOARD!');
    S.card = { t: 0, over: tr(who === 'princess' ? 'THE PRINCESS' : HEROES[who].name), title: tr('JOINS THE CREW!'), under: S.how('swap'), life: 200, up: 34 };
    S.sting('found');
    b.cheer = 170;
    for (let i = 0; i < 190; i++) { yield; if (S.next && i > 50) break; }
    S.card = null; b.cheer = 0;
    S.pass(2);
  },
  *home(S) {
    const boss = S.boss, b = S.boat;
    calm(S);
    S.music(null);
    yield* wait(40);
    S.bubble = { who: 'boss', str: tr('BRRR! MY BEAUTIFUL SHIP!'), t: 0 };
    yield* wait(120);
    S.bubble = null; boss.away = true;
    S.sting('win'); b.cheer = 200;
    yield* wait(150);
    S.bossOn = false;
    S.music('sunset');
    yield* wait(50);
    S.finish();
    // The boat drifts, and the picture climbs towards the sky
    S.drift = true;
    for (let i = 0; i < 130; i++) { S.look = 116 * smooth(i / 130); S.aurora = Math.max(S.aurora, i / 130); if (S.next && i > 60) break; yield; }
    S.look = 116; S.aurora = 1; S.wish = true;
    yield* say(S, 'gun', 'LOOK AT ALL THOSE STARS...');
    if (S.mate || S.aboard) yield* say(S, 'mate', 'THE NORTH POLE IS JUST BEHIND THEM.');
    yield* say(S, 'helm', 'WE WILL BE HOME FOR CHRISTMAS!');
    b.cheer = 9999;
    S.sting('found');
    S.card = { t: 0, title: tr('WE MADE IT!'), up: 14, x: 418, rows: [['CANDY', S.sweets], ['PIRATES', S.tally.pirate], ['SENT BACK', S.tally.back], ['JUMPED OVER', S.tally.hop], ['PRESENTS', S.tally.gift], ['TIME', S.clockText]] };
    for (let i = 0; ; i++) { if (i === 250 && S.met) S.card.under = tr('ROBIN UNLOCKED!'); if (i > (S.met ? 250 : 60) && S.next) break; yield; }
    S.sound('confirm');
    S.card = { t: 0, title: tr('TO BE CONTINUED...'), life: 9999 };
    for (let i = 0; i < 200; i++) { S.dark = Math.min(1, i / 130); if (S.next && i > 40) break; yield; }
    S.game.go('farms');
    for (;;) yield;
  },
};
