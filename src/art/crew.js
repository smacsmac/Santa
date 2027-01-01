// The heroes' boat seen from behind and above, and its crew from the back.
import { ramp } from '../core/pix.js';
import { FUR, BEARD, BRASS, STEEL, LEATHER, BLACK } from './palette.js';
import { tone } from './kit.js';
import { pen, frame, star, rocket, CRIMSON, GOLD, HAIR, GOWN, ROSE, MINT } from './chibi.js';
import { HEAD, cycle } from './santa.js';
import { GOWNED } from './princess.js';
import { GALLANT, TUNIC, BLOND, shield } from './knight.js';
import { VETERAN, GRAPE, MOSS, HONEY, RAVEN, SILVER, RUNE } from './elf.js';
import { DYES } from './outfits.js';
import { LIFT, DEEP } from '../voyage/view.js';

const WOOD = ramp([0x2c1810, 0x5c3820, 0x94602f, 0xc48c4c, 0xe8bc7c, 0xfce4b0], 9), PAINT = ramp([0x3c0c24, 0x8c1830, 0xcc3040, 0xf05850, 0xffa890], 8), CREAM = ramp([0x786878, 0xc8b8b0, 0xf4e8d4, 0xffffff], 7);
const LIGHTS = [0xf04048, 0xf8d040, 0x48b860, 0x48a0e8];
export const HULL = { w: 176, h: 150, cx: 88, cy: 96 }, LEANS = 7;

/** Turns a point of the boat (across, up, ahead) into a pixel; lean -1 to 1 rolls and turns it. */
function poser(lean) {
  const yaw = lean * 0.2, roll = lean * 0.2, cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll);
  return (x, h, z, sharp) => { const X = x * cy + z * sy, Z = z * cy - x * sy, U = X * cr + h * sr, H = h * cr - X * sr, s = DEEP / (Z + DEEP); return sharp ? [HULL.cx + U * s, HULL.cy + LIFT * (s - 1) - H * s, 1] : [HULL.cx + U * s, HULL.cy + LIFT * (s - 1) - H * s]; };
}
// Along the boat: distance ahead, half width and height of the rim
const RIM = [[-46, 37, 25], [-20, 43, 24], [14, 42, 25], [44, 32, 28], [66, 17, 33], [78, 0, 38]];
function hull(lean) {
  const q = pen(HULL.w, HULL.h, { line: 1 }), { p, M, S, shape, path } = q, P = poser(lean);
  const ring = (k, dh, dz = 0) => [...RIM.map(([z, w, h], i) => P(-w * k, h + dh, z + dz, i === 0)), ...RIM.slice(0, -1).reverse().map(([z, w, h], i, a) => P(w * k, h + dh, z + dz, i === a.length - 1))];
  // Planking outside, down to the water
  S(M().poly(shapePts([P(-33, -4, -46, 1), P(-37, 25, -46, 1), P(-43, 24, -20), P(-42, 25, 14), P(-32, 28, 44), P(-17, 33, 66), P(0, 38, 78), P(17, 33, 66), P(32, 28, 44), P(42, 25, 14), P(43, 24, -20), P(37, 25, -46, 1), P(33, -4, -46, 1)], path)), PAINT, { R: 12, bias: -0.1 });
  // Inside: shaded walls, then the deck
  S(shape(ring(0.93, 0)), WOOD, { R: 4, bias: -0.26 });
  const deck = shape([...RIM.slice(0, 5).map(([z, w], i) => P(-w * 0.82, 7, z + 4, i === 0)), P(0, 12, 66), ...RIM.slice(0, 5).reverse().map(([z, w], i) => P(w * 0.82, 7, z + 4, i === 4))]);
  S(deck, WOOD, { R: 5, bias: 0.12, ink: 0x3c2418 });
  for (let x = -28; x <= 28; x += 8) p.path([P(x, 7, -40), P(x * 0.9, 7, 12), P(x * 0.6, 8, 44)], 0x8c5c30);
  // The step in the bow where the snow launcher stands
  S(shape([P(-24, 17, 14, 1), P(24, 17, 14, 1), P(20, 19, 40), P(0, 24, 60), P(-20, 19, 40)]), WOOD, { R: 5, bias: 0.24 });
  S(M().poly([P(-24, 17, 14), P(24, 17, 14), P(24, 8, 14), P(-24, 8, 14)]), WOOD, { R: 3, bias: -0.12 });
  // A rope of lights hangs from the painted rim
  S(M().stroke(path(ring(1, 1)), 2.6), CREAM, { R: 3, bias: 0.04 });
  S(shape([P(-37, 26, -46, 1), P(37, 26, -46, 1), P(36, 15, -46, 1), P(0, 13, -46), P(-36, 15, -46, 1)]), CREAM, { R: 5 });
  S(shape([P(-35.6, 14, -46, 1), P(0, 12, -46), P(35.6, 14, -46, 1), P(33, -4, -46, 1), P(-33, -4, -46, 1)]), PAINT, { R: 9, bias: 0.05 });
  for (const s of [-1, 1]) star({ ...q, k: 1 }, ...P(s * 24, 6, -46), 5.6, lean * 0.2 - 0.1);
  for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; S(M().ellipse(...P(u * 33, 20.4 - Math.cos(u * 6.28) * 1.6, -46), 1.9), tone(LIGHTS[i % 4]), { R: 2 }); }
  RIM.slice(1, 5).forEach(([z, w, h], i) => { for (const s of [-1, 1]) S(M().ellipse(...P(s * (w + 1), h - 3, z), 1.8), tone(LIGHTS[(i + (s > 0 ? 1 : 3)) % 4]), { R: 2 }); });
  // Life rings on both sides
  for (const s of [-1, 1]) { const [x, y] = P(s * 45, 14, -8), m = M().ellipse(x, y, 5.4, 7.4).sub(M().ellipse(x, y, 2.2, 3.8)); S(m, CREAM, { R: 3 }); p.fill(m, (i, j) => (Math.sin(Math.atan2(j - y, i - x) * 4) > 0.3 ? 0xe03848 : -1)); }
  const at = (...a) => P(...a).slice(0, 2).map((v, i) => Math.round(v - (i ? HULL.cy : HULL.cx)));
  return { canvas: p.canvas(), helm: at(0, 8, -14), gun: at(-13, 19, 30), mount: at(14, 36, 44), tail: at(0, 10, -54), bow: at(0, 0, 76), sides: [at(-43, 0, -20), at(43, 0, -20)] };
}
const shapePts = (pts, path) => path(pts);

/** The steering wheel; seen from behind, most of it is hidden by whoever steers. */
function wheel(a) {
  const { p, M, S } = pen(52, 52), P = (r, b) => [26 + Math.cos(b) * r, 24 + Math.sin(b) * r * 0.9];
  S(M().rect(23, 26, 6, 22), WOOD, { R: 3 });
  for (let i = 0; i < 8; i++) { const b = a + (i * Math.PI) / 4; S(M().capsule(...P(4, b), 1.2, ...P(20, b), 1.7), WOOD, { R: 2, bias: 0.1 }); }
  S(M().ellipse(26, 24, 16.4, 14.8).sub(M().ellipse(26, 24, 12.6, 11.2)), WOOD, { R: 3, bias: 0.14 });
  S(M().ellipse(26, 24, 4), BRASS, { R: 3 });
  return p.canvas();
}

// --- Backs of heads -------------------------------------------------------------------------
const units = (at) => (pts) => pts.map((t) => at(...t));
function santaNape(q, X, Y, o) {
  const { M, S, shape, path, p, k } = q, at = frame(X, Y, k, o.tilt ?? 0), P = units(at), sw = o.hat ?? 0;
  S(shape(P([[-17, 1], [-22, 7], [-18, 13], [-12, 18], [-4, 15], [2, 19], [9, 16], [16, 16], [19, 9], [22, 4], [17, -2]])), BEARD, { R: 7, bias: 0.04 });
  for (const c of [[[-10, 9], [-8, 13]], [[1, 10], [2, 15]], [[10, 9], [11, 13]]]) p.path(path(P(c)), BEARD[2]);
  S(shape(P([[-20, 2], [-21, -11], [-13, -24], [0, -30], [13, -25], [21, -12], [20, 2]])), CRIMSON, { R: 16, bias: -0.02 });
  // The tail tips over to one side; it flies up when the boat drops
  S(M().stroke(path(P([[3, -26], [14, -27 - sw * 8], [23, -19 - sw * 17], [26, -8 - sw * 25]])), (t) => (7.4 - t * 3.6) * k), CRIMSON, { R: 7, bias: -0.06 });
  S(M().ellipse(...at(27, -4 - sw * 26), 5.4 * k), FUR, { R: 6 });
  p.path(path(P([[7, -21], [11, -14], [12, -7]])), CRIMSON[2]);
  S(M().stroke(path(P([[-20, -1], [-11, 1.6], [0, 2.4], [11, 1.6], [20, -1]])), 5 * k), FUR, { R: 7 });
}
function princessNape(q, X, Y, o) {
  const { M, S, shape, path, p, k } = q, at = frame(X, Y, k, o.tilt ?? 0), P = units(at), sw = o.hat ?? 0, strand = (x, y) => Math.sin((x - X) * 0.9 + (y - Y) * 0.1) * 0.06;
  S(shape(P([[-20, 6], [-23, -8], [-15, -22], [0, -27], [15, -22], [23, -8], [20, 6], [14, 14], [0, 16], [-14, 14]])), HAIR, { R: 17, tex: strand });
  p.path(path(P([[0, -20], [-1, -8], [0, 4]])), HAIR[2]);
  for (const s of [-1, 1]) p.path(path(P([[s * 13, -15], [s * 12, -3], [s * 5, 7]])), HAIR[2]);
  // The plait hangs down the middle
  const plait = path(P([[0, 7], [2 + sw * 4, 14 - sw * 4], [1 + sw * 10, 22 - sw * 13], [4 + sw * 14, 29 - sw * 24]])), n = plait.length - 1;
  for (let i = 0; i <= n; i += 4) S(M().ellipse(plait[i][0] + (i % 8 ? 1 : -1) * k, plait[i][1], (5.4 - i * 0.07) * k, (4.6 - i * 0.05) * k), HAIR, { R: 5, bias: i % 8 ? 0.02 : -0.06 });
  const [bx, by] = plait[n];
  for (const s of [-1, 1]) S(M().ellipse(bx + s * 3.4 * k, by, 3.2 * k, 2.5 * k, s * 0.4), ROSE, { R: 3 });
  S(shape(P([[-12, -18, 1], [-15, -29, 1], [-7, -24.6, 1], [0, -35, 1], [7, -24.6, 1], [15, -29, 1], [12, -18, 1], [0, -15.6]])), GOLD, { R: 5, bias: 0.02 });
  for (const [x, y] of [[-15, -29.6], [0, -35.6], [15, -29.6]]) S(M().ellipse(...at(x, y), 1.9 * k), GOLD, { R: 2, bias: 0.12 });
  S(M().ellipse(...at(0, -23.4), 2.4 * k, 2.7 * k), ROSE, { R: 3 });
}

function knightNape(q, X, Y, o) {
  const { M, S, shape, path, p, k } = q, at = frame(X, Y, k, o.tilt ?? 0), P = units(at), sw = o.hat ?? 0;
  S(shape(P([[-19, -4], [-22, 6], [-24, 13, 1], [-15, 11], [-13, 18, 1], [-5, 13.6], [0, 19.4, 1], [6, 13.6], [14, 18, 1], [16, 11], [24, 12, 1], [22, 4], [19, -4]])), BLOND, { R: 7, bias: 0.02 });
  for (const c of [[[-9, 4], [-10, 11]], [[1, 5], [0, 13]], [[9, 4], [11, 11]]]) p.path(path(P(c)), BLOND[2]);
  // The red feather stands up on the far side
  S(shape(P([[13, -14], [19, -26 - sw * 2], [26, -35 - sw * 3], [33, -37 - sw * 4, 1], [31, -26 - sw * 3], [24, -16]])), CRIMSON, { R: 5, bias: 0.06 });
  S(shape(P([[-21, -3], [-21, -14], [-12, -27], [0, -31], [12, -27], [21, -14], [21, -3]])), TUNIC, { R: 15 });
  S(M().stroke(path(P([[-2, -28], [-10, -28 - sw * 8], [-17, -18 - sw * 17], [-18, -5 - sw * 25]])), (t) => (7.4 - t * 5.4) * k), TUNIC, { R: 6, bias: -0.06 });
  S(M().stroke(path(P([[-22, -4], [-11, -1], [0, 0], [11, -1], [22, -4]])), 3.7 * k), TUNIC, { R: 6, bias: 0.16 });
}
function elfNape(q, X, Y, o) {
  const { M, S, shape, path, p, k } = q, at = frame(X, Y, k, o.tilt ?? 0), P = units(at), sw = o.hat ?? 0;
  for (const s of [-1, 1]) { S(shape(P([[s * 16, 6], [s * 18, -2], [s * 27, -8 - sw * 2], [s * 36, -12 - sw * 4, 1], [s * 30, -3 - sw * 2], [s * 20, 7]])), HONEY, { R: 5, bias: 0.04 }); p.fill(M().ellipse(...at(s * 24, 2), 1.5 * k), GOLD[4]); }
  S(shape(P([[-19, -4], [-22, 6], [-16, 13], [0, 17], [16, 13], [22, 6], [19, -4]])), RAVEN, { R: 9, bias: 0.03 });
  const plait = path(P([[0, 9], [-2 - sw * 4, 16 - sw * 4], [-1 - sw * 10, 24 - sw * 13], [-4 - sw * 14, 31 - sw * 24]])), n = plait.length - 1;
  for (let i = 0; i <= n; i += 4) S(M().ellipse(plait[i][0] + (i % 8 ? 1 : -1) * k, plait[i][1], (5.2 - i * 0.07) * k, (4.5 - i * 0.05) * k), i % 24 === 8 ? SILVER : RAVEN, { R: 5, bias: i % 8 ? 0.08 : 0 });
  S(M().stroke(path([plait[n], [plait[n][0] + 1, plait[n][1] + 6 * k]]), (t) => (2 + t * 1.6) * k), CRIMSON, { R: 3 }); S(M().ellipse(...plait[n], 3.8 * k, 2.2 * k), CRIMSON, { R: 2, bias: 0.1 });
  S(shape(P([[-21, -2], [-21, -13], [-12, -26], [0, -30], [12, -26], [21, -13], [21, -2]])), GRAPE, { R: 15 });
  S(M().stroke(path(P([[3, -26], [14, -28 - sw * 8], [22, -20 - sw * 17], [24, -9 - sw * 25]])), (t) => (7.2 - t * 4.6) * k), GRAPE, { R: 7, bias: -0.06 }); S(M().ellipse(...at(24.4, -5 - sw * 26), 3.6 * k), GOLD, { R: 4 });
  S(shape(P([[-13, -20, 1], [-5, -22, 1], [-4, -14, 1], [-12, -12, 1]]), 2), MOSS, { R: 4, w: 0 });
  S(M().stroke(path(P([[-21, -2], [-11, 0.6], [0, 1.4], [11, 0.6], [21, -2]])), 3.6 * k), VETERAN.trim, { R: 6, bias: 0.06 });
}
const NAPES = { santa: santaNape, princess: princessNape, knight: knightNape, elf: elfNape };

// --- Bodies ------------------------------------------------------------------------------------
export const BACK = { w: 84, h: 84, cx: 42, foot: 78 };
/** o: hands [[x, y], [x, y]] from the feet, tilt, hat, air (feet off the deck), breath. */
function seen(kind, o) {
  const q = pen(BACK.w, BACK.h), { p, M, S, shape, path } = q, X = BACK.cx, Y = BACK.foot - (o.air ? 5 : 0), lady = kind === 'princess', gallant = kind === 'knight', elf = kind === 'elf', look = lady ? GOWNED : gallant ? GALLANT : elf ? VETERAN : { coat: CRIMSON, trim: FUR, boot: BLACK, glove: LEATHER };
  const b = o.breath ?? 0, lx = (o.tilt ?? 0) * 16, S2 = (i) => [X + (i ? 7.6 : -7.6) + lx * 0.7, Y - 19 - b];
  for (const s of [-1, 1]) { S(M().capsule(X + s * 4.6, Y - 9, 4.4, X + s * (o.air ? 6 : 5), Y - 3 + (o.air ? 3 : 0), 4), look.boot, { R: 4 }); S(M().stroke([[X + s * 5 - 4, Y - 6 + (o.air ? 3 : 0)], [X + s * 5 + 4, Y - 6 + (o.air ? 3 : 0)]], 1.7), look.trim, { R: 3 }); }
  const arm = (i) => {
    const [sx, sy] = S2(i), hx = X + o.hands[i][0] + lx * 0.4, hy = Y + o.hands[i][1], c = i ? 1 : -1, mx = (sx + hx) / 2 + c * 2.6, my = (sy + hy) / 2 + 2;
    S(M().stroke(path([[sx, sy], [mx, my], [hx, hy]]), 4), look.sleeve ?? look.coat, { R: 5, bias: i ? -0.06 : 0.03 });
    S(M().ellipse(hx + (hx - mx) * 0.25, hy + (hy - my) * 0.25, 3.6), look.glove, { R: 4, bias: 0.06 });
    const d = Math.hypot(hx - mx, hy - my) || 1, nx = -(hy - my) / d, ny = (hx - mx) / d;
    S(M().stroke([[hx - nx * 2.6, hy - ny * 2.6], [hx + nx * 2.6, hy + ny * 2.6]], 1.9), look.trim, { R: 3 }); if (elf) p.path([[mx - nx * 3, my - ny * 3], [mx + nx * 3, my + ny * 3]], RUNE);
  };
  const high = o.hands.map(([, y]) => y < -30);
  for (const i of [0, 1]) if (!high[i]) arm(i);
  if (lady) {
    S(shape([[X - 6 + lx * 0.6, Y - 20, 1], [X + 6 + lx * 0.6, Y - 20, 1], [X + 9, Y - 12], [X + 13, Y - 3, 1], [X, Y - 0.6], [X - 13, Y - 3, 1], [X - 9, Y - 12]]), GOWN, { R: 9, tex: (x) => Math.sin(x * 0.75) * 0.07 });
    S(M().stroke(path([[X - 13, Y - 3], [X, Y - 0.8], [X + 13, Y - 3]]), 2.3), FUR, { R: 3 });
    for (const s of [-1, 1]) S(M().ellipse(X + s * 4 + lx * 0.4, Y - 13, 3.6, 2.6, s * 0.4), ROSE, { R: 3 });
  } else if (gallant) {
    S(shape([[X - 6 + lx * 0.6, Y - 20, 1], [X + 6 + lx * 0.6, Y - 20, 1], [X + 9, Y - 12], [X + 12, Y - 4, 1], [X, Y - 2], [X - 12, Y - 4, 1], [X - 9, Y - 12]]), TUNIC, { R: 9 });
    S(M().stroke(path([[X - 12, Y - 4.4], [X, Y - 2.2], [X + 12, Y - 4.4]]), 1.7), GOLD, { R: 2 });
    shield({ ...q, k: 1 }, X + lx * 0.3, Y - 13 - b, 10, 10); // carried on the back while there is work to do
  } else if (elf) {
    S(shape([[X - 6 + lx * 0.6, Y - 20, 1], [X + 6 + lx * 0.6, Y - 20, 1], [X + 9, Y - 11], [X + 11, Y - 4, 1], [X + 5, Y - 6, 1], [X + 1, Y - 1, 1], [X - 5, Y - 6, 1], [X - 11, Y - 3, 1], [X - 9, Y - 11]]), MOSS, { R: 9 });
    S(M().stroke(path([[X - 9.6, Y - 10], [X, Y - 8.6], [X + 9.6, Y - 10]]), 1.7), LEATHER, { R: 3 }); S(M().stroke([[X - 6, Y - 19], [X + 7, Y - 10]], 1.5), VETERAN.trim, { R: 2 });
  } else {
    S(M().capsule(X, Y - 9, 10, X + lx * 0.6, Y - 20 - b, 8), CRIMSON, { R: 10, bias: -0.02 });
    p.shade(M().stroke(path([[X - 12, Y - 11], [X, Y - 9.6], [X + 12, Y - 11]]), 1.7).and(M().capsule(X, Y - 9, 10, X, Y - 20, 8)), LEATHER, { R: 3 });
    S(M().stroke(path([[X - 10, Y - 3.4], [X, Y - 1.6], [X + 10, Y - 3.4]]), 2.5), FUR, { R: 4 });
  }
  for (const i of [0, 1]) if (high[i]) arm(i);
  NAPES[kind]({ ...q, k: HEAD, line: 1 }, X + lx, Y - 31 - b, o);
  return p;
}
const crew = (kind) => {
  const at = (o) => seen(kind, o);
  return {
    helm: cycle(4, (a) => at({ hands: [[-14, -17], [14, -17]], breath: Math.sin(a) * 0.8, hat: 0.06 + Math.sin(a) * 0.06 })),
    left: [at({ hands: [[-16, -13], [12, -23]], tilt: -0.16, hat: 0.25 })],
    right: [at({ hands: [[-12, -23], [16, -13]], tilt: 0.16, hat: 0.2 })],
    air: cycle(2, (a) => at({ hands: [[-14, -19], [14, -19]], air: true, hat: 0.7 + Math.cos(a) * 0.1 })),
    ouch: [at({ hands: [[-25, -34], [27, -28]], air: true, tilt: 0.2, hat: 0.9 })],
    cheer: cycle(2, (a) => at({ hands: [[-25, -38 + Math.cos(a) * 3], [25, -38 - Math.cos(a) * 3]], breath: Math.cos(a), hat: 0.2 + 0.15 * Math.cos(a) })),
    gun: cycle(4, (a) => at({ hands: [[-9, -21], [17, -21]], breath: Math.sin(a) * 0.8, hat: 0.05 + Math.sin(a) * 0.05 })),
    kick: [at({ hands: [[-10, -19], [18, -19]], breath: -2, tilt: 0.05, hat: 0.55 })],
  };
};

/** The snow launcher: a fat striped tube on a turning foot. Eleven directions, plus the kick of a shot. */
export const AIMS = 11;
function launcher(i, kick) {
  const q = pen(110, 84), { p, M, S } = q, a = ((i / (AIMS - 1)) * 2 - 1) * 0.95, dx = Math.sin(a), dy = -0.78 * Math.cos(a) - 0.12, X = 55, Y = 66, L = kick ? 27 : 33, at = (u, v = 0) => [X + dx * u * L - dy * v, Y + dy * u * L + dx * v];
  S(M().poly([[X - 9, Y + 12], [X + 9, Y + 12], [X + 5, Y - 2], [X - 5, Y - 2]]), STEEL, { R: 4, bias: -0.1 });
  const tube = M().stroke([at(-0.2), at(0.86)], (t) => 9 + t * 2.4 + (kick ? 1.4 : 0));
  S(tube, FUR, { R: 9, bias: -0.05 });
  const len = Math.hypot(dx, dy);
  p.fill(tube, (x, y) => { const u = ((x - X) * dx + (y - Y) * dy) / (len * len * L), v = ((x - X) * -dy + (y - Y) * dx) / len; return Math.floor(u * 4.4 + v * 0.05 + 9) % 2 ? CRIMSON[Math.max(1, Math.min(7, Math.round(4.6 - v * 0.28)))] : -1; });
  const [mx, my] = at(1.0), ry = 6.4 + Math.abs(Math.cos(a)) * -1.6;
  S(M().ellipse(mx, my, 13, ry + 4, a * 0.8), GOLD, { R: 5 });
  p.fill(M().ellipse(mx, my - 0.6, 9.4, ry + 0.6, a * 0.8), 0x241430);
  if (!kick) S(M().ellipse(mx, my - 1.4, 7, ry), FUR, { R: 6 });
  S(M().ellipse(...at(-0.24), 8.4, 7.4), STEEL, { R: 6 });
  S(M().ellipse(...at(-0.24), 3.2), GOLD, { R: 3 });
  return { canvas: p.canvas(), x: Math.round(mx - X), y: Math.round(my - Y) };
}
export const MOUNT = { x: 55, y: 68 };
/** The jetpack works as an outboard motor. */
function outboard(kind) {
  const q = pen(48, 66), look = { princess: GOWNED, knight: GALLANT, elf: VETERAN }[kind] ?? { body: MINT, tip: CRIMSON };
  q.S(q.M().poly([[12, 20], [36, 20], [33, 34], [15, 34]]), STEEL, { R: 4, bias: -0.14 });
  rocket(q, [24, 58], [24, 5], 13, look);
  q.S(q.M().stroke([[10, 31], [24, 33.6], [38, 31]], 2.4), LEATHER, { R: 3 });
  q.S(q.M().rect(20, 30, 8, 7), BRASS, { R: 3 });
  return q.p;
}
/** A snowball the size of a cottage. `r` rolls it. */
function boulder(r) {
  const q = pen(88, 88, { k: 4, line: 2.4 }), { p, M, S } = q, snow = tone(0xd4e8ff);
  S(M().ellipse(44, 44, 38), snow, { R: 34, bias: 0.12 });
  for (const [a, d, w] of [[0.3, 22, 7], [1.7, 26, 5], [2.9, 16, 6], [4.1, 25, 7.4], [5.2, 14, 4.4], [5.9, 29, 4]]) { const x = 44 + Math.cos(a + r) * d, y = 44 + Math.sin(a + r) * d; p.fill(M().ellipse(x, y, w, w * 0.85), 0xb4d0f4).fill(M().ellipse(x + 0.8, y + 1.2, w * 0.82, w * 0.66), 0xcfe4ff); }
  for (const [a, d] of [[1, 12], [3.6, 24], [5.6, 21]]) p.fill(M().ellipse(44 + Math.cos(a + r) * d, 44 + Math.sin(a + r) * d, 2.4), 0xffffff);
  return p.canvas();
}
export function crewSteps(a) {
  a.bigsnow = [0, 1, 2, 3].map((i) => boulder((i * Math.PI) / 2));
  a.hull = Array.from({ length: LEANS }, (_, i) => hull((i / (LEANS - 1)) * 2 - 1));
  a.wheel = Array.from({ length: 5 }, (_, i) => wheel((i * Math.PI) / 20));
  a.crew = {};
  a.outboard = {};
  for (const [kind, dye] of Object.entries(DYES)) { // as usual, and in their other clothes
    const poses = Object.entries(crew(kind)), motor = outboard(kind), dress = (fn) => Object.fromEntries(poses.map(([name, list]) => [name, list.map(fn)]));
    a.crew[`${kind}2`] = dress((p) => dye(p.clone()).canvas());
    a.outboard[`${kind}2`] = dye(motor.clone()).canvas();
    a.crew[kind] = dress((p) => p.canvas());
    a.outboard[kind] = motor.canvas();
  }
  a.launcher = [false, true].map((k) => Array.from({ length: AIMS }, (_, i) => launcher(i, k)));
}
