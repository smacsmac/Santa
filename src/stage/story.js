// Cut-scenes. Each is a generator: every `yield` lets one tick of the game go by.
// S.ctl steers Santa, S.p.pose overrides his animation.
import { tr } from '../core/lang.js';
import { sprite } from './draw.js';
import { glow } from '../core/fx.js';
import { keep, saved, paint } from '../core/save.js';
import { base } from './heroes.js';
import { seat } from './team.js';
import { GROUND, LANE } from './player.js';
import { hue, tint } from './saber.js';
import { VAULT, ARENA, WINDOW, ISLAND, DOOR, ALTAR, CELL } from './level.js';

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
/** Player one walks to x; the other hero tags along. */
function* walk(S, x, speed = 0.62) {
  const p = S.p;
  for (let i = 0; i < 900 && Math.abs(p.x - x) > 3; i++) { S.ctl = { x: Math.sign(x - p.x) * speed }; yield; }
  S.ctl = {};
  p.vx = 0;
}
/** Whoever is speaking: a bubble needs to know where their head is. */
const voice = (p) => ({ head: () => ({ x: p.x + p.face * 4, y: p.y - p.z - (p.pose === 'sit' ? 58 : 74) }) }), santa = (S) => voice(S.p);

/** The wall opens on the beach. */
function* away(S) {
  const out = S.things.find((t) => t.on === 0 && t.kind === 'decor');
  S.sound('door');
  for (let i = 0; i < 50; i++) { out.on = i / 50; S.shakeSoft = 1; yield; }
  S.shakeSoft = 0;
  S.right = S.full;
  S.lock = null;
  yield* walk(S, out.x, 0.9);
  S.music(null);
  for (let i = 0; i < 30; i++) { S.flash = i / 30; yield; }
  S.goto('outside');
}

export const STORY = {
  *intro(S) {
    const p = S.p, me = santa(S);
    S.card = { a: tr('PROLOGUE'), b: tr('THE ESCAPE'), t: 0 };
    S.dark = 1;
    if (!S.quest.first) { // seen before: the door is already open
      S.gate = 999;
      S.right = S.full;
      for (const [i, h] of S.team.entries()) h.x = 200 - i * 40;
      yield* wait(200);
      S.card = null;
      S.music('cells');
      for (let i = 0; i < 40; i++) { S.dark = 1 - i / 40; yield; }
      S.dark = 0;
      return;
    }
    Object.assign(p, { x: 106, y: 272, z: 21, pose: 'sit', manual: true, noShadow: true });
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
    Object.assign(p, { pose: null, manual: false, z: 0, y: LANE, ground: GROUND, noShadow: false, soft: 14, x: 116 });
    S.sound('land');
    yield* wait(26);
    yield* say(S, me, 'THANK YOU. TIME TO GO HOME!');
    m.run = true;
    m.face = 1;
    S.follow = m;
    yield* walk(S, 296);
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
    yield* walk(S, c - 100);
    p.face = 1;
    yield* say(S, me, 'COULD IT BE...');
    const pack = S.pack;
    yield* walk(S, c - 46);
    // It wakes up, floats, and finds its owner
    S.sound('star');
    for (let i = 0; i < 130; i++) { pack.lift = 46 * (1 - Math.cos(Math.min(1, i / 90) * Math.PI)) / 2; pack.glow = Math.min(1, i / 80); if (i % 4 === 0) S.twinkle(c + (Math.random() - 0.5) * 60, 220 - pack.lift + (Math.random() - 0.5) * 50); if (i === 70) S.sound('jet'); yield; }
    for (let i = 0; i < 24; i++) { S.flash = i / 24; pack.x += (p.x - pack.x) * 0.1; yield; }
    pack.gone = true;
    p.jet = S.quest.jet = true;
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
    S.ctl = { x: 0, jump: true, press: true }; yield;
    for (let i = 0; i < 74; i++) { S.ctl = { x: i < 30 ? 0.3 : -0.2, jump: i % 50 < 34 }; yield; }
    S.ctl = {};
    while (!p.ground) yield;
    S.lock = null;
    S.left = VAULT;
    p.fuel = 100;
    S.hint(S.how('fly'), 240);
    S.hint(tr('LET GO FOR A MOMENT: IT FILLS UP!'), 260);
    S.hint(tr('SHORT PUFFS FLY FURTHER!'), 240);
  },
  *boss(S) {
    const p = S.p, me = santa(S), w = S.boss;
    S.left = ARENA.left;
    S.lock = ARENA.left;
    S.reach('boss');
    S.music(null);
    yield* walk(S, ARENA.left + 170);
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
    p.leap = 0;
    yield* wait(40);
    S.sting('win');
    // The Warden spins away across his own ice
    const dir = w.x < ARENA.left + 320 ? 1 : -1;
    w.face = dir;
    w.look = 'slide';
    for (let i = 0; i < 90; i++) { w.x += dir * Math.min(6, i * 0.2); if (i % 2) S.fx.add({ kind: 'snow', x: w.x - dir * 30, y: w.y - 4, vx: 0, vy: -1 - Math.random(), r: 2, life: 24 }); yield; }
    w.gone = true;
    yield* say(S, me, 'MERRY CHRISTMAS, WARDEN!');
    yield* walk(S, WINDOW.x - 150);
    p.face = 1;
    yield* say(S, me, 'AND NOW... THE WINDOW!');
    // Straight through the glass. There is no ground out there, so nobody goes without a rocket
    for (const h of S.team) if (h.does.twice) { yield* say(S, voice(h), 'A ROCKET? NO THANKS. ...OH. THAT IS HIGH. JUST THIS ONCE, THEN!'); S.sound('pop'); S.puff(h.x, h.y - h.z - 34, 8); h.jet = true; }
    p.fuel = 100;
    S.ctl = { x: 0, jump: true, press: true }; yield;
    for (let i = 0; i < 46; i++) { S.ctl = { x: i < 12 ? -0.3 : 0.2, jump: p.y - p.z > 176 }; yield; }
    S.sound('jet');
    p.manual = true;
    const two = S.team[1], x0 = p.x, z0 = p.z, y0 = p.y;
    if (two) Object.assign(two, { manual: true, pose: 'fly', ground: null, thrust: true });
    const w0 = two && { x: two.x, z: two.z };
    p.pose = 'fly';
    for (let i = 0; i < 26; i++) { const k = (i / 26) ** 2; p.x = x0 + (WINDOW.x - x0) * k; p.z = z0 + (y0 - WINDOW.y - 44 - z0) * k; p.thrust = true; if (two) { const q = Math.min(1, k * 1.1); two.x = w0.x + (WINDOW.x - 26 - w0.x) * q; two.z = w0.z + (y0 - WINDOW.y - 60 - w0.z) * q; } yield; }
    S.sound('glass');
    S.shake(16);
    for (const h of S.team) h.hidden = true;
    S.hole = true;
    for (let i = 0; i < 46; i++) S.shard(WINDOW.x + (Math.random() - 0.5) * 170, WINDOW.y + (Math.random() - 0.5) * 100);
    for (let i = 0; i < 46; i++) { S.flash = i < 6 ? 1 : Math.max(0, 0.9 - (i - 6) * 0.05); yield; }
    for (let i = 0; i < 24; i++) { S.flash = i / 24; yield; }
    S.goto('flight');
  },
  *landing(S) {
    const p = S.p, me = santa(S);
    Object.assign(p, { x: ISLAND + 110, z: 250, vz: -2, ground: null });
    if (S.team[1]) Object.assign(S.team[1], { x: ISLAND + 60, z: 290, vz: -2, ground: null });
    S.flash = 1;
    for (let i = 0; !p.ground && i < 300; i++) { S.flash = Math.max(0, 1 - i / 20); S.ctl = { x: 0.35 }; if (i % 3 === 0) S.puff(p.x - 12, p.y - p.z - 30, 1); yield; }
    S.flash = 0;
    S.ctl = {};
    S.shake(6);
    yield* wait(50);
    if (!S.quest.first) return;
    yield* say(S, me, 'WARM SAND... HOW STRANGE.');
    yield* say(S, me, 'I NEED A BOAT.');
  },
  /** Into the temple. */
  *enter(S) {
    const p = S.p, me = santa(S);
    S.lock = DOOR - 320;
    if (S.quest.first) {
      yield* walk(S, DOOR - 90);
      yield* wait(24);
      yield* say(S, me, 'A TEMPLE? ON A BEACH?');
      yield* say(S, me, 'I HEAR SOMEONE CALLING IN THERE.');
    }
    yield* walk(S, DOOR);
    S.music(null);
    for (let i = 0; i < 46; i++) { p.manual = true; p.y = LANE - i * 0.7; p.anim = ['walk', Math.floor(i / 6)]; S.dark = i / 46; yield; }
    S.goto('temple');
  },
  /** The moment: a sabre rises out of the light and takes the colour you choose. */
  *sabre(S) {
    const p = S.p, me = santa(S), a = S.altar;
    S.left = ALTAR - 320;
    S.lock = ALTAR - 320;
    S.music(null);
    yield* walk(S, ALTAR - 104);
    p.face = 1;
    yield* wait(20);
    yield* say(S, me, 'WHAT IS THAT LIGHT?');
    yield* walk(S, ALTAR - 44, 0.4);
    S.sound('star');
    for (let i = 0; i < 90; i++) { a.lift = 22 * (1 - Math.cos((i / 90) * Math.PI)); a.power = i / 90; S.shakeSoft = i > 40 ? 1 : 0; if (i % 3 === 0) S.twinkle(ALTAR + (Math.random() - 0.5) * 90, 210 + (Math.random() - 0.5) * 80); yield; }
    S.shakeSoft = 0;
    const color = yield* pick(S, p);
    // It flies into his hand
    for (let i = 0; i < 20; i++) { S.flash = i / 20; yield; }
    a.empty = true;
    S.quest.saber = true;
    p.saber = color;
    p.blade = 0;
    Object.assign(p, { pose: 'raise', lit: 0 });
    S.music(null);
    for (let i = 20; i >= 0; i--) { S.flash = i / 20; yield; }
    yield* wait(26);
    S.sound('ignite');
    S.sting('saber');
    S.shake(10);
    S.shout = { text: tr('THE LIGHT SABRE!'), t: 0, long: true };
    const beam = S.add({ kind: 'beam', x: p.x, y: 0, z: 0, key: LANE - 30, k: 0, update() { this.k = Math.min(1, this.k + 0.04); }, draw(g, S2) { const c = hue(color, S2.t); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const q = (i / 12) * Math.PI * 2 + S2.t * 0.008, L = 420 * this.k, x = p.x + 10, y = LANE - 104; g.fillStyle = `rgba(${c >> 16},${(c >> 8) & 255},${c & 255},${0.13 + (i % 2) * 0.05})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(q - 0.09) * L, y + Math.sin(q - 0.09) * L); g.lineTo(x + Math.cos(q + 0.09) * L, y + Math.sin(q + 0.09) * L); g.fill(); } g.globalCompositeOperation = 'source-over'; glow(g, p.x + 10, LANE - 110, 90, tint(color, S2.t), 0.6 * this.k); } });
    for (let i = 0; i < 170; i++) { p.lit = 60; if (i % 2 === 0) S.twinkle(p.x + (Math.random() - 0.5) * 120, LANE - 60 - Math.random() * 120); yield; }
    beam.gone = true;
    p.pose = null;
    yield* say(S, me, 'OH... THIS WILL BE USEFUL.');
    S.music('temple');
    // Two strokes to get the feel of it
    for (let k = 0; k < 2; k++) { S.ctl = { x: 0, slash: true }; yield; S.ctl = {}; yield* wait(22); }
    S.things.find((q) => q.kind === 'slab')?.unlock(S);
    S.lock = null;
    S.hint(S.how('slash'), 260, true);
  },
  /** Somebody else has been waiting to go home. */
  *meet(S) {
    const p = S.p, me = santa(S), c = S.jail;
    if (c.thief) { yield* STORY.thief(S); return; }
    S.left = CELL - 330;
    S.lock = CELL - 320;
    yield* walk(S, CELL - 130);
    p.face = 1;
    yield* wait(20);
    yield* say(S, c, 'PSST! OVER HERE!');
    c.pose = 'idle';
    S.sound('jump');
    yield* wait(16);
    yield* say(S, me, 'A PRINCESS? IN A CELL?');
    yield* say(S, c, 'THE PENGUINS TOOK MY SHIP!');
    yield* say(S, me, 'STAND BACK, MY FRIEND.');
    yield* walk(S, CELL - 84);
    p.face = 1;
    S.ctl = { x: 0, slash: true }; yield;
    S.ctl = {};
    yield* wait(7);
    S.sound('zap'); S.sound('crack');
    S.shake(8);
    for (let i = 0; i < 26; i++) S.fx.add({ kind: 'spark', x: CELL - 46 + (Math.random() - 0.5) * 14, y: 246, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5, r: 2, life: 40 });
    c.shut = 'open';
    S.bit(S.art.props.lock, CELL - 46, 242, 1.6, -4, 0);
    yield* wait(24);
    S.sound('door');
    while (c.lift < 166) { c.lift += 2.6 + c.lift * 0.03; yield; }
    // She has been ready for this for a long time
    c.shut = 'empty';
    S.quest.heroes.push('princess');
    const q = S.enlist('princess', CELL);
    Object.assign(q, { x: CELL, face: -1, blade: 0, manual: true, pose: 'cheer', saber: null, jet: false });
    S.p = p;
    keep({ princess: true });
    S.sting('princess');
    for (let i = 0; i < 70; i++) { if (i % 3 === 0) S.twinkle(q.x + (Math.random() - 0.5) * 70, q.y - Math.random() * 90); yield; }
    q.pose = 'idle';
    const her = voice(q);
    yield* say(S, her, 'THANK YOU! I KEPT THESE HIDDEN.');
    q.jet = true;
    q.fuel = 100;
    q.pose = 'raise';
    yield* wait(24);
    q.saber = yield* pick(S, q, 'HER SABRE: WHICH COLOUR?', p.saber);
    S.sound('ignite');
    S.shake(6);
    S.shout = { text: tr('THE PRINCESS JOINS YOU!'), t: 0, long: true };
    for (let i = 0; i < 100; i++) { q.lit = p.lit = 50; if (i === 20) { S.sound('jet'); } q.burn = i > 20 && i < 60 ? 0.7 : 0; yield; }
    q.pose = 'idle';
    yield* say(S, her, 'I JUMP HIGH. TRY TO KEEP UP!');
    yield* say(S, me, 'HO HO! THEN LET US FIND A BOAT.');
    q.pose = null;
    q.manual = false;
    yield* away(S);
  },
  /** On later visits there is somebody else in the cell, and he has only himself to blame. */
  *thief(S) {
    const p = S.p, me = santa(S), c = S.jail, him = { head: () => ({ x: CELL - 4, y: 226 }) };
    S.left = CELL - 330;
    S.lock = CELL - 320;
    yield* walk(S, CELL - 130);
    p.face = 1;
    yield* wait(20);
    S.sound('honk');
    yield* say(S, him, 'PSST! LET ME OUT! I LOCKED MYSELF IN.');
    yield* say(S, me, 'HO HO! WHERE IS YOUR KEY?');
    yield* say(S, him, 'I ATE IT. I THOUGHT IT WAS A FISH.');
    yield* walk(S, CELL - 84);
    p.face = 1;
    S.ctl = { x: 0, slash: true }; yield;
    S.ctl = {};
    yield* wait(7);
    S.sound('zap'); S.sound('crack');
    S.shake(8);
    for (let i = 0; i < 26; i++) S.fx.add({ kind: 'spark', x: CELL - 46 + (Math.random() - 0.5) * 14, y: 246, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5, r: 2, life: 40 });
    c.shut = 'open';
    S.bit(S.art.props.lock, CELL - 46, 242, 1.6, -4, 0);
    yield* wait(24);
    S.sound('door');
    while (c.lift < 166) { c.lift += 2.6 + c.lift * 0.03; yield; }
    c.pose = 'cheer';
    S.sting('found');
    yield* say(S, him, 'THANK YOU! HERE, THESE ARE MY CANDIES. ALL OF THEM!');
    for (let i = 0; i < 24; i++) { S.candy(1); if (i % 3 === 0) S.sound('candy'); S.bit(S.art.props.candy[i % 6], CELL, 240, (Math.random() - 0.5) * 5 - 1.5, -4 - Math.random() * 3, i); yield; yield; }
    for (const h of S.team) h.hearts = Math.max(h.hearts, 3);
    c.shut = 'empty';
    const run = S.add({ kind: 'decor', x: CELL, y: LANE, key: LANE + 1, t: 0, update() { this.t++; this.x += 3.4; if (this.x > S.full) this.gone = true; }, draw(g, S2) { const w = S2.art.digger.walk; sprite(g, w[Math.floor(this.t / 3) % w.length], this.x, this.y + 3); } });
    S.quest.been = true;
    yield* wait(40);
    yield* away(S);
    run.gone = true;
  },
  /** Back on the beach, and the door shuts behind them for good. */
  *outside(S) {
    const f = S.things.find((t) => t.kind === 'facade'), [p, q] = S.team;
    S.flash = 1;
    S.lock = DOOR - 320;
    S.cam = DOOR - 320;
    f.open = 1;
    p.x = DOOR;
    q.x = DOOR - 12;
    for (const h of S.team) Object.assign(h, { manual: true, hidden: h !== p });
    for (let i = 0; i < 40; i++) { S.flash = Math.max(0, 1 - i / 24); p.y = LANE - (40 - i) * 0.7; p.anim = ['walk', Math.floor(i / 6)]; yield; }
    p.y = LANE;
    p.manual = false;
    yield* walk(S, DOOR + 70);
    q.hidden = false;
    for (let i = 0; i < 34; i++) { q.y = LANE - (34 - i) * 0.8; q.anim = ['walk', Math.floor(i / 6)]; yield; }
    q.y = LANE;
    q.manual = false;
    S.sound('door');
    for (let i = 60; i >= 0; i--) { f.open = i / 60; S.shakeSoft = 1; yield; }
    S.shakeSoft = 0;
    S.sound('slam');
    S.shake(8);
    for (let i = 0; i < 12; i++) S.dust(DOOR + (Math.random() - 0.5) * 90, 268, 2);
    yield* say(S, voice(q), 'FRESH AIR AT LAST!');
    S.lock = null;
    S.reach('outside');
    if (S.quest.been) return;
    S.hint(tr('PLAYER 2 CAN JOIN AT ANY TIME!'), 300);
    S.hint(tr('2ND GAMEPAD OR NUMPAD'), 260);
    S.hint(S.how('swap'), 300);
  },
  *boat(S) {
    const p = S.p, me = santa(S), b = S.boat;
    S.lock = Math.min(S.boatX - 380, S.full - 640);
    yield* walk(S, S.boatX - 150);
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
    const two = S.team[1];
    if (two) { two.manual = true; two.anim = ['idle', 0]; }
    for (let i = 0; i < 44; i++) { const k = i / 44; p.x = x0 + (b.x - 84 - x0) * k; p.y = y0 + (322 - y0) * k; p.z = 8 + 44 * k + Math.sin(k * Math.PI) * 60; p.anim = [k < 0.4 ? 'rise' : k < 0.7 ? 'apex' : 'fall', 0]; yield; }
    S.sound('land');
    p.hidden = true;
    b.heroes.push(p.kind);
    if (two) { // she takes the short way up
      const x1 = two.x;
      S.sound('jump'); S.sound(two.jet ? 'jet' : 'swish');
      for (let i = 0; i < 40; i++) { const k = i / 40; two.x = x1 + (b.x - 50 - x1) * k; two.y = LANE + 18 * k; two.z = 52 * k + Math.sin(k * Math.PI) * 90; two.anim = [two.jet ? 'jet' : 'roll', two.jet ? i >> 2 : i * 0.4 | 0]; two.burn = 1; yield; }
      S.sound('land');
      two.hidden = true;
      b.heroes.push(two.kind);
    }
    yield* wait(50);
    for (let i = 0; i < 190; i++) { b.x += Math.min(3, i * 0.02); if (i % 5 === 0) S.splash(b.x - 90, 326); S.dark = Math.max(0, (i - 130) / 60); yield; }
    keep({ done: true, resume: null });
    S.goto('finale');
    keep({ resume: null });
  },
};

/** Nine blades fan out like a rainbow; the scene waits until one is chosen. */
function* pick(S, h, title = 'CHOOSE YOUR COLOUR', taken = -1) {
  const who = base(h.kind), k = S.picker = { i: saved().sabers[seat(S, h)][who] ?? 5, t: 0, title };
  if (k.i === taken) k.i = taken === 7 ? 6 : 7;
  S.next = false;
  S.sound('ignite');
  while (!(S.next && k.t > 30)) { k.t++; S.next = false; yield; }
  S.sound('confirm');
  for (k.done = 1; k.done < 26; k.done++) { k.t++; yield; }
  S.picker = null;
  S.next = false;
  paint(seat(S, h), who, k.i);
  return k.i;
}
