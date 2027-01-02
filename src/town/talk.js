// What people say, and the stories that are told by saying it. Every player has
// conversations of their own; `S` itself holds the ones that everybody watches.
import { drawText, text } from '../core/font.js';
import { tr } from '../core/lang.js';
import { wrap } from '../stage/draw.js';
import { HEROES, base } from '../stage/heroes.js';
import { frame, openBox } from './panel.js';
import { themeOf } from './theme.js';
import { T, SPOT } from './world.js';
import { nameOf as nameOfItem, ITEMS, MEALS, RODS, RANKS, SEEDS, count, take, stow, room, SEED_COST, BAIT_COST } from './items.js';
import { PLANS, plotFor, build, standing, movable, spend, lacks, bill, have } from './build.js';
import { BOOKS } from './cosy.js';
import { FIRST, missing, rescue } from './toolbox.js';
import { herdOf, homeOf, nameOf as called, suggest, sendHome, promote, noseOf, pip, BAG } from './reindeer.js';
import { machine, sitDown, milked } from './dairy.js';
import { CITY, CITY_SIGNS, CITY_TALKS, resident } from './castle.js';
import { FIVE, CAVE_TALKS, elf } from './elves.js';
import { MINE_TALKS, shutIn } from './mine.js';
import { FISH, DEAR, SERVINGS, catches, dish, isRod } from './fishing.js';

export const REPAIR = 5000, SNOW_NEEDED = 20;
const NAMES = { ...CITY, ...FIVE, nougat: 'NOUGAT', walrus: 'MOUSTACHE', cook: 'CINNAMON', squirrel: 'PISTACHIO', pip: 'PIP', lili: 'LILI' }, nameOf = title;
/** What somebody is called, in English. */
export function title(who) { return NAMES[who] ?? HEROES[who].name; }

/**
 * owner: a player, or the scene. who: a face, or null for signs and thoughts.
 * Returns the answer picked, if there were any. An answer is a line of text, or
 * { s: the text, icon: a little picture of it, price: coins, gain: coins the other
 * way round, bill: { wood: 8 }, heart: true for half a heart, note: something to
 * read about it }.
 * pic: a picture instead of a face.
 */
export function* say(S, owner, who, str, choices = null, pic = null) {
  const notes = choices?.some((c) => c.note) ? choices.map((c) => c.note) : null, b = owner.box = { who, str: tr(str), n: 0, t: 0, choices, i: 0, notes, since: 0, pic };
  for (;;) {
    yield;
    b.t++; b.n += 0.85;
    const c = owner.c ?? {}, all = b.n >= b.str.length;
    if (choices && all) { if (c.dy) { b.i = (b.i + c.dy + choices.length) % choices.length; S.sound('move'); } if (b.over !== undefined) b.i = b.over; if (notes && (++b.since > 100 || b.i)) b.since = 999; }
    if (!all && b.t % 5 === 0 && who) S.sound('talk');
    if (b.t < 5) continue;
    if (c.ok || b.tap) { b.tap = false; if (!all) { b.n = 999; continue; } S.sound('confirm'); break; }
    if (choices && all && c.no) { b.i = choices.length - 1; S.sound('move'); break; }
  }
  owner.box = null;
  return b.i;
}
export function* wait(n) { for (let i = 0; i < n; i++) yield; }

const textOf = (c) => tr(c.s ?? c);
/** What it costs, along the right side of its line; returns how wide that is. x: the right edge, or null just to measure. */
function cost(g, S, p, c, x, y, on) {
  const C = themeOf(p);
  const bits = c.price ? [[c.price, 'coin', S.coins(p) < c.price]] : c.gain ? [[`+${c.gain}`, 'coin', false]] : c.bill ? Object.keys(c.bill).map((id) => [c.bill[id], id, have(S, p, id) < c.bill[id]]) : [];
  let w = 0;
  if (c.heart) { if (x !== null) { pip(g, x - 11, y + 6, 0.5); g.drawImage(text('+', { style: on ? C.on : C.text }), x - 23, y + 3); } return 24; }
  for (const [n, id, short] of bits.reverse()) { const s = String(n); if (x !== null) { g.drawImage(S.art.icons[id], x - w - 17, y + 1, 18, 18); const a = g.globalAlpha; if (short && C.low === C.on) g.globalAlpha = a * 0.55; g.drawImage(text(s, { style: short ? C.low : on ? C.on : C.text }), x - w - 21 - s.length * 8, y + 3); g.globalAlpha = a; } w += s.length * 8 + 26; }
  return w;
}
/** The box itself, along the bottom of a view that is w pixels wide. */
export function drawBox(g, S, b, w) {
  const face = b.who && S.art.faces[b.who], big = w > 400, W = big ? 470 : w - 14, H = big ? 74 : 92, x = Math.round((w - W) / 2), y = 352 - H, open = Math.min(1, b.t / 6), left = face ? 70 : b.pic ? 56 : 12, C = themeOf(S.team.find((q) => q.box === b) ?? S.team[0]);
  g.save(); g.translate(0, Math.round((1 - open) * 30)); g.globalAlpha = open;
  frame(g, x, y, W, H, C.fill);
  if (face) {
    const talking = b.n < b.str.length && b.t % 12 < 6, blink = b.t % 170 > 163, img = NAMES[b.who] ? face[talking ? 'talk' : blink ? 'blink' : 'open'] : face[talking ? 'open' : 'calm'];
    g.fillStyle = C.sky; g.fillRect(x + 5, y + 5, 60, 60); g.fillStyle = C.snow; g.fillRect(x + 5, y + 40, 60, 25);
    g.drawImage(img, 0, 0, img.width, img.height, x + 6, y + 6, 58, 58);
    g.fillStyle = C.edge; for (const [i, j, k, l] of [[5, 5, 60, 1], [5, 64, 60, 1], [5, 5, 1, 60], [64, 5, 1, 60]]) g.fillRect(x + i, y + j, k, l);
  }
  if (!face && b.pic) { g.fillStyle = C.snow; g.fillRect(x + 6, y + 7, 46, 46); g.drawImage(S.art.icons[b.pic], 0, 0, 20, 20, x + 9, y + 10, 40, 40); g.fillStyle = C.edge; for (const [i, j, k, l] of [[6, 7, 46, 1], [6, 52, 46, 1], [6, 7, 1, 46], [51, 7, 1, 46]]) g.fillRect(x + i, y + j, k, l); }
  let top = y + 8;
  if (b.who) { drawText(g, tr(nameOf(b.who)), x + left + 4, top + 1, { align: 'left', style: C.head }); top += 14; }
  const note = b.since > 100 && b.notes?.[b.i];
  let n = note ? 999 : Math.floor(b.n);
  for (const [i, l] of wrap(note ? tr(note) : b.str, Math.floor((W - left - 12) / 8)).entries()) { const s = l.slice(0, Math.max(0, n)); n -= l.length + 1; if (s) g.drawImage(text(s, { style: C.text }), x + left + 1, top + i * 13 - 3); }
  const pal = S.team.find((q) => q.box === b)?.pal; // how good friends they are, and what is new
  if (pal) { const n = b.t < 110 && b.t % 20 < 9 ? pal.love : pal.d.love; g.save(); g.translate(x + left + 2, y + H - 18); g.scale(2, 2); for (let i = 0; i < 5; i++) pip(g, i * 10, 0, Math.min(1, n - i)); g.restore(); }
  if (b.n >= b.str.length && !b.choices && b.t % 40 < 26) { g.fillStyle = C.arrow; for (let i = 0; i < 5; i++) g.fillRect(x + W - 16 + i, y + H - 12 + i, 9 - i * 2, 1); }
  if (b.choices && b.n >= b.str.length) {
    const rich = b.choices.some((c) => c.icon), p = S.team.find((q) => q.box === b) ?? S.team[0], rh = rich ? 22 : 18, gap = rich ? 25 : 0;
    // Where the view is too narrow for a long bill, it has a line of its own: that of the answer the arrow points to
    const wide = (slim) => Math.max(...b.choices.map((c) => { const k = slim && c.bill ? 0 : cost(g, S, p, c, null); return textOf(c).length * 8 + (k ? k + 8 : 0); })) + 34 + gap, slim = wide(false) > w - 12;
    const cw = Math.max(wide(slim), slim ? Math.max(...b.choices.map((c) => (c.bill ? cost(g, S, p, c, null) : 0))) + 14 : 0), ch = b.choices.length * rh + 8 + (slim ? 24 : 0), cx = x + W - cw, cy = y - ch - 8;
    frame(g, cx, cy, cw, ch, C.fill);
    b.choices.forEach((c, i) => {
      const on = i === b.i, Y = cy + 4 + i * rh, mid = Y + (rh - 18) / 2;
      if (on) { g.fillStyle = C.hot; g.fillRect(cx + 3, Y, cw - 6, rh - 1); g.fillStyle = C.arrow; for (let k = 0; k < 5; k++) g.fillRect(cx + 9 + k, mid + 4 + k, 1, 9 - k * 2); }
      const pic = c.icon && (S.art.icons[c.icon] ?? S.art.mini[c.icon]); if (pic) g.drawImage(pic, cx + 19, Y + (on && S.t % 40 < 20 ? 0 : 1));
      g.drawImage(text(textOf(c), { style: on ? C.on : C.text }), cx + 20 + gap, mid + 2);
      if (!slim || !c.bill) cost(g, S, p, c, cx + cw - 6, mid - 1, on);
    });
    if (slim) { const Y = cy + ch - 26; g.fillStyle = C.rule; g.fillRect(cx + 6, Y, cw - 12, 1); if (b.choices[b.i]?.bill) cost(g, S, p, b.choices[b.i], cx + cw - 6, Y + 3, false); }
    b.rows = { x: cx, y: cy, w: cw, h: rh };
    // A closer look at whatever the arrow points to
    const { icon } = b.choices[b.i], big = icon && (S.art.model[icon] ?? S.art.icons[icon]);
    if (big) { const X = cx > 60 ? cx - 56 : p.seat ? cx + cw - 48 : cx, Y = cx > 60 ? cy + ch - 48 : cy - 56, up = Math.round(Math.sin(S.t * 0.08) * 1.5); frame(g, X, Y, 48, 48, C.snow); g.fillStyle = C.sky; g.fillRect(X + 3, Y + 34, 42, 11); g.fillStyle = 'rgba(20,12,30,0.2)'; g.beginPath(); g.ellipse(X + 24, Y + 42, 13, 3, 0, 0, 7); g.fill(); g.drawImage(big, X + 4, Y + 3 + up, 40, 40); }
  }
  g.restore();
}
/** Which answer is under the pointer? */
export const answer = (b, x, y) => { if (!b?.rows || !b.choices) return -1; const i = Math.floor((y - b.rows.y - 4) / b.rows.h); return x > b.rows.x && x < b.rows.x + b.rows.w && i >= 0 && i < b.choices.length ? i : -1; };

const some = (list) => list[Math.floor(Math.random() * list.length)];
const CAMP = {
  santa: ['HO HO HO! THE FIRE IS NICE AND WARM.', 'A LITTLE HOLIDAY ON THE BEACH! WHY NOT?', 'I WILL LOOK AFTER THE BOAT.'],
  princess: ['WHAT A LOVELY ISLAND! IT SMELLS OF COOKIES.', 'I FOUND A STARFISH! IT SAID HELLO. I THINK.', 'CAREFUL, SEA URCHINS STING!'],
  elf: ['A HUNDRED WINTERS IN A DREAM, AND STILL NOTHING BEATS WARM SAND.', 'I CAN FLIP RIGHT OVER THAT TENT. WATCH! ...MAYBE LATER.', 'WHEN THE OTHERS SNORE, I COME HERE TO LISTEN TO THE SEA.'],
  knight: ['I GUARD THE CAMP! NOT ONE PENGUIN SO FAR.', 'MY SWORD CUTS HOLLY VERY WELL.', 'THEY SAY THERE ARE MINES IN THE EAST...'],
};
const SIGNS = {
  ...CITY_SIGNS,
  farm: 'CHRISTMAS TOWN FARM. WEST: THE BEACH.', cross: 'NORTH: THE RIVER. EAST: THE FOREST.', beach: 'EAST: THE FARM.',
  river: 'LEFT: MOUSTACHE, FISHING SHOP. RIGHT, OVER THE BRIDGE: THE GOLDEN PUDDING, RESTAURANT.', shop: 'MOUSTACHE BUYS FISH. FRESH, PLEASE!', meadow: 'REINDEER MEADOW. SHHH! THEY ARE SHY, AND FASTER THAN ANYBODY ON FOOT.', sea: 'FISHING ALLOWED! HERRINGS IN HATS, CRABS AND SEAHORSES.', riverN: 'THE NORTH BEACH IS CLOSED FOR NOW. OPENING SOON!',
  forest: 'STRAIGHT ON: THE OLD TREE. SOUTH: THE POND.', glade: 'REINDEER CLEARING. SHHH! TWO OF THEM LIVE HERE, A WHITE ONE AND A SILVER ONE.', mine: 'THE OLD MINE. CLOSED FOR NOW, OPENING SOON! THERE IS COPPER IN THE ROCKS NEARBY.', beachN: 'THE NORTH BEACH IS CLOSED FOR NOW. OPENING SOON!',
};

const GUESTS = {
  pip: ['THE LANTERN FISH ONLY COMES OUT IN THE EVENING. IT IS SHY.', 'HOLD A LANTERN FISH AT NIGHT: NO NEED FOR A LAMP!', 'THEY SAY A PIKE WITH A CROWN LIVES IN THE RIVER. NOBODY HAS EVER CAUGHT IT!', 'HOT CHOCOLATE, AND OFF I GO TWICE AS FAST!', 'WHOEVER EATS A SNOWFLAKE SOLE GETS AS QUIET AS SNOW. REINDEER HEAR NOTHING!', 'REINDEER GIVE MILK, DID YOU KNOW? ALL IT TAKES IS A BUCKET AND WARM HANDS.', 'FIVE OF US NEVER CAME BACK FROM THE FORTRESS. I HOPE THEY ARE WARM...'],
  lili: ['WITH GOLDEN PUDDING, A JETPACK NEVER GETS TIRED. I TRIED IT!', 'THE HERRINGS HERE WEAR HATS. LOOK IN THE SEA!', 'SEE A SHADOW IN THE WATER? THROW YOUR LINE RIGHT THERE.', 'I TRIED TO STROKE A REINDEER. IT RAN! WITH A JETPACK I WOULD HAVE CAUGHT IT.', 'IN THE FOREST THERE ARE TREES FULL OF COTTON CANDY. IT GROWS BACK EVERY NIGHT!'],
};
const fill = (str, o) => Object.entries(o).reduce((s, [k, v]) => s.replace(`{${k}}`, v), tr(str));
const TIPS = ['WHITE AND SILVER REINDEER LIVE IN THE CLEARING, IN THE SOUTH-EAST. THEY LOVE MUSHROOMS!', 'MOON MUSHROOMS GROW AROUND THE POND. AT NIGHT THEY SHINE LIKE LITTLE LAMPS.', 'COPPER AND SILVER ARE IN THE ROCKS BY THE OLD MINE, IN THE NORTH-EAST. TAKE A PICKAXE!', 'BLUEBERRIES NEED TWO NIGHTS TO GROW BACK. COTTON CANDY ONLY ONE!', 'BUILD A BIRD HOUSE, AND MY FRIENDS THE ROBINS WILL VISIT YOU.'];
/** How milk becomes cheese. */
function* cheeses(N) {
  yield* N('DID YOU KNOW THAT REINDEER GIVE MILK? THERE IS A BUCKET IN YOUR CHEST!');
  yield* N('ONCE A DAY, STAND NEXT TO YOUR REINDEER WITH IT. THE MORE IT LOVES YOU, THE MORE MILK YOU GET.');
  yield* N('MY GRANDMOTHER HAD A MACHINE THAT TURNS MILK INTO CHEESE. NOUGAT KNOWS THE PLAN!');
  yield* N(fill('IT TAKES {list}. THE COPPER AND THE SILVER ARE IN THE ROCKS BY THE OLD MINE.', { list: bill(PLANS.press.cost) }));
}
/** Pay, or be told kindly that it will not do. */
function* buy(S, p, N, id, n, cost) {
  if (S.coins(p) < cost) { S.sound('deny'); yield* N('OH, YOU DO NOT HAVE ENOUGH COINS. SELL SOMETHING FIRST!'); return false; }
  if (!room(p.bag, id)) { S.sound('deny'); yield* N('YOUR BAG IS FULL!'); return false; }
  S.earn(p, -cost); stow(p.bag, id, n); S.got(p, id, n); S.sound('coin'); S.save();
  return true;
}
/** Conversations with one player, started by the green button. */
export const TALKS = {
  *sign(S, p, t) { yield* say(S, p, null, t.says === 'mine' && !shutIn(S) ? 'THE OLD MINE. THE ENTRANCE IS OPEN! THE DEEP WILL FOLLOW SOON. THERE IS COPPER IN THE ROCKS NEARBY.' : SIGNS[t.kind === 'barrier' ? S.region(p).name + (t.says === 'e' ? 'E' : 'N') : t.says]); },
  *boat(S, p) { yield* say(S, p, p.look, S.wealth() >= REPAIR ? 'WE HAVE ENOUGH COINS! LET US SEE NOUGAT.' : 'WHAT A HOLE! WE NEED 5000 COINS TO REPAIR IT.'); },
  *hearth(S, p) { yield* say(S, p, p.look, p.hearts < 5 ? 'AAAH, THAT DOES ME GOOD! ALL MY HEARTS ARE BACK.' : 'MMM, NICE AND WARM!'); if (p.hearts < 5) { p.hearts = 5; S.sound('heal'); p.cheer = 40; } },
  *books(S, p, t) { t.said = ((t.said ?? Math.floor(Math.random() * BOOKS.length)) + 1) % BOOKS.length; yield* say(S, p, null, BOOKS[t.said]); },
  *armchair(S, p) { yield* say(S, p, p.look, 'THE SOFTEST ARMCHAIR ON THE ISLAND. FIVE MORE MINUTES...'); },
  *station(S, p, t) { t.v = t.v ? 0 : 1; S.sound('whistle'); yield* say(S, p, null, t.v ? 'THE TRAIN STOPS. EVERYBODY OUT!' : 'ALL ABOARD! OFF WE GO!'); },
  *stove(S, p) { yield* say(S, p, p.look, 'MMM, NICE AND WARM!'); },
  *tree(S, p) { yield* say(S, p, p.look, 'MERRY CHRISTMAS!'); S.sound('star'); p.cheer = 60; },
  *camper(S, p, t) { const lines = CAMP[base(t.who)]; t.said = ((t.said ?? Math.floor(Math.random() * 3)) + 1) % lines.length; yield* say(S, p, t.who, lines[t.said]); },
  *bed(S, p) {
    if (!(yield* say(S, p, null, 'SLEEP UNTIL TOMORROW MORNING?', ['YES, GOOD NIGHT!', 'NOT YET']))) { p.asleep = true; p.act = null; S.sound('squeak'); }
  },
  *snowman(S, p) { yield* say(S, p, p.look, 'WHAT A SPLENDID SNOWMAN!'); S.sound('star'); },
  *oak(S, p) { yield* say(S, p, p.look, some(['THE OLDEST TREE OF THE FOREST. SOMEBODY IS SINGING INSIDE!', 'IT SMELLS OF HAZELNUT CAKE!'])); },
  *mine(S, p) { yield* say(S, p, null, shutIn(S) ? SIGNS.mine : 'THE OLD MINE. IT IS OPEN! COME IN, AND MIND YOUR HEAD.'); },
  *fountain(S, p) { yield* say(S, p, p.look, 'I MAKE A WISH! BUT I WILL NOT TELL YOU WHAT.'); S.sound('star'); p.cheer = 50; },
  press: (S, p, t) => machine(S, p, t, (str, choices) => say(S, p, p.look, str, choices)),
  *squirrel(S, p) {
    const N = (str, choices) => say(S, p, 'squirrel', str, choices); S.sound('squeak');
    if (!S.told.has('pistachio')) {
      yield* N('OH! A VISITOR! I AM PISTACHIO, AND I LOOK AFTER THE FOREST.');
      yield* N('MUSHROOMS, BERRIES, FLOWERS: TAKE WHAT YOU LIKE! IT ALL GROWS BACK OVERNIGHT.');
      if (room(p.bag, 'mintseed')) { yield* N('HERE, MINT SEEDS FOR YOUR FARM! MINT ONLY NEEDS TWO NIGHTS.'); stow(p.bag, 'mintseed', 5); S.got(p, 'mintseed', 5); S.sting('friend'); }
      S.told.add('pistachio'); S.save(); yield* cheeses(N); return;
    }
    const gift = !S.told.has('cheesegift') && ['cheese', 'brie'].find((id) => count(p.bag, id) > 0);
    if (gift) {
      if (yield* N('SNIFF, SNIFF... IS THAT REINDEER CHEESE I SMELL?', [{ s: 'A PIECE FOR YOU!', icon: gift }, 'NOT TODAY'])) return;
      take(p.bag, gift); S.told.add('cheesegift'); S.sting('found'); yield* N('MMM! JUST LIKE GRANDMOTHER MADE IT! THANK YOU, THANK YOU!');
      for (const id of ['strawseed', 'pumpseed']) { const left = stow(p.bag, id, 4); if (left) S.drop(S.region(p), id, left, p.x, p.y); S.got(p, id, 4); }
      S.save(); yield* N('HERE: STRAWBERRY AND PUMPKIN SEEDS, FROM MY SECRET DRAWER.'); return;
    }
    const k = yield* N(some(['HELLO AGAIN! DID YOU BRING NUTS? NO? NEVER MIND!', 'SHHH... HEAR THE ROBINS?', 'ANOTHER LOVELY DAY IN THE FOREST!']), [{ s: 'BUY SEEDS', icon: 'mintseed' }, { s: 'HOW DO I MAKE CHEESE?', icon: 'cheese' }, { s: 'TELL ME ABOUT THE FOREST', icon: 'shroom' }, 'GOODBYE!']);
    if (k === 1) yield* cheeses(N); else if (k === 2) yield* N(some(TIPS));
    else if (k === 0) {
      const list = Object.keys(SEEDS), id = list[yield* N('THEY ALL GROW IN WINTER. MY SECRET!', [...list.map((s) => ({ s: ITEMS[s].name, icon: s, price: SEEDS[s].cost, note: SEEDS[s].note })), 'NOTHING TODAY'])]; if (!id) return;
      const n = [5, 1][yield* N('HOW MANY SHALL IT BE?', [{ s: 'FIVE', icon: id, price: 5 * SEEDS[id].cost }, { s: 'ONE', icon: id, price: SEEDS[id].cost }, 'NOTHING TODAY'])]; if (n && (yield* buy(S, p, N, id, n, n * SEEDS[id].cost))) yield* N(SEEDS[id].note);
    }
  },
  *oven(S, p) { yield* say(S, p, p.look, 'MMM! IT SMELLS OF CINNAMON!'); },
  ...CITY_TALKS, ...CAVE_TALKS, ...MINE_TALKS,
  *guest(S, p, t) { const at = elf(S, p, t) ?? resident(S, p, t); if (at) { yield* at; return; } const lines = GUESTS[t.who]; t.said = ((t.said ?? Math.floor(Math.random() * 3)) + 1) % lines.length; yield* say(S, p, t.who, lines[t.said]); },
  *board(S, p) { const { id, left } = dish(S); yield* say(S, p, null, left ? fill('FISH OF THE DAY: {fish}. WE PAY THREE TIMES THE PRICE! STILL NEEDED: {n}', { fish: tr(ITEMS[id].name), n: left }) : 'THANK YOU! WE HAVE ALL THE FISH WE NEED TODAY. NEW DISH TOMORROW!', null, id); },
  desk: (S, p) => TALKS.walrus(S, p), counter: (S, p) => TALKS.cook(S, p),
  *walrus(S, p) {
    const N = (str, choices) => say(S, p, 'walrus', str, choices), has = (id) => count(p.bag, id) > 0;
    S.sound('hum2');
    if (!p.bag.some((s) => s && isRod(s.id))) {
      if (!S.told.has('moustache')) { yield* N('AHOY! MOUSTACHE IS THE NAME, AND FISHING IS THE GAME!'); yield* N('NO ROD? TAKE THIS ONE! IT IS OLD, BUT IT KNOWS THE RIVER BY HEART.'); } else yield* N('NO ROD ANY MORE? HERE, I ALWAYS KEEP A SPARE ONE.');
      if (!room(p.bag, 'rod')) { S.sound('deny'); yield* N('YOUR BAG IS FULL!'); return; }
      stow(p.bag, 'rod'); S.got(p, 'rod', 1); S.sting('friend');
      yield* N(S.how('cast', p));
      yield* N('THEN KEEP THE FISH INSIDE THE CANDY CANE UNTIL ALL THE STARS SHINE. I BUY EVERYTHING YOU CATCH!');
      const i = p.bag.findIndex((s) => s?.id === 'rod'); p.row = Math.floor(i / 10); p.sel = i % 10; p.show = 90;
      S.told.add('moustache'); S.save(); return;
    }
    if (Object.keys(FISH).every((id) => S.fish[id]) && !S.told.has('allfish')) {
      yield* N('TEN KINDS OF FISH! ALL OF THEM! IN FORTY YEARS I NEVER SAW THAT!'); S.told.add('allfish'); S.earnAll(500); S.sting('win'); p.cheer = 80;
      yield* N('HERE ARE 500 COINS. YOU ARE THE BEST ANGLER ON THE ISLAND!'); S.save(); return;
    }
    const all = catches(p.bag), sum = all.reduce((a, s) => a + s.n * ITEMS[s.id].price, 0), best = Math.max(...p.bag.filter((s) => s && isRod(s.id)).map((s) => RANKS.indexOf(s.id))), more = RANKS.slice(best + 1), pickd = yield* N(some(['AHOY! ARE THEY BITING TODAY?', 'A GOOD DAY TO GET YOUR FEET WET!', 'HAVE YOU SEEN MY TANK? EVERY FISH YOU CATCH GETS A FRIEND IN IT.']), [{ s: 'SELL MY FISH', icon: all.length ? all.reduce((a, s) => (ITEMS[s.id].price > ITEMS[a.id].price ? s : a)).id : 'trout', gain: sum }, { s: '5 BAITS', icon: 'bait', price: 5 * BAIT_COST }, ...(more.length ? [{ s: 'A BETTER ROD', icon: more[0] }] : []), 'GOODBYE!']);
    if (pickd === 0) {
      if (!sum) { yield* N('NOT ONE FISH IN YOUR BAG! THE RIVER IS JUST OUTSIDE.'); return; }
      p.bag.forEach((s, i) => { if (s && FISH[s.id]) p.bag[i] = null; });
      S.earn(p, sum); S.sound('coin'); S.sound('confirm'); S.told.add('soldfish'); S.save();
      yield* N(fill('WHAT BEAUTIES! HERE ARE {n} COINS.', { n: sum }));
    } else if (pickd === 1) { if (yield* buy(S, p, N, 'bait', 5, 5 * BAIT_COST)) yield* N('COOKIE CRUMBS! WITH THEM IN YOUR BAG, FISH BITE TWICE AS FAST.'); } else if (pickd === 2 && more.length) {
      const k = yield* N('LONGER CANDY CANE, QUICKER BITES, BIGGER FISH! WHICH ONE?', [...more.map((id) => ({ s: ITEMS[id].name, icon: id, price: RODS[id].cost, note: RODS[id].says })), 'NOT TODAY']), id = more[k];
      if (!id) return;
      if (S.coins(p) < RODS[id].cost) { S.sound('deny'); yield* N(fill('A FINE CHOICE! BUT YOU STILL NEED {n} COINS.', { n: RODS[id].cost - S.coins(p) })); return; }
      // The new one goes where the old one was; Moustache keeps the old one
      S.earn(p, -RODS[id].cost); S.sound('coin'); p.bag.forEach((s, i) => { if (s && isRod(s.id)) p.bag[i] = null; }); stow(p.bag, id); S.got(p, id, 1); S.save();
      S.sting('found'); p.cheer = 70; const i = p.bag.findIndex((s) => s?.id === id); p.row = Math.floor(i / 10); p.sel = i % 10; p.show = 90;
      yield* N(RODS[id].says); yield* N('I KEEP THE OLD ONE FOR SOMEBODY WHO IS JUST STARTING.');
    }
  },
  *cook(S, p) {
    const N = (str, choices) => say(S, p, 'cook', str, choices), today = dish(S), name = tr(ITEMS[today.id].name);
    S.sound('hum2');
    if (!S.told.has('cook')) {
      yield* N('WELCOME TO THE GOLDEN PUDDING! I AM CINNAMON. I COOK, AND I NEVER BURN... NOT ANY MORE!');
      yield* N('EVERY DAY I NEED THREE FISH FOR THE DISH OF THE DAY, AND I PAY THREE TIMES THE PRICE!');
      if (room(p.bag, 'cocoa')) { yield* N('THE FIRST HOT CHOCOLATE IS ON THE HOUSE. IT KEEPS YOU WARM!'); S.hint(p, S.how('eat', p)); stow(p.bag, 'cocoa'); S.got(p, 'cocoa', 1); S.sting('friend'); }
      S.told.add('cook'); S.save();
    }
    const mine = count(p.bag, today.id), n = Math.min(mine, today.left), pay = ITEMS[today.id].price * DEAR, k = yield* N(some(['WHAT CAN I GET YOU?', 'COME IN, COME IN, IT IS COLD OUTSIDE!', 'THE PUDDING IS JUST OUT OF THE OVEN!']), [{ s: 'WHAT IS ON THE MENU?', icon: 'pudding' }, { s: 'FISH OF THE DAY', icon: today.id }, 'GOODBYE!']);
    if (k === 1) {
      if (!today.left) { yield* N('THANK YOU! WE HAVE ALL THE FISH WE NEED TODAY. NEW DISH TOMORROW!'); return; }
      if (!n) { yield* N(fill('TODAY I AM COOKING: {fish}. BRING ME {n}, I PAY {c} COINS EACH!', { fish: name, n: today.left, c: pay })); return; }
      take(p.bag, today.id, n); S.dish.n += n; S.earn(p, n * pay); S.sound('coin'); S.sound('confirm'); S.save();
      yield* N(fill('EXACTLY WHAT I NEEDED! HERE ARE {n} COINS.', { n: n * pay }));
      if (S.dish.n >= SERVINGS && room(p.bag, 'pudding')) { yield* N('AND BECAUSE YOU BROUGHT ALL THREE: A GOLDEN PUDDING, JUST FOR YOU!'); stow(p.bag, 'pudding'); S.got(p, 'pudding', 1); S.sting('friend'); S.save(); }
    } else if (k === 0) {
      const list = Object.keys(MEALS).filter((id) => MEALS[id].cost && !MEALS[id].bar), i = yield* N('EVERY DISH DOES SOMETHING SPECIAL. IT WORKS FOR A FEW HOURS!', [...list.map((id) => ({ s: ITEMS[id].name, icon: id, price: MEALS[id].cost, note: MEALS[id].sold })), 'NOTHING, THANK YOU']), id = list[i];
      if (id && (yield* buy(S, p, N, id, 1, MEALS[id].cost))) { yield* N(some(['ENJOY YOUR MEAL!', 'MADE WITH LOVE, AND A LOT OF SUGAR!'])); if (!S.told.has('ate')) { S.told.add('ate'); S.hint(p, S.how('eat', p)); } }
    }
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
      if (n < SNOW_NEEDED && !count(p.bag, 'shovel')) { // without one, nobody gets any further
        rescue(S, p); if (!count(p.bag, 'shovel')) { S.sound('deny'); yield* N('YOUR BAG IS FULL!'); return; }
        S.got(p, 'shovel', 1); S.sting('friend'); S.save(); yield* N('WHERE IS YOUR SHOVEL? NEVER MIND, HERE IS ANOTHER ONE!'); return;
      }
      if (n < SNOW_NEEDED) { yield* N(n ? 'GOOD START! I NEED 20 SNOW FOR AN IGLOO.' : 'NO SNOW YET? THERE IS PLENTY ALL AROUND US!'); return; }
      yield* N('WHAT LOVELY SNOW! NOW, WHERE SHALL WE BUILD? YOU CHOOSE!');
      yield* site(S, p);
      return;
    }
    if (p.quest === 2) { yield* tour(S, p); return; }
    if (S.told.has('tamed') && !S.told.has('workshop')) { S.told.add('workshop'); yield* N('A REINDEER! HOW WONDERFUL! IT NEEDS A PLACE OF ITS OWN NEXT TO YOUR IGLOO.'); yield* N(fill('A CANDY CANE POST: {cost}. AND LATER, A STABLE FOR NEW FRIENDS!', { cost: bill(PLANS.hitch.cost) })); }
    if (!S.told.has('movers')) { S.told.add('movers'); yield* N('BY THE WAY: I CAN MOVE ANY BUILDING FOR YOU, FOR FREE! EVEN YOUR IGLOO.'); if (!S.homes[p.own]?.big) yield* N(fill('AND I CAN BUILD YOU A BIGGER IGLOO, WITH A SECOND ROOM! IT TAKES {list}.', { list: bill(PLANS.igloo2.cost) })); }
    if (S.day > 1 && !S.told.has('glade') && !S.told.has('rumour')) { S.told.add('rumour'); yield* N('FUNNY... LAST NIGHT, I SAW A GLOW BEHIND THE TREES, AT THE VERY BOTTOM OF YOUR FARM.'); }
    const k = yield* N(some(['HELLO, NEIGHBOUR! WHAT CAN I DO FOR YOU?', 'WHAT A BEAUTIFUL DAY FOR BUILDING!', 'BRR, LOVELY WEATHER! HOW IS THE FARM?']), [{ s: 'BUILD SOMETHING', icon: 'hammer' }, { s: 'MOVE A BUILDING', icon: 'igloo' }, { s: 'BUY 5 SEEDS', icon: 'seeds', price: 5 * SEED_COST }, { s: 'BUY 1 SEED', icon: 'seeds', price: SEED_COST }, { s: 'I LOST MY TOOLS', icon: 'axe' }, 'THE BOAT', 'GOODBYE!']);
    if (k === 0) { yield* workshop(S, p, N); return; }
    if (k === 1) { yield* removal(S, p, N); return; }
    if (k === 4) { yield* lost(S, p, N); return; }
    if (k < 4) {
      const n = k > 2 ? 1 : 5, cost = n * SEED_COST;
      if (S.coins(p) < cost) { S.sound('deny'); yield* N('OH, YOU DO NOT HAVE ENOUGH COINS. SELL SOMETHING FIRST!'); return; }
      if (!room(p.bag, 'seeds')) { S.sound('deny'); yield* N('YOUR BAG IS FULL!'); return; }
      S.earn(p, -cost); stow(p.bag, 'seeds', n); S.got(p, 'seeds', n); S.sound('coin');
      yield* N('HERE YOU ARE! THREE NIGHTS, AND THEY ARE RIPE.');
    } else if (k === 5) {
      if (S.wealth() < REPAIR) { yield* N(tr(S.purses ? 'TOGETHER, YOU HAVE {n} COINS OUT OF 5000. KEEP GOING!' : 'YOU HAVE {n} COINS OUT OF 5000. KEEP GOING!').replace('{n}', S.wealth())); return; }
      yield* N('5000 COINS! INCREDIBLE! BUT... WAIT A MOMENT.');
      yield* N('LOOK WHAT I FOUND IN MY TOOLBOX: AN OLD PLAN! THAT IS NOT A BOAT...');
      yield* N('IT IS A SLEIGH! A SLEIGH THAT FLIES! LET ME STUDY THIS. KEEP YOUR COINS SAFE!');
      S.told.add('plan'); S.save();
    }
  },
};
/** Choosing where the house goes. */
function* site(S, p) {
  p.plot = plotFor(S, p, 'igloo');
  while (p.plot && !p.plot.done) yield;
  const { x: X, y: Y, done } = p.plot;
  p.plot = null;
  if (done === 'no') { yield* say(S, p, 'nougat', 'NO HURRY! COME BACK WHEN YOU KNOW WHERE.'); return; }
  take(p.bag, 'snow', SNOW_NEEDED);
  const t = build(S, p, 'igloo', X, Y);
  p.look2 = [(X + 1.5) * T, (Y + 2) * T];
  while (t.grow > 0) yield;
  p.quest = 2; S.save();
  yield* wait(50);
  p.look2 = null;
  yield* tour(S, p);
}
/** Everything else he can build. Wood and stones may also lie in a chest, or in a reindeer's bag. */
function* workshop(S, p, N) {
  const nice = yield* N('WITH PLEASURE! WHAT SHALL IT BE?', [{ s: 'SOMETHING USEFUL', icon: 'press' }, { s: 'SOMETHING PRETTY', icon: 'fountain' }, 'NOTHING TODAY']); if (nice > 1) return;
  const there = (k) => (k === 'igloo2' ? standing(S, p, k)?.kind === k : (k === 'stable' || k === 'hitch') && standing(S, p, k)), list = Object.keys(PLANS).filter((k) => PLANS[k].cost && !!PLANS[k].nice === !!nice && !there(k)), i = yield* N(nice ? 'A FARM CAN NEVER BE TOO PRETTY!' : 'GOOD THINGS TO HAVE ON A FARM.', [...list.map((k) => ({ s: PLANS[k].name, icon: k, bill: PLANS[k].cost })), 'NOTHING TODAY']), key = list[i], plan = PLANS[key];
  if (!key) return;
  const less = lacks(S, p, plan), old = key === 'igloo2' ? standing(S, p, key) : null; // the small one makes room for the big one
  if (less.length) { S.sound('deny'); if (key === 'stable') S.told.add('barnplan'); yield* N(fill('I STILL NEED: {list}.', { list: bill(Object.fromEntries(less)) })); yield* N(less.some(([id]) => !['wood', 'stone', 'snow'].includes(id)) ? 'LOOK IN THE FOREST, EAST OF THE FARM! THE ORE IS IN THE ROCKS BY THE OLD MINE.' : 'THE AXE IS FOR TREES, THE PICKAXE FOR STONES!'); return; }
  let last = null, n = 0;
  for (;;) { // a fence goes on until somebody has had enough of it
    p.plot = plotFor(S, p, key, old); if (last) { const next = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => (last[2] ? [last[0] + last[2], last[1] + last[3]] : [last[0] + a, last[1] + b]))[0]; Object.assign(p.plot, { x: next[0], y: next[1] }); }
    while (p.plot && !p.plot.done) yield;
    const { x: X, y: Y, done } = p.plot; p.plot = null;
    if (done === 'no') { if (n) break; yield* N('NO HURRY! COME BACK WHEN YOU KNOW WHERE.'); return; }
    if (lacks(S, p, plan).length) { S.sound('deny'); yield* N('HM, SOME OF IT IS GONE. LET US TRY AGAIN!'); return; } spend(S, p, plan);
    const t = build(S, p, key, X, Y, old); p.look2 = [(X + plan.w / 2) * T, (Y + plan.d - 1) * T]; n++;
    last = [X, Y, ...(last && Math.abs(X - last[0]) + Math.abs(Y - last[1]) === 1 ? [X - last[0], Y - last[1]] : [])];
    while (t.grow > 0) yield;
    if (!plan.many || lacks(S, p, plan).length) break;
  }
  S.save(); if (!plan.many) yield* wait(40); p.look2 = null;
  if (key === 'hitch' || key === 'stable') for (const d of herdOf(S, p)) if (!!d.main === (key === 'hitch') && d.mode !== 'ride' && d.mode !== 'follow') sendHome(S, p, d);
  if (key === 'press') S.hint(p, count(p.bag, 'milk') ? S.how('press', p) : 'NOW FOR SOME MILK: TAKE THE BUCKET TO YOUR REINDEER!');
  yield* N(plan.done ?? 'DONE! IT LOOKS LOVELY THERE. THE AXE TAKES IT AWAY AGAIN.');
}
const LIFT = { igloo: 'YOUR IGLOO', igloo2: 'YOUR IGLOO', hitch: 'YOUR POST', stable: 'THE STABLE', press: 'THE CHEESE MACHINE', trunk: 'A BIG CHEST', fountain: 'THE FOUNTAIN' };
/** AXE, PICKAXE, HOE */
const names = (p, ids) => ids.map((id) => tr(nameOfItem(id, p.look))).join(', ');
/** Whoever has lost their tools gets them back, in the chest at home. */
function* lost(S, p, N) {
  const less = missing(S, p), chest = FIRST.filter((id) => !count(p.bag, id)), bag = FIRST.filter((id) => count(p.bag, id));
  if (!less.length) {
    yield* N('LOST? LET ME SEE... NO, YOU STILL HAVE ALL OF THEM!');
    if (bag.length) yield* N(fill('IN YOUR BAG: {list}.', { list: names(p, bag) })); if (chest.length) yield* N(fill('IN THE CHEST IN YOUR IGLOO: {list}.', { list: names(p, chest) }));
    return;
  }
  if (yield* N(fill('OH DEAR! THIS IS MISSING: {list}. SHALL I PUT IT BACK INTO YOUR CHEST?', { list: names(p, less) }), ['YES, PLEASE!', 'NOT NOW'])) { yield* N('AS YOU LIKE! I AM ALWAYS HERE.'); return; }
  for (let i = 0; i < 70; i++) { if (i % 18 === 4) S.sound('knock'); yield; }
  const { found, made, left, bagged } = rescue(S, p); S.save();
  if (found.length || made.length) { S.sting('found'); p.cheer = 50; }
  if (found.length) yield* N(fill('I FOUND THIS SOMEWHERE ELSE, AND PUT IT BACK: {list}.', { list: names(p, found) }));
  if (made.length) yield* N(fill('THIS WAS NOWHERE, SO I MADE IT AGAIN: {list}.', { list: names(p, made) }));
  if (left.length) { S.sound('deny'); yield* N(fill('BUT THERE IS NO ROOM FOR THIS: {list}. EMPTY A FEW SQUARES, AND COME BACK!', { list: names(p, left) })); return; }
  yield* N(bagged ? 'YOUR CHEST WAS FULL. LOOK IN YOUR BAG AS WELL!' : 'IT IS ALL IN THE CHEST IN YOUR IGLOO. THAT CHEST ALWAYS STAYS WITH YOU!');
}
/** Something that stands already goes somewhere else, with everything in it, and it costs nothing. */
function* removal(S, p, N) {
  const all = movable(S, p), many = (k) => all.filter((t) => t.kind === k), old = all[yield* N('MOVE SOMETHING? NO TROUBLE AT ALL, AND IT COSTS NOTHING! WHAT SHALL I CARRY?', [...all.slice(0, 9).map((t) => ({ s: many(t.kind).length > 1 ? `${tr(LIFT[t.kind])} ${many(t.kind).indexOf(t) + 1}` : LIFT[t.kind], icon: t.kind })), 'NOTHING TODAY'])];
  if (!old) return;
  p.plot = plotFor(S, p, old.kind, old); while (p.plot && !p.plot.done) yield;
  const { x: X, y: Y, done, plan } = p.plot; p.plot = null;
  if (done === 'no' || (X === old.x && Y === old.y) || !S.regions.farm.things.includes(old)) { yield* N('THEN IT STAYS WHERE IT IS!'); return; }
  const t = build(S, p, old.kind, X, Y, old); p.look2 = [(X + plan.w / 2) * T, (Y + plan.d - 1) * T];
  while (t.grow > 0) yield;
  S.save(); yield* wait(40); p.look2 = null;
  if (old.kind === 'hitch' || old.kind === 'stable') for (const d of herdOf(S, p)) if (!!d.main === (old.kind === 'hitch') && d.mode !== 'ride' && d.mode !== 'follow') sendHome(S, p, d);
  yield* N('THERE! IT LOOKS EVEN BETTER HERE.');
}

// --- Reindeer ------------------------------------------------------------------------------------------------------
/** What shall it be called? */
export function* christen(S, p, d, first) {
  if (first) { yield* wait(70); yield* say(S, p, p.look, 'IT TRUSTS ME! WHAT SHALL I CALL IT?'); }
  p.ui = { naming: true, d, str: d.name || suggest(S), cur: first ? NAME_DONE : 0, t: 0 };
  while (p.ui) yield;
  S.sound('bells'); S.save();
  if (first) { S.hint(p, S.how('ride', p)); if (!homeOf(S, d) && p.quest > 2) S.hint(p, d.main ? 'NOUGAT CAN BUILD IT A POST NEXT TO YOUR IGLOO.' : 'NOUGAT CAN BUILD A STABLE FOR YOUR OTHER REINDEER.'); }
}
export const NAME_DONE = 30; // the key that says READY
const TREATS = ['holly', 'cane', 'mint', 'shroom', 'berry'];
const DAILY = 0.5, MOST = 5; // hearts: half a one for being stroked, half a one for a treat, both once a day
/** The green button next to a friend. */
export function* petting(S, p, d) {
  const N = (str, choices) => say(S, p, null, fill(str, { name: called(d) }), choices), R = S.region(p), hearts = (n, c = '#ff6888') => { for (let i = 0; i < n; i++) R.hearts.push({ x: d.x + (Math.random() - 0.5) * 26, y: d.y - 40 - Math.random() * 12, t: -i * 5, c }); };
  const love = () => { p.pal.love = d.love; d.love = Math.min(MOST, d.love + DAILY); hearts(6); S.sound('heal'); S.save(); };
  p.pal = { d, love: d.love }; // its hearts, for everybody to see while they talk
  if (d.mode === 'stay') d.n = 400;
  S.sound('snort');
  let str = d.love >= MOST ? '{name} LOVES YOU! NOBODY RUNS FASTER.' : some(['{name} NUDGES YOU WITH A WARM NOSE.', '{name} IS HAPPY TO SEE YOU!', '{name} WAGS ITS LITTLE TAIL.']);
  for (;;) {
    const opts = [['RIDE', 'ride'], d.mode === 'follow' ? ['WAIT HERE', 'wait'] : ['FOLLOW ME', 'follow'], ['STROKE IT', 'stroke', d.petted !== S.day], ['A TREAT', 'treat', d.fed !== S.day], ...(milked(S, d) ? [] : [['MILK IT', 'milk']]), ['ITS BAG', 'bag'], ['ITS NAME', 'name'], ['ITS LOOK', 'look'], ...(d.mode !== 'home' && homeOf(S, d) ? [['GO HOME', 'home']] : []), ['GOODBYE!', 'end']];
    const i = yield* N(str, opts.map(([s, , heart]) => (heart && d.love < MOST ? { s, heart } : s))), what = opts[i][1];
    p.pal.love = d.love;
    if (what === 'stroke') {
      if (d.petted !== S.day) { d.petted = S.day; love(); str = '{name} CLOSES ITS EYES. THAT FEELS GOOD!'; } else { hearts(2); S.sound('snort'); str = '{name} WOULD LIKE THIS ALL DAY LONG! TOMORROW IT GIVES YOU A HEART AGAIN.'; }
      continue;
    }
    if (what === 'treat') {
      const have = TREATS.filter((id) => count(p.bag, id) > 0);
      if (d.fed === S.day) { str = '{name} HAS HAD ITS TREAT FOR TODAY. MORE TOMORROW!'; continue; }
      if (!have.length) { S.sound('deny'); str = '{name} LOVES HOLLY, CANDY CANES, MINT, BERRIES AND MUSHROOMS. BRING IT SOME!'; continue; }
      const k = have.length > 1 ? yield* N('WHAT WOULD {name} LIKE?', [...have.map((id) => ({ s: ITEMS[id].name, icon: id })), 'NOTHING TODAY']) : 0; if (!have[k]) continue;
      take(p.bag, have[k]); d.fed = S.day; love(); S.sound('candy'); str = 'CRUNCH, CRUNCH! {name} IS DELIGHTED.'; continue;
    }
    if (what === 'milk') { if (!count(p.bag, 'pail')) { S.sound('deny'); str = 'FOR THAT YOU NEED A BUCKET. LOOK IN YOUR CHEST!'; continue; } p.pal = null; sitDown(S, p, d); S.save(); return; }
    if (what === 'ride') S.mount(p, d); else if (what === 'follow') { d.mode = 'follow'; p.trail.length = 0; S.sound('bells'); } else if (what === 'wait') { d.mode = 'stay'; d.n = 300; S.sound('snort'); } else if (what === 'home') sendHome(S, p, d);
    else if (what === 'name') yield* christen(S, p, d); else if (what === 'look') { p.ui = { looks: true, d, coat: d.coat, nose: noseOf(d), trail: d.trail ?? 0, row: 0, t: 0 }; while (p.ui) yield; } else if (what === 'bag') { d.bag ??= Array(BAG).fill(null); p.ui = openBox(p, d.bag, fill('BAG OF {name}', { name: called(d) })); while (p.ui) yield; }
    break;
  }
  p.pal = null; S.save();
}
Object.assign(TALKS, {
  /** The post: whoever is nearby comes and stays; whoever is far away comes flying. */
  *hitch(S, p) {
    const own = herdOf(S, p), out = own.filter((d) => d.mode !== 'home' && d !== p.ride);
    if (p.ride) { yield* say(S, p, null, 'GET OFF HERE AND YOUR REINDEER STAYS AT ITS POST.'); return; }
    if (!own.length) { yield* say(S, p, null, 'A POST FOR A REINDEER. THEY LIVE IN THE MEADOW BY THE RIVER.'); return; }
    if (own.length > 1) { // only one post, but it does not have to be the same reindeer for ever
      const [first, ...rest] = own, k = yield* say(S, p, null, fill('THIS IS WHERE {name} LIVES.', { name: called(first) }), [{ s: 'EVERYBODY HOME!', icon: 'hitch' }, ...rest.map((d) => fill('{name} SHALL LIVE HERE', { name: called(d) })), 'GOODBYE!']);
      if (k > rest.length) return; if (k) { promote(S, rest[k - 1]); S.sound('star'); for (const d of [first, rest[k - 1]]) if (!sendHome(S, p, d)) d.mode = 'stay'; S.save(); yield* wait(4); return; }
    } else if (!out.length) { yield* say(S, p, null, fill('THIS IS WHERE {name} LIVES.', { name: called(own[0]) })); return; }
    for (const d of out) sendHome(S, p, d); S.sound('whistle'); yield* wait(4);
  },
  *bale(S, p) { yield* say(S, p, p.look, 'IT SMELLS OF SUMMER!'); },
  *trough(S, p) { yield* say(S, p, p.look, 'FRESH WATER, WITH A LITTLE ICE ON TOP.'); },
});
function* tour(S, p) {
  const N = (str) => say(S, p, 'nougat', str);
  yield* N('THERE! HOME SWEET HOME!');
  yield* N('IN THE CHEST INSIDE THERE IS AN AXE, A PICKAXE, A HOE, A BUCKET... AND MAGIC SEEDS!');
  yield* N('CANDY CANES! THEY EVEN GROW IN WINTER, AND YOU NEVER HAVE TO WATER THEM.');
  yield* N('THAT CHEST ALWAYS STAYS WITH YOU. AND IF YOU LOSE A TOOL ONE DAY, COME AND SEE ME!');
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
