// Map of the prologue. Three stretches of world: the fortress (prison, then toy
// works), the island, and the temple on its beach. Each room is 480 pixels wide;
// positions are per room. Penguins come one at a time, now and then in pairs;
// the hard way has many more of them (see `crowd`).
import { candy, cocoa, crate, platform, star, cage, button, parasol, faller, press, grate, bar, decor } from './things.js';
import { guard, spiky, lounger, digger, slider, thrower, pitcher, flyer, crab, fish, idol, warden } from './foes.js';
import { facade, gateway, altar, vines, crystal, slabDoor, cell, wayOut, torch, spikes } from './relics.js';
import { sprite } from './draw.js';
import { glow } from '../core/fx.js';
import { tr } from '../core/lang.js';

export const ROOM = 480, ISLAND = 20000, TEMPLE = 40000;
const PRISON = ['start', 'cells', 'hall', 'cells', 'kitchen', 'hall', 'cells', 'kitchen', 'hall', 'frozen', 'frozen', 'cells', 'frozen', 'hall', 'cells', 'hall', 'cells', 'hall'];
const WORKS = ['pipes', 'belt', 'gears', 'pipes', 'belt', 'gears', 'pipes', 'belt', 'gears', 'belt', 'gears', 'pipes', 'sun'];
const RUINS = ['nave', 'roots', 'nave', 'roots', 'shrine', 'nave', 'roots', 'nave', 'roots', 'nave', 'jail'];
export const VAULT = PRISON.length * ROOM, FACTORY = VAULT + 640, END = FACTORY + WORKS.length * ROOM, ARENA = { left: END - 640, right: END }, WINDOW = { x: END - ROOM + 322, y: 126 };
/** The temple's door on the beach, the sabre's altar and the cell inside. */
export const DOOR = ISLAND + 6 * ROOM + 250, ALTAR = TEMPLE + 4 * ROOM + 320, CELL = TEMPLE + 10 * ROOM + 160 + 330;

/** Where each star lamp puts you back. `saber` and `duo` say what has been found by then. */
export const STARTS = {
  cell: { x: 106, music: 'sunset', script: 'intro' },
  kitchen: { x: 1980, music: 'cells' },
  frozen: { x: 4380, music: 'cells' },
  after: { x: 6780, music: 'cells' },
  gates: { x: 16 * ROOM + 60, music: 'cells' },
  works: { x: FACTORY + 70, music: 'works', jet: true },
  belt: { x: FACTORY + 4 * ROOM + 60, music: 'works', jet: true },
  high: { x: FACTORY + 8 * ROOM + 60, music: 'works', jet: true },
  pinch: { x: FACTORY + 10 * ROOM + 40, music: 'works', jet: true },
  boss: { x: ARENA.left - 30, music: 'works', jet: true },
  flight: { zone: 'flight', music: 'island', jet: true },
  beach: { zone: 'island', x: ISLAND + 150, music: 'island', jet: true, script: 'landing' },
  lagoon: { zone: 'island', x: ISLAND + 4 * ROOM + 50, music: 'island', jet: true },
  door: { zone: 'island', x: DOOR - 215, music: 'island', jet: true },
  temple: { zone: 'temple', x: TEMPLE + 90, music: 'temple', jet: true },
  idols: { zone: 'temple', x: TEMPLE + 2 * ROOM + 60, music: 'temple', jet: true },
  saber: { zone: 'temple', x: TEMPLE + 5 * ROOM + 160 + 60, music: 'temple', jet: true, saber: true },
  crystals: { zone: 'temple', x: TEMPLE + 8 * ROOM + 160 + 40, music: 'temple', jet: true, saber: true },
  outside: { zone: 'island', x: DOOR, music: 'island', jet: true, saber: true, duo: true, script: 'outside' },
  bay: { zone: 'island', x: ISLAND + 8 * ROOM + 50, music: 'island', jet: true, saber: true, duo: true },
  finale: { zone: 'finale', music: 'sunset', jet: true, saber: true, duo: true },
};

const row = (x, n, z = 12, gap = 24) => Array.from({ length: n }, (_, i) => candy(x + i * gap, z));
const arc = (x, w, n, h, z = 14) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return candy(x + t * w, z + 4 * h * t * (1 - t)); });
/** Runs once, when somebody gets there. */
const cue = (x, fn) => ({ kind: 'cue', x, y: 0, z: 0, key: 0, update(S) { if (S.front.x > x && !S.script) { this.gone = true; S.p = S.front; fn(S); } }, draw() {} });
const palmTree = (x, i) => decor(x, 268, (g, S2, X, Y) => { const q = S2.art.palms[i], ox = Math.round(X - q.ax), oy = Math.round(Y - q.ay); g.drawImage(q.canvas, ox, oy); q.bulbs.forEach((b, k) => { const on = (S2.t + k * 9) % 60 < 40; g.fillStyle = on ? `#${b.c.toString(16).padStart(6, '0')}` : '#2c3040'; g.fillRect(ox + b.x, oy + b.y, 3, 3); if (on && k % 3 === 0) glow(g, ox + b.x + 1, oy + b.y + 1, 8, b.c, 0.5); }); });

function fortress(S) {
  const rooms = [], pits = [], things = [], put = (...t) => things.push(...t.flat()), { first } = S.quest;
  PRISON.forEach((name, i) => rooms.push({ name, x: i * ROOM, w: ROOM, theme: 'prison' }));
  rooms.push({ name: 'vault', x: VAULT, w: 640, theme: 'prison' });
  WORKS.forEach((name, i) => rooms.push({ name, x: FACTORY + i * ROOM, w: ROOM, theme: 'works' }));
  const hole = (x, w, theme = 'prison') => pits.push({ x, w, theme });
  let o = 0; // left edge of the room being furnished
  const at = (i) => { o = i * ROOM; }, say = (x, text) => put(cue(o + x, () => S.hint(text || S.how('roll'), 230, true)));

  // ---- 0: Santa's cell
  for (let y = 264; y <= 340; y += 8) put(bar(338, y, S));
  // ---- 1-3: first steps
  at(1); put(row(o + 50, 5), guard(o + 270, 0, { asleep: true }), row(o + 340, 4)); say(120, tr('JUMP ON THE PENGUINS!'));
  at(2); put(crate(o + 150), row(o + 260, 6)); say(10, tr('JUMP ON THE CRATES!'));
  at(3); hole(o + 200, 58); put(grate(o + 60), row(o + 30, 4, 10, 20), arc(o + 190, 78, 5, 56, 20), guard(o + 390, 50)); say(-110);
  // ---- 4: fish kitchen
  at(4); put(star('kitchen', o + 44), platform('ledge', o + 120, 130, 46), row(o + 145, 4, 58), platform('ledge', o + 290, 90, 92), crate(o + 335, 92), row(o + 390, 4));
  // ---- 5: slippery hall
  at(5); put(spiky(o + 150, 40), row(o + 230, 6), slider(o + 620)); say(-60, tr('SPIKES! ROLL INTO THEM')); say(250, tr('HE SLIDES: JUMP!'));
  // ---- 6: the first friend
  at(6); put(platform('ledge', o + 60, 90, 46), platform('ledge', o + 190, 130, 92), candy(o + 90, 58), candy(o + 116, 58), button(0, o + 280, 92), cage(0, o + 420)); say(4, tr('STEP ON THE BUTTON TO FREE THE ELF'));
  // ---- 7: gaps
  at(7); hole(o + 60, 60); hole(o + 300, 140); put(arc(o + 50, 80, 5, 54, 20), row(o + 160, 5), platform('ledge', o + 334, 72, 20), candy(o + 356, 38), candy(o + 380, 38));
  // ---- 8: mind the ceiling
  at(8); put([110, 260].map((x) => faller('icicle', o + x)), row(o + 90, 8, 12, 32), crate(o + 415));
  // ---- 9-13: the snowball chase
  at(9); put(star('frozen', o + 44), row(o + 110, 4), cue(o + 270, () => S.run('chase')));
  at(10); hole(o + 170, 62); put(row(o + 10, 4), arc(o + 160, 82, 5, 56, 20), crate(o + 370, 0, 'candy'), row(o + 410, 3));
  at(11); hole(o + 110, 64); put(arc(o + 100, 84, 5, 56, 20), row(o + 250, 3), grate(o + 330)); say(190);
  at(12); hole(o + 80, 62); hole(o + 320, 64); put(arc(o + 70, 82, 5, 56, 20), arc(o + 310, 84, 5, 56, 20), crate(o + 215, 0, 'candy'));
  at(13); hole(o + 364, 74); put(row(o + 60, 6), grate(o + 160), row(o + 220, 4), arc(o + 352, 98, 6, 58, 20));
  S.snowballStop = o + 402;
  // ---- 14-15: nearly out
  at(14); put(star('after', o + 44), crate(o + 140), platform('ledge', o + 190, 90, 46), platform('ledge', o + 300, 90, 92), button(1, o + 345, 92), cage(1, o + 440), candy(o + 222, 58), candy(o + 250, 58));
  at(15); put(guard(o + 130, 60), row(o + 190, 6), pitcher(o + 450)); say(250, tr('ROLL UNDER THE SNOWBALLS'));
  // ---- 16-17: the corridor of gates
  at(16); put(star('gates', o + 44), grate(o + 170), candy(o + 170, 8), row(o + 220, 4), grate(o + 360, 'prison', 240), row(o + 400, 3));
  at(17); put(crate(o + 130), grate(o + 250, 'prison', 230, 40), row(o + 285, 4), spiky(o + 400, 34));
  things.push(decor(FACTORY, 262, (g) => { for (const [c, dx, w] of [['#0a0c1c', -18, 36], ['#3c4054', -17, 34], ['#646c84', -14, 12], ['#98a0b4', -12, 4]]) { g.fillStyle = c; g.fillRect(FACTORY + dx, 0, w, 262); } g.fillStyle = '#f0b830'; for (let y = 10; y < 256; y += 22) g.fillRect(FACTORY - 17, y, 34, 7); }));
  if (first) put(cue(VAULT + 60, () => S.run('vault'))); else put(cue(VAULT + 60, () => { S.music('works'); S.left = VAULT; }), cocoa(VAULT + 320, 76), arc(VAULT + 200, 240, 9, 40, 40));

  // ---- Toy works -------------------------------------------------------------------
  const wk = (i) => { o = FACTORY + i * ROOM; };
  wk(0); hole(o + 340, 200, 'works'); put(star('works', o + 40), platform('girder', o + 180, 130, 100), row(o + 200, 5, 112, 23), arc(o + 340, 200, 8, 70, 60));
  wk(1); put(platform('girder', o + 160, 90, 84), row(o + 180, 3, 96), guard(o + 290, 60), platform('girder', o + 310, 130, 148), crate(o + 380, 148));
  wk(2); put(press(o + 150, 200, 0), press(o + 330, 200, 100), row(o + 60, 3), row(o + 215, 3), row(o + 395, 3));
  wk(3); hole(o + 100, 300, 'works'); put(platform('girder', o + 205, 96, 26, { x: 50, period: 270 }), flyer(o + 390, 104), arc(o + 110, 280, 9, 60, 90));
  wk(4); put(star('belt', o + 40), platform('girder', o + 90, 90, 78), candy(o + 120, 92), candy(o + 146, 92), platform('girder', o + 215, 90, 128), row(o + 236, 3, 142), platform('girder', o + 345, 90, 172), button(2, o + 392, 172), cage(2, o + 440), crate(o + 330));
  wk(5); put(press(o + 120, 206, 0), press(o + 330, 206, 100), row(o + 168, 4), row(o + 380, 3));
  // Two hops, then a long stretch that only a cup of cocoa can cross
  wk(6); hole(o + 60, 860, 'works'); put(arc(o + 80, 130, 5, 50, 50), platform('girder', o + 220, 110, 40), row(o + 240, 3, 52), platform('girder', o + 450, 110, 92), crate(o + 520, 92), cocoa(o + 584, 132), arc(o + 620, 270, 10, 60, 90), flyer(o + 740, 40)); say(430, tr('HOT COCOA: FLY WITHOUT LIMITS!'));
  wk(8); put(star('high', o + 40), platform('girder', o + 130, 130, 96), cage(3, o + 205, 96, 300), platform('girder', o + 350, 90, 168), button(3, o + 396, 168), candy(o + 372, 182), candy(o + 418, 182), guard(o + 270, 60));
  wk(9); put(row(o + 100, 7), crate(o + 260), grate(o + 340, 'works'), pitcher(o + 450));
  // Candy-cane gates and presses, turn by turn
  wk(10); put(star('pinch', o + 24), grate(o + 110, 'works', 220, 0), press(o + 215, 200, 30), row(o + 150, 2), grate(o + 330, 'works', 220, 110), row(o + 370, 3));
  wk(11); hole(o + 80, 160, 'works'); put(arc(o + 80, 160, 7, 70, 40), star('boss', o + 285), crate(o + 390));
  wk(12); const boss = warden(o + 380); put(boss, cue(ARENA.left + 120, () => S.run('boss'))); S.boss = boss;
  crowd(S, things, (i) => rooms[i > 17 ? i + 1 : i].x, {
    1: [guard, 410, 40], 2: [guard, 330, 70], 3: [spiky, 330, 34], 4: [guard, 240, 60], 5: [guard, 350, 60], 6: [guard, 250, 60], 7: [spiky, 210, 34], 8: [guard, 340, 40],
    14: [guard, 250, 60], 15: [spiky, 310, 40], 16: [guard, 270, 40], 17: [guard, 330, 26],
    18: [guard, 260, 50], 19: [spiky, 430, 30], 20: [guard, 240, 40], 22: [guard, 230, 50], 23: [guard, 225, 50], 26: [spiky, 420, 40], 27: [guard, 180, 50],
  });
  if (S.quest.hard) put(guard(6 * ROOM + 105, 26, { z: 46 }), flyer(FACTORY + 6 * ROOM + 400, 130), guard(FACTORY + 8 * ROOM + 196, 40, { z: 96 }));
  return { rooms, pits, things, left: 0, right: FACTORY };
}
/** The hard way: one more penguin in each of these rooms. */
function crowd(S, things, left, list) { if (S.quest.hard) for (const [i, [who, dx, range, ...more]] of Object.entries(list)) things.push(who(left(+i) + dx, range, ...more)); }

function island(S) {
  const rooms = [], pits = [], things = [], put = (...t) => things.push(...t.flat()), inside = S.quest.first && !S.quest.saber, again = !S.quest.first && !S.quest.been; // still to be explored, or open for another visit
  for (let i = 0; i < 13; i++) rooms.push({ name: i % 2 ? 'beach2' : 'beach', x: ISLAND + i * ROOM, w: ROOM, theme: 'beach' });
  let o = 0;
  const at = (i) => { o = ISLAND + i * ROOM; }, hole = (x, w) => pits.push({ x, w, theme: 'beach' });
  const palm = palmTree, nuts = (x, top = 176) => faller('coconut', x, top);
  at(0); put(palm(o + 60, 0), palm(o + 290, 1), crate(o + 330), row(o + 220, 3), palm(o + 440, 2));
  at(1); put(palm(o + 130, 2), nuts(o + 150, 196), crab(o + 290), palm(o + 330, 0), row(o + 190, 5));
  at(2); hole(o + 90, 150); put(parasol(o + 50), platform('leafy', o + 110, 130, 142), row(o + 130, 4, 154), fish(o + 165, 40), palm(o + 400, 1), arc(o + 260, 130, 5, 40, 14));
  at(3); put(lounger(o + 170, 60), palm(o + 60, 0), palm(o + 330, 2), nuts(o + 330, 196), row(o + 230, 5));
  at(4); hole(o + 90, 450); put(star('lagoon', o + 36), platform('dock', o + 150, 100, 10), candy(o + 184, 24), candy(o + 210, 24), platform('dock', o + 295, 100, 34, { z: 20, period: 260 }), fish(o + 272, 70), cocoa(o + 345, 120), platform('dock', o + 435, 70, 14), arc(o + 240, 200, 6, 40, 70));
  at(5); put(grate(o + 150, 'bamboo', 0, 0, 150), palm(o + 130, 1), crate(o + 250), palm(o + 390, 0), nuts(o + 380), row(o + 290, 5));
  // The temple. It opens for the one who needs it; on later journeys, for whoever feels like it
  at(6); put(star('door', DOOR - 230), facade(DOOR, inside || again), palm(o - 10, 2));
  if (again) put(gateway(DOOR, () => S.run('enter')));
  if (inside) put(cue(DOOR - 60, () => S.run('enter')));
  at(7); put(crab(o + 150), platform('leafy', o + 230, 90, 72), candy(o + 256, 86), candy(o + 282, 86), platform('leafy', o + 350, 130, 146), button(4, o + 420, 146), cage(4, o + 560), palm(o + 330, 0));
  at(8); hole(o + 150, 420); put(star('bay', o + 36), parasol(o + 220), parasol(o + 350), parasol(o + 480), arc(o + 220, 130, 5, 70, 110), arc(o + 350, 130, 5, 70, 110));
  // Something to try the sabres on
  at(9); put(decor(o + 220, 266, (g, S2, x, y) => sprite(g, S2.art.hut, x, y + 2)), lounger(o + 260, 60), pitcher(o + 520, 'beach'), row(o + 120, 4), crate(o + 400), palm(o + 460, 2));
  at(10); hole(o + 230, 1200); put(palm(o + 60, 0), platform('dock', o + 210, 320, 8), row(o + 270, 5, 20));
  S.boatX = o + 630;
  put(cue(o + 440, () => S.run('boat')));
  crowd(S, things, (i) => rooms[i].x, { 0: [crab, 420, 40], 1: [lounger, 420, 50], 2: [lounger, 330, 60], 3: [lounger, 390, 60], 5: [lounger, 340, 50], 7: [lounger, 330, 60], 9: [crab, 170, 40], 10: [lounger, 130, 60] });
  return { rooms, pits, things, left: ISLAND, right: ISLAND + 12 * ROOM };
}

/** Inside the temple: idols that spit, a sabre in the light, and somebody behind bars. */
function temple(S) {
  const rooms = [], pits = [], things = [], put = (...t) => things.push(...t.flat()), armed = S.quest.saber;
  let x = TEMPLE;
  for (const name of RUINS) { const w = name === 'shrine' || name === 'jail' ? 640 : ROOM; rooms.push({ name, x, w, theme: 'temple' }); x += w; }
  const hole = (at, w) => { pits.push({ x: at, w, theme: 'temple' }); put(spikes(at, w)); };
  let o = 0;
  const at = (i) => { o = rooms[i].x; }, say = (dx, text) => put(cue(o + dx, () => S.hint(typeof text === 'function' ? text() : text, 230, true)));
  for (const r of rooms) if (r.name === 'nave') put(torch(r.x + 120), torch(r.x + 360));
  // ---- Before the sabre: find your feet
  at(0); put(row(o + 210, 5), crate(o + 390));
  at(1); hole(o + 160, 180); put(platform('stone', o + 205, 90, 24), candy(o + 232, 38), candy(o + 258, 38), row(o + 390, 3));
  at(2); put(star('idols', o + 44), row(o + 150, 5), idol(o + 420, -1, 170, 60)); say(70, tr('ROLL UNDER THE SNOWBALLS'));
  at(3); hole(o + 130, 260); put(platform('float', o + 170, 84, 30, { z: 26, period: 260 }), platform('float', o + 280, 84, 60, { z: 24, period: 260, phase: 0.5 }), arc(o + 150, 220, 7, 50, 90), row(o + 420, 2));
  // ---- The altar
  at(4); S.altar = altar(ALTAR, armed); put(S.altar); if (!armed) put(slabDoor(o + 610, 'altar'), cue(ALTAR - 150, () => S.run('sabre'))); else { S.unlocked = true; put(arc(ALTAR - 110, 220, 9, 40, 70)); }
  // ---- After: the same dangers, but now you can answer back
  at(5); put(star('saber', o + 44), vines(o + 190), row(o + 220, 4), digger(o + 370, 40)); say(60, () => S.how('slash'));
  at(6); put(vines(o + 60), row(o + 110, 4), pitcher(o + 400, 'digger')); say(80, tr('SEND THE SNOWBALLS BACK!'));
  at(7); hole(o + 110, 270); put(platform('float', o + 205, 84, 40, { x: 40, period: 250 }), cocoa(o + 246, 120), arc(o + 130, 230, 7, 50, 90));
  at(8); put(star('crystals', o + 44), crystal('hall', o + 170, 40), platform('stone', o + 250, 90, 92), crystal('hall', o + 295, 118), row(o + 262, 3, 104), slabDoor(o + 430, 'hall', 2)); say(60, tr('STRIKE THE CRYSTALS'));
  at(9); put(vines(o + 80), digger(o + 230, 40), digger(o + 350, 40), row(o + 130, 3), crate(o + 440));
  at(10); S.jail = cell(CELL, !S.quest.first); put(S.jail, wayOut(o + 586), cue(CELL - 190, () => S.run('meet')));
  crowd(S, things, (i) => rooms[i].x, { 0: [digger, 280, 50], 1: [digger, 425, 34], 2: [digger, 260, 60], 5: [digger, 290, 40], 6: [digger, 230, 50], 9: [digger, 170, 30] });
  return { rooms, pits, things, left: TEMPLE, right: x };
}
export const build = (zone, S) => (zone === 'island' ? island(S) : zone === 'temple' ? temple(S) : fortress(S));
