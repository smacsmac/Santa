// Map of the prologue. Two stretches of world: the fortress (prison, then toy
// works) and the island. Each room is 480 pixels wide; positions are per room.
import { candy, cocoa, crate, platform, star, cage, button, parasol, faller, press, grate, bar, decor } from './things.js';
import { guard, spiky, lounger, slider, thrower, pitcher, flyer, crab, fish, warden } from './foes.js';
import { sprite, spot } from './draw.js';
import { glow } from '../core/fx.js';
import { tr } from '../core/lang.js';

export const ROOM = 480, ISLAND = 20000;
const PRISON = ['start', 'cells', 'hall', 'cells', 'kitchen', 'hall', 'cells', 'kitchen', 'hall', 'frozen', 'frozen', 'cells', 'frozen', 'hall', 'cells', 'hall', 'cells', 'hall'];
const WORKS = ['pipes', 'belt', 'gears', 'pipes', 'belt', 'gears', 'pipes', 'belt', 'gears', 'belt', 'gears', 'pipes', 'sun'];
export const VAULT = PRISON.length * ROOM, FACTORY = VAULT + 640, END = FACTORY + WORKS.length * ROOM, ARENA = { left: END - 640, right: END }, WINDOW = { x: END - ROOM + 322, y: 126 };

/** Where each star lamp puts you back. */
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
  finale: { zone: 'finale', music: 'sunset', jet: true },
  bay: { zone: 'island', x: ISLAND + 7 * ROOM + 50, music: 'island', jet: true },
};

const row = (x, n, z = 12, gap = 24) => Array.from({ length: n }, (_, i) => candy(x + i * gap, z));
const arc = (x, w, n, h, z = 14) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return candy(x + t * w, z + 4 * h * t * (1 - t)); });
/** Runs once, when Santa gets there. */
const cue = (x, fn) => ({ kind: 'cue', x, y: 0, z: 0, key: 0, update(S) { if (S.p.x > x && !S.script) { this.gone = true; fn(S); } }, draw() {} });

function fortress(S) {
  const rooms = [], pits = [], things = [], put = (...t) => things.push(...t.flat());
  PRISON.forEach((name, i) => rooms.push({ name, x: i * ROOM, w: ROOM, theme: 'prison' }));
  rooms.push({ name: 'vault', x: VAULT, w: 640, theme: 'prison' });
  WORKS.forEach((name, i) => rooms.push({ name, x: FACTORY + i * ROOM, w: ROOM, theme: 'works' }));
  const hole = (x, w, theme = 'prison') => pits.push({ x, w, theme });
  let o = 0; // left edge of the room being furnished
  const at = (i) => { o = i * ROOM; }, say = (x, text) => put(cue(o + x, () => S.hint(text || S.how('roll'), 230, true)));

  // ---- 0: Santa's cell
  for (let y = 264; y <= 340; y += 8) put(bar(338, y, S));
  // ---- 1-3: first steps
  at(1); put(row(o + 50, 5), guard(o + 270, 296, 0, { asleep: true }), row(o + 340, 4)); say(120, tr('JUMP ON THE PENGUINS!'));
  at(2); put(crate(o + 150), guard(o + 350, 304, 60)); say(10, tr('JUMP ON THE CRATES!'));
  at(3); hole(o + 190, 62); put(grate(o + 60), row(o + 30, 4, 10, 20), arc(o + 180, 82, 5, 56, 20), guard(o + 390, 296, 60)); say(-110);
  // ---- 4: fish kitchen
  at(4); put(star('kitchen', o + 44), platform('ledge', o + 120, 130, 46), row(o + 145, 4, 58), platform('ledge', o + 290, 90, 92), crate(o + 335, 302, 92), guard(o + 210, 310, 60), thrower(o + 450, 296));
  // ---- 5: slippery hall
  at(5); put(spiky(o + 170, 304, 50), slider(o + 400, 300), row(o + 230, 6), slider(o + 540, 320)); say(-30, tr('SPIKES! ROLL INTO THEM')); say(236, tr('UP AND DOWN: DODGE'));
  // ---- 6: the first friend
  at(6); put(platform('ledge', o + 60, 90, 46), platform('ledge', o + 190, 130, 92), candy(o + 90, 58), candy(o + 116, 58), button(0, o + 280, 92), cage(0, o + 420), guard(o + 210, 312, 70)); say(4, tr('STEP ON THE BUTTON TO FREE THE ELF'));
  // ---- 7: gaps
  at(7); hole(o + 60, 62); hole(o + 292, 150); put(arc(o + 50, 82, 5, 54, 20), thrower(o + 205, 296), platform('ledge', o + 336, 64, 22), candy(o + 356, 40), candy(o + 380, 40));
  // ---- 8: mind the ceiling
  at(8); put([90, 175, 260, 330].map((x) => faller('icicle', o + x)), row(o + 90, 8, 12, 32), crate(o + 415));
  // ---- 9-13: the snowball chase
  at(9); put(star('frozen', o + 44), row(o + 110, 4), cue(o + 270, () => S.run('chase')));
  at(10); hole(o + 170, 66); put(row(o + 10, 4), arc(o + 160, 86, 5, 56, 20), crate(o + 370, 304, 0, 'candy'), row(o + 410, 3));
  at(11); hole(o + 110, 70); put(arc(o + 100, 90, 5, 56, 20), row(o + 250, 3), grate(o + 330), guard(o + 440, 304, 30)); say(190);
  at(12); hole(o + 80, 66); hole(o + 300, 72); put(arc(o + 70, 86, 5, 56, 20), arc(o + 290, 92, 5, 56, 20), crate(o + 215, 304, 0, 'candy'));
  at(13); hole(o + 364, 78); put(row(o + 60, 6), grate(o + 120), guard(o + 240, 304, 30), arc(o + 352, 102, 6, 58, 20));
  S.snowballStop = o + 402;
  // ---- 14-15: nearly out
  at(14); put(star('after', o + 44), crate(o + 140), platform('ledge', o + 190, 90, 46), platform('ledge', o + 300, 90, 92), button(1, o + 345, 92), cage(1, o + 440), guard(o + 250, 312, 60), candy(o + 222, 58), candy(o + 250, 58));
  at(15); put(spiky(o + 130, 290, 60), slider(o + 330, 320), row(o + 180, 6), pitcher(o + 440, 300)); say(120, tr('ROLL UNDER THE SNOWBALLS'));
  // ---- 16-17: the corridor of gates
  at(16); put(star('gates', o + 44), grate(o + 150), candy(o + 150, 8), spiky(o + 245, 304, 36), grate(o + 340, 'prison', 210), row(o + 380, 4));
  at(17); put(grate(o + 40, 'prison', 190, 90), spiky(o + 130, 296, 34), crate(o + 190, 316), grate(o + 250, 'prison', 170, 40), row(o + 285, 4), pitcher(o + 420, 304));
  things.push(decor(FACTORY, 262, (g) => { for (const [c, dx, w] of [['#0a0c1c', -18, 36], ['#3c4054', -17, 34], ['#646c84', -14, 12], ['#98a0b4', -12, 4]]) { g.fillStyle = c; g.fillRect(FACTORY + dx, 0, w, 262); } g.fillStyle = '#f0b830'; for (let y = 10; y < 256; y += 22) g.fillRect(FACTORY - 17, y, 34, 7); }));
  things.push(cue(VAULT + 60, () => S.run('vault')));

  // ---- Toy works -------------------------------------------------------------------
  const wk = (i) => { o = FACTORY + i * ROOM; };
  wk(0); hole(o + 340, 240, 'works'); put(star('works', o + 40), platform('girder', o + 180, 130, 110), row(o + 200, 5, 122, 23), arc(o + 340, 240, 8, 80, 70));
  wk(1); put(platform('girder', o + 160, 90, 84), row(o + 180, 3, 96), spiky(o + 270, 304, 60), platform('girder', o + 310, 130, 148), crate(o + 380, 302, 148), flyer(o + 300, 60));
  wk(2); put(press(o + 150, 170, 0), press(o + 330, 170, 85), row(o + 60, 3), row(o + 215, 3), row(o + 395, 3));
  wk(3); hole(o + 80, 340, 'works'); put(platform('girder', o + 200, 90, 26, { x: 66, period: 230 }), flyer(o + 350, 96), arc(o + 90, 320, 9, 60, 100));
  wk(4); put(star('belt', o + 40), platform('girder', o + 90, 90, 78), candy(o + 120, 92), candy(o + 146, 92), platform('girder', o + 215, 90, 128), thrower(o + 270, 303, 128), platform('girder', o + 345, 90, 172), button(2, o + 392, 172), cage(2, o + 440), guard(o + 190, 312, 70), crate(o + 330, 298));
  wk(5); put(press(o + 100, 176, 0), press(o + 230, 176, 60), press(o + 360, 176, 120), row(o + 148, 2), row(o + 278, 2), row(o + 420, 2));
  // Two hops, then a long stretch that only a cup of cocoa can cross
  wk(6); hole(o + 60, 860, 'works'); put(arc(o + 80, 130, 5, 50, 50), platform('girder', o + 220, 90, 40), row(o + 240, 3, 52), flyer(o + 390, 116), platform('girder', o + 460, 90, 92), crate(o + 520, 302, 92), cocoa(o + 584, 132), arc(o + 620, 270, 10, 60, 90), flyer(o + 710, 40), flyer(o + 820, 160)); say(430, tr('HOT COCOA: FLY WITHOUT LIMITS!'));
  wk(8); put(star('high', o + 40), platform('girder', o + 130, 130, 96), cage(3, o + 205, 96, 300), platform('girder', o + 350, 90, 168), button(3, o + 396, 168), candy(o + 372, 182), candy(o + 418, 182), spiky(o + 250, 296, 60), slider(o + 460, 318));
  wk(9); put(flyer(o + 180, 70), row(o + 100, 7), slider(o + 330, 296), crate(o + 260), grate(o + 400, 'works'), pitcher(o + 470, 316));
  // Candy-cane gates and presses, turn by turn
  wk(10); put(star('pinch', o + 24), grate(o + 96, 'works', 180, 0), press(o + 186, 176, 30), row(o + 166, 3), grate(o + 282, 'works', 180, 90), press(o + 372, 176, 110), row(o + 352, 3), spiky(o + 450, 300, 24));
  wk(11); hole(o + 80, 170, 'works'); put(arc(o + 80, 170, 7, 70, 40), star('boss', o + 285), crate(o + 390, 300));
  wk(12); const boss = warden(o + 380); put(boss, cue(ARENA.left + 120, () => S.run('boss'))); S.boss = boss;
  return { rooms, pits, things, left: 0, right: FACTORY };
}

function island(S) {
  const rooms = [], pits = [], things = [], put = (...t) => things.push(...t.flat());
  for (let i = 0; i < 12; i++) rooms.push({ name: i % 2 ? 'beach2' : 'beach', x: ISLAND + i * ROOM, w: ROOM, theme: 'beach' });
  let o = 0;
  const at = (i) => { o = ISLAND + i * ROOM; }, hole = (x, w) => pits.push({ x, w, theme: 'beach' });
  const palm = (x, i) => decor(x, 268, (g, S2, X, Y) => { const q = S2.art.palms[i], ox = Math.round(X - q.ax), oy = Math.round(Y - q.ay); g.drawImage(q.canvas, ox, oy); q.bulbs.forEach((b, k) => { const on = (S2.t + k * 9) % 60 < 40; g.fillStyle = on ? `#${b.c.toString(16).padStart(6, '0')}` : '#2c3040'; g.fillRect(ox + b.x, oy + b.y, 3, 3); if (on && k % 3 === 0) glow(g, ox + b.x + 1, oy + b.y + 1, 8, b.c, 0.5); }); });
  const nuts = (x, top = 176) => faller('coconut', x, top);
  at(0); put(palm(o + 60, 0), palm(o + 290, 1), crate(o + 330), row(o + 220, 3), palm(o + 440, 2));
  at(1); put(palm(o + 130, 2), nuts(o + 120, 196), nuts(o + 168, 190), crab(o + 270, 296), palm(o + 330, 0), nuts(o + 330), crab(o + 420, 318), row(o + 190, 5));
  at(2); hole(o + 90, 150); put(parasol(o + 50), platform('leafy', o + 110, 130, 142), row(o + 130, 4, 154), fish(o + 165, 40), lounger(o + 340, 296, 70), palm(o + 400, 1), arc(o + 260, 130, 5, 40, 14));
  at(3); put(lounger(o + 110, 288, 60), palm(o + 60, 0), palm(o + 330, 2), nuts(o + 318, 196), lounger(o + 250, 322, 60), pitcher(o + 430, 300, 'beach'), row(o + 150, 5));
  at(4); hole(o + 90, 450); put(star('lagoon', o + 36), platform('dock', o + 160, 90, 10), fish(o + 128, 0), candy(o + 190, 24), candy(o + 216, 24), platform('dock', o + 300, 90, 40, { z: 26, period: 230 }), fish(o + 278, 70), cocoa(o + 345, 126), fish(o + 415, 30), platform('dock', o + 440, 60, 14), arc(o + 240, 200, 6, 40, 70));
  at(5); put(grate(o + 110, 'bamboo', 0, 0, 150), spiky(o + 210, 300, 40), palm(o + 130, 1), crab(o + 270, 320), crate(o + 310, 300), palm(o + 390, 0), nuts(o + 380), crab(o + 420, 304), row(o + 180, 5));
  at(6); put(platform('leafy', o + 100, 90, 72), candy(o + 130, 86), candy(o + 156, 86), platform('leafy', o + 240, 130, 146), button(4, o + 310, 146), cage(4, o + 430), lounger(o + 190, 310, 70), flyer(o + 230, 104), palm(o + 40, 2));
  at(7); hole(o + 90, 420); put(star('bay', o + 36), parasol(o + 160), parasol(o + 290), parasol(o + 420), fish(o + 225, 20), fish(o + 355, 85), arc(o + 160, 130, 5, 70, 110), arc(o + 290, 130, 5, 70, 110));
  at(8); put(grate(o + 70, 'bamboo', 200, 0, 150), spiky(o + 200, 304, 50), decor(o + 130, 266, (g, S2, x, y) => sprite(g, S2.art.hut, x, y + 2)), slider(o + 290, 300, 'beach'), row(o + 220, 5), crate(o + 330), slider(o + 440, 320, 'beach'), palm(o + 420, 2), crab(o + 400, 290));
  at(9); hole(o + 160, 1200); put(palm(o + 60, 0), platform('dock', o + 140, 320, 8), row(o + 200, 5, 20));
  S.boatX = o + 560;
  put(cue(o + 370, () => S.run('boat')));
  return { rooms, pits, things, left: ISLAND, right: ISLAND + 11 * ROOM };
}
export const build = (zone, S) => (zone === 'island' ? island(S) : fortress(S));
