// The five who were locked up with Santa at the very beginning. They ran, they
// got lost, and they have sat round this fire ever since. They know a lot about
// dreams, and they are the ones who ask whether everybody wants to come along.
// One of the five is missing: Plum looked into the flames for too long.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { bigText, wrap } from '../stage/draw.js';
import { base } from '../stage/heroes.js';
import { T } from './world.js';
import { ITEMS, count, take, stow, room } from './items.js';
import { PLANTS, FIRE, SEAT, toss } from './cave.js';
import { frame } from './panel.js';
import { button } from './hud.js';
import { themeOf } from './theme.js';
import { say, wait } from './talk.js';
import { emerge, isPlum } from './mine.js';

export const FIVE = { basil: 'BASIL', rosie: 'ROSIE', plum: 'PLUM', berry: 'BERRY', ginger: 'HONEY' };
const fill = (str, o) => Object.entries(o).reduce((s, [k, v]) => s.replace(`{${k}}`, v), tr(str));
/** What they say when nothing else is going on. elder: Plum, after her hundred winters. */
const LINES = {
  basil: ['I KEEP WATCH. NO PENGUIN HAS EVER FOUND US HERE!', 'DO NOT TELL ANYBODY ABOUT THIS PLACE. IT IS OUR SECRET!', 'MY MARSHMALLOW IS ALMOST READY. ALMOST... OH NO. TOO LATE.', 'SOMEBODY PAINTED THIS WALL A HUNDRED YEARS AGO. OR TOMORROW. DREAMS ARE LIKE THAT.'],
  rosie: ['EVERY MORNING, THE MUSHROOMS ARE BACK. HELP YOURSELF!', 'THE FIRE LIKES FLOWERS BEST. AT LEAST I THINK SO.', 'IT IS SO COSY HERE THAT WE FORGOT TO GO HOME.'],
  berry: ['HAVE YOU TRIED THE SPRING? IT TASTES OF PEPPERMINT!', 'I DREAMT THAT I COULD FLY. THEN I FELL OFF MY LOG.', 'ZZZ... WHAT? NO, NO, I WAS NOT ASLEEP!', 'NOTHING CAN HAPPEN TO YOU IN A DREAM. YOU BLINK, AND YOU TRY AGAIN.'],
  ginger: ['WE HAD TO LEAVE IN SUCH A HURRY! ALL I TOOK WAS MY HAT.', 'MARSHMALLOWS, MARSHMALLOWS, MARSHMALLOWS! SORRY. I AM HUNGRY.', 'THE STRING OF LIGHTS? FROM THE FORTRESS. THE PENGUINS NEVER NOTICED!', 'WATCH HOW SOMEBODY MOVES BEFORE HE STRIKES. PLUM ALWAYS SAYS THAT.'],
  elder: ['A REAL FIRE, REAL FRIENDS, REAL MARSHMALLOWS. I AM THE HAPPIEST ELF IN THE WORLD.', 'DID I TELL YOU ABOUT THE GREAT SNOWBALL WAR? IT LASTED FORTY WINTERS...', 'THE STRONGEST PUSH COMES FROM A CALM HEART. AND FROM A GOOD BREAKFAST.', 'IF YOU NEED SOMEBODY WHO CAN FLIP, JUST CALL ME!'],
};
/** As long as she has not come back, they think of her. */
const MISSING = { basil: 'PLUM KNOWS EVERYTHING ABOUT DREAMS. SHE WILL FIND A WAY OUT. I HOPE...', rosie: 'I SAW RED SAND IN THE FLAMES, FAR IN THE WEST. AND SOMEBODY WAS HUMMING...', berry: 'I KEEP HER GLASSES CLEAN. SHE WILL NEED THEM!', ginger: 'I SAVED TWELVE MARSHMALLOWS FOR PLUM. WELL... ELEVEN.' };
/** What each of them has seen in the flames: a little help for whoever is looking for the star. */
const SEEN = { toys: ['rosie', 'IN THE FLAMES, I SAW A MEADOW FULL OF GIANT TOYS. SOMETHING WAS SHINING ON TOP!'], isle: ['berry', 'THERE IS A BELL ON THE ISLAND IN THE LAKE. FLYING IS FASTER THAN SWIMMING!'], camp: ['basil', 'THE THIEVES ONLY HAVE ONE GUARD. THE OTHERS ARE ASLEEP. SHHH!'], grove: ['ginger', 'I SAW A STAR HANGING IN THE BIRCH TREES, FAR IN THE EAST.'], ruin: ['basil', 'THE TALL KNIGHT IS NOT WICKED. SOMEBODY HAS TO WAKE HIM, THAT IS ALL.'] };
const next = (t, list) => { t.said = ((t.said ?? Math.floor(Math.random() * list.length)) + 1) % list.length; return list[t.said]; };

const met = (S) => S.told.has('elves'), inBag = (p) => PLANTS.filter((id) => count(p.bag, id));
/** The first time somebody comes in. */
export function* greet(S, p) {
  const who = base(p.look); S.told.add('elves'); S.sound('squeak'); p.dir = 'u';
  yield* say(S, p, 'basil', 'WHO GOES THERE? A PENGUIN?!');
  if (who === 'elf') { S.told.add('lost'); yield* reunion(S, p); S.hint(p, S.how('throw', p)); return; }
  yield* say(S, p, 'rosie', { santa: 'NO... LOOK! THE RED HAT! IT IS SANTA!', princess: 'NO... LOOK! IT IS THE PRINCESS!' }[who] ?? 'NO... LOOK! THE GREEN HAT! IT IS ROBIN!'); S.fire.joy = 80; S.sound('cheer');
  yield* say(S, p, 'berry', who === 'santa' ? 'YOU OPENED OUR CELLS, REMEMBER? WE RAN AND RAN... AND GOT LOST IN THE SNOW.' : 'SANTA OPENED OUR CELLS. WE RAN AND RAN... AND GOT LOST IN THE SNOW.');
  yield* say(S, p, 'ginger', 'THEN WE FOUND THIS CAVE, AND A FIRE THAT NEVER GOES OUT.');
  yield* say(S, p, 'berry', 'AND MARSHMALLOWS! DO NOT FORGET THE MARSHMALLOWS.');
  yield* say(S, p, 'basil', 'IT IS NO ORDINARY FIRE, THOUGH. IT LOVES PLANTS. THROW ONE IN, AND YOU WILL SEE...');
  yield* missing(S, p);
  if (!inBag(p).length) yield* say(S, p, 'rosie', 'NO PLANT? MUSHROOMS GROW IN EVERY CORNER HERE. HELP YOURSELF!');
  S.hint(p, S.how('throw', p)); S.save();
}
/** There used to be five of them. */
function* missing(S, p) {
  S.told.add('lost'); yield* say(S, p, 'rosie', 'THERE ARE FIVE OF US, YOU KNOW. BUT OUR PLUM LOOKED INTO THE PURPLE FLAMES FOR TOO LONG...');
  yield* say(S, p, 'berry', 'SHE FELL ASLEEP, AND IN THE MORNING, ONLY HER GLASSES WERE LEFT ON HER LOG.'); yield* say(S, p, 'basil', 'SHE MUST BE SOMEWHERE INSIDE THE DREAM. IF YOU GO THERE, WILL YOU LOOK FOR HER?');
}
/** For whoever has known them since before it happened. */
export function* missed(S, p) { S.told.add('lost'); S.sound('squeak'); p.dir = 'u'; yield* say(S, p, 'rosie', 'THERE YOU ARE! SOMETHING TERRIBLE HAS HAPPENED. PLUM IS GONE!'); yield* missing(S, p); S.save(); }
/** A few nights for them, a hundred winters for her. */
export function* reunion(S, p) {
  const e = S.elder; p.dir = 'u'; p.moving = false; S.told.add('elves'); S.told.add('lost'); S.sound('alert');
  if (e) { e.crumbs = [[15.9 * T, 15.8 * T], [15.1 * T, 14.7 * T]]; e.guest = true; for (let i = 0; i < 140 && e.crumbs.length; i++) { const [x, y] = e.crumbs[0], n = Math.hypot(x - e.x, y - e.y); if (n < 2) { e.crumbs.shift(); continue; } e.x += ((x - e.x) / n) * Math.min(n, 2.2); e.y += ((y - e.y) / n) * Math.min(n, 2.2); e.step += 0.14; e.moving = true; e.dir = Math.abs(x - e.x) > Math.abs(y - e.y) ? (x < e.x ? 'l' : 'r') : 'u'; yield; } e.moving = false; e.dir = 'u'; }
  yield* say(S, p, 'basil', 'HALT! WHO IS THAT? AN EYE PATCH? A SWORD OF LIGHT?!'); yield* say(S, p, 'elf', 'BASIL... STILL KEEPING WATCH. AND YOUR MARSHMALLOW IS BURNING AGAIN.');
  yield* say(S, p, 'rosie', 'THAT VOICE... PLUM?! BUT YOU WERE ONLY GONE FOR A FEW NIGHTS!'); S.fire.joy = 189; S.fire.flare = 0.8; S.sound('cheer'); S.sting('win'); if (e) e.cheer = 150; else if (isPlum(p)) p.cheer = 150;
  const R = S.region(p); for (const c of ['#ff5878', '#ffd048', '#58d870', '#50b8ff', '#d080ff']) R.bits.push(...S.puff(FIRE.x, FIRE.y, 14, c, 150).map((b) => ({ ...b, z: b.z + 60 + Math.random() * 50, life: b.life + 60 }))); yield* wait(110);
  yield* say(S, p, 'elf', 'FOR ME, IT WAS A HUNDRED WINTERS. AND I THOUGHT OF YOU IN EVERY SINGLE ONE.'); yield* say(S, p, 'berry', 'WE KEPT YOUR GLASSES! LOOK, NOT A SCRATCH!'); yield* say(S, p, 'elf', 'KEEP THEM, LITTLE ONE. THESE DAYS, I ONLY NEED ONE HALF.');
  yield* say(S, p, 'ginger', 'AND ELEVEN MARSHMALLOWS! ALL FOR YOU!'); yield* say(S, p, 'elf', e ? 'THANK YOU FOR BRINGING ME HOME. WHENEVER YOU NEED SOMEBODY WHO CAN FLIP: HERE I AM!' : 'IT IS GOOD TO BE HOME.');
  S.told.add('plum'); S.elder = null; S.circle(); S.shout = { text: tr('PLUM IS HOME!'), over: tr('FIVE ELVES ROUND ONE FIRE'), t: 0 }; S.sting('friend'); S.save();
}
/** The first time the fire turns purple. */
export function* marvel(S, p) {
  S.told.add('violet'); yield* wait(70);
  yield* say(S, p, 'rosie', 'OOOOH! LOOK! THE FIRE IS DREAMING!');
  yield* say(S, p, 'ginger', 'LOOK INTO THE FLAMES, CLOSE YOUR EYES... AND YOU ARE THERE.');
  yield* say(S, p, 'berry', 'A WHOLE WORLD! MOUNTAINS, A LAKE, GRASS UP TO MY NOSE!');
  yield* say(S, p, 'basil', 'AND IN THE DREAM, EVERYBODY IS SANTA. EVEN ME!'); S.save();
}
/** Anybody round the fire. */
export const elf = (S, p, t) => (FIVE[t.who] || t.who === 'elder' ? chat(S, p, t) : null);
function* chat(S, p, t) {
  const { who } = t, face = who === 'elder' ? 'elf' : who, { s: got, seen } = S.dream, tip = Object.entries(SEEN).find(([id, [w]]) => w === who && !got.includes(id) && (id !== 'ruin' || got.length > 3)); S.sound('squeak');
  if (!met(S)) { yield* greet(S, p); return; }
  if (S.dream.done && !(t.proud > 0)) { t.proud = 1; yield* say(S, p, face, { basil: 'THE KNIGHT WAVED AT US FROM THE FLAMES. HE LOOKS SO HAPPY!', rosie: 'THE STAR SHINES ALL THE WAY INTO OUR CAVE. THANK YOU!', elder: 'THERE ARE SIX GIFTS IN THE DREAM. HAVE YOU FOUND THEM ALL?', berry: 'CAN WE GO BACK TO THE DREAM? I LOVE THE GRASS!', ginger: 'IN THE DREAM, I ATE A COOKIE AS BIG AS THE MOON.' }[who]); return; }
  if (seen && tip && t.tip !== tip[0]) { t.tip = tip[0]; yield* say(S, p, who, tip[1][1]); return; }
  if (!S.told.has('plum') && !(t.sad > 0)) { t.sad = 1; yield* say(S, p, who, MISSING[who]); return; }
  yield* say(S, p, face, next(t, LINES[who]));
}
/** A friend's hand, for whoever has come without anything that grows. */
function* lend(S, p) { const R = S.region(p), t = R.things.find((q) => q.who === 'rosie'); yield* say(S, p, 'rosie', 'NO PLANT? WAIT, I HAVE ONE LEFT!'); toss(S, R, 'shroom', { x: (t.x + 0.5) * T, y: (t.y + 1) * T }, p); }
export const CAVE_TALKS = {
  *blaze(S, p) {
    if (!met(S)) { yield* greet(S, p); return; }
    const mine = inBag(p).slice(0, 6); if (!mine.length) { yield* lend(S, p); return; }
    const k = yield* say(S, p, null, 'THE FIRE CRACKLES HAPPILY. DO YOU THROW A PLANT IN?', [...mine.map((id) => ({ s: ITEMS[id].name, icon: id })), 'BETTER NOT']), id = mine[k];
    if (id && take(p.bag, id)) { toss(S, S.region(p), id, p, p); yield* wait(10); }
  },
  *mural(S, p) {
    const { s, done } = S.dream; if (done) yield* say(S, p, null, 'THE GREAT TREE SHINES ON THE OLD PAINTING, ALL THE WAY TO THE END OF THE WORLD.'); else if (s.length) yield* say(S, p, null, fill('STARS SHINING ON THE OLD PAINTING: {n} OUT OF 5. AS IF IT KNEW...', { n: s.length }));
    else yield* say(S, p, null, 'AN OLD PAINTING: SOMEBODY IN A RED HAT, WITH A SWORD OF LIGHT. AND SOMEBODY VERY, VERY TALL...');
  },
  *spring(S, p) { S.sound('splash'); p.hearts = 5; p.cheer = 30; S.sound('heal'); yield* say(S, p, null, 'BRRR, ICE COLD! IT TASTES OF PEPPERMINT. ALL YOUR HEARTS ARE BACK.'); },
  *cot(S, p) { yield* say(S, p, null, 'A SMALL BED OF STRAW. IT SMELLS OF FOREST AND MARSHMALLOW.'); },
  *perch(S, p) { const at = yield* sit(S, p); p.hearts = 5; S.sound('heal'); yield* say(S, p, 'ginger', 'THIS SEAT IS YOURS. WARM YOUR FEET! ALL YOUR HEARTS ARE BACK.'); yield* rise(S, p, at); },
};
/** Onto the free log, in one hop. Returns where they came from. */
function* sit(S, p) { const at = [p.x, p.y], [X, Y] = SEAT; S.sound('jump'); for (let i = 1; i <= 20; i++) { const e = i / 20; p.x = at[0] + (X - at[0]) * e; p.y = at[1] + (Y - at[1]) * e; p.z = 7 * e + Math.sin(e * Math.PI) * 18; yield; } p.dir = 'l'; p.way = null; S.sound('land'); yield* wait(10); return at; }
function* rise(S, p, [x, y]) { const [X, Y] = SEAT; S.sound('jump'); for (let i = 1; i <= 18; i++) { const e = i / 18; p.x = X + (x - X) * e; p.y = Y + (y - Y) * e; p.z = 7 * (1 - e) + Math.sin(e * Math.PI) * 16; yield; } p.z = 0; S.sound('land'); }

// --- Into the dream, and out of it --------------------------------------------------------------------------------------------
/** Everybody stops and watches: nobody is left behind, or called away in the middle of something, without having said yes. */
export function* slumber(S, p) {
  const { game, fire: f } = S, door = game.scenes.dream, duo = S.team.length > 1, sage = S.told.has('plum') && !S.team.some(isPlum) ? 'elf' : 'rosie'; S.sound('star'); // whoever knows most about dreams
  for (let i = 0; i < 1200 && door.state === 'busy'; i++) yield; // the book is still being fetched
  if (door.state !== 'ready') { yield* say(S, S, sage, 'HMM... THIS SCREEN DOES NOT KNOW HOW TO DREAM. TRY ANOTHER COMPUTER, OR ANOTHER BROWSER!'); door.open(); return; }
  if (duo) { if (!(yield* vote(S, p))) { yield* say(S, S, sage, 'ANOTHER TIME, THEN. THE FIRE CAN WAIT!'); return; } } else if ((yield* say(S, S, sage, 'SIT DOWN WITH US. SHALL WE CLOSE OUR EYES?', [{ s: 'INTO THE DREAM!' }, 'NOT YET'])) !== 0) return;
  const at = yield* sit(S, p), before = S.dream.s.length, over = S.dream.done; p.look2 = [FIRE.x, FIRE.y - 34]; S.sting('lullaby'); f.joy = 0;
  for (let i = 0; i <= 120; i++) { const k = i / 120; f.flare = Math.max(f.flare, Math.min(1, k * 1.4)); S.haze = Math.max(0, (k - 0.35) / 0.65) ** 1.5; if (i === 50) S.sound('surge'); yield; }
  S.haze = 1; S.save(); door.failed = false; game.nap('dream', { town: S, seat: p.seat });
  yield; // the town holds its breath here, for as long as the dream lasts
  if (S.dream.out === 'mine') { f.flare = f.wish = f.hue = 0; yield* emerge(S); return; } // not every way out of a dream leads back to where it began
  const now = S.dream.s.length, won = S.dream.done && !over, n = (S.dream.n = (S.dream.n ?? 0) + (door.failed ? 0 : 1)); S.tuned = null; f.flare = 0.6; f.wish = 0;
  for (let i = 0; i <= 70; i++) { S.haze = 1 - i / 70; if (i === 20) S.tune(); yield; } S.haze = 0; p.look2 = null;
  if (door.failed) { yield* say(S, S, sage, 'HMM... THIS SCREEN DOES NOT KNOW HOW TO DREAM. TRY ANOTHER COMPUTER, OR ANOTHER BROWSER!'); yield* rise(S, p, at); return; }
  if (won) yield* feast(S, p); else {
    if (n === 1) { yield* say(S, S, 'rosie', 'YOU ARE BACK! WELL? WHAT DID YOU SEE?'); yield* say(S, S, p.look, 'A WHOLE VALLEY! AND A LITTLE FLAME THAT TALKS!'); yield* say(S, S, 'basil', 'THAT IS EMBER! ALWAYS JUMPING OUT OF THE FIRE...'); }
    if (now > before) { S.sound('star'); yield* say(S, S, sage, now > before + 1 ? 'LOOK AT THE WALL! NEW STARS ARE SHINING ON THE OLD PAINTING.' : 'LOOK AT THE WALL! A NEW STAR IS SHINING ON THE OLD PAINTING.'); }
    if (n === 1) yield* say(S, S, 'ginger', 'THE FIRE IS CALM AGAIN. ONE MORE PLANT, AND YOU CAN GO BACK!');
  }
  yield* rise(S, p, at); S.save();
}
/** The star is back where it belongs. */
function* feast(S, p) {
  const R = S.region(p); S.fire.joy = 189; S.sound('cheer'); S.sting('win'); for (const c of ['#ff5878', '#ffd048', '#58d870', '#50b8ff', '#d080ff']) R.bits.push(...S.puff(FIRE.x, FIRE.y, 14, c, 150).map((b) => ({ ...b, z: b.z + 60 + Math.random() * 50, life: b.life + 60 }))); yield* wait(90);
  yield* say(S, S, 'rosie', 'THE STAR! IT SHINES AGAIN! WE SAW IT IN THE FLAMES!'); yield* say(S, S, 'basil', 'AND THE TALL KNIGHT WAVED AT US! HIP, HIP, HOORAY!');
  for (const q of S.team) if (room(q.bag, 'starry')) { stow(q.bag, 'starry', 2); S.got(q, 'starry', 2); } S.sound('heal');
  yield* say(S, S, 'berry', 'WE MADE THIS FOR YOU, OUT OF THE LAST SPARKS: STAR SYRUP!', null, null); S.told.add('starlit');
}

// --- Do we all want to? -------------------------------------------------------------------------------------------------------------
const PANE = { w: 296, h: 156, y: 88 }, left = (S, i) => i * 321 + Math.round((319 - PANE.w) / 2), YES = [PANE.w / 2, 104], NO = [PANE.w / 2, 178];
/** Each of them answers with their own green button. Only when everybody has does it begin. */
export function* vote(S, p) {
  const { input } = S.game, held = S.team.map(() => ({})), a = (S.ask = { t: 0, yes: S.team.map(() => 0), first: p.seat, done: 0, no: false }); S.sound('heal');
  for (;;) {
    yield; a.t++;
    for (const q of S.team) {
      const m = input.menu(held[q.seat], q.seat), { pointer: o } = input, near = (b) => !q.seat && o.tapped && Math.abs(o.x - left(S, 0) - b[0]) < 70 && Math.abs(o.y - PANE.y - b[1]) < 24; if (a.yes[q.seat]) a.yes[q.seat]++; if (a.t < 34 || a.no) continue; // whoever was busy pressing buttons gets a moment to look up
      if ((m.a || m.ok || near(YES)) && !a.yes[q.seat]) { a.yes[q.seat] = 1; S.sound('confirm'); S.sound('pop'); } else if (m.no || m.menu || near(NO)) { a.no = true; S.sound('deny'); a.done = 0; }
    }
    if ((a.no || a.yes.every(Boolean)) && ++a.done > (a.no ? 12 : 46)) { if (a.done === 47) S.sound('star'); const { no } = a; S.ask = null; return !no; }
  }
}
/** One half of the question for each of them. */
export function drawVote(g, S) {
  const a = S.ask; if (!a) return; const open = Math.min(1, a.t / 12) * (a.no ? Math.max(0, 1 - a.done / 12) : 1), all = a.yes.every(Boolean); g.fillStyle = `rgba(24,6,52,${0.5 * open})`; g.fillRect(0, 0, 640, 360);
  for (const p of S.team) {
    const C = themeOf(p), i = p.seat, x = left(S, i), y = Math.round(PANE.y + (1 - open) * 40), mid = x + PANE.w / 2, yes = a.yes[i]; g.save(); g.globalAlpha = open; frame(g, x, y, PANE.w, PANE.h, C.fill);
    drawText(g, tr(i ? 'PLAYER 2' : 'PLAYER 1'), mid, y + 10, { style: C.head }); wrap(tr('DO YOU WANT TO FOLLOW THE PURPLE FIRE INTO THE DREAM?'), 33).forEach((l, n) => drawText(g, l, mid, y + 30 + n * 14, { style: C.text }));
    if (yes) { const k = Math.min(1, yes / 10), s = Math.round(4 * (k < 1 ? 0.6 + k * 0.7 : 1)); for (const [o, c] of [[2, '#0c3c1c'], [0, '#58e070']]) { g.fillStyle = c; for (let n = 0; n < 12; n++) { const u = n < 4 ? n : n - 4, px = mid - 20 + n * 4, py = y + 98 + (n < 4 ? u * 4 : 12 - u * 4 - 0); g.fillRect(px - o, py - o, s + 1 + o * 2, s + 5 + o * 2); } } drawText(g, tr(all ? 'LET\'S GO!' : 'WAITING FOR THE OTHER PLAYER...'), mid, y + 134, { style: all ? C.head : C.text }); } else {
      const ready = a.t > 34; g.globalAlpha = open * (ready ? 1 : 0.4); button(g, S, p, 'green', mid, y + YES[1] - 18 + (ready && a.t % 40 < 20 ? 0 : 2), ready && a.t % 40 > 33); g.globalAlpha = open; drawText(g, tr('YES, I DO!'), mid, y + YES[1] + 4, { style: C.head });
      const s = tr('NOT NOW'), w = s.length * 8; button(g, S, p, 'red', mid - w / 2 - 12, y + 136, false); drawText(g, s, mid + 14, y + 132, { style: C.text });
    } g.restore();
  }
  g.globalAlpha = open; [a.first ? 'PLAYER 2 GOES FIRST, AND THE OTHER ONE WATCHES.' : 'PLAYER 1 GOES FIRST, AND THE OTHER ONE WATCHES.', 'YOU CAN SWAP PLACES IN THE MENU.'].forEach((l, n) => drawText(g, tr(l), 320, 262 + n * 14, { style: 'white' })); bigText(g, tr('THE FIRE IS CALLING!'), 320, 58, 'fire', 1); g.globalAlpha = 1;
}
