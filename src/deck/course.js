// The route from sunset to the stars. Every word below is a small scene; the
// numbers say how far apart things are, in pixels.
import { rng } from '../core/pix.js';
import { put } from './items.js';
import { FLOOR } from './view.js';

/** row(...) lays sweets along a curve: how many, how far apart, height at 0 to 1 of the way. */
const row = (out, x, n, gap, h, name = 'mint') => { for (let i = 0; i < n; i++) out(put(name, x + i * gap, { h: h(n > 1 ? i / (n - 1) : 0) })); };
const hill = (a, b) => (u) => a + (b - a) * Math.sin(Math.PI * u);
const WORDS = {
  rest: () => 170, wait: () => 420,
  line: (o, x) => { row(o, x, 6, 42, () => 40); return 300; },
  arc: (o, x) => { row(o, x, 9, 38, hill(74, 160)); return 400; },
  dip: (o, x) => { row(o, x, 8, 36, hill(-24, -104)); return 360; },
  floe: (o, x) => { o(put('floe', x + 160, { up: 1 })); row(o, x + 30, 8, 38, hill(84, 156)); return 420; },
  berg: (o, x) => { o(put('berg', x + 170, { up: -1 })); row(o, x + 90, 5, 40, () => -104); return 440; },
  bergs: (o, x) => { o(put('berg', x + 130, { up: -1 })); o(put('berg', x + 268, {})); row(o, x + 40, 9, 40, () => -108); return 540; },
  mine: (o, x) => { o(put('mine', x + 130, { h: 2, up: 1 })); row(o, x + 30, 6, 38, hill(84, 150)); return 370; },
  mines: (o, x) => { o(put('mine', x + 130, { h: 2, up: 1 })); o(put('mine', x + 580, { h: 2, up: 1 })); row(o, x + 310, 4, 36, () => 40); return 820; },
  reef: (o, x) => { o(put('coral', x + 100)); o(put('coral', x + 290)); row(o, x + 40, 8, 44, () => 40); return 480; },
  gulls: (o, x) => { o(put('gull', x + 120, { h: 124 })); o(put('gull', x + 300, { h: 132 })); row(o, x + 20, 9, 40, () => 36); return 470; },
  gull: (o, x) => { o(put('gull', x + 80, { h: 128 })); return 220; },
  jellies: (o, x) => { for (const [i, h] of [[0, -62], [1, -112], [2, -66]]) o(put('jelly', x + 90 + i * 150, { h })); row(o, x + 60, 9, 42, () => 40); return 520; },
  cave: (o, x) => { o(put('berg', x + 120, { up: -1 })); o(put('chest', x + 330, { h: FLOOR + 2 })); row(o, x + 60, 7, 38, (u) => -100 - 20 * u); return 520; },
  chest: (o, x) => { row(o, x, 6, 36, (u) => -20 - 90 * u); o(put('chest', x + 230, { h: FLOOR + 2 })); return 420; },
  whale: (o, x) => { o(put('whale', x + 130)); for (let i = 0; i < 13; i++) { const u = i / 12; o(put(i === 6 ? 'star' : 'mint', x + 210 + i * 27, { h: 90 + 226 * 4 * u * (1 - u) * 0.98 })); } return 760; },
  stars: (o, x) => { for (let i = 0; i < 3; i++) o(put(i === 1 ? 'star' : 'treat', x + 60 + i * 70, { h: i === 1 ? 176 : 142 })); return 330; },
  cocoa: (o, x) => { o(put('cocoa', x + 40)); row(o, x + 140, 12, 46, (u) => 40 + 30 * Math.sin(u * 9)); return 820; },
  gift: (o, x) => { o(put('gift', x + 100, { h: 138 })); return 380; },
  life: (o, x) => { o(put('heart', x + 60, { h: 40 })); return 180; },
  zig: (o, x) => { o(put('floe', x + 150, { up: 1 })); row(o, x + 40, 7, 38, hill(84, 156)); o(put('berg', x + 640, { up: -1 })); row(o, x + 560, 5, 40, () => -104); return 910; },
  zag: (o, x) => { o(put('berg', x + 160, { up: -1 })); row(o, x + 80, 5, 40, () => -104); o(put('mine', x + 640, { h: 2, up: 1 })); row(o, x + 540, 6, 38, hill(84, 150)); return 880; },
  sink: (o, x) => { o(put('mine', x + 90, { h: -96 })); o(put('mine', x + 300, { h: -70 })); row(o, x + 20, 9, 42, () => 40); return 470; },
};
/**
 * tune: the music; hour: [from, to]; loop: what keeps coming until the big event at the end is over
 */
export const SECTIONS = [
  { name: 'EVENING FALLS', tune: 'sail', hour: [0.05, 0.4], text: `
    wait !hint:jump line floe rest !hint:dive berg rest arc !hint:guard !raider rest dip rest gift
    mine !raider rest chest floe reef life berg !glider rest gulls rest zig !duck rest whale rest stars mine jellies` },
  { name: 'THE FLOATING PRISON', tune: 'boss', hour: [0.4, 0.68], text: 'rest line floe rest !raider berg rest gift mine rest !prison line', loop: ['floe', 'berg', 'mine', 'line', 'dip', 'arc', 'gift', 'reef', 'chest'] },
  { name: 'UNDER THE STARS', tune: 'night', hour: [0.7, 1], text: `
    rest stars !glider zig rest !bluer cocoa whale rest !duck mines !raider cave rest gulls !glider bergs life
    !duck zag rest !bluer whale rest sink !glider zig stars gift !duck bergs rest chest line rest` },
  { name: 'THE LAST DUEL', tune: 'captain', hour: [1, 1], text: 'rest !captain wait line', loop: ['floe', 'berg', 'line', 'mine', 'dip', 'arc', 'gift', 'stars', 'line', 'chest'] },
];
/** Lay out one section from `at` on: { list: things and events in order, end }. The hard way is tighter and has more in it. */
export function lay(n, hard, at = 0) {
  const s = SECTIONS[n], list = [], r = rng(40 + n + (hard ? 9 : 0)), k = hard ? 1.16 : 1;
  let x = at + 620;
  for (const word of s.text.trim().split(/\s+/)) {
    if (word[0] === '!') { const [event, arg] = word.slice(1).split(':'); list.push({ at: x, event, arg }); continue; }
    x += scene(list, word, x, k, hard, r);
  }
  return { list: list.sort((a, b) => a.at - b.at), end: x + 200 };
}
/** One word, stretched by k. */
export function scene(list, word, x, k, hard, r = Math.random) {
  const own = [], n = WORDS[word]((q) => own.push(q), 0) * k;
  for (const q of own) { q.at = x + q.at * k; if (hard) q.up = 0; list.push(q); }
  if (hard && ['line', 'arc', 'rest', 'stars'].includes(word) && r() < 0.5) list.push(r() < 0.5 ? put('gull', x + n * 0.6, { h: 134 }) : put('jelly', x + n * 0.6, { h: -86 }));
  return n * (hard && word === 'rest' ? 0.7 : 1);
}
