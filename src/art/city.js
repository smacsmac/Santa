// The middle of Christmas Town: cobbled streets, houses with their signs out,
// and a castle that can be seen from everywhere.
import { Pix, ramp, mix, bayer, noise, rng } from '../core/pix.js';
import { INK, FUR, BLACK } from './palette.js';
import { CRIMSON, PEACH, MINT, ROSE, GOLD, star } from './chibi.js';
import { stand, BIG } from './walkers.js';
import { T, FIR, BARK, ROCK, ICE, LEAF, WOOD, PLUM, CANVAS, BERRY, ROYAL, pick, spot, stripes, still } from './town.js';
import { GINGER, YELLOW, BRICK, snowcap, chimney } from './river.js';

const STONE = ramp([0x3a2c60, 0x64548c, 0x9888c0, 0xc8bce4, 0xeae0f8, 0xffffff], 10), SLATE = ramp([0x141a50, 0x243c90, 0x3c66c4, 0x6ca0e8, 0xb4dcfc], 8), LIT = 0xffd870, PINE = ramp([0x0c2c30, 0x1c5048, 0x34785c, 0x64a878, 0xa8d8a0], 8), CREAM = ramp([0x6c5848, 0xb8a084, 0xe8d8b8, 0xfcf4e0, 0xffffff], 8), TEAL = ramp([0x10303c, 0x1c5460, 0x348088, 0x60acac, 0xa0d8d0, 0xe0f8f0], 9);
const BULB = [0xff4850, 0xffd040, 0x50b8ff, 0x58d868, 0xff90d0];

// --- Streets --------------------------------------------------------------------------------------------------------
/** Small square stones in straight rows, swept every morning, with snow in the joints. */
function cobbles(v) {
  const p = new Pix(T, T), r = rng(900 + v);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) p.set(x, y, pick([0xb4bcdc, 0xc8d0ea, 0xdce4f6], 1.2 + (noise(x / 3, y / 3, 70 + v) - 0.5) * 2));
  for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) {
    const x = i * 5 + (j % 2 ? 2 : 0), y = j * 5, c = mix(0x7c7ca4, 0xa49cc0, r()), k = r() < 0.12 ? mix(c, 0xd8a8b0, 0.5) : c;
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const X = x + a, Y = y + b; if ((a === 0 || a === 3) && (b === 0 || b === 3) && r() < 0.5) continue; p.set((X + T) % T, Y, b === 0 ? mix(k, 0xffffff, 0.32) : b === 3 ? mix(k, 0x2c2450, 0.34) : a === 3 ? mix(k, 0x2c2450, 0.16) : k); }
  }
  return p;
}

// --- Walls and roofs ------------------------------------------------------------------------------------------------
const joints = (oy, rh, bw, deep = 0.13) => (x, y) => { const r = Math.floor((y - oy) / rh), v = (((y - oy) % rh) + rh) % rh; return v === 0 || (x + (r & 1) * (bw >> 1) + 900) % bw === 0 ? -deep : 0; };
const tiles = (oy) => (a, b) => { const r = Math.floor((b - oy) / 8), u = (a + (r & 1) * 5 + 700) % 10, v = (((b - oy) % 8) + 8) % 8; return v === 7 ? -0.2 : u === 0 ? -0.13 : v === 0 ? 0.06 : 0; };
/** A tall window with a round top and somebody at home. x, y: the middle of its lower edge. */
function arch(d, x, y, w, h, frame = FUR) {
  const { q } = d, form = (m, o) => q.shape([[x - w - m, y + o, 1], [x - w - m, y - h + w], [x, y - h - m], [x + w + m, y - h + w], [x + w + m, y + o, 1]].map(d.at));
  q.S(form(2, 1), frame, { R: 3 }); const hole = form(0, -1), X = d.cx + x, Y = d.foot + y; q.p.fill(hole, (a, b) => (b < Y - h * 0.55 && a < X ? 0xfff2bc : b > Y - h * 0.3 ? 0xf8b850 : LIT));
  q.p.rect(Math.round(X), Math.round(Y - h), 1, h, 0xb06828).rect(Math.round(X - w), Math.round(Y - h * 0.5), w * 2, 1, 0xb06828);
  q.p.rect(Math.round(X - w - 3), Math.round(Y + 1), w * 2 + 6, 2, 0xffffff);
}
/** Lights on a wire between two points. */
function wire(d, x0, x1, y, n, deep = 5, green = true) {
  const pts = []; for (let x = x0; x <= x1; x += 1) pts.push([d.cx + x, d.foot + y + Math.abs(Math.sin(((x - x0) / (x1 - x0)) * Math.PI * n)) * deep]);
  if (green) d.q.S(d.q.M().stroke(pts, 1.1), LEAF, { R: 2 }); else for (const [a, b] of pts) d.q.p.set(a, b, 0x186040);
  pts.forEach(([a, b], i) => { if (i % 9 === 4) { d.q.p.rect(Math.round(a) - 1, Math.round(b) + 1, 3, 3, INK).rect(Math.round(a), Math.round(b) + 1, 2, 2, BULB[(i / 9 | 0) % 5]); } });
}

// --- The castle -------------------------------------------------------------------------------------------------------
/** Its towers, from the middle and up from the ground: used for painting them, for the flags on top, and for the light in the windows at night. */
export const TOWERS = [
  { x: 0, y: -150, r: 26, h: 134, cone: 76, win: [-246] }, { x: -56, y: -120, r: 17, h: 134, cone: 56, win: [-229] }, { x: 56, y: -120, r: 17, h: 134, cone: 56, win: [-229] },
  { x: -96, y: 0, r: 22, h: 172, cone: 60, win: [-54, -98, -140] }, { x: 96, y: 0, r: 22, h: 172, cone: 60, win: [-54, -98, -140] }, { x: -184, y: 2, r: 25, h: 122, cone: 58, win: [-46, -90] }, { x: 184, y: 2, r: 25, h: 122, cone: 58, win: [-46, -90] },
];
function tower(d, { x, y, r, h, cone, win }) {
  const { q } = d, X = Math.round(d.cx + x), Y = Math.round(d.foot + y), top = Y - h;
  q.S(q.M().rect(X - r, top, r * 2, h), STONE, { R: r, bias: -0.02, tex: joints(Y, 9, 13, 0.1) });
  q.S(q.M().rect(X - r - 4, top - 3, r * 2 + 8, 11), STONE, { R: 5, bias: 0.05 }); for (let i = -r + 1; i < r; i += 6) q.p.rect(X + i, top + 8, 3, 4, 0x64548c);
  const roof = q.shape([[X - r - 8, top, 1], [X, top - cone, 1], [X + r + 8, top, 1], [X + r * 0.5, top + 4], [X - r * 0.5, top + 4]]); q.S(roof, SLATE, { R: r * 0.9, tex: tiles(top) });
  // Snow on the side the wind does not reach, and along the brim
  q.S(q.shape([[X - r - 8, top - 1, 1], [X - r * 0.4, top - cone * 0.62], [X, top - cone, 1], [X + 3, top - cone * 0.76], [X - r * 0.1, top - cone * 0.52], [X - r * 0.34, top - cone * 0.34], [X - r * 0.3, top - cone * 0.2], [X - r * 0.8, top - cone * 0.16], [X - r * 0.7, top - 3]]), FUR, { R: 5, w: 0 });
  snowcap(d, x - r - 9, x + r + 9, y - h + 2, 5, 4);
  d.blob(x, y - h - cone - 1, 3, 3, GOLD, { bias: 0.1 });
  for (const v of win) arch(d, x, v, r > 20 ? 6 : 5, r > 20 ? 22 : 18);
}
/** A cloth with a star on it, hanging down from y. */
const banner = (d, x, y, w, h, col) => { d.form([[x - w, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h - 6, 1], [x - w, y + h, 1]], col, { R: 4 }); d.dot(x, y, w * 2 + 4, 2, 0xffd848); d.dot(x, y + h - 12, w * 2 - 2, 1, 0xffd848); star(d.q, d.cx + x, d.foot + y + h * 0.42, w * 0.72, 0); };
const crenels = (d, x0, x1, y, col = STONE) => { for (let x = x0; x < x1 - 4; x += 13) { d.q.S(d.q.M().rect(Math.round(d.cx + x), Math.round(d.foot + y - 9), 8, 10), col, { R: 3, bias: 0.04 }); d.blob(x + 4, y - 10, 5.4, 2.4, FUR); } };
function castle() {
  const d = stand(448, 402, 224, 388), { q } = d, { p } = q, M = q.M, X = (x) => Math.round(d.cx + x), Y = (y) => Math.round(d.foot + y);
  for (const t of TOWERS.slice(0, 3)) tower(d, t);
  // The keep: a steep roof with two dormers, a rose window, and high windows in a row
  q.S(q.shape([[-94, -172, 1], [-70, -222, 1], [70, -222, 1], [94, -172, 1]].map(d.at)), SLATE, { R: 12, tex: tiles(Y(-172)) });
  d.form([[-84, -192], [-74, -220], [-66, -226], [66, -226], [74, -220], [84, -192], [70, -200], [56, -192], [40, -204], [22, -196], [4, -206], [-14, -196], [-32, -205], [-50, -193], [-66, -203]], FUR, { R: 9 });
  q.S(M().rect(X(-86), Y(-172), 172, 171), STONE, { R: 12, tex: joints(Y(0), 10, 16, 0.1) }); q.S(M().rect(X(-90), Y(-178), 180, 9), STONE, { R: 4, bias: 0.06 }); snowcap(d, -92, 92, -176, 6, 5);
  { const m = q.shape([[-36, -168, 1], [0, -206, 1], [36, -168, 1]].map(d.at)); q.S(m, STONE, { R: 8, bias: 0.05 }); d.band([[-40, -166], [0, -208], [40, -166]], 3.4, FUR); }
  q.S(M().ellipse(X(0), Y(-148), 21), GOLD, { R: 5 }); p.fill(M().ellipse(X(0), Y(-148), 16.6), INK); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283 + 0.39, c = [0xff6880, 0xffd050, 0x70d0ff, 0xb088ff][k % 4]; p.fill(M().ellipse(X(0) + Math.cos(a) * 10.4, Y(-148) + Math.sin(a) * 10.4, 4.6), c); p.set(X(0) + Math.cos(a) * 10.4 - 1, Y(-148) + Math.sin(a) * 10.4 - 2, 0xffffff); } p.fill(M().ellipse(X(0), Y(-148), 4.6), 0xfff0a0);
  for (const x of [-60, -32, 32, 60]) arch(d, x, -112, 7, 34);
  wire(d, -72, 72, -106, 5, 6);
  // Walls between the towers
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -176 : 104; q.S(M().rect(X(x0), Y(-82), 72, 81), STONE, { R: 7, bias: -0.03, tex: joints(Y(0), 9, 14, 0.1) }); crenels(d, x0 + 6, x0 + 72, -82); q.S(M().rect(X(x0), Y(-76), 72, 4), STONE, { R: 2, bias: 0.08 });
    for (const x of [-150, -128]) arch(d, -s * x, -28, 6, 26); wire(d, x0 + 10, x0 + 64, -70, 3, 5);
  }
  for (const t of TOWERS.slice(3)) tower(d, t);
  for (const s of [-1, 1]) { banner(d, s * 96, -36, 10, 30, CRIMSON); banner(d, s * 184, -32, 11, 28, ROYAL); }
  // The gatehouse
  q.S(M().rect(X(-50), Y(-94), 100, 93), STONE, { R: 9, bias: 0.05, tex: joints(Y(0), 9, 14, 0.09) }); crenels(d, -49, 52, -94); q.S(M().rect(X(-54), Y(-90), 108, 6), STONE, { R: 3, bias: 0.1 }); snowcap(d, -55, 55, -88, 4, 3);
  q.S(q.shape([[-37, 0, 1], [-37, -44], [-20, -66], [0, -76], [20, -66], [37, -44], [37, 0, 1]].map(d.at)), GOLD, { R: 5 });
  const hole = q.shape([[-31, 0, 1], [-31, -42], [-17, -61], [0, -69.6], [17, -61], [31, -42], [31, 0, 1]].map(d.at)); p.fill(hole, (a, b) => pick([0x4c1c34, 0x8c3838, 0xd07838, 0xf8b450, 0xffe08c], 4.4 - Math.hypot((a - X(0)) * 0.9, b - Y(-14)) * 0.085 + bayer(a, b) * 0.8));
  p.fill(q.shape([[-9, 0, 1], [-5, -26, 1], [5, -26, 1], [9, 0, 1]].map(d.at)), 0xc83048); for (const s of [-1, 1]) p.line(X(s * 9), Y(0), X(s * 5), Y(-26), 0xffd848); // the red carpet begins here
  { const y = Y(-46); p.rect(X(-1), y, 2, 7, INK); d.blob(0, -37, 9, 3, GOLD); for (const x of [-7, 0, 7]) d.blob(x, -41, 1.6, 2.6, YELLOW, { bias: 0.2 }); }
  for (const s of [-1, 1]) { const m = q.shape([[s * 31, 0, 1], [s * 31, -42], [s * 22, -56], [s * 22, 3, 1]].map(d.at)); q.S(m, WOOD, { R: 4, bias: -0.1, tex: (a) => ((a - X(0)) % 5 === 0 ? -0.2 : 0) }); for (const y of [-12, -34]) d.dot(s * 26.4, y, 9, 2, 0xffc838); }
  for (const s of [-1, 1]) { const m = M().capsule(X(s * 43), Y(-3), 4.4, X(s * 43), Y(-60), 4.4); q.S(m, FUR, { R: 4 }); stripes(d, m, 0xe03048, 10, s); d.blob(s * 43, -66, 6.4, 6.4, GOLD, { R: 5 }); d.dot(s * 43 - 2, -68, 2, 2, 0xffffff); }
  { const m = M().ellipse(X(0), Y(-82), 11).sub(M().ellipse(X(0), Y(-82), 5)); q.S(m, LEAF, { R: 4 }); for (const [x, y] of [[-8, -82], [8, -84], [4, -91], [-5, -90]]) spot(d, x, y, 1.8, BERRY); for (const s of [-1, 1]) { d.form([[0, -73, 1], [s * 9, -78, 1], [s * 9, -69, 1]], CRIMSON, { R: 3 }); d.form([[0, -72, 1], [s * 5, -62, 1], [s * 1, -63, 1]], CRIMSON, { R: 2 }); } d.blob(0, -73, 2.4, 2.4, CRIMSON, { bias: 0.1 }); }
  // Three steps
  for (const [w, y] of [[46, 2], [52, 6], [58, 10]]) { q.S(M().rect(X(-w), Y(y - 3), w * 2, 5), STONE, { R: 2, bias: 0.12 }); } p.fill(q.shape([[-9, -1, 1], [9, -1, 1], [12, 12, 1], [-12, 12, 1]].map(d.at)), (a, b) => ((b - Y(0)) % 4 === 1 ? 0xa02038 : 0xd03850)); for (const s of [-1, 1]) p.line(X(s * 9), Y(-1), X(s * 12), Y(11), 0xffd848);
  for (const [x, w] of [[-206, 9], [-150, 14], [-112, 10], [114, 11], [152, 13], [205, 8]]) d.blob(x, 1, w, 3.6, FUR);
  star(q, X(0), Y(-150 - 134 - 76 - 9), 10, 0);
  return d;
}

// --- Houses -------------------------------------------------------------------------------------------------------------
/** What hangs over the door. d: a table, x and y the middle of it. */
const SIGNS = {
  bread: (d, x, y) => { d.blob(x, y, 9, 5, GINGER, { R: 5 }); for (const i of [-4, 0, 4]) d.q.p.line(Math.round(d.cx + x + i - 1), Math.round(d.foot + y - 3), Math.round(d.cx + x + i + 1), Math.round(d.foot + y + 1), 0xfff0c8); },
  toy: (d, x, y) => { for (const s of [-1, 1]) d.blob(x + s * 5, y - 5, 2.6, 2.6, GINGER); d.blob(x, y, 7, 6.4, GINGER); d.blob(x, y + 2.4, 3.4, 2.6, CREAM, { w: 0 }); for (const s of [-1, 1]) d.dot(x + s * 3, y - 1, 2, 2, INK); d.dot(x, y + 1.4, 2, 1, INK); },
  letter: (d, x, y) => { d.q.S(d.q.M().rect(Math.round(d.cx + x - 9), Math.round(d.foot + y - 6), 18, 12), FUR, { R: 2 }); d.q.p.path([[x - 9, y - 6], [x, y + 1], [x + 8, y - 6]].map((v) => d.at(v).map(Math.round)), 0x7888b8); d.blob(x, y + 1, 2, 2, CRIMSON, { w: 0 }); },
  book: (d, x, y) => { for (const s of [-1, 1]) d.form([[x, y - 4, 1], [x + s * 9, y - 6, 1], [x + s * 9, y + 4, 1], [x, y + 6, 1]], FUR, { R: 3 }); for (const s of [-1, 1]) for (const v of [-2, 1]) d.dot(x + s * 5, y + v, 5, 1, 0x98a4c8); },
  mitten: (d, x, y) => { d.form([[x - 5, y + 7, 1], [x - 5, y - 2], [x - 1, y - 7], [x + 4, y - 3], [x + 4, y + 7, 1]], CRIMSON, { R: 4 }); d.blob(x + 6.4, y + 0.6, 2.4, 3.6, CRIMSON, { rot: 0.5 }); d.dot(x - 0.6, y + 6, 11, 3, 0xffffff); d.dot(x - 0.6, y, 3, 3, 0xffffff); },
  sweet: (d, x, y) => { d.limb([x, y + 3], [x, y + 9], 1, CANVAS); d.blob(x, y - 1, 7, 7, ROSE); d.q.p.path(Array.from({ length: 26 }, (_, i) => { const a = i * 0.55, r = 0.6 + i * 0.22; return [Math.round(d.cx + x + Math.cos(a) * r), Math.round(d.foot + y - 1 + Math.sin(a) * r)]; }), 0xffffff); },
  bell: (d, x, y) => { d.form([[x - 7, y + 4, 1], [x - 4, y - 5], [x, y - 7], [x + 4, y - 5], [x + 7, y + 4, 1]], GOLD, { R: 5 }); d.blob(x, y + 5.4, 2, 2, GOLD); },
};
/** w: how many tiles it covers. win: where light comes out at night, measured from the middle of its foot. */
export const HOUSES = [
  { id: 'bakery', w: 7, wall: GINGER, roof: CRIMSON, sign: 'bread', awning: CRIMSON, door: WOOD, win: [[-42, -26], [42, -26]], up: [-24, 24], smoke: [44, 128], says: 'THE BAKERY' },
  { id: 'toys', w: 7, wall: ROSE, roof: SLATE, sign: 'toy', awning: ROYAL, door: YELLOW, gable: true, win: [[-42, -26], [42, -26]], up: [0], says: 'THE TOY SHOP' },
  { id: 'post', w: 6, wall: BRICK, roof: PINE, sign: 'letter', door: ROYAL, win: [[-36, -26], [36, -26]], up: [-24, 24], box: true, says: 'THE POST OFFICE' },
  { id: 'books', w: 6, wall: PINE, roof: PLUM, sign: 'book', door: CRIMSON, gable: true, win: [[-34, -26], [34, -26]], up: [0], wood: true, says: 'THE BOOKSHOP' },
  { id: 'tailor', w: 6, wall: PLUM, roof: CRIMSON, sign: 'mitten', awning: PLUM, door: CREAM, win: [[-36, -26], [36, -26]], up: [-22, 22], says: 'THE TUQUE AND MITTEN SHOP' },
  { id: 'sweets', w: 7, wall: MINT, roof: ROSE, sign: 'sweet', awning: ROSE, door: CRIMSON, gable: true, win: [[-42, -26], [42, -26]], up: [0], says: 'THE SWEET SHOP' },
  { id: 'school', w: 8, wall: YELLOW, roof: SLATE, sign: 'bell', door: LEAF, win: [[-56, -28], [-34, -28], [34, -28], [56, -28]], up: [-44, 44], tower: true, says: 'THE SCHOOL' },
  { id: 'red', w: 6, wall: CREAM, roof: BRICK, door: CRIMSON, gable: true, beams: 0x744028, win: [[-32, -26], [32, -26]], up: [0], smoke: [36, 118] },
  { id: 'blue', w: 6, wall: CREAM, roof: TEAL, door: ROYAL, beams: 0x3c5c9c, win: [[-32, -26], [32, -26]], up: [-22, 22], smoke: [34, 120] },
];
function house(o) {
  const W = o.w * T - 14, hw = W / 2, d = stand(W + 40, o.tower ? 196 : 176, W / 2 + 20, o.tower ? 188 : 168), { q } = d, { p } = q, M = q.M, X = (x) => Math.round(d.cx + x), Y = (y) => Math.round(d.foot + y), H = o.gable ? 58 : 76;
  if (o.smoke) chimney(d, o.smoke[0], -H - (o.gable ? 8 : 30), o.gable ? 40 : 34);
  const wall = o.gable ? q.shape([[-hw, 0, 1], [-hw, -H, 1], [0, -H - hw * 0.78, 1], [hw, -H, 1], [hw, 0, 1]].map(d.at)) : M().rect(X(-hw), Y(-H), W, H);
  const plain = (x, y) => (noise(x / 7, y / 6, 8) - 0.5) * 0.12, tex = o.wall === BRICK ? joints(Y(0), 6, 10, 0.16) : o.wood ? (x, y) => ((y - Y(0)) % 7 === 0 ? -0.2 : 0) + plain(x, y) : plain; q.S(wall, o.wall, { R: 9, bias: 0.02, tex });
  if (o.beams) { const b = (x0, y0, x1, y1) => { const m = M().capsule(X(x0), Y(y0), 2.2, X(x1), Y(y1), 2.2).and(wall); p.fill(m, o.beams); p.fill(m.clone().sub(m.shift(0, 1)), mix(o.beams, 0xffffff, 0.3)); }; for (const x of [-hw + 2, hw - 2]) b(x, 0, x, -H); b(-hw, -46, hw, -46); if (o.gable) { b(0, -46, 0, -H - hw * 0.7); for (const s of [-1, 1]) b(s * hw * 0.62, -47, 0, -H - hw * 0.42); } else for (const s of [-1, 1]) { b(s * 8, -46, s * 8, -H); b(s * 40, -47, s * (hw - 2), -H); } }
  for (let i = 0; i < Math.floor(W / 9); i++) d.blob(-hw + 5 + i * 9, -2, 5, 3.6, ROCK, { bias: ((i * 7) % 3) * 0.04 - 0.04 });
  // Windows below, a shop window if there is something to sell
  for (const [x, y] of o.win) {
    const w = o.awning && !o.tower ? 15 : 8, h = 24; q.S(M().rect(X(x - w - 2), Y(y - h / 2 - 2), w * 2 + 4, h + 4), FUR, { R: 3 }); p.fill(M().rect(X(x - w), Y(y - h / 2), w * 2, h), (a, b) => ((a - X(x)) * 0.5 + b - Y(y) < -6 ? 0xfff2bc : LIT)); p.rect(X(x), Y(y - h / 2), 1, h, 0xb06828).rect(X(x - w), Y(y - 2), w * 2, 1, 0xb06828);
    if (w > 10) { p.rect(X(x - w), Y(y + 4), w * 2, 8, 0x8c5030); for (let i = 0; i < 5; i++) { const c = { bakery: [0xd08444, 0xecb070], toys: [0xe04250, 0x3c70d8, 0x50c868], tailor: [0xe04250, 0xf0f0ff, 0x58b8a0], sweets: [0xff90c0, 0x70d8b0, 0xffd850] }[o.id] ?? [0xffffff]; p.fill(M().ellipse(X(x - w + 4 + i * 6), Y(y + 2), 2.6, 2.4), INK).fill(M().ellipse(X(x - w + 4 + i * 6), Y(y + 2), 1.9, 1.7), c[i % c.length]); } }
    snowcap(d, x - w - 3, x + w + 3, y + h / 2 + 3, 1, 3);
    if (o.awning) { const m = q.shape([[x - w - 3, y - h / 2 - 5, 1], [x + w + 3, y - h / 2 - 5, 1], [x + w + 7, y - h / 2 + 4, 1], [x - w - 7, y - h / 2 + 4, 1]].map(d.at)); q.S(m, FUR, { R: 4 }); p.fill(m, (a) => (Math.floor((a - X(0) + 700) / 6) % 2 ? o.awning[5] : -1)); }
  }
  // The door
  q.S(q.shape([[-13, 0, 1], [-13, -31], [0, -39], [13, -31], [13, 0, 1]].map(d.at)), FUR, { R: 4 }); q.S(q.shape([[-10, 0, 1], [-10, -30], [0, -35.6], [10, -30], [10, 0, 1]].map(d.at)), o.door, { R: 6 }); p.fill(M().ellipse(X(0), Y(-24), 4.4), INK).fill(M().ellipse(X(0), Y(-24), 3.4), LIT); d.blob(6, -13, 1.6, 1.6, GOLD); d.dot(0, -1, 22, 2, 0xb88050);
  // The roof, under a thick quilt
  if (o.gable) {
    const top = -H - hw * 0.78; for (const v of o.up) arch(d, v, -H - 2, 6, 22);
    for (const s of [-1, 1]) { const m = q.shape([[0, top - 10, 1], [s * (hw + 12), -H + 6, 1], [s * (hw + 7), -H + 13, 1], [0, top + 4, 1]].map(d.at)); q.S(m, o.roof, { R: 4 }); }
    d.form([[-hw - 13, -H + 5], [-hw * 0.55, -H - hw * 0.42], [0, top - 15], [hw * 0.55, -H - hw * 0.42], [hw + 13, -H + 5], [hw + 6, -H + 4], [hw * 0.72, -H - hw * 0.12], [hw * 0.4, -H - hw * 0.44], [hw * 0.2, -H - hw * 0.52], [0, top + 1], [-hw * 0.2, -H - hw * 0.5], [-hw * 0.42, -H - hw * 0.42], [-hw * 0.7, -H - hw * 0.14], [-hw - 5, -H + 4]], FUR, { R: 7 });
  } else {
    const h = 44, m = q.shape([[-hw - 10, -H + 6, 1], [-hw + 10, -H - h, 1], [hw - 10, -H - h, 1], [hw + 10, -H + 6, 1]].map(d.at)); q.S(m, o.roof, { R: 11, bias: -0.05, tex: tiles(Y(-H)) });
    const rag = [], n = Math.round(W / 14); for (let i = n; i >= 0; i--) rag.push([-hw + 1 + ((W - 2) * i) / n, -H - h * 0.5 + (i % 2 ? 7 : -5) + Math.sin(i * 2.7 + o.w) * 3]); d.form([[-hw + 1, -H - h * 0.55], [-hw + 9, -H - h - 1], [-hw + 20, -H - h - 6], [hw - 20, -H - h - 6], [hw - 9, -H - h - 1], [hw - 1, -H - h * 0.55], ...rag], FUR, { R: 9 });
    for (const x of o.up) { q.S(q.shape([[x - 9, -H - 2, 1], [x - 9, -H - 18, 1], [x, -H - 27, 1], [x + 9, -H - 18, 1], [x + 9, -H - 2, 1]].map(d.at)), o.wall, { R: 4 }); arch(d, x, -H - 5, 4, 13); d.band([[x - 12, -H - 16], [x, -H - 28], [x + 12, -H - 16]], 2.8, FUR); }
    snowcap(d, -hw - 11, hw + 11, -H + 5, 6, 5);
  }
  if (o.tower) { q.S(M().rect(X(-15), Y(-H - 78), 30, 56), o.wall, { R: 7 }); p.fill(M().ellipse(X(0), Y(-H - 44), 10.4), INK).fill(M().ellipse(X(0), Y(-H - 44), 9.2), 0xfffcf0); for (let k = 0; k < 12; k++) p.set(X(0) + Math.round(Math.cos(k * 0.5236) * 7.4), Y(-H - 44) + Math.round(Math.sin(k * 0.5236) * 7.4), 0x7c6450); p.line(X(0), Y(-H - 44), X(0), Y(-H - 50), INK).line(X(0), Y(-H - 44), X(4), Y(-H - 42), INK); q.S(q.shape([[-21, -H - 76, 1], [0, -H - 104, 1], [21, -H - 76, 1]].map(d.at)), o.roof, { R: 8, tex: tiles(Y(-H)) }); d.form([[-21, -H - 77], [-8, -H - 96], [0, -H - 107], [7, -H - 97], [2, -H - 92], [-5, -H - 88], [-9, -H - 80]], FUR, { R: 4, w: 0 }); snowcap(d, -22, 22, -H - 75, 4, 4); d.blob(0, -H - 107, 2.6, 2.6, GOLD); }
  // A wreath, or a board with what they sell
  if (o.sign) { q.S(M().rect(X(-16), Y(-62), 32, 20), WOOD, { R: 3, bias: 0.08 }); q.S(M().rect(X(-14), Y(-60), 28, 16), CREAM, { R: 3, w: 0 }); SIGNS[o.sign](d, 0, -52); snowcap(d, -17, 17, -61, 2, 3); } else { const m = M().ellipse(X(0), Y(-49), 8).sub(M().ellipse(X(0), Y(-49), 3.4)); q.S(m, LEAF, { R: 3 }); for (const [x, y] of [[-6, -49], [5, -52], [3, -43.6]]) spot(d, x, y, 1.4, BERRY); }
  for (const s of [-1, 1]) wire(d, s < 0 ? -hw + 2 : 18, s < 0 ? -18 : hw - 2, -H + (o.gable ? 4 : 13), 2, 4);
  if (o.box) { q.S(M().rect(X(18), Y(-22), 11, 20), CRIMSON, { R: 3 }); d.blob(23.4, -22, 6, 3, CRIMSON, { bias: 0.08 }); p.rect(X(20), Y(-18), 7, 2, INK).rect(X(20), Y(-13), 7, 4, 0xffffff); snowcap(d, 16, 31, -23, 1, 3); }
  for (const s of [-1, 1]) d.blob(s * (hw + 2), -0.6, 7, 3.4, FUR);
  return d;
}

// --- What stands in the streets --------------------------------------------------------------------------------------
/** The bulbs of the great tree and where they hang: they are lit one after the other later on. */
export const BAUBLES = [];
{ const r = rng(5); for (let i = 0; i < 58; i++) { const k = (i + 0.5) / 58, y = -34 - k * 146, w = 58 * (1 - k) * 0.94 + 4; BAUBLES.push([Math.round((r() * 2 - 1) * w), Math.round(y), i % 5]); } }
const things = {
  castle,
  /** The great tree, as tall as a house, with a present for everybody. */
  bigtree: () => {
    const d = stand(156, 222, 78, 212), { q } = d; q.S(q.M().rect(d.cx - 8, d.foot - 26, 16, 25), BARK, { R: 5 }); q.S(q.shape([[-22, -1, 1], [-26, -17, 1], [26, -17, 1], [22, -1, 1]].map(d.at)), CRIMSON, { R: 6 }); d.dot(0, -16, 54, 3, 0xffd848);
    for (let i = 0; i < 6; i++) {
      const y = -24 - i * 27, w = 66 - i * 10.4, n = 7 - Math.floor(i / 2), hem = []; for (let k = n * 2; k >= 0; k--) hem.push([-w + (w * 2 * k) / (n * 2), y + (k % 2 ? 7 : -1) - Math.abs(k / n - 1) * -3]);
      q.S(q.shape([[-w, y - 2], [-w * 0.42, y - 26], [0, y - 48 - (i > 4 ? 6 : 0), 1], [w * 0.42, y - 26], [w, y - 2], ...hem.slice(1, -1)].map(d.at)), FIR, { R: 14, bias: 0.03, tex: (a, b) => Math.sin(a * 0.9 + Math.sin(b * 0.7) * 2) * 0.09 });
      for (const s of [-1, 1]) d.form([[s * w * 0.98, y - 3], [s * w * 0.7, y - 15], [s * w * 0.42, y - 26], [s * w * 0.46, y - 18], [s * w * 0.6, y - 12], [s * w * 0.7, y - 7]], FUR, { R: 3, w: 0 });
    }
    for (let i = 0; i < 5; i++) { const y = -36 - i * 28, w = 56 - i * 10; d.band([[-w, y - 4], [-w * 0.4, y + 6], [w * 0.4, y + 3], [w * 0.92, y - 9]], 1.7, GOLD, { bias: 0.08 }); }
    for (const [x, y, c] of BAUBLES) if (c < 5) { q.p.fill(q.M().ellipse(d.cx + x, d.foot + y, 3.4), INK).fill(q.M().ellipse(d.cx + x, d.foot + y, 2.6), BULB[c]); q.p.set(d.cx + x - 1, d.foot + y - 1, 0xffffff); }
    star(q, d.cx, d.foot - 197, 13, 0);
    for (const [x, y, w, h, c, r] of [[-46, 3, 18, 15, ROYAL, 0xffd848], [-30, 6, 14, 11, YELLOW, 0xe03048], [32, 4, 20, 14, ROSE, 0xffffff], [50, 6, 13, 12, LEAF, 0xe03048], [14, 7, 14, 10, MINT, 0xe03048]]) { q.S(q.M().rect(Math.round(d.cx + x - w / 2), Math.round(d.foot + y - h), w, h), c, { R: 3 }); q.p.rect(Math.round(d.cx + x) - 1, Math.round(d.foot + y - h), 3, h, r).rect(Math.round(d.cx + x - w / 2), Math.round(d.foot + y - h * 0.62), w, 2, r); for (const s of [-1, 1]) d.blob(x + s * 3, y - h - 2, 3, 1.8, r === 0xffffff ? FUR : r === 0xffd848 ? GOLD : CRIMSON, { rot: s * 0.4 }); }
    return d;
  },
  gaslamp: () => { const d = stand(34, 78, 17, 74); d.blob(0, -1, 7, 3.4, BLACK); d.form([[-4, -2, 1], [-2, -14, 1], [2, -14, 1], [4, -2, 1]], BLACK, { R: 3, bias: 0.06 }); d.limb([0, -12], [0, -50], 1.9, BLACK, { bias: 0.08 }); d.form([[-7, -52, 1], [7, -52, 1], [5.4, -38, 1], [-5.4, -38, 1]].map(([x, y, z]) => [x, y - 4, z]), GOLD, { R: 4, bias: 0.14 }); d.dot(0, -49, 6, 9, 0xfffce0); for (const x of [-4, 4]) d.dot(x, -49, 1, 13, 0x40445c); d.form([[-9, -56, 1], [0, -65], [9, -56, 1]], BLACK, { R: 3 }); d.blob(0, -62, 7, 2.6, FUR); d.blob(0, -66, 1.6, 1.6, GOLD); for (const s of [-1, 1]) { d.form([[0, -31, 1], [s * 7, -35, 1], [s * 7, -28, 1]], CRIMSON, { R: 2 }); d.form([[0, -30, 1], [s * 4, -22, 1], [s * 1, -23, 1]], CRIMSON, { R: 2 }); } d.blob(0, -31, 1.8, 1.8, GOLD); return d; },
  hedge: () => { const d = stand(48, 34, 24, 30); d.form([[-20, 0, 1], [-20.6, -15], [-17, -19], [17, -19], [20.6, -15], [20, 0, 1]], FIR, { R: 7, bias: 0.05, tex: (a, b) => Math.sin(a * 1.3) * Math.sin(b * 1.2) * 0.13 }); d.form([[-21, -15], [-16, -21], [0, -22.4], [16, -21], [21, -15], [13, -14], [7, -16.6], [0, -13.6], [-7, -16.4], [-13, -13.6]], FUR, { R: 4 }); for (const [x, y] of [[-13, -7], [-4, -4], [5, -8], [14, -5]]) spot(d, x, y, 1.6, BERRY); return d; },
  /** The basin in the middle of the square, with a dancer of ice. */
  basin: () => {
    const d = stand(116, 112, 58, 100), { q } = d, tex = joints(d.foot, 6, 12, 0.12), disc = (y, rx, ry) => q.M().ellipse(d.cx, d.foot + y, rx, ry);
    q.S(disc(-8, 52, 17).or(disc(-21, 52, 17)).or(q.M().rect(d.cx - 52, d.foot - 21, 104, 13)), STONE, { R: 12, bias: -0.08, tex }); q.S(disc(-22, 55, 18), STONE, { R: 5, bias: 0.12 }); q.p.fill(disc(-22, 47, 13.6), INK); q.p.fill(disc(-21, 46, 13), (x, y) => pick([0x3c88d0, 0x58a8e4, 0x84c8f0, 0xb8e4fa], 1.6 + Math.sin(x * 0.2 + Math.sin(y * 0.6) * 2) * 0.8 + bayer(x, y) * 0.6));
    q.p.fill(disc(-21, 46, 13).sub(disc(-18.6, 46, 13)), 0x28589c); d.form([[-11, -16, 1], [-8, -36], [8, -36], [11, -16, 1]], STONE, { R: 7 }); d.blob(0, -36, 22, 7, STONE, { R: 5, bias: 0.05 }); q.p.fill(q.M().ellipse(d.cx, d.foot - 37, 18, 4.6), 0x84c8f0);
    // A reindeer, leaping
    for (const [a, b] of [[[-10, -56], [-15, -44]], [[-6, -54], [-8, -42]], [[8, -57], [16, -49]], [[5, -55], [10, -45]]]) d.limb(a, b, 2, ICE); d.blob(-1, -58, 12, 6.4, ICE, { rot: -0.2, R: 5, bias: 0.05 }); d.limb([8, -62], [13, -73], 4, ICE); d.blob(16, -76, 6, 4.4, ICE, { rot: 0.2 }); d.blob(22, -75, 1.8, 1.8, GOLD); for (const s of [0, 1]) d.band([[12 - s * 2, -79], [9 - s * 5, -86], [11 - s * 5, -92]], 1, GOLD); d.band([[9 - 2, -85], [3, -89]], 0.9, GOLD); d.blob(-13, -61, 2.6, 2.6, FUR); d.dot(16, -77, 2, 2, 0x28589c);
    for (const [a, b] of [[2.5, 3.6], [3.75, 4.3], [5.1, 6.1], [0.5, 0.9]]) { const pts = []; for (let k = 0; k <= 8; k++) { const v = a + ((b - a) * k) / 8; pts.push([Math.cos(v) * 51, -23.6 + Math.sin(v) * 15.6]); } d.band(pts, 2.2, FUR); } return d;
  },
  stall0: () => stall(CRIMSON, 0), stall1: () => stall(LEAF, 1),
  swan: () => { const d = stand(60, 62, 30, 56); d.form([[-20, 0, 1], [-18, -9, 1], [18, -9, 1], [20, 0, 1]], STONE, { R: 4 }); d.form([[-18, -12], [-22, -26, 1], [-12, -22], [2, -24], [13, -18], [12, -10], [-6, -8]], ICE, { R: 7, bias: 0.06 }); d.band([[9, -16], [15, -26], [9, -36], [12, -43]], 2.8, ICE, { bias: 0.08 }); d.blob(13.6, -44, 4, 3.4, ICE, { bias: 0.1 }); d.form([[16, -45, 1], [22, -42.6, 1], [16, -41.4, 1]], GOLD, { R: 2 }); d.form([[-14, -14], [-18, -32, 1], [-7, -27], [2, -20], [-2, -14]], ICE, { R: 5, bias: 0.12 }); d.dot(14, -45, 1, 1, 0x3c6ca4); return d; },
  icestar: () => { const d = stand(52, 66, 26, 60), pts = []; d.form([[-18, 0, 1], [-16, -9, 1], [16, -9, 1], [18, 0, 1]], STONE, { R: 4 }); d.limb([0, -9], [0, -18], 4, ICE); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 9 : 20; pts.push([Math.cos(a) * r, -35 + Math.sin(a) * r, 1]); } d.form(pts, ICE, { R: 7, bias: 0.08 }); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 2.5; d.q.p.line(d.cx, d.foot - 35, Math.round(d.cx + Math.cos(a) * 15), Math.round(d.foot - 35 + Math.sin(a) * 15), 0xffffff); } return d; },
};
/** A market stall with its shutters down. */
function stall(col, k) {
  const d = stand(100, 86, 50, 80), { q } = d, X = (x) => Math.round(d.cx + x), Y = (y) => Math.round(d.foot + y);
  for (const x of [-38, 38]) d.limb([x, 0], [x, -52], 2.4, WOOD); q.S(q.M().rect(X(-36), Y(-24), 72, 23), WOOD, { R: 4, tex: (x) => ((x - X(0)) % 9 === 0 ? -0.2 : 0) }); q.S(q.M().rect(X(-40), Y(-28), 80, 6), WOOD, { R: 3, bias: 0.1 });
  q.p.rect(X(-35), Y(-50), 70, 22, 0x3c2430); for (let i = 0; i < 6; i++) { const x = -29 + i * 11.6; if (k) { d.blob(x, -34, 4, 4, [CRIMSON, GOLD, ROYAL][i % 3], { R: 3 }); d.dot(x, -39, 2, 2, 0xffd848); } else { d.form([[x - 4, -30, 1], [x - 3, -38], [x + 3, -38], [x + 4, -30, 1]], CREAM, { R: 3 }); d.blob(x, -39, 3.4, 2.4, [GINGER, BARK, GINGER][i % 3]); } }
  const m = q.shape([[-42, -66, 1], [42, -66, 1], [50, -48, 1], [42, -44], [33, -48, 1], [25, -44], [17, -48, 1], [8, -44], [0, -48, 1], [-8, -44], [-17, -48, 1], [-25, -44], [-33, -48, 1], [-42, -44], [-50, -48, 1]].map(d.at)); q.S(m, FUR, { R: 6 }); q.p.fill(m, (a) => (Math.floor((a - X(0) + 508) / 8.4) % 2 ? col[a % 8 < 2 ? 6 : 5] : -1)); snowcap(d, -44, 44, -64, 5, 6); q.S(q.M().rect(X(-13), Y(-19), 26, 13), CREAM, { R: 2 }); for (const [x, y, w] of [[0, -15, 18], [0, -11, 12]]) d.dot(x, y, w, 1, 0x7c6450); return d;
}
/** A nutcracker, who guards the door and takes it seriously. */
function guard({ face = 'open' } = {}) {
  const d = stand(BIG.w, 86, BIG.cx, 82), dark = 0x1c1020;
  for (const s of [-1, 1]) { d.limb([s * 5, -4], [s * 5, -14], 3.6, FUR); d.form([[s * 1.4, 0, 1], [s * 1.6, -8, 1], [s * 8.4, -8, 1], [s * 9.4, 0, 1]], BLACK, { R: 3 }); }
  d.form([[-10, -13, 1], [-11, -30], [11, -30], [10, -13, 1]], CRIMSON, { R: 8 }); d.dot(0, -15, 21, 3, 0xffd040); d.dot(0, -15, 4, 4, 0xfff0a0); for (const y of [-26, -21]) for (const s of [-1, 1]) d.dot(s * 4, y, 7, 1, 0xffd040); d.dot(0, -24, 2, 12, 0xffffff);
  for (const s of [-1, 1]) { d.limb([s * 12.6, -28], [s * 14, -16], 3.4, CRIMSON, { bias: s < 0 ? 0.03 : -0.05 }); d.blob(s * 14, -13, 3, 3, FUR); d.blob(s * 12, -30.4, 4.6, 2.4, GOLD); }
  { const m = d.q.M().stroke([[18.4, 0], [18.4, -46], [16.6, -52], [12.6, -54]].map((v) => [d.cx + v[0], d.foot + v[1]]), 1.9); d.q.S(m, FUR, { R: 2 }); stripes(d, m, 0xe03048, 7, 1); } // a candy cane does no harm
  d.form([[-10, -31, 1], [-11, -47, 1], [11, -47, 1], [10, -31, 1]], PEACH, { R: 7, bias: 0.12 }); d.form([[-10, -32], [-11, -39], [-6, -38], [0, -37], [6, -38], [11, -39], [10, -32], [5, -27], [0, -24, 1], [-5, -27]], FUR, { R: 5 });
  for (const s of [-1, 1]) { if (face === 'blink') d.dot(s * 5, -42.6, 4, 1, dark); else { d.dot(s * 5, -43, 3, 5, dark); d.dot(s * 5 - 0.6, -44.4, 1, 2, 0xffffff); } d.dot(s * 5, -47.4, 5, 1, 0x8c7c78); d.dot(s * 8.6, -39.6, 3, 2, 0xf88c94); d.form([[0, -39], [s * 7, -38.6], [s * 10, -41.4, 1], [s * 6, -36.4]], FUR, { R: 2 }); } d.blob(0, -40.4, 2, 1.8, ROSE);
  if (face === 'talk') { d.q.p.rect(d.cx - 4, d.foot - 36, 8, 7, dark).rect(d.cx - 3, d.foot - 36, 6, 2, 0xffffff).rect(d.cx - 3, d.foot - 31, 6, 2, 0xffffff); } else { d.q.p.rect(d.cx - 4, d.foot - 36, 8, 3, dark).rect(d.cx - 3, d.foot - 36, 6, 2, 0xffffff); }
  d.form([[-11, -47, 1], [-12, -66], [0, -69], [12, -66], [11, -47, 1]], BLACK, { R: 8, bias: 0.05 }); d.dot(0, -48, 23, 3, 0xffd040); star(d.q, d.cx, d.foot - 57, 5, 0); d.limb([0, -68], [0, -75], 2.4, CRIMSON); d.blob(0, -77, 3, 3, FUR);
  return d;
}
/** Three elves with one song book. i: who has the high note. */
function choir(i) {
  const d = stand(92, 58, 46, 53), dark = 0x1c1020;
  for (const [k, [x, col, hair]] of [[-26, CRIMSON, GINGER], [0, LEAF, YELLOW], [26, ROYAL, BARK]].entries()) {
    const up = (k + i) % 3 === 0 ? 1 : 0, y = -22 - up; for (const s of [-1, 1]) d.blob(x + s * 3.4, -2, 3, 2.2, BARK); d.form([[x - 4.6, -15], [x + 4.6, -15], [x + 7, -5], [x, -3], [x - 7, -5]], col, { R: 6 });
    for (const s of [-1, 1]) d.form([[x + s * 7, y - 2], [x + s * 13, y - 5, 1], [x + s * 8, y + 3]], PEACH, { R: 2 }); d.blob(x, y, 8.8, 7.8, PEACH, { R: 7, bias: 0.12 });
    for (const s of [-1, 1]) { if (up) d.dot(x + s * 3.6, y + 1, 4, 1, dark); else { d.dot(x + s * 3.6, y + 1, 3, 4, dark); d.dot(x + s * 3.6 - 0.6, y, 1, 2, 0xffffff); } d.dot(x + s * 6, y + 4, 2, 1, 0xf88c94); } d.q.p.fill(d.q.M().ellipse(d.cx + x, d.foot + y + 5, up ? 2.6 : 1.8, up ? 2.4 : 1.4), dark);
    d.form([[x - 8.6, y + 2, 1], [x - 9, y - 4], [x, y - 7], [x + 9, y - 4], [x + 8.6, y + 2, 1], [x + 5, y - 3], [x, y - 2], [x - 5, y - 3]], hair, { R: 3 }); d.form([[x - 9, y - 4], [x - 6, y - 11], [x + 2, y - 17], [x + 9, y - 14], [x + 6, y - 11], [x + 9, y - 4]], col, { R: 6 }); d.band([[x - 9, y - 4], [x, y - 5.6], [x + 9, y - 4]], 1.8, FUR); d.blob(x + 10, y - 13, 2.2, 2.2, GOLD);
    d.form([[x - 6, -11, 1], [x, -9.4, 1], [x + 6, -11, 1], [x + 6, -5, 1], [x, -3.4, 1], [x - 6, -5, 1]], FUR, { R: 2 }); d.dot(x, -7, 1, 5, 0x98a4c8); for (const s of [-1, 1]) d.blob(x + s * 6.6, -7, 1.8, 1.8, PEACH);
  }
  return d;
}
/** A long flag in the wind. */
function pennant(i) { const d = stand(30, 24, 3, 22); d.limb([0, 0], [0, -18], 0.9, GOLD); const w = [0, 1.6, 0, -1.6][i]; d.form([[1, -19, 1], [9, -18 + w], [17, -15 - w], [24, -13.6 + w, 1], [17, -11 - w], [9, -9 + w], [1, -9, 1]], CRIMSON, { R: 3 }); d.dot(7, -14 + w * 0.5, 3, 3, 0xffd848); return d; }

/** Where light comes out of the castle in the dark: x and y from the middle of its foot, how far, and which colour. */
export const GLOWS = [...TOWERS.flatMap((t) => t.win.map((y) => [t.x, y - 10, 24, 0xffc870])), ...[-60, -32, 32, 60].map((x) => [x, -128, 26, 0xffc870]), ...[-150, -128, 128, 150].map((x) => [x, -40, 24, 0xffc060]), [0, -148, 40, 0xe0b0ff], [0, -24, 74, 0xffb060], [0, -369, 34, 0xffe890]];

export const citySteps = [
  (a) => { a.land.street = [0, 1, 2, 3, 4].map((v) => cobbles(v).canvas()); for (const [k, f] of Object.entries(things)) if (k !== 'castle') a.town[k] = still(f()); a.town.choir = [0, 1, 2].map((i) => still(choir(i))); a.town.pennant = [0, 1, 2, 3].map((i) => still(pennant(i))); },
  (a) => { a.town.castle = still(castle()); },
  (a) => { a.town.house = HOUSES.map((o) => still(house(o))); },
  (a) => { a.keeper.guard = { ...Object.fromEntries([['stand', {}], ['blink', { face: 'blink' }], ['talk', { face: 'talk' }]].map(([k, o]) => [k, guard(o).p.canvas()])), cx: BIG.cx, foot: 82 }; },
];
