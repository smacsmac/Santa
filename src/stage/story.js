// Cut-scenes. Each is a generator: every `yield` lets one tick of the game go by.
// S.ctl steers Santa, S.p.pose overrides his animation.
import { tr } from '../core/lang.js';
import { sprite } from './draw.js';
import { glow } from '../core/fx.js';
import { GROUND } from './player.js';
import { VAULT, ARENA, WINDOW, ISLAND, ROOM } from './level.js';

function* wait(n) { for (let i = 0; i < n; i++) yield; }
/** Someone speaks; carries on by itself, or sooner when a button is pressed. */
function* say(S, who, text, hold = 0) {
  const line = tr(text), n = 46 + line.length * 3 + hold;
  S.say(who, line, n);
  yield* wait(12);
  for (let i = 12; i < n && !S.next; i++) yield;
  S.bubble = null;
  yield* wait(5);
}
function* walk(S, x, y = S.p.y, speed = 0.62) {
  const p = S.p;
  for (let i = 0; i < 900 && (Math.abs(p.x - x) > 3 || Math.abs(p.y - y) > 3); i++) {
    S.ctl = { x: Math.abs(p.x - x) > 3 ? Math.sign(x - p.x) * speed : 0, y: Math.abs(p.y - y) > 3 ? Math.sign(y - p.y) * 0.7 : 0 };
    yield;
  }
  S.ctl = {};
  p.vx = p.vy = 0;
}
const santa = (S) => ({ head: () => ({ x: S.p.x + S.p.face * 4, y: S.p.y - S.p.z - (S.p.pose === 'sit' ? 58 : 74) }) });

export const STORY = {
  *intro(S) {
    const p = S.p, me = santa(S);
    S.card = { a: tr('PROLOGUE'), b: tr('THE ESCAPE'), t: 0 };
    S.dark = 1;
    Object.assign(p, { x: 106, y: 272, z: 15, pose: 'sit', ground: { ...GROUND, z: 15 }, noShadow: true });
    yield* wait(200);
    S.card = null;
    for (let i = 0; i < 50; i++) { S.dark = 1 - i / 50; yield; }
    S.dark = 0;
    yield* wait(70);
    yield* say(S, me, 'THREE DAYS LEFT...');
    yield* say(S, me, 'AND ALL THE CHILDREN ARE WAITING.');
    // A visitor
    const m = { kind: 'mouse', x: 266, y: 274, z: 0, key: 274, face: -1, holds: true, t: 0, run: true, update() { this.t++; }, head() { return { x: this.x, y: this.y - 24 }; }, draw(g, S2) { const f = S2.art.mouse.walk; sprite(g, f[this.run ? Math.floor(this.t / 3) % 4 : 0], this.x, this.y - (this.hop ?? 0) + 2, this.face < 0); if (this.holds) { glow(g, this.x, this.y - 26, 16, 0xffe070, 0.5); sprite(g, S2.art.props.key, this.x, this.y - 20 + Math.sin(this.t * 0.1) * 1.5); } } };
    S.mouse = S.add(m);
    while (m.x > 158) { m.x -= 1.9; yield; }
    m.run = false;
    S.sound('squeak');
    yield* say(S, m, 'SQUEAK!');
    yield* say(S, me, 'WELL, HELLO LITTLE ONE!');
    yield* say(S, me, 'YOU FOUND THE KEY?');
    S.sound('squeak');
    for (let i = 0; i < 30; i++) { m.hop = Math.abs(Math.sin(i * 0.32)) * 8; yield; }
    m.holds = false;
    S.sound('candy');
    Object.assign(p, { pose: null, z: 0, y: 276, ground: GROUND, noShadow: false, soft: 14, x: 116 });
    S.sound('land');
    yield* wait(26);
    yield* say(S, me, 'THANK YOU. TIME TO GO HOME!');
    m.run = true;
    m.face = 1;
    S.follow = m;
    yield* walk(S, 296, 304);
    S.sound('candy');
    yield* wait(18);
    S.sound('door');
    for (S.gate = 1; S.gate < 86; S.gate++) yield;
    S.right = S.full;
    S.music('cells');
    S.hint(S.how('move'), 130);
    S.hint(S.how('jump'), 200);
  },
  *chase(S) {
    const p = S.p, me = santa(S);
    S.game.sound.loop('roll', 0.35);
    for (let i = 0; i < 40; i++) { S.shakeSoft = 1; S.ctl = {}; yield; }
    p.face = -1;
    yield* say(S, me, 'WHAT IS THAT NOISE?');
    const b = S.startChase();
    S.music('boss');
    while (p.x - b.x > 330) { S.shakeSoft = 1; yield; }
    p.face = 1;
    S.shout = { text: tr('RUN!'), t: 0 };
  },
  *vault(S) {
    const p = S.p, me = santa(S), c = VAULT + 320;
    S.left = VAULT;
    S.lock = VAULT;
    S.music(null);
    yield* walk(S, c - 100, 306);
    p.face = 1;
    yield* say(S, me, 'COULD IT BE...');
    const pack = S.pack;
    yield* walk(S, c - 46, 300);
    // It wakes up, floats, and finds its owner
    S.sound('star');
    for (let i = 0; i < 130; i++) { pack.lift = 46 * (1 - Math.cos(Math.min(1, i / 90) * Math.PI)) / 2; pack.glow = Math.min(1, i / 80); if (i % 4 === 0) S.twinkle(c + (Math.random() - 0.5) * 60, 220 - pack.lift + (Math.random() - 0.5) * 50); if (i === 70) S.sound('jet'); yield; }
    for (let i = 0; i < 24; i++) { S.flash = i / 24; pack.x += (p.x - pack.x) * 0.1; yield; }
    pack.gone = true;
    p.jet = true;
    p.fuel = 100;
    p.pose = 'cheer';
    S.sting('found');
    S.shout = { text: tr('MY JETPACK!'), t: 0, long: true };
    for (let i = 24; i >= 0; i--) { S.flash = i / 24; yield; }
    for (let i = 0; i < 90; i++) { if (i % 3 === 0) S.twinkle(p.x + (Math.random() - 0.5) * 70, p.y - Math.random() * 90); yield; }
    p.pose = null;
    yield* say(S, me, 'NOW THIS CHANGES EVERYTHING.');
    S.music('works');
    S.right = S.full = ARENA.right;
    // A first loop around the room
    S.ctl = { x: 0, y: 0, jump: true, press: true }; yield;
    for (let i = 0; i < 74; i++) { S.ctl = { x: i < 30 ? 0.3 : -0.2, y: 0, jump: i % 50 < 34 }; yield; }
    S.ctl = {};
    while (!p.ground) yield;
    S.lock = null;
    S.left = VAULT;
    p.fuel = 100;
    S.hint(S.how('fly'), 330);
    S.hint(tr('HOT COCOA FILLS THE TANK'), 260);
  },
  *boss(S) {
    const p = S.p, me = santa(S), w = S.boss;
    S.left = ARENA.left;
    S.lock = ARENA.left;
    S.checkpoint = 'boss';
    S.music(null);
    yield* walk(S, ARENA.left + 170, 304);
    p.face = 1;
    const him = { head: () => ({ x: w.x + 8, y: w.y - w.z - 92 }) };
    S.sound('honk');
    yield* say(S, him, 'HALT! NOBODY LEAVES MY PRISON!');
    yield* say(S, me, 'CHRISTMAS CANNOT WAIT, WARDEN.');
    S.shout = { text: tr('THE WARDEN'), t: 0 };
    S.music('boss');
    S.bossOn = true;
    yield* wait(20);
  },
  *beaten(S) {
    const p = S.p, me = santa(S), w = S.boss;
    S.music(null);
    S.bossOn = false;
    S.things = S.things.filter((t) => t.kind !== 'snowball' && t.kind !== 'wave');
    w.look = 'dizzy';
    w.z = 0;
    while (!p.ground) yield;
    yield* wait(40);
    S.sting('win');
    // The Warden spins away across his own ice
    const dir = w.x < ARENA.left + 320 ? 1 : -1;
    w.face = dir;
    w.look = 'slide';
    for (let i = 0; i < 90; i++) { w.x += dir * Math.min(6, i * 0.2); if (i % 2) S.fx.add({ kind: 'snow', x: w.x - dir * 30, y: w.y - 4, vx: 0, vy: -1 - Math.random(), r: 2, life: 24 }); yield; }
    w.gone = true;
    yield* say(S, me, 'MERRY CHRISTMAS, WARDEN!');
    yield* walk(S, WINDOW.x - 150, 290);
    p.face = 1;
    yield* say(S, me, 'AND NOW... THE WINDOW!');
    // Straight through the glass
    p.fuel = 100;
    S.ctl = { x: 0, jump: true, press: true }; yield;
    for (let i = 0; i < 46; i++) { S.ctl = { x: i < 12 ? -0.3 : 0.2, jump: p.y - p.z > 176 }; yield; }
    S.sound('jet');
    p.manual = true;
    const x0 = p.x, z0 = p.z, y0 = p.y;
    p.pose = 'fly';
    for (let i = 0; i < 26; i++) { const k = (i / 26) ** 2; p.x = x0 + (WINDOW.x - x0) * k; p.z = z0 + (y0 - WINDOW.y - 44 - z0) * k; p.thrust = true; yield; }
    S.sound('glass');
    S.shake(16);
    p.hidden = true;
    S.hole = true;
    for (let i = 0; i < 46; i++) S.shard(WINDOW.x + (Math.random() - 0.5) * 170, WINDOW.y + (Math.random() - 0.5) * 100);
    for (let i = 0; i < 46; i++) { S.flash = i < 6 ? 1 : Math.max(0, 0.9 - (i - 6) * 0.05); yield; }
    for (let i = 0; i < 24; i++) { S.flash = i / 24; yield; }
    S.goto('flight');
  },
  *landing(S) {
    const p = S.p, me = santa(S);
    Object.assign(p, { x: ISLAND + 110, y: 304, z: 250, vz: -2, ground: null });
    S.flash = 1;
    for (let i = 0; !p.ground && i < 300; i++) { S.flash = Math.max(0, 1 - i / 20); S.ctl = { x: 0.35, y: 0 }; if (i % 3 === 0) S.puff(p.x - 12, p.y - p.z - 30, 1); yield; }
    S.flash = 0;
    S.ctl = {};
    S.shake(6);
    yield* wait(50);
    yield* say(S, me, 'WARM SAND... HOW STRANGE.');
    yield* say(S, me, 'I NEED A BOAT.');
  },
  *boat(S) {
    const p = S.p, me = santa(S), b = S.boat;
    S.lock = Math.min(S.boatX - 380, S.full - 640);
    yield* walk(S, ISLAND + 9 * ROOM + 410, 303);
    p.face = 1;
    yield* say(S, me, 'A BOAT! JUST WHAT WE NEED.');
    // Everyone he freed is already on deck
    for (const n of S.saved) { b.crew.push(n); S.sound('pop'); S.puff(b.x - 70 + b.crew.length * 26, 226, 5); yield* wait(14); }
    b.mouse = true;
    S.sound('squeak');
    yield* wait(10);
    yield* say(S, { head: () => ({ x: b.x - 20, y: 196 }) }, 'ALL ABOARD!');
    S.sting('win');
    p.vz = 8;
    p.manual = true;
    S.sound('jump');
    const x0 = p.x, y0 = p.y;
    for (let i = 0; i < 44; i++) { const k = i / 44; p.x = x0 + (b.x - 84 - x0) * k; p.y = y0 + (322 - y0) * k; p.z = 8 + 44 * k + Math.sin(k * Math.PI) * 60; p.anim = [k < 0.4 ? 'rise' : k < 0.7 ? 'apex' : 'fall', 0]; yield; }
    S.sound('land');
    p.hidden = true;
    b.santa = true;
    yield* wait(50);
    for (let i = 0; i < 190; i++) { b.x += Math.min(3, i * 0.02); if (i % 5 === 0) S.splash(b.x - 90, 326); S.dark = Math.max(0, (i - 130) / 60); yield; }
    S.goto('finale');
  },
};
