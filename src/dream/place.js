// What stands where. The valley is planted once, in the background; the same list
// tells the game what one bumps into.
import { PLACE, HALF, SIZE, roadAt } from './land.js';
import { desert, hollow } from './hollow.js';
import { PEAK, REST, CAMP as FOOT, spot, downhill, lane, swept } from './peak.js';
import { dice, clamp, lerp, step, noise2, fbm, qeuler, qmul, qaxis, TAU } from './math.js';

const [RX, RZ] = PLACE.ruin, [WX, WZ] = PLACE.wake, [CX, CZ] = PLACE.camp, [GX, GZ] = PLACE.grove;
const ringed = (x, z, r, a) => [x + Math.sin(a) * r, z + Math.cos(a) * r], deg = 180 / Math.PI;
/** [what, x, z, turned by, size, leaning x, leaning z, sunk, more] */
export const SET = [];
const put = (k, x, z, yaw = 0, s = 1, tx = 0, tz = 0, sink = 0, o = {}) => SET.push({ k, x, z, yaw, s, tx, tz, sink, ...o });
// Where one wakes up: a ring of old stones around a violet fire
put('fire', WX, WZ, 0, 1, 0, 0, 0.04); for (let i = 0; i < 7; i++) { const a = ((i + 0.5) / 7) * TAU + 0.25, [x, z] = ringed(WX, WZ, 6.2, a); put('menhir', x, z, a * deg + 180, 1.15 + 0.25 * ((i * 7) % 3), (i % 3) * 3 - 3, ((i * 5) % 4) * 3 - 5, 0.1, { glow: 1 }); }
put('pillar', -6, 158, 20, 0.9, 2, -3, 0.3); put('stump', 20.5, 161, 70, 0.95, 0, 4, 0.2); put('drumstone', 17.5, 164.5, 30, 1, 0, 0, 0.1); put('stump', -4.5, 146, 10, 0.8, -4, 2, 0.3); put('sign', 24.5, 153.2, -60, 1.25);
// The high place of the duel
for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.13, k = ['pillar', 'pillar', 'stump', 'pillar', 'arch', 'pillar', 'stump', 'pillar', 'pillar', 'arch', 'stump', 'pillar'][i], [x, z] = ringed(RX, RZ, 21.6, a); if (i === 11 || i === 0) continue; put(k, x, z, a * deg, 1.12, k === 'pillar' ? ((i * 37) % 5) - 2 : 0, k === 'pillar' ? ((i * 53) % 5) - 2 : 0, 0.15); }
put('arch', 53.2, -99.3, -18, 1.3, 0, 0, 0.1); put('drumstone', 47, -108, 50, 1.1, 0, 0, 0.1); put('drumstone', 74, -106, 120, 1.15, 0, 0, 0.12); put('drumstone', 72.5, -134, 10, 1.1, 0, 0, 0.1); put('rampart', 41, -134, 60, 1.1, 0, 0, 0.2); put('rampart', 80.5, -129, -72, 1.1, 0, 0, 0.2); put('rampart', 62, -143.5, 4, 1.15, 0, 0, 0.2);
for (let i = 0; i < 4; i++) put('step', 52.6 - i * 0.55, -96.6 + i * 1.5, -18, 1.15, 0, 0, 0.05, { set: -0.3 * i });
// The camp of the little thieves
put('fire', CX, CZ, 40, 1, 0, 0, 0.04); for (const [a, s] of [[0.5, 1.05], [2.3, 0.95], [4.3, 1.1]]) { const [x, z] = ringed(CX, CZ, 6.4, a); put('tent', x, z, a * deg + 180, s, 0, 0, 0.1); } for (const a of [1.4, 3.3, 5.5]) { const [x, z] = ringed(CX, CZ, 2.3, a); put('log', x, z, a * deg + 90, 1.05, 0, 0, 0.05); }
put('crate', CX + 7.4, CZ + 0.6, 20); put('crate', CX + 8.1, CZ + 1.7, 48, 0.9); put('crate', CX + 7.6, CZ + 1, 65, 0.8, 0, 0, -0.78); put('cane', CX + 4.3, CZ + 7.4, 200, 0.95, 0, 0, 0.2); put('cane', CX + 8.9, CZ + 5.4, 20 + 180, 0.95, 0, 0, 0.2, { mirror: 1 });
// The nursery: toys that somebody very big has forgotten in the grass
put('block', 37, 8, 24, 1.9, 14, -9, 0.25); put('block', 41.5, 12.5, 60, 1.05, 0, 0, 0.1); put('bell', -14, 47, 30, 1.5, 9, -14, 0.25); put('cane', GX - 15, GZ + 2, 80, 1.5, 4, 6, 0.4); put('cane', GX - 11, GZ + 7, 250, 1.35, -5, 2, 0.4); put('block', GX + 4, GZ + 3, 15, 1.7, -7, 10, 0.3); put('block', GX + 7.7, GZ + 0.6, 50, 1, 0, 0, 0.1); put('bell', GX - 2, GZ - 9, 10, 1.25, -12, 8, 0.2); put('cane', -44, -36, 130, 1.7, 8, -10, 0.5); put('bell', -88, -3, 0, 1.2, 0, 0, 0.05); put('block', -6, -128, 35, 2.2, 18, 12, 0.3); put('cane', 96, -62, 300, 1.8, -12, 4, 0.6); put('cane', 14, 62, 10, 1.25, 3, 8, 0.4);
// Old walls along the way
put('rampart', 27, 24, 100, 0.85, 0, 3, 0.35); put('pillar', 3.5, 15, 0, 0.85, 5, -4, 0.4); put('stump', 6.5, 17.5, 40, 0.9, 0, 0, 0.3); put('log', -13.5, 13.5, 70, 1.3, 0, 0, 0.1); put('crate', -12, 21, 20, 1); put('crate', -12.9, 22, 60, 0.85); put('pillar', 20.5, -50, 15, 0.95, -4, 2, 0.35); put('drumstone', 24, -46, 80, 1, 0, 0, 0.15); put('stump', 35, -74, 15, 0.95, 3, 0, 0.3); put('arch', -4.4, 12.1, 119, 1.05, 0, 0, 0.2); put('sign', 21.6, 36.5, 30, 1.25); put('sign', 11.5, 2.5, 170, 1.25); put('sign', 13, -28, 200, 1.25);
// The dry corner: somebody has hung Christmas lights on everything that has thorns
for (const [x, z, yaw, s] of [[-78, 84, 30, 1.25], [-104, 84, 100, 1.1], [-130, 82, 200, 1.0], [-74, 112, 70, 1.15], [-112, 117, 10, 1.3], [-131, 104, 140, 1.05], [-82, 133, 260, 1.2], [-60, 104, 330, 0.95], [-96, 101, 60, 0.9], [-106, 139, 20, 0.85]]) put('cactus', x, z, yaw, s, (x * 7) % 4, (z * 5) % 4, 0.1);
for (const [x, z, s] of [[-77, 86.4, 0.9], [-101, 92, 1.1], [-90, 88, 0.8], [-114, 90, 1.2], [-127, 92, 0.9], [-70, 97, 1], [-80, 117, 1.2], [-111.5, 119.4, 1], [-95, 115, 0.8], [-127, 113, 1.3], [-88, 126, 1], [-73, 138, 0.9], [-108, 104, 0.9], [-63, 115, 1.1], [-100, 152, 1]]) put('prickle', x, z, (x * 53) % 360, s, 0, 0, 0.06);
put('sign', -83, 77, 150, 1.25); put('arch', -99, 108, 64, 1.15, 0, 0, 0.5); put('rampart', -116, 126.5, 30, 0.8, 4, 6, 0.6); put('bell', -67, 91, 0, 0.9, 16, -22, 0.5);
for (const [k, x, z, s] of [['rock0', -113.5, 124, 1.3], ['rock2', -104.6, 131.6, 1.5], ['rock1', -121.6, 139.9, 0.7], ['rock1', -127.6, 143.6, 0.9]]) put(k, x, z, (x * 31) % 360, s, 0, 0, 0.1);
// Under the mountain. Blue light shows the way; somebody has lived here for a long time
export const GLOWS = [];
const shine = (k, x, z, yaw, s, tx = 0, tz = 0) => { put(k, x, z, yaw, s, tx, tz, 0.06); GLOWS.push([x, z, k, s]); };
shine('crystal', -136.4, 130.6, 20, 0.55, 0, 10); shine('crystal', -144.9, 135.0, 80, 0.7, 6, 0); shine('shroom', -141.6, 138.1, 200, 1); shine('crystal', -158.6, 145.6, 50, 1.25, 4, 8); shine('crystal', -156.6, 156.4, 130, 1.0); shine('shroom', -143.9, 153.6, 20, 1.3); shine('shroom', -152.9, 158.4, 290, 0.9); shine('lantern', -143.6, 146.8, 250, 1.05, 3, 2); shine('lantern', -154.9, 149.0, 10, 1.1, -2, 3);
shine('crystal', -150.3, 165.1, 30, 0.6); shine('shroom', -142.6, 172.2, 90, 1); shine('crystal', -134.6, 179.6, 100, 1.3, 0, 6); shine('crystal', -130.4, 161.6, 200, 0.8); shine('crystal', -116.9, 166.2, 250, 1.15, 5, 0); shine('shroom', -119.2, 181.5, 140, 1.4); shine('shroom', -136.9, 166.0, 60, 1.1); shine('crystal', -107.6, 186.9, 310, 0.6);
put('fire', -151.6, 150.4, 0, 1, 0, 0, 0.04, { blue: 1 }); put('log', -153.5, 152.0, 130, 1, 0, 0, 0.05); put('log', -149.6, 152.1, 40, 0.9, 0, 0, 0.05); put('tally', -158.4, 151.6, 78, 1.05, -5, 0, 0.1); put('crate', -144.6, 148.4, 30); put('crate', -144.2, 149.6, 75, 0.8); put('crate', -144.5, 148.9, 50, 0.72, 0, 0, -1.12);
// The gingerbread peak: candy canes for a gate, lanterns all the way up, and three places to get warm
const onRoad = (k, q, f, yaw = 0, s = 1, more = {}, sink = 0.05) => { const [x, z] = spot(q, f); put(k, x, z, downhill(lane(x, z).a) * deg + yaw, s, 0, 0, sink, more); return [x, z]; };
onRoad('cane', 0.012, -0.03, 90, 1.25, {}, 0.3); onRoad('cane', 0.012, 0.52, 90, 1.25, { mirror: 1 }, 0.3); put('sign', 82.5, 32.5, 200, 1.25); put('sign', 62, 28.5, 200, 1.25);
for (const q of [0.14, 0.3, 0.47, 0.64, 0.82, 1, 1.18, 1.36, 1.86, 2.06, 2.27, 2.5, 2.74, 3]) onRoad('lantern', q, 0.5, 90, 1.15); for (const [q, f, k, s] of [[0.22, 0.52, 'rock0', 0.8], [0.72, 0.52, 'rock1', 0.9], [1.27, 0.53, 'rock2', 0.6], [2.16, 0.53, 'rock0', 0.7], [2.62, 0.53, 'rock1', 0.6]]) onRoad(k, q, f, q * 700, s, {}, 0.1);
put('fire', ...FOOT, 0, 1, 0, 0, 0.04, { peak: 0, burning: 1 }); { const [x, z] = FOOT; put('log', x - 2.2, z + 0.5, 100, 1, 0, 0, 0.05); put('log', x + 0.4, z - 2.3, 10, 1, 0, 0, 0.05); put('tent', x - 3.4, z - 4.6, 35, 1, 0, 0, 0.1); put('crate', x + 3.2, z - 3.4, 20); put('bell', x + 5.4, z + 1.2, 0, 1.1, 0, 0, 0.05, { lift: 1 }); }
onRoad('fire', REST, 0.6, 0, 1, { peak: 1 }, 0.04); onRoad('log', REST - 0.013, 0.6, 80, 1); onRoad('log', REST + 0.013, 0.6, 100, 1); onRoad('crate', REST + 0.03, 0.66, 30); onRoad('crate', REST + 0.036, 0.63, 65, 0.85);
put('fire', PEAK.x, PEAK.z, 0, 1, 0, 0, 0.04, { peak: 2 }); put('log', PEAK.x - 2.3, PEAK.z + 0.3, 95, 1, 0, 0, 0.05); put('log', PEAK.x - 0.3, PEAK.z + 2.3, 5, 1, 0, 0, 0.05); put('cane', PEAK.x - 1.5, PEAK.z + 7, 200, 1.2, 0, 0, 0.3); put('cane', PEAK.x - 4.5, PEAK.z + 5.6, 20, 1.2, 0, 0, 0.3, { mirror: 1 }); put('lantern', PEAK.x + 6.4, PEAK.z + 5, 30, 1.15, 0, 0, 0.05);
// Sweets on the walls, as on every good gingerbread house. They lean out from the wall they stick to
{ const r = dice(77), K = ['gumR', 'gumG', 'gumY', 'gumB'], yaw = (q) => 180 - (lane(...spot(q, 0.5)).a * deg); for (let i = 0; i < 96; i++) { const q = 0.06 + (i / 96) * 2.7 + 0.01 * r(), f = lerp(0.7, 0.86, r()), [x, z] = spot(q, f - (i % 3 === 0 && q < 1 ? 1 : 0)); put(K[i % 4], x, z, yaw(q), lerp(0.55, 1, r()), 76, 0, 0); } }
/** How wide each of them is for somebody walking: round things, and long ones made of round things. */
const GIRTH = { cactus: 0.44, prickle: 0.5, crystal: 0.5, lantern: 0.14, rock0: 0.9, rock1: 0.9, rock2: 1.1, pillar: 0.62, stump: 0.62, drumstone: 0.6, menhir: 0.42, bell: 1.05, tent: 1.35, crate: 0.46, fire: 0.75, sign: 0.16, log: 0.34, block: 1.25 };
const LONG = { tally: [[-0.8, 0.4], [0, 0.42], [0.8, 0.4]], arch: [[-2.15, 0.55], [2.15, 0.55]], rampart: [[-2, 0.42], [-1.2, 0.42], [-0.4, 0.42], [0.4, 0.42], [1.2, 0.42], [2, 0.42]], cane: [[0, 0.36]], log: [[-0.45, 0.3], [0.1, 0.3], [0.5, 0.3]] };

/** Trees, bushes, stones and flowers. Returns lists of copies: [x, y, z, size, turn x4, hue, chance, sways, glows]. */
export function plant({ height, land, info }) {
  const r = dice(2026), out = {}, solid = [], Q = 1024, M = 512, rr = (a, b) => a + (b - a) * r(), look = (x, z) => { const i = clamp(Math.floor((x + HALF) * 2), 0, Q - 1), j = clamp(Math.floor((z + HALF) * 2), 0, Q - 1); return land[(j * Q + i) * 4 + 3] / 255; }, steep = (x, z) => { const i = clamp(Math.floor(x + HALF), 0, M - 1), j = clamp(Math.floor(z + HALF), 0, M - 1); return info[(j * M + i) * 4 + 3] / 255; };
  const add = (k, x, y, z, s, q, hue, sway = 0, glow = 0) => { (out[k] ??= []).push(x, y, z, s, ...q, hue, r(), sway, glow); }, yaw = () => qeuler(0, r() * 360, 0), near = (x, z, [a, b], d) => Math.hypot(x - a, z - b) < d;
  for (const o of SET) {
    const y = height(o.x, o.z) - o.sink * o.s + (o.set ?? 0), q = qmul(qeuler(0, o.yaw, 0), qeuler(o.tx, 0, o.tz)), lift = o.k === 'block' ? o.s * 0.72 : 0; o.y = y; add(o.k, o.x, y + lift, o.z, o.s, q, (r() - 0.5) * 0.14, 0, o.glow ?? 0);
    const c = Math.cos(o.yaw / deg), s = Math.sin(o.yaw / deg); for (const [a, w] of LONG[o.k] ?? (GIRTH[o.k] ? [[0, GIRTH[o.k]]] : [])) solid.push(o.x + c * a * o.s, o.z - s * a * o.s, w * o.s, y + (o.k === 'block' ? 1.75 : o.k === 'fire' ? 0.5 : o.k === 'log' ? 0.44 : o.k === 'crate' ? 0.84 : o.k === 'rampart' ? 1.9 : 4.2) * o.s);
  }
  const bare = (x, z) => desert(x, z) > 0.22 || (hollow(x, z)?.d ?? 9) < 5 || swept(x, z);
  const clear = (x, z, d) => roadAt(x, z) < d || near(x, z, PLACE.ruin, 27 + d * 0.3) || near(x, z, PLACE.camp, 11 + d * 0.4) || near(x, z, PLACE.wake, 9 + d * 0.2) || SET.some((o) => Math.hypot(x - o.x, z - o.z) < d * 0.7 + 1.3 * o.s);
  // Some trees are there on purpose: they frame what one should look at
  const chosen = [['oak', -29, 73, 1.75], ['maple', 33, -96, 1.35], ['oak', -11, 168, 1.15], ['birch', 22, 172, 1.0], ['oak', 19, 185, 1.25], ['fir', -7, 186, 1.2], ['fir', -13, 178, 1.05], ['maple', 28, 181, 1.05], ['birch', -2, 192, 1.1], ['oak', 42, -20, 1.55], ['maple', -88, -11, 1.1], ['birch', -92, 4, 0.9], ['oak', -18, -14, 1.3], ['oak', 30, 52, 1.2], ['birch', 96, 30, 1.2], ['birch', 104, 12, 1.25]];
  const trees = [], tree = (k, x, z, s) => { const y = height(x, z); trees.push([x, z]); add(k, x, y - 0.1, z, s, qmul(yaw(), qeuler(rr(-3, 3), 0, rr(-3, 3))), rr(-0.16, 0.16), 1); solid.push(x, z, (k === 'birch' ? 0.2 : k === 'fir' ? 0.28 : 0.36) * s, y + 5 * s); };
  for (const [k, x, z, s] of chosen) tree(k, x, z, s);
  for (let j = -50; j < 50; j++) for (let i = -50; i < 50; i++) {
    const x = (i + 0.5 + rr(-0.42, 0.42)) * 5, z = (j + 0.5 + rr(-0.42, 0.42)) * 5, R = Math.hypot(x, z); if (Math.abs(x) > HALF - 6 || Math.abs(z) > HALF - 6) continue;
    const h = height(x, z), s = steep(x, z); if (h < 1.1 || s > 0.35 || h > 74) continue; const n = fbm(x / 44, z / 44, 3, 201), w = step(96, 34, Math.hypot(x - PLACE.wood[0], z - PLACE.wood[1])), g = step(52, 26, Math.hypot(x - GX, z - GZ)), p = step(84, 40, Math.hypot(x - PLACE.pine[0], z - PLACE.pine[1])), edge = step(168, 214, R), high = near(x, z, [6, 178], 44) || (Math.abs(x - 7) < 14 && z > 112 && z < 150);
    let d = w * 0.85 * step(0.3, 0.52, n + w * 0.14) + g * 0.62 + p * 0.55 * step(0.34, 0.56, n + 0.08) + edge * 0.62 * step(0.32, 0.55, n + 0.08) + 0.03 * step(0.5, 0.62, n); if (high) d = 0; if (r() > d || clear(x, z, 4.6) || bare(x, z)) continue; if (z < 130 && z > 60 && Math.abs(x - 7) < 20) continue; // the view from the cliff stays open
    const a = r(), k = g > 0.3 ? (a < 0.9 ? 'birch' : 'maple') : p > w && p > 0.2 ? (a < 0.86 ? 'fir' : 'birch') : edge > 0.4 ? (a < 0.8 - 0.3 * step(40, 20, h) ? 'fir' : a < 0.94 ? 'oak' : 'maple') : w > 0.3 ? (a < 0.56 ? 'oak' : a < 0.94 ? 'fir' : 'maple') : a < 0.7 ? 'oak' : a < 0.85 ? 'birch' : 'maple';
    tree(k, x, z, rr(0.85, 1.4) * (k === 'fir' ? 1.12 : 1));
  }
  for (let i = 0; i < 4200; i++) { const x = rr(-236, 236), z = rr(-236, 236), h = height(x, z); if (h < 0.9 || steep(x, z) > 0.3 || h > 66) continue; const t = trees[Math.floor(r() * trees.length)], by = r() < 0.55, X = by ? t[0] + rr(-3.4, 3.4) : x, Z = by ? t[1] + rr(-3.4, 3.4) : z; if (!by && r() > 0.16 || height(X, Z) < 0.9 || steep(X, Z) > 0.3 || bare(X, Z) || clear(X, Z, 2.4) || trees.some(([a, b]) => Math.abs(a - X) < 1 && Math.abs(b - Z) < 1) || (out.bush?.length ?? 0) > 12 * 620) continue; add('bush', X, height(X, Z) - 0.08, Z, rr(0.7, 1.35), yaw(), rr(-0.18, 0.18), 1); }
  for (let i = 0; i < 2600; i++) { const x = rr(-232, 232), z = rr(-232, 232), s = steep(x, z), h = height(x, z), foot = s < 0.3 && Math.max(steep(x + 5, z), steep(x - 5, z), steep(x, z + 5), steep(x, z - 5)) > 0.6; if (r() > (foot ? 0.55 : h < 0.7 && h > -0.8 ? 0.5 : 0.045) || clear(x, z, 3.2) || s > 0.75 || h < -1 || bare(x, z)) continue; const big = foot ? rr(0.5, 1.9) : rr(0.25, 1) * (r() < 0.12 ? 2 : 1), k = `rock${Math.floor(r() * 3)}`; add(k, x, h + big * 0.12, z, big, qmul(yaw(), qeuler(rr(-14, 14), 0, rr(-14, 14))), rr(-0.18, 0.18)); if (big > 0.42) solid.push(x, z, big * 0.86, h + big * 0.85); }
  // Flowers keep company with their own kind
  const F = []; for (let i = 0; i < 52000 && F.length < 9000 * 8; i++) { const x = rr(-200, 200), z = rr(-205, 205), m = noise2(x / 17, z / 17, 301), c = noise2(x / 41, z / 41, 303), lot = step(0.6, 0.74, m); if (r() > lot * 0.9 + 0.012 || look(x, z) < 0.34) continue; const kind = Math.hypot(x - GX, z - GZ) < 46 ? (r() < 0.75 ? 4 : 0) : z > 125 ? (r() < 0.5 ? 3 : 0) : c < 0.4 ? (r() < 0.8 ? 1 : 0) : c < 0.52 ? (r() < 0.85 ? 0 : 1) : c < 0.64 ? (r() < 0.9 ? 2 : 1) : r() < 0.8 ? 3 : 0; F.push(x, height(x, z) - 0.02, z, rr(0.95, 1.6), r() * TAU, kind, r(), 0); }
  // In the order of the squares they grow in, so that a whole square can be skipped at once
  const C = 16, cells = new Map(); for (let i = 0; i < F.length; i += 8) { const k = Math.floor((F[i] + HALF) / C) * 64 + Math.floor((F[i + 2] + HALF) / C); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(...F.slice(i, i + 8)); }
  const all = new Float32Array(F.length), index = []; let t = 0; for (const [k, v] of cells) { all.set(v, t); index.push(Math.floor(k / 64) * C - HALF + C / 2, (k % 64) * C - HALF + C / 2, t / 8, v.length / 8); t += v.length; }
  const copies = {}; for (const k in out) copies[k] = new Float32Array(out[k]); return { copies, solid: new Float32Array(solid), flowers: all, cells: new Float32Array(index) };
}
/** How high the land stands all around the lake: what the water shows upside down. */
export function rim(height, beyond) { const [x, z] = PLACE.lake, o = new Uint8Array(256 * 4); for (let i = 0; i < 256; i++) { const a = ((i + 0.5) / 256 - 0.5) * TAU, dx = Math.sin(a), dz = -Math.cos(a); let m = 0; for (let d = 46; d < 2600; d *= 1.07) { const X = x + dx * d, Z = z + dz * d, h = Math.abs(X) < HALF && Math.abs(Z) < HALF ? height(X, Z) + 4 : beyond(X, Z); m = Math.max(m, h / Math.hypot(h, d)); } o.fill(clamp(m / 1.2) * 255, i * 4, i * 4 + 4); } return o; }
