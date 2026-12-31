// The bigger igloo: three domes instead of one, and a second room with a
// fireplace, books, a dresser and a toy train that goes round and round.
import { ramp, mix, bayer, noise } from '../core/pix.js';
import { INK, FUR, STEEL, BLACK } from './palette.js';
import { CRIMSON, MINT, ROSE, GOLD, pen, star } from './chibi.js';
import { stand } from './walkers.js';
import { T, ICE, LEAF, WOOD, CANVAS, BERRY, ROYAL, PLUM, pick, spot, cane, icon, still, room } from './town.js';
import { BRICK, YELLOW, GINGER, garland } from './river.js';
import { mini } from './reindeer.js';

/** A heap of ice bricks. x, y: the middle of its lower half; the rest is snow. */
function dome(d, x, y, rx, ry, bias = 0.1) {
  const { q } = d, X = d.cx + x, Y = d.foot + y, m = q.M().ellipse(X, Y, rx, ry).and(q.M().rect(0, 0, q.p.w, Math.round(d.foot))), rows = [-0.42, -0.12, 0.18, 0.46, 0.72], sag = rx * 0.16;
  q.S(m, ICE, { R: rx * 0.7, bias });
  const arc = (k) => Array.from({ length: 25 }, (_, i) => { const a = Math.PI + (i / 24) * Math.PI; return [X + Math.cos(a) * rx * Math.sqrt(1 - k * k) * 0.985, Y - ry * k + Math.sin(a) * -sag * (1 - k)].map(Math.round); });
  const on = (a, b) => m.get(a, b) && b < d.foot, line = (pts) => { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, e] = pts[i], n = Math.max(Math.abs(c - a), Math.abs(e - b), 1); for (let k = 0; k <= n; k++) { const u = Math.round(a + ((c - a) * k) / n), v = Math.round(b + ((e - b) * k) / n); if (on(u, v)) q.p.set(u, v, 0x88bce0); } } };
  rows.forEach((k, i) => { line(arc(k)); const up = rows[i + 1] ?? 0.94, n = Math.max(2, Math.round(rx / 10)); for (let j = -n; j <= n; j++) { const u = (j + (i % 2) * 0.5) / (n + 0.4); if (Math.abs(u) > 0.96) continue; const at = (r) => [Math.round(X + u * rx * Math.sqrt(1 - r * r)), Math.round(Y - ry * r + sag * Math.sqrt(1 - u * u) * (1 - r))]; line([at(k), at(up)]); } });
  q.p.fill(q.M().ellipse(X - rx * 0.36, Y - ry * 0.6, rx * 0.26, ry * 0.12, -0.6).and(m), 0xffffff);
  return m;
}
const HOLE = 0xffd878;
/** A round window with a light behind it. */
function bull(d, x, y, r) { const { q } = d, X = d.cx + x, Y = d.foot + y; q.S(q.M().ellipse(X, Y, r + 3), WOOD, { R: 3 }); q.p.fill(q.M().ellipse(X, Y, r), (a, b) => ((a - X) * 0.6 + b - Y < -2 ? 0xfff0b8 : HOLE)); q.p.rect(Math.round(X), Math.round(Y - r), 1, r * 2, 0xa86820).rect(Math.round(X - r), Math.round(Y), r * 2, 1, 0xa86820); d.form([[x - r - 4, y + r + 2, 1], [x + r + 4, y + r + 2, 1], [x + r + 3, y + r + 5], [x - r - 3, y + r + 5]], FUR, { R: 2 }); }

function igloo2() {
  const d = stand(136, 124, 68, 118), { q } = d;
  // A chimney behind the right dome
  { const m = q.M().rect(d.cx + 36, d.foot - 72, 13, 34); q.S(m, BRICK, { R: 4 }); for (let y = 4; y < 34; y += 5) q.p.rect(d.cx + 36, d.foot - 72 + y, 13, 1, 0x7c2c30); d.blob(42.4, -73, 9, 3.4, FUR); }
  dome(d, -39, -17, 25, 28, 0.06); dome(d, 39, -17, 25, 28, 0.02); dome(d, 0, -34, 37, 52);
  bull(d, -44, -19, 6.4); bull(d, 44, -19, 6.4);
  // Lights strung over the front
  const rope = []; for (let x = -34; x <= 34; x++) rope.push([d.cx + x, d.foot - 62 + Math.cos((x / 34) * 1.57) * 9]); q.S(q.M().stroke(rope, 1.4), LEAF, { R: 2 }); rope.forEach(([x, y], i) => { if (i % 8 === 4) { q.p.fill(q.M().ellipse(x, y + 1.6, 2.4), INK).fill(q.M().ellipse(x, y + 1.6, 1.6), [0xff4850, 0xffd040, 0x50b8ff, 0xff90d0][(i >> 3) % 4]); } });
  // The way in: a little tunnel, a warm light at its end, a wreath over it
  d.form([[-20, 1, 1], [-20, -18], [-13, -31], [0, -36], [13, -31], [20, -18], [20, 1, 1]], ICE, { R: 9, bias: 0.16 }); for (const [a, b] of [[-16, -22], [16, -22], [-9, -31], [9, -31]]) q.p.line(Math.round(d.cx + a), Math.round(d.foot + b), Math.round(d.cx + a * 0.76), Math.round(d.foot + b * 0.82), 0x88bce0);
  const hole = q.shape([[-12, 1, 1], [-12, -15], [-7, -23], [0, -26], [7, -23], [12, -15], [12, 1, 1]].map(d.at)); q.S(hole, BLACK, { R: 5, bias: -0.18 }); q.p.fill(q.M().ellipse(d.cx, d.foot - 5, 8.6, 10).and(hole), 0x7c3c28).fill(q.M().ellipse(d.cx, d.foot - 3, 6, 7).and(hole), 0xe08838).fill(q.M().ellipse(d.cx, d.foot - 1, 3.6, 4).and(hole), 0xffd070);
  const ring = q.M().ellipse(d.cx, d.foot - 43, 8.4).sub(q.M().ellipse(d.cx, d.foot - 43, 3.6)); q.S(ring, LEAF, { R: 3 }); for (const [x, y] of [[-6, -44], [6, -41], [1, -50]]) spot(d, x, y, 1.3, BERRY); for (const s of [-1, 1]) d.form([[0, -36, 1], [s * 6, -39, 1], [s * 6, -33, 1]], CRIMSON, { R: 2 });
  for (const s of [-1, 1]) cane(d, s * 26, 2, 27, 2.2, -s);
  for (const [x, w] of [[-62, 7], [62, 6], [-33, 4], [34, 5]]) d.blob(x, -1, w, 3.4, FUR);
  return d;
}

// --- The second room ------------------------------------------------------------------------------------------
export const ROOM2 = { w: 24, h: 10 }, TRACK = { x: 362, y: 127, rx: 52, ry: 25 };
const boards = (x, y) => { const k = Math.floor((y - 58) / 8), e = (y - 58) % 8; return e === 7 || (x + k * 37) % 52 === 0 ? 0x7c4c30 : pick([0xb07848, 0xc08858, 0xd09c68], 1.4 + (noise(x / 16, k * 5, 5) - 0.5) * 3 + bayer(x, y) * 0.5); };
function room2() {
  const w = ROOM2.w * T, h = ROOM2.h * T, q = pen(w, h), { p, M } = q;
  const shell = M().ellipse(372, 118, 104, 116).or(M().rect(272, 100, 200, 86)).and(M().rect(0, 0, w, 187)), floor = M().poly([[297, 58], [447, 58], [457, 80], [462, 110], [462, 168], [448, 182], [296, 182], [282, 168], [282, 110], [287, 80]]);
  q.S(shell, ICE, { R: 20, w: 2 });
  for (let r = 0; r < 5; r++) { const y = 10 + r * 11; for (let x = 262; x < w - 2; x++) if (shell.get(x, y) && y < 58) p.set(x, y, 0x88bce0); for (let x = 270 + (r % 2) * 14; x < w; x += 28) for (let k = 1; k < 11; k++) if (shell.get(x, y + k) && y + k < 58) p.set(x, y + k, 0x88bce0); }
  p.fill(floor, boards); for (let x = 297; x < 447; x++) { p.rect(x, 58, 1, 3, 0x5c3420); p.set(x, 61, 0x8c5c38); }
  p.blit(room(CRIMSON), 0, 0);
  // The archway: the wall is as thick as three bricks
  p.fill(M().rect(240, 84, 48, 20), INK); q.S(M().rect(241, 84, 46, 14), ICE, { R: 5, w: 0, bias: 0.1 }); for (const x of [252, 264, 276]) p.rect(x, 85, 1, 12, 0x88bce0); p.rect(241, 91, 46, 1, 0x88bce0);
  p.fill(M().rect(238, 98, 52, 66), boards); for (let i = 0; i < 6; i++) p.rect(241, 98 + i, 46, 1, 0x1c1020, 96 - i * 16); p.rect(238, 163, 52, 2, INK); q.S(M().rect(238, 165, 52, 21), ICE, { R: 8, w: 0, bias: 0.02 }); p.rect(238, 186, 52, 2, INK);
  garland(q, 246, 284, 84, 1, 4);
  // Its own garland, a rug, the rails around it, and a window
  const rope = []; for (let x = 306; x <= 438; x += 2) rope.push([x, 9 + Math.abs(Math.sin(((x - 306) / 132) * Math.PI * 3)) * 8 + (Math.abs(x - 372) / 8) ** 2 * 0.24]); q.S(M().stroke(rope, 1.9), LEAF, { R: 2 }); rope.forEach(([x, y], i) => { if (i % 8 === 4) p.fill(M().ellipse(x, y + 1.6, 2.4), INK).fill(M().ellipse(x, y + 1.6, 1.6), [0x50b8ff, 0xffd040, 0xff4850, 0xff90d0][(i >> 3) % 4]); });
  const { x, y, rx, ry } = TRACK;
  for (let k = 0; k < 46; k++) { const a = (k / 46) * 6.283, c = Math.cos(a), s = Math.sin(a), nx = c / rx, ny = s / ry, n = Math.hypot(nx, ny) || 1; p.line(Math.round(x + c * rx - (nx / n) * 4), Math.round(y + s * ry - (ny / n) * 4), Math.round(x + c * rx + (nx / n) * 4), Math.round(y + s * ry + (ny / n) * 4), 0x6c4028); }
  for (const o of [-2, 2]) p.fill(M().ellipse(x, y, rx + o + 0.6, ry + o + 0.6).sub(M().ellipse(x, y, rx + o - 0.6, ry + o - 0.6)), 0xc8d4e8);
  q.S(M().ellipse(x, y, 40, 14), CRIMSON, { R: 8 }); q.S(M().ellipse(x, y, 34, 10.6), FUR, { R: 6, w: 0 }); q.S(M().ellipse(x, y, 30, 8.6), CRIMSON, { R: 6, w: 0 }); star(q, x, y, 7, 0);
  { const X = 430, Y = 31; q.S(M().ellipse(X, Y, 12.4), WOOD, { R: 4 }); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (Math.hypot(i + 0.5 - X, j + 0.5 - Y) < 9) p.d[(j * w + i) * 4 + 3] = 0; p.rect(X - 1, Y - 9, 2, 18, 0xac6c40).rect(X - 9, Y - 1, 18, 2, 0xac6c40); }
  // Somebody's drawings
  for (const [a, b, c] of [[326, 34, 0], [328, 48, 1]]) { p.rect(a - 1, b - 1, 11, 11, INK).rect(a, b, 9, 9, 0xfffaf0); if (c) p.rect(a + 3, b + 2, 3, 5, 0x38a058).rect(a + 2, b + 5, 5, 2, 0x38a058); else p.rect(a + 2, b + 3, 5, 4, 0xe04250).rect(a + 2, b + 2, 5, 1, 0xf8b0b8); }

  return p;
}
const things = {
  igloo2,
  /** Bricks, a mantel, two stockings; the fire itself is alive and painted later. */
  hearth: () => {
    const d = stand(64, 80, 32, 76), { q } = d, X = (x) => Math.round(d.cx + x), Y = (y) => Math.round(d.foot + y);
    q.S(q.M().rect(X(-15), Y(-76), 30, 32), BRICK, { R: 6, tex: (x, y) => ((y - Y(0)) % 6 === 0 || (x + Math.floor((y - Y(0)) / 6) * 5 + 100) % 10 === 0 ? -0.18 : 0) });
    q.S(q.M().rect(X(-27), Y(-46), 54, 45), BRICK, { R: 7, tex: (x, y) => ((y - Y(0)) % 7 === 0 || (x + Math.floor((y - Y(0)) / 7) * 5 + 100) % 11 === 0 ? -0.18 : 0) });
    d.form([[-15, -2, 1], [-15, -20], [0, -31], [15, -20], [15, -2, 1]], BLACK, { R: 6, bias: -0.16 }); q.S(q.M().rect(X(-31), Y(-51), 62, 6), WOOD, { R: 3, bias: 0.05 }); q.S(q.M().rect(X(-28), Y(-3), 56, 4), STEEL, { R: 2 });
    for (const [x, c] of [[-22, CRIMSON], [22, LEAF]]) { d.form([[x - 3, -45, 1], [x + 3, -45, 1], [x + 3, -35], [x + 6, -31], [x - 2, -31]], c, { R: 2 }); d.dot(x, -44, 8, 2, 0xffffff); }
    for (const x of [-20, 20]) { d.limb([x, -51], [x, -57], 1.6, CANVAS); d.blob(x, -60, 1.6, 2.6, GOLD, { bias: 0.2 }); } d.blob(-5, -54, 3, 3, FUR); d.blob(-5, -58.6, 2.2, 2.2, FUR); d.form([[4, -51, 1], [8, -60, 1], [12, -51, 1]], LEAF, { R: 2 }); d.dot(8, -60, 2, 2, 0xffd040); return d;
  },
  books: () => {
    const d = stand(42, 62, 21, 58), { q } = d; q.S(q.M().rect(3, 6, 36, 52), WOOD, { R: 4 }); const col = [0xe04250, 0x3c70d8, 0x38a058, 0xf0b830, 0x9858d0, 0xf0f0f8, 0xe87838, 0x50b8c0];
    for (let r = 0; r < 4; r++) { const y = 10 + r * 12; q.p.rect(6, y, 30, 10, 0x3c2018); let x = 7, i = r * 3; while (x < 33) { const w = 2 + ((i * 7) % 3), h = 6 + ((i * 5) % 4); if (r === 1 && x > 18 && x < 28) { x = 28; continue; } q.p.rect(x, y + 10 - h, w, h, col[i % 8]).rect(x, y + 10 - h, 1, h, mix(col[i % 8], 0xffffff, 0.35)); x += w + ((i * 3) % 5 === 0 ? 1 : 0); i++; } }
    { const m = q.M().ellipse(23, 27, 3.6); q.S(m, ROYAL, { R: 3 }); q.p.rect(21, 25, 3, 2, 0x58c868).rect(24, 28, 2, 2, 0x58c868).rect(21, 31, 5, 1, 0xf0c050); } d.form([[-19, -51, 1], [19, -51, 1], [17, -54], [-17, -54]], WOOD, { R: 2, bias: 0.1 }); return d;
  },
  dresser: () => {
    const d = stand(46, 44, 23, 40), { q } = d; q.S(q.M().rect(3, 14, 40, 25), WOOD, { R: 4 }); q.S(q.M().rect(1, 10, 44, 6), WOOD, { R: 3, bias: 0.1 }); for (const x of [5, 25]) for (const y of [18, 28]) { q.p.rect(x, y, 16, 8, 0x744028).rect(x + 1, y + 1, 14, 6, 0xd8a064).rect(x + 6, y + 3, 4, 2, 0xffe078); }
    d.blob(-12, -33, 4, 4.4, ROSE); d.dot(-12, -38, 5, 1, 0xffffff); d.blob(12, -31.6, 6, 2, MINT); for (const [x, c] of [[9, GINGER], [12, CRIMSON], [15, GINGER]]) d.blob(x, -33.6, 2, 2, c); return d;
  },
  armchair: () => { const d = stand(40, 46, 20, 42); d.form([[-15, -8], [-15, -30], [-9, -38], [9, -38], [15, -30], [15, -8]], CRIMSON, { R: 9 }); d.form([[-11, -4], [-12, -15], [12, -15], [11, -4]], CRIMSON, { R: 6, bias: 0.1 }); for (const s of [-1, 1]) { d.form([[s * 11, 0, 1], [s * 10, -16], [s * 14, -20], [s * 18, -16], [s * 17, 0, 1]], CRIMSON, { R: 5, bias: 0.04 }); } d.form([[-7, -16], [-8, -27], [0, -30], [8, -27], [7, -16]], FUR, { R: 5 }); star(d.q, d.cx, d.foot - 22, 4.4, 0); return d; },
  /** The station of the toy train. */
  station: () => { const d = stand(30, 36, 15, 32), { q } = d; q.S(q.M().rect(5, 16, 20, 16), GINGER, { R: 4 }); d.form([[-13, -15, 1], [-8, -25, 1], [8, -25, 1], [13, -15, 1]], CRIMSON, { R: 5 }); d.form([[-9, -22], [-7, -27], [7, -27], [9, -22], [0, -23.6]], FUR, { R: 3, w: 0 }); q.p.rect(12, 21, 6, 11, 0x744028).rect(13, 22, 4, 10, 0xffd878); q.p.fill(q.M().ellipse(15, 13, 3.4), INK).fill(q.M().ellipse(15, 13, 2.4), 0xffffff); q.p.rect(15, 11, 1, 2, INK).rect(15, 13, 2, 1, INK); return d; },
};
/** The little train itself: engine, two wagons, and which way they look. */
function wagon(i) {
  const d = stand(20, 20, 10, 17); for (const x of [-4, 4]) d.blob(x, -1.6, 2, 2, BLACK);
  if (!i) { d.form([[-7, -3, 1], [-7, -7, 1], [6, -7, 1], [7, -3, 1]], CRIMSON, { R: 3 }); d.form([[-7, -6, 1], [-7, -13, 1], [-1, -13, 1], [-1, -6, 1]], ROYAL, { R: 3 }); d.dot(-4, -9.6, 3, 3, 0xffe078); d.limb([4, -7], [4, -11], 1.4, BLACK); d.dot(7, -5, 2, 2, 0xfff0a0); return d; }
  d.form([[-7, -3, 1], [-7, -8, 1], [7, -8, 1], [7, -3, 1]], i > 1 ? LEAF : YELLOW, { R: 3 }); for (const [x, c] of i > 1 ? [[-3, PLUM], [3, CRIMSON]] : [[-4, GINGER], [0, MINT], [4, ROSE]]) d.blob(x, -9.4, 2.6, 2.6, c); return d;
}
const hammer = () => icon((d, q) => { q.S(q.M().capsule(4.6, 16, 1.7, 12.4, 7.6, 1.5), WOOD, { R: 2, bias: 0.05 }); q.S(q.shape([[8, 6, 1], [12, 1.6, 1], [18, 8, 1], [14.4, 12, 1]]), STEEL, { R: 3, bias: 0.06 }); q.p.set(12, 4, 0xffffff); });

export const homeSteps = [
  (a) => {
    for (const [k, f] of Object.entries(things)) a.town[k] = still(f());
    a.town.wagon = [0, 1, 2].map((i) => still(wagon(i))); a.room2 = room2().canvas(); a.icons.hammer = hammer().canvas();
    const d = igloo2(); a.mini.igloo2 = mini(d, 20).canvas(); a.model.igloo2 = mini(d, 40).canvas();
  },
];
