// What people say, and the stories that are told by saying it. Every player has
// conversations of their own; `S` itself holds the ones that everybody watches.
import { drawText, text } from '../core/font.js';
import { tr } from '../core/lang.js';
import { wrap } from '../stage/draw.js';
import { HEROES, base } from '../stage/heroes.js';
import { frame } from './panel.js';
import { T, SPOT } from './world.js';
import { count, take, stow, room, SEED_COST } from './items.js';

export const REPAIR = 5000, SNOW_NEEDED = 20;
const NAMES = { nougat: 'NOUGAT' }, nameOf = (who) => NAMES[who] ?? HEROES[who].name;

/** owner: a player, or the scene. who: a face, or null for signs and thoughts. Returns the answer picked, if there were any. */
export function* say(S, owner, who, str, choices = null) {
  const b = owner.box = { who, str: tr(str), n: 0, t: 0, choices, i: 0 };
  for (;;) {
    yield;
    b.t++; b.n += 0.85;
    const c = owner.c ?? {}, all = b.n >= b.str.length;
    if (choices && all) { if (c.dy) { b.i = (b.i + c.dy + choices.length) % choices.length; S.sound('move'); } if (b.over !== undefined) b.i = b.over; }
    if (!all && b.t % 5 === 0 && who) S.sound('talk');
    if (b.t < 5) continue;
    if (c.ok || b.tap) { b.tap = false; if (!all) { b.n = 999; continue; } S.sound('confirm'); break; }
    if (choices && all && c.no) { b.i = choices.length - 1; S.sound('move'); break; }
  }
  owner.box = null;
  return b.i;
}
export function* wait(n) { for (let i = 0; i < n; i++) yield; }

/** The box itself, along the bottom of a view that is w pixels wide. */
export function drawBox(g, S, b, w) {
  const face = b.who && S.art.faces[b.who], big = w > 400, W = big ? 470 : w - 14, H = big ? 74 : 92, x = Math.round((w - W) / 2), y = 352 - H, open = Math.min(1, b.t / 6), left = face ? 70 : 12;
  g.save(); g.translate(0, Math.round((1 - open) * 30)); g.globalAlpha = open;
  frame(g, x, y, W, H, '#fff6e4');
  if (face) {
    const talking = b.n < b.str.length && b.t % 12 < 6, blink = b.t % 170 > 163, img = b.who === 'nougat' ? face[talking ? 'talk' : blink ? 'blink' : 'open'] : face[talking ? 'open' : 'calm'];
    g.fillStyle = '#b8dcf4'; g.fillRect(x + 5, y + 5, 60, 60); g.fillStyle = '#d8eefc'; g.fillRect(x + 5, y + 40, 60, 25);
    g.drawImage(img, 0, 0, img.width, img.height, x + 6, y + 6, 58, 58);
    g.fillStyle = '#c89048'; for (const [i, j, k, l] of [[5, 5, 60, 1], [5, 64, 60, 1], [5, 5, 1, 60], [64, 5, 1, 60]]) g.fillRect(x + i, y + j, k, l);
  }
  let top = y + 8;
  if (b.who) { drawText(g, tr(nameOf(b.who)), x + left + 4, top + 1, { align: 'left', style: 'red' }); top += 14; }
  let n = Math.floor(b.n);
  for (const [i, l] of wrap(b.str, Math.floor((W - left - 12) / 8)).entries()) { const s = l.slice(0, Math.max(0, n)); n -= l.length + 1; if (s) g.drawImage(text(s, { style: 'ink' }), x + left + 1, top + i * 13 - 3); }
  if (b.n >= b.str.length && !b.choices && b.t % 40 < 26) { g.fillStyle = '#d83048'; for (let i = 0; i < 5; i++) g.fillRect(x + W - 16 + i, y + H - 12 + i, 9 - i * 2, 1); }
  if (b.choices && b.n >= b.str.length) {
    const cw = Math.max(...b.choices.map((c) => tr(c).length)) * 8 + 34, ch = b.choices.length * 18 + 8, cx = x + W - cw, cy = y - ch - 8;
    frame(g, cx, cy, cw, ch, '#fff6e4');
    b.choices.forEach((c, i) => { const on = i === b.i; if (on) { g.fillStyle = '#ffd8a0'; g.fillRect(cx + 3, cy + 4 + i * 18, cw - 6, 17); g.fillStyle = '#d83048'; for (let k = 0; k < 5; k++) g.fillRect(cx + 9 + k, cy + 8 + i * 18 + k, 1, 9 - k * 2); } g.drawImage(text(tr(c), { style: on ? 'red' : 'ink' }), cx + 20, cy + 6 + i * 18); });
    b.rows = { x: cx, y: cy, w: cw };
  }
  g.restore();
}
/** Which answer is under the pointer? */
export const answer = (b, x, y) => { if (!b?.rows || !b.choices) return -1; const i = Math.floor((y - b.rows.y - 4) / 18); return x > b.rows.x && x < b.rows.x + b.rows.w && i >= 0 && i < b.choices.length ? i : -1; };

const some = (list) => list[Math.floor(Math.random() * list.length)];
const CAMP = {
  santa: ['HO HO HO! THE FIRE IS NICE AND WARM.', 'A LITTLE HOLIDAY ON THE BEACH! WHY NOT?', 'I WILL LOOK AFTER THE BOAT.'],
  princess: ['WHAT A LOVELY ISLAND! IT SMELLS OF COOKIES.', 'I FOUND A STARFISH! IT SAID HELLO. I THINK.', 'CAREFUL, SEA URCHINS STING!'],
  knight: ['I GUARD THE CAMP! NOT ONE PENGUIN SO FAR.', 'MY SWORD CUTS HOLLY VERY WELL.', 'THEY SAY THERE ARE MINES IN THE EAST...'],
};
const SIGNS = {
  farm: 'CHRISTMAS TOWN FARM. WEST: THE BEACH.', cross: 'NORTH: THE RIVER. EAST: THE FOREST.', beach: 'EAST: THE FARM.',
  farmN: 'THE ROAD TO THE RIVER IS CLOSED: TOO MUCH SNOW. OPENING SOON!', farmE: 'THE ROAD TO THE FOREST IS CLOSED FOR NOW. OPENING SOON!', beachN: 'THE NORTH BEACH IS CLOSED FOR NOW. OPENING SOON!',
};

/** Conversations with one player, started by the green button. */
export const TALKS = {
  *sign(S, p, t) { yield* say(S, p, null, SIGNS[t.kind === 'barrier' ? S.region(p).name + (t.says === 'e' ? 'E' : 'N') : t.says]); },
  *boat(S, p) { yield* say(S, p, p.look, S.money >= REPAIR ? 'WE HAVE ENOUGH COINS! LET US SEE NOUGAT.' : 'WHAT A HOLE! WE NEED 5000 COINS TO REPAIR IT.'); },
  *stove(S, p) { yield* say(S, p, p.look, 'MMM, NICE AND WARM!'); },
  *tree(S, p) { yield* say(S, p, p.look, 'MERRY CHRISTMAS!'); S.sound('star'); p.cheer = 60; },
  *camper(S, p, t) { const lines = CAMP[base(t.who)]; t.said = ((t.said ?? Math.floor(Math.random() * 3)) + 1) % lines.length; yield* say(S, p, t.who, lines[t.said]); },
  *bed(S, p) {
    if (!(yield* say(S, p, null, 'SLEEP UNTIL TOMORROW MORNING?', ['YES, GOOD NIGHT!', 'NOT YET']))) { p.asleep = true; p.act = null; S.sound('squeak'); }
  },
  *nougat(S, p) {
    const N = (str, choices) => say(S, p, 'nougat', str, choices);
    S.sound('hum2');
    if (p.quest === 0) {
      if (S.told.has('met')) yield* N('HELLO! SO YOU NEED A HOME AS WELL?'); else {
        yield* N('HELLO, HELLO! I AM NOUGAT, BUILDER OF CHRISTMAS TOWN!');
        yield* say(S, p, p.look, 'OUR BOAT HAS A BIG HOLE. CAN YOU REPAIR IT?');
        yield* N('OH DEAR! THAT IS A LOT OF WORK. IT COSTS 5000 COINS...');
        yield* N('UNTIL THEN, YOU ARE STUCK ON OUR ISLAND! BUT THIS FARM IS EMPTY. IT IS YOURS!');
        yield* N('GROW THINGS, SELL THEM, AND YOU WILL HAVE THE COINS IN NO TIME.');
        S.told.add('met');
      }
      yield* N('FIRST YOU NEED A HOUSE. BRING ME 20 SNOW AND I WILL BUILD YOU AN IGLOO!');
      yield* N('PICK YOUR SHOVEL IN THE BAR BELOW, AND DIG!');
      p.quest = 1; S.save(); S.hint(p, S.how('tool', p)); return;
    }
    if (p.quest === 1) {
      const n = count(p.bag, 'snow');
      if (n < SNOW_NEEDED) { yield* N(n ? 'GOOD START! I NEED 20 SNOW FOR AN IGLOO.' : 'NO SNOW YET? THERE IS PLENTY ALL AROUND US!'); return; }
      yield* N('WHAT LOVELY SNOW! NOW, WHERE SHALL WE BUILD? YOU CHOOSE!');
      yield* site(S, p);
      return;
    }
    if (p.quest === 2) { yield* tour(S, p); return; }
    const k = yield* N(some(['HELLO, NEIGHBOUR! WHAT CAN I DO FOR YOU?', 'WHAT A BEAUTIFUL DAY FOR BUILDING!', 'BRR, LOVELY WEATHER! HOW IS THE FARM?']), ['BUY 5 SEEDS: 100', 'BUY 1 SEED: 20', 'THE BOAT', 'GOODBYE!']);
    if (k < 2) {
      const n = k ? 1 : 5, cost = n * SEED_COST;
      if (S.money < cost) { S.sound('deny'); yield* N('OH, YOU DO NOT HAVE ENOUGH COINS. SELL SOMETHING FIRST!'); return; }
      if (!room(p.bag, 'seeds')) { S.sound('deny'); yield* N('YOUR BAG IS FULL!'); return; }
      S.money -= cost; stow(p.bag, 'seeds', n); S.got(p, 'seeds', n); S.sound('coin');
      yield* N('HERE YOU ARE! THREE NIGHTS, AND THEY ARE RIPE.');
    } else if (k === 2) {
      if (S.money < REPAIR) { yield* N(tr('YOU HAVE {n} COINS OUT OF 5000. KEEP GOING!').replace('{n}', S.money)); return; }
      yield* N('5000 COINS! INCREDIBLE! BUT... WAIT A MOMENT.');
      yield* N('LOOK WHAT I FOUND IN MY TOOLBOX: AN OLD PLAN! THAT IS NOT A BOAT...');
      yield* N('IT IS A SLEIGH! A SLEIGH THAT FLIES! LET ME STUDY THIS. KEEP YOUR COINS SAFE!');
      S.told.add('plan'); S.save();
    }
  },
};
/** Choosing where the house goes. */
function* site(S, p) {
  const R = S.regions.farm, [x, y] = p.tile();
  p.plot = { x: Math.max(3, Math.min(R.w - 6, x + 6)), y: Math.max(4, Math.min(R.h - 8, y - 6)), t: 0 };
  while (p.plot && !p.plot.done) yield;
  const { x: X, y: Y, done } = p.plot;
  p.plot = null;
  if (done === 'no') { yield* say(S, p, 'nougat', 'NO HURRY! COME BACK WHEN YOU KNOW WHERE.'); return; }
  take(p.bag, 'snow', SNOW_NEEDED);
  const t = S.build(p, X, Y);
  p.look2 = [(X + 1.5) * T, (Y + 2) * T];
  while (t.grow > 0) yield;
  p.quest = 2; S.save();
  yield* wait(50);
  p.look2 = null;
  yield* tour(S, p);
}
function* tour(S, p) {
  const N = (str) => say(S, p, 'nougat', str);
  yield* N('THERE! HOME SWEET HOME!');
  yield* N('IN THE CHEST INSIDE THERE IS AN AXE, A PICKAXE, A HOE... AND MAGIC SEEDS!');
  yield* N('CANDY CANES! THEY EVEN GROW IN WINTER, AND YOU NEVER HAVE TO WATER THEM.');
  yield* N('PUT WHAT YOU WANT TO SELL IN THE RED SACK NEXT TO ME. THE COINS COME OVERNIGHT!');
  p.quest = 3; S.save();
}

/** Stories everybody watches. */
export const TALE = {
  *arrive(S) {
    const [bx, by] = SPOT.boat, X = (bx + 3.5) * T, Y = (by + 2) * T, crew = S.crew();
    S.dark = 1; S.cut = { place: 'beach', x: X - 40, y: Y - 20 };
    S.actors = []; S.camp(); S.boatAt = [-330, 12];
    for (let i = 0; i <= 150; i++) {
      const k = i / 150, e = 1 - (1 - k) ** 2;
      S.dark = Math.max(0, 1 - i / 40); S.boatAt = [-330 * (1 - e), 12 * (1 - e) + Math.sin(i * 0.16) * 2 * (1 - k)];
      if (i === 118) S.sound('surge');
      if (i > 112 && i % 4 === 0) S.regions.beach.bits.push(...S.puff(X + S.boatAt[0] + 50, Y - 4, 4, '#f4e0a8'));
      S.game.sound.loop('burn', 0.6 * (1 - k)); yield;
    }
    S.boatAt = null; S.sound('slam'); S.shake(7); S.regions.beach.bits.push(...S.puff(X + 40, Y - 4, 16, '#f4e0a8'));
    yield* wait(40);
    // Everybody off
    for (const [i, look] of crew.entries()) {
      const a = { look, x: X, y: Y - 14, z: 24, dir: 'd', pose: 'fly' }, tx = X + 64 + i * 26 - (i > 1 ? 40 : 0), ty = Y + 6 + (i > 1 ? 24 : i * 4);
      S.actors.push(a); S.sound('jump');
      for (let k = 0; k <= 26; k++) { const u = k / 26; a.x = X + (tx - X) * u; a.y = Y - 14 + (ty - Y + 14) * u; a.z = 24 * (1 - u) + 90 * u * (1 - u); a.dir = 'r'; yield; }
      a.z = 0; a.pose = 'stand'; a.dir = 'd'; S.sound('land'); S.regions.beach.bits.push(...S.puff(tx, ty, 5, '#f4e0a8'));
      yield* wait(8);
    }
    yield* wait(20);
    const [me, mate] = crew;
    yield* say(S, S, me, 'LAND AT LAST! IS EVERYBODY ALL RIGHT?');
    if (mate) S.actors[1].dir = 'l';
    S.actors[0].dir = 'l';
    yield* say(S, S, mate ?? me, 'WE ARE, BUT LOOK AT THE BOAT! WHAT A HOLE!');
    yield* say(S, S, me, 'WE WILL NOT GET FAR WITH THAT. WE ARE STUCK ON AN ISLAND!');
    for (const a of S.actors) a.dir = 'r';
    yield* say(S, S, mate ?? me, 'THERE IS A PATH TO THE EAST. SOMEBODY MUST LIVE HERE!');
    for (let i = 0; i <= 20; i++) { S.dark = i / 20; yield; }
    S.settle(); S.cut = null; S.actors = null;
    S.shout = { text: tr('CHRISTMAS TOWN'), over: tr('LEVEL 2'), t: 0 }; S.sting('found');
    for (let i = 20; i >= 0; i--) { S.dark = i / 20; yield; }
    S.save();
    for (const p of S.team) S.hint(p, S.how('walk', p));
  },
};
