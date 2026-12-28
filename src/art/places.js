// Scenery for the prologue: the frozen prison, the toy works and the island.
// Rooms are painted in daylight colours, then lit lamp by lamp.
import { Pix, Mask, curve, ramp, mix, noise, fbm, rng, bayer, clamp, lerp } from '../core/pix.js';
import { studio, tone } from './kit.js';
import { INK, RED, FUR, STEEL, BRASS, SKIN, BEARD } from './palette.js';

export const VH = 360, FLOOR = 262, FRONT = 344, ROOM = 480;
const LIGHT = [-0.35, -0.8, 0.5];
const RUIN = ramp([0x241a10, 0x54422a, 0x8c7448, 0xc0a468, 0xecd898], 10);
const STONE = ramp([0x141a34, 0x2c3860, 0x4a5c90, 0x6c84b8, 0x98b0d8], 10);
const PANEL = ramp([0x101c28, 0x203c48, 0x386070, 0x588898, 0x88b4bc], 10);
const SNOW = ramp([0x5c78b4, 0x8cacdc, 0xc4dcf4, 0xecf8ff, 0xffffff], 8);
const WOOD = ramp([0x24140e, 0x4c2e1c, 0x7c5030, 0xa87848, 0xd0a068], 8);
const COPPER = ramp([0x2c1210, 0x6c3020, 0xb06038, 0xe09c60, 0xffd8a0], 8);

/** A room under construction: walls, floor and lamps, plus the usual fittings. */
export function room(w, ambient) {
  const k = studio(w, VH, LIGHT), { p, M, S, path } = k, glow = new Pix(w, VH), lamps = [];
  const lamp = (x, y, r, c, a, floor = false) => lamps.push({ x, y, r, c, a, floor });
  const R = {
    ...k, w, glow, lamp,
    finish() {
      const L = lamps.map((l) => ({ ...l, rgb: [(l.c >> 16) / 255, ((l.c >> 8) & 255) / 255, (l.c & 255) / 255] }));
      p.map((col, x, y) => {
        const ground = y >= FLOOR, e0 = Math.min(1, Math.min(x, w - 1 - x) / 80), edge = e0 * e0 * (3 - 2 * e0); // lamps fade towards the doorway, so rooms join
        let a = 0, b = 0, c = 0;
        for (const l of L) {
          if (l.floor !== ground) continue;
          const dx = x - l.x, dy = (y - l.y) * (ground ? 2.6 : 1), d = (dx * dx + dy * dy) / (l.r * l.r);
          if (d >= 1) continue;
          const q = (1 - d) ** 2 * l.a * edge;
          a += q * l.rgb[0]; b += q * l.rgb[1]; c += q * l.rgb[2];
        }
        const m = Math.max(a, b, c), s = m > 0 ? Math.max(0, Math.round((m + bayer(x, y) * 0.09) * 12) / 12) / m : 0;
        const f = (v, i, e) => Math.min(255, v * (ambient[i] + e * s));
        return (f(col >> 16, 0, a) << 16) | (f((col >> 8) & 255, 1, b) << 8) | f(col & 255, 2, c);
      });
      return p.blit(glow).canvas();
    },
    icicles(x0, x1, y, len, seed) {
      const m = M();
      for (let x = x0; x < x1; x += 5) { const l = noise(x * 0.31, seed) ** 1.6 * len; if (l > 2) m.poly([[x - 3, y], [x + 3.4, y], [x + 0.4, y + l + 3]]); }
      S(m, SNOW, { R: 3, bias: 0.05, outline: 0x24305c });
    },
    drift(x0, x1, y, h, seed) {
      const m = M();
      for (let x = x0; x < x1; x++) { const e = Math.min(1, (x - x0) / 14, (x1 - x) / 14), t = h * e * (0.45 + 0.55 * noise(x * 0.06, seed)); for (let j = 0; j < t; j++) if (x >= 0 && x < w) m.a[Math.round(y - j) * w + x] = 1; }
      S(m, SNOW, { R: 5, bias: 0.02, outline: 0x24305c });
    },
    lantern(x, y) {
      p.path(path([[x, y - 22], [x + 1, y - 14]]), INK);
      S(M().rect(x - 8, y - 24, 16, 3), STEEL, { R: 2, bias: -0.2 });
      S(M().poly([[x - 7, y - 10], [x, y - 16], [x + 7, y - 10]]), STEEL, { R: 3, bias: -0.2 });
      S(M().rect(x - 6, y - 10, 12, 17), STEEL, { R: 3, bias: -0.25 });
      glow.fill(M().rect(x - 4, y - 8, 8, 13), (i, j) => (Math.hypot(i - x, (j - y) * 0.8) < 3 ? 0xfffbe0 : 0xffd060));
      glow.rect(x - 1, y - 8, 1, 13, 0x8c5020);
      lamp(x, y, 118, 0xffb058, 1.05);
      lamp(x, FLOOR + 30, 120, 0xffa850, 0.9, true);
    },
    banner(x, y) { // the penguins' flag
      S(M().rect(x - 20, y - 4, 40, 4), BRASS, { R: 2 });
      S(M().poly([[x - 17, y], [x + 17, y], [x + 17, y + 62], [x, y + 50], [x - 17, y + 62]]), tone(0x8c2848), { R: 5, tex: (i) => Math.sin((i - x) * 0.55) * 0.08 });
      p.fill(M().ellipse(x, y + 24, 11, 12), 0x181830).fill(M().ellipse(x, y + 27, 7, 8), 0xf0f0f8).fill(M().ellipse(x - 4, y + 21, 4).ellipse(x + 4, y + 21, 4), 0xf0f0f8);
      p.rect(x - 5, y + 20, 3, 3, INK).rect(x + 2, y + 20, 3, 3, INK).fill(M().poly([[x - 4, y + 25], [x + 4, y + 25], [x, y + 31]]), 0xf8a030);
      p.path([[x - 8, y + 16], [x - 2, y + 19]], INK).path([[x + 8, y + 16], [x + 2, y + 19]], INK);
    },
    poster(x, y) { // WANTED, with a familiar face
      S(M().rect(x - 17, y, 34, 44), tone(0xd8c090), { R: 2, bias: 0.05 });
      p.rect(x - 12, y + 4, 24, 5, 0x7c2020);
      for (let i = 0; i < 5; i++) p.rect(x - 10 + i * 4, y + 5, 2, 3, 0xd8c090);
      p.fill(M().ellipse(x, y + 25, 8, 9), 0xf4f4f8).fill(M().ellipse(x, y + 21, 5.4, 4.4), 0xf0b080).fill(M().poly([[x - 8, y + 18], [x + 2, y + 10], [x + 8, y + 18]]), 0xc83030).rect(x - 8, y + 17, 17, 3, 0xf4f4f8);
      p.rect(x - 3, y + 21, 2, 1, INK).rect(x + 2, y + 21, 2, 1, INK).rect(x - 1, y + 23, 3, 2, 0xe07060).rect(x - 11, y + 37, 22, 2, 0x5c4030);
    },
    iceWindow(x, y, ww, hh) {
      const m = M().rect(x, y, ww, hh).ellipse(x + ww / 2, y, ww / 2, ww / 2.4);
      S(m.grow(5), STONE, { R: 4, bias: 0.16 });
      glow.fill(m, (i, j) => mix(0x90c8f8, 0x2c4c98, clamp((j - y + 14) / (hh + 14) + bayer(i, j) * 0.16)));
      for (let i = x + 6; i < x + ww; i += 9) glow.fill(M().rect(i, y - 20, 3, hh + 20).and(m), 0x141a34);
      glow.fill(M().rect(x, y + Math.floor(hh * 0.45), ww, 3).and(m), 0x141a34);
      S(M().rect(x - 7, y + hh + 2, ww + 14, 6), SNOW, { R: 3, bias: 0.05 });
      lamp(x + ww / 2, y + hh / 2, 84, 0x78a8f0, 0.7);
      lamp(x + ww / 2 + 20, FLOOR + 44, 74, 0x78a8f0, 0.5, true);
    },
  };
  return R;
}

// --- Prison ------------------------------------------------------------------------------------------
const COLD = [0.4, 0.46, 0.66];
function stoneShell(R, seed) {
  const { p, w, M, S } = R;
  for (let y = 0; y < FLOOR; y++) {
    const row = Math.floor(y / 24), v = y % 24;
    for (let x = 0; x < w; x++) {
      const off = (row % 2) * 24, col = Math.floor((x + off) / 48), u = (x + off) % 48;
      const tint = (noise(col * 5.1 + (row % 7) * 3, row * 7.7, 3) - 0.5) * 0.26; // same pattern in every room, so rooms join up
      let t = 0.5 + tint + (fbm(x * 0.08, y * 0.08, 2) - 0.5) * 0.24;
      if (v < 2 || u < 2) t = 0.1; else if (v < 4 || u < 4) t += 0.16; else if (v > 21 || u > 45) t -= 0.14;
      const frost = fbm(x * 0.05, y * 0.05, 9) - 0.62 - y * 0.0004;
      p.set(x, y, frost > 0 && v > 2 ? SNOW[clamp(Math.floor((0.3 + frost * 2 + bayer(x, y) * 0.3) * 8), 0, 5)] : STONE[clamp(Math.floor(t * 10 + bayer(x, y) * 0.7), 0, 9)]);
    }
  }
  // Timber beam under the ceiling, and a skirting of snow
  S(M().rect(-4, 22, w + 8, 14), WOOD, { R: 5, bias: -0.08, tex: (x, y) => (noise(x * 0.04, y * 0.6, 4) - 0.5) * 0.3 });
  R.icicles(-2, w + 4, 35, 24, seed);
}
export function flagstones(R, colors = STONE, frost = true) {
  const { p, w } = R, rows = [262, 274, 290, 312, 344];
  for (let y = FLOOR; y < VH; y++) for (let x = 0; x < w; x++) {
    if (y >= FRONT) { // front edge of the floor slab
      const e = y - FRONT, u = (x + 20) % 60;
      p.set(x, y, colors[clamp(Math.floor((e < 2 ? 0.75 : u < 2 ? 0.04 : 0.26 - e * 0.008 + noise(x * 0.2, y * 0.2, 5) * 0.12) * 10), 0, 9)]);
      continue;
    }
    const i = rows.findIndex((r, n) => y < rows[n + 1]), cw = [40, 48, 60, 80][i], u = (x + i * 17) % cw, v = y - rows[i];
    let t = 0.62 + (noise(Math.floor((x + i * 17) / cw) * 3.7, i * 5, 8) - 0.5) * 0.2 + (fbm(x * 0.06, y * 0.14, 6) - 0.5) * 0.22;
    if (u < 1 + (i > 1) || v < 1) t = 0.2; else if (v < 3) t += 0.12;
    const ice = frost ? fbm(x * 0.025, y * 0.07, 14) - 0.6 : -1;
    p.set(x, y, ice > 0 ? SNOW[clamp(Math.floor((0.35 + ice * 1.8 + ((x + y * 2) % 37 < 3 ? 0.3 : 0)) * 8 + bayer(x, y)), 0, 7)] : colors[clamp(Math.floor(t * 10 + bayer(x, y) * 0.7), 0, 9)]);
  }
  for (let x = 0; x < w; x++) for (let y = FLOOR; y < FLOOR + 5; y++) p.set(x, y, mix(p.get(x, y), 0x0c1028, 0.5 - (y - FLOOR) * 0.1)); // contact shade
}
/** An occupied-looking cell behind bars. */
function cellBay(R, x, w, kind) {
  const { p, M, S } = R, y0 = 112, inside = M().rect(x, y0, w, FLOOR - y0).ellipse(x + w / 2, y0, w / 2, 20);
  S(inside.grow(7), STONE, { R: 5, bias: 0.1 });
  p.fill(inside, (i, j) => mix(0x10142c, 0x2c3864, clamp((j - 100) / 190 + noise(i * 0.1, j * 0.1, 4) * 0.2)));
  // Bunk, blanket, pillow
  S(M().rect(x + 6, 222, w * 0.56, 7), WOOD, { R: 3 });
  S(M().rect(x + 6, 214, Math.round(w * 0.56), 9), tone([0x486098, 0x885078, 0x48806c][kind % 3]), { R: 4 });
  S(M().ellipse(x + 16, 212, 9, 4), FUR, { R: 4, bias: -0.1 });
  p.rect(x + 9, 229, 3, 30, 0x3c2418).rect(x + Math.round(w * 0.5), 229, 3, 30, 0x3c2418);
  if (kind === 1) { // a paper tree and stars the prisoners stuck up
    for (let k = 0; k < 4; k++) p.fill(M().poly([[x + w - 28, 150 + k * 9], [x + w - 34 - k * 3, 162 + k * 9], [x + w - 22 + k * 3, 162 + k * 9]]), k % 2 ? 0x2c8050 : 0x38a060);
    p.rect(x + w - 30, 145, 4, 4, 0xffe060);
    for (const [i, j] of [[-34, 170], [-22, 180], [-36, 190], [-20, 192]]) p.rect(x + w + i, j, 2, 2, [0xf04848, 0xf8d040][(j >> 1) % 2]);
  } else for (let k = 0; k < 9; k++) if (k % 5 === 4) p.line(x + w - 40 + (k - 4) * 4, 168, x + w - 40 + k * 4 - 2, 158, 0xb8c8e8); else p.rect(x + w - 40 + k * 4, 156, 1, 13, 0xb8c8e8); // tally marks
  for (let i = x + 3; i < x + w; i += 13) S(M().rect(i, 86, 4, FLOOR - 86).and(inside), STEEL, { R: 2, bias: -0.06 });
  for (const j of [136, 200]) S(M().rect(x, j, w, 5).and(inside), STEEL, { R: 2, bias: -0.04 });
  S(M().rect(x + w - 26, 192, 15, 18), BRASS, { R: 4, bias: -0.1 });
  p.rect(x + w - 20, 198, 3, 6, INK);
}
const PRISON = {
  start(seed) { // Santa's own cell: open to the camera
    const R = room(ROOM, COLD), { p, M, S } = R;
    stoneShell(R, seed);
    flagstones(R);
    R.iceWindow(120, 92, 54, 48);
    for (let k = 0; k < 20; k++) { const x = 206 + (k % 10) * 6, y = 128 + Math.floor(k / 10) * 20; if (k % 5 === 4) p.line(x - 23, y + 13, x - 3, y, 0xc8d8f4); else p.rect(x, y, 1, 14, 0xc8d8f4); }
    // Children's drawings: a tree, a heart, a sleigh
    S(M().rect(40, 130, 32, 26), tone(0xf0e8d0), { R: 2 }); p.fill(M().poly([[56, 133], [46, 150], [66, 150]]), 0x38a058).rect(55, 150, 3, 4, 0x7c4c28).rect(55, 131, 3, 3, 0xf8d040);
    S(M().rect(78, 140, 24, 22), tone(0xf0e8d0), { R: 2 }); p.fill(M().ellipse(86.5, 149, 4).ellipse(93.5, 149, 4).poly([[82.6, 151], [97.4, 151], [90, 159]]), 0xe83850);
    p.rect(55, 128, 2, 2, 0x6c84b8).rect(89, 138, 2, 2, 0x6c84b8);
    // Mouse hole
    p.fill(M().ellipse(266, 262, 9, 13).and(M().rect(0, 0, ROOM, FLOOR)), 0x080a18);
    // Bench on chains
    S(M().rect(60, 240, 92, 8), WOOD, { R: 4 }); for (const x of [66, 142]) for (let y = 184; y < 240; y += 6) p.rect(x, y, 3, 4, 0x8898b8).rect(x + 1, y + 1, 1, 2, INK);
    p.rect(66, 248, 5, 14, 0x3c2418).rect(140, 248, 5, 14, 0x3c2418);
    R.banner(430, 70);
    R.lantern(376, 92);
    R.drift(150, 262, FLOOR, 8, 5);
    R.lamp(110, 220, 90, 0x6c98e8, 0.45);
    return R.finish();
  },
  cells(seed) {
    const R = room(ROOM, COLD);
    stoneShell(R, seed);
    flagstones(R);
    cellBay(R, 34, 128, 1);
    cellBay(R, 318, 128, 0);
    R.lantern(240, 104);
    R.poster(240, 146);
    R.drift(180, 306, FLOOR, 9, seed);
    return R.finish();
  },
  hall(seed) {
    const R = room(ROOM, COLD);
    stoneShell(R, seed);
    flagstones(R);
    R.iceWindow(66, 84, 62, 70);
    R.iceWindow(352, 84, 62, 70);
    R.banner(190, 66);
    R.banner(290, 66);
    R.lantern(240, 92);
    const { S, M, p } = R;
    // Weapon rack: snow shovels and a mop
    S(M().rect(200, 196, 82, 5), WOOD, { R: 2 });
    for (const [x, c] of [[210, 0xd84848], [232, 0x4888d0], [254, 0xe0b040]]) { S(M().rect(x, 164, 3, 92), WOOD, { R: 2 }); S(M().rect(x - 7, 232, 17, 22), tone(c), { R: 4 }); }
    p.rect(272, 168, 3, 86, 0x94602f); S(M().ellipse(273, 254, 8, 6), FUR, { R: 4, bias: -0.1 });
    R.drift(20, 180, FLOOR, 8, seed);
    return R.finish();
  },
  kitchen(seed) {
    const R = room(ROOM, COLD), { p, M, S } = R;
    stoneShell(R, seed);
    flagstones(R);
    p.path([[30, 72], [230, 72]], 0x8898b8);
    [44, 76, 108, 140, 172, 204].forEach((x, i) => { p.line(x, 72, x, 84, 0x8898b8); S(M().ellipse(x, 100, 6, 15), tone([0x58a8d0, 0x88b8d8, 0x7898c8][i % 3]), { R: 5 }); S(M().poly([[x, 113], [x - 7, 124], [x + 7, 124]]), tone(0x7898c8), { R: 3 }); p.rect(x - 2, 90, 2, 2, INK); });
    S(M().rect(24, 212, 220, 8), WOOD, { R: 3 }); S(M().rect(30, 220, 208, 42), WOOD, { R: 5, bias: -0.1, tex: (x) => (x % 26 === 4 ? -0.35 : 0) });
    for (const [x, c, h] of [[58, 0x9098a8, 26], [110, 0xb06038, 20], [186, 0x9098a8, 30]]) { S(M().rect(x - 16, 211 - h, 32, h), tone(c), { R: 9 }); S(M().ellipse(x, 211 - h, 17, 4), tone(c), { R: 4, bias: 0.1 }); S(M().ellipse(x, 206 - h, 3, 2.4), BRASS, { R: 2 }); }
    S(M().rect(290, 92, 92, 62), WOOD, { R: 4 }); p.rect(295, 97, 82, 52, 0x1c3430);
    for (const [y, w] of [[104, 40], [116, 58], [126, 50], [136, 62]]) p.rect(336 - w / 2, y, w, 3, y === 104 ? 0xf8d860 : 0xc8dcd0);
    for (const y of [116, 126, 136]) p.fill(M().ellipse(303, y + 1, 4, 2).poly([[306, y + 1], [310, y - 2], [310, y + 4]]), 0x88c8e8);
    for (const x of [300, 336, 372]) { S(M().ellipse(x, 252, 15, 10).rect(x - 15, 214, 30, 38).ellipse(x, 214, 15, 6), WOOD, { R: 9, tex: (i) => (i % 7 === 0 ? -0.18 : 0) }); p.rect(x - 15, 224, 30, 3, 0x9098a8).rect(x - 15, 246, 30, 3, 0x9098a8); S(M().ellipse(x - 5, 211, 6, 4).ellipse(x + 5, 210, 6, 4), tone(0x88b8d8), { R: 3 }); }
    R.lantern(264, 96);
    R.lantern(438, 100);
    R.drift(400, 470, FLOOR, 10, seed);
    return R.finish();
  },
  frozen(seed) { // a wing the ice has taken over
    const R = room(ROOM, COLD), { p, M, S, shape } = R;
    stoneShell(R, seed);
    flagstones(R);
    const fall = shape([[150, 30, 1], [330, 30, 1], [318, 120], [338, 200], [352, 262, 1], [126, 262, 1], [146, 190], [160, 110]]);
    S(fall, ramp([0x3c68b0, 0x68a4e0, 0xa4dcf8, 0xdcf8ff, 0xffffff], 9), { R: 30, dither: 0.8, tex: (x, y) => (noise(x * 0.16, y * 0.02, 7) - 0.5) * 0.5 });
    for (const [x, y, s] of [[62, 262, 1], [86, 262, 0.7], [408, 262, 1.1], [434, 262, 0.7]]) for (const [dx, h, t] of [[-10, 40, -10], [0, 66, 2], [11, 46, 12]]) S(M().poly([[x + (dx - 6) * s, y], [x + (dx + 6) * s, y], [x + (dx + t * 0.6 + 3) * s, y - h * 0.8 * s], [x + (dx + t) * s, y - h * s], [x + (dx + t * 0.6 - 5) * s, y - h * 0.76 * s]]), SNOW, { R: 5, bias: 0.02, outline: 0x3c5c9c });
    R.icicles(0, 480, 35, 60, seed + 4);
    R.lamp(240, 150, 260, 0x78c8ff, 0.95);
    R.lamp(240, 300, 260, 0x78c8ff, 0.7, true);
    return R.finish();
  },
};

// --- Toy works --------------------------------------------------------------------------------------------
const WARM = [0.5, 0.46, 0.56];
function panelShell(R) {
  const { p, w, M, S } = R;
  for (let y = 0; y < FLOOR; y++) for (let x = 0; x < w; x++) {
    const u = x % 80, v = (y + 10) % 66;
    let t = 0.44 + (noise(Math.floor(x / 80) * 3.3, Math.floor((y + 10) / 66) * 5.1, 6) - 0.5) * 0.14 + (fbm(x * 0.03, y * 0.09, 3) - 0.5) * 0.24 - y * 0.0002;
    if (u < 2 || v < 2) t = 0.08; else if (u < 4 || v < 4) t += 0.2;
    if ((u === 8 || u === 9 || u === 73 || u === 74) && (v === 9 || v === 10 || v === 58 || v === 59)) t = v % 2 ? 0.9 : 0.6;
    p.set(x, y, PANEL[clamp(Math.floor(t * 10 + bayer(x, y) * 0.7), 0, 9)]);
  }
  for (let y = 236; y < 250; y++) for (let x = 0; x < w; x++) p.set(x, y, (x + y) % 28 < 14 ? 0xe8b030 : 0x2c2430); // hazard stripe
  S(M().rect(-4, 14, w + 8, 16), COPPER, { R: 7 });
  for (let x = 30; x < w; x += 120) S(M().rect(x, 11, 12, 22), COPPER, { R: 4, bias: 0.08 });
}
const IRON = ramp([0x14141f, 0x2c3040, 0x4c5468, 0x747e94, 0xa8b4c4], 10);
/** A slowly turning gear, drawn separately so it can spin. */
export function gear(r, teeth, c) {
  return Array.from({ length: 6 }, (_, f) => {
    const s = r * 2 + 16, { p, M, S } = studio(s, s, LIGHT), m = M(), o = s / 2, a0 = (f / 6) * ((Math.PI * 2) / teeth);
    m.ellipse(o, o, r);
    for (let i = 0; i < teeth; i++) { const a = a0 + (i / teeth) * Math.PI * 2; m.capsule(o + Math.cos(a) * r, o + Math.sin(a) * r, r * 0.13, o + Math.cos(a) * (r + 5), o + Math.sin(a) * (r + 5), r * 0.09); }
    for (let i = 0; i < 5; i++) { const a = a0 + (i / 5) * Math.PI * 2; m.ellipse(o + Math.cos(a) * r * 0.58, o + Math.sin(a) * r * 0.58, r * 0.2, r * 0.2, 0, 0); }
    S(m, tone(mix(c, 0x141c28, 0.35), 8), { R: 4 });
    S(M().ellipse(o, o, r * 0.2), STEEL, { R: 3, bias: -0.15 });
    return p.canvas();
  });
}
const TOYS = [
  ({ S, M, p }, x, y) => { S(M().ellipse(x, y - 9, 8, 8), tone(0xb87840), { R: 7 }); S(M().ellipse(x, y - 21, 7, 6.4), tone(0xb87840), { R: 6 }); S(M().ellipse(x - 5, y - 26, 2.6).ellipse(x + 5, y - 26, 2.6), tone(0xb87840), { R: 2 }); p.rect(x - 3, y - 22, 2, 2, INK).rect(x + 2, y - 22, 2, 2, INK).rect(x - 1, y - 19, 3, 2, 0x5c3020).rect(x - 4, y - 15, 9, 2, 0xe83848); },
  ({ S, M, p }, x, y) => { S(M().rect(x - 10, y - 20, 20, 20), tone(0x4888d8), { R: 5 }); p.rect(x - 2, y - 20, 4, 20, 0xf8d848).rect(x - 10, y - 12, 20, 4, 0xf8d848); S(M().ellipse(x - 4, y - 23, 4, 2.6).ellipse(x + 4, y - 23, 4, 2.6), tone(0xf8d848), { R: 2 }); },
  ({ S, M, p }, x, y) => { S(M().rect(x - 13, y - 14, 22, 10).rect(x + 1, y - 22, 9, 10), tone(0xd84040), { R: 4 }); S(M().rect(x - 11, y - 21, 5, 8), tone(0x383c50), { R: 2 }); for (const i of [-8, 0, 7]) S(M().ellipse(x + i, y - 3, 3.6), BRASS, { R: 3 }); p.rect(x + 3, y - 19, 5, 4, 0xa0e0f8); },
  ({ S, M, p }, x, y) => { S(M().ellipse(x, y - 11, 10.6), tone(0xf05888), { R: 9 }); p.fill(M().stroke(curve([[x - 10, y - 12], [x, y - 8], [x + 10, y - 12]], false), 1.8), 0xfff0e0); p.rect(x - 5, y - 18, 3, 2, 0xffffff); },
];
const WORKS = {
  belt(seed) {
    const R = room(ROOM, WARM), { S, M, p } = R;
    panelShell(R);
    flagstones(R, IRON, false);
    S(M().rect(-6, 176, ROOM + 12, 9), IRON, { R: 4, bias: 0.05 });
    S(M().rect(-6, 185, ROOM + 12, 13), IRON, { R: 5, bias: -0.15 });
    for (let x = 10; x < ROOM; x += 30) { S(M().ellipse(x, 191, 4.6), STEEL, { R: 3 }); }
    for (let x = 40; x < ROOM; x += 160) S(M().rect(x, 198, 9, 64), IRON, { R: 4 });
    const r = rng(seed); for (let x = 26; x < ROOM - 10; x += 58) TOYS[Math.floor(r() * 4)](R, x + Math.floor(r() * 12), 176);
    for (const x of [120, 360]) { S(M().poly([[x - 18, 60], [x + 18, 60], [x + 8, 44], [x - 8, 44]]), tone(0x38846c), { R: 5 }); p.line(x, 30, x, 44, INK); R.glow.rect(x - 12, 60, 24, 3, 0xfff0b8); R.lamp(x, 66, 128, 0xffd890, 0.85); R.lamp(x, FLOOR + 34, 120, 0xffd890, 0.75, true); }
    return R.finish();
  },
  pipes(seed) {
    const R = room(ROOM, WARM), { S, M, p, path } = R;
    panelShell(R);
    flagstones(R, IRON, false);
    for (const [pts, r, c] of [[[[-10, 70], [90, 70], [110, 90], [110, 262]], 9, COPPER], [[[490, 100], [300, 100], [280, 120], [280, 262]], 11, tone(0x3c8c74, 8)], [[[180, 30], [180, 150], [200, 170], [490, 170]], 7, tone(0xb84848, 8)]]) S(M().stroke(path(pts.map(([x, y]) => [x, y])), r), c, { R: r });
    for (const [x, y] of [[110, 180], [280, 210], [180, 96]]) S(M().rect(x - 14, y, 28, 9), STEEL, { R: 4, bias: -0.08 });
    for (const [x, y, c] of [[280, 162, 0xe83848], [380, 100, 0xf0b030]]) { S(M().ellipse(x, y, 13).sub(M().ellipse(x, y, 8)), tone(c), { R: 3 }); p.line(x - 9, y, x + 9, y, c).line(x, y - 9, x, y + 9, c); }
    S(M().rect(392, 190, 66, 72), IRON, { R: 5 });
    for (let i = 0; i < 3; i++) { S(M().ellipse(408 + i * 17, 206, 6), FUR, { R: 3 }); p.line(408 + i * 17, 206, 411 + i * 17, 202, 0xe83030); R.glow.rect(404 + i * 17, 222, 8, 6, [0x58e878, 0xf8d048, 0xf05050][i]); }
    R.poster(44, 130);
    R.lamp(240, 60, 210, 0xffc890, 0.65); R.lamp(240, FLOOR + 34, 210, 0xffc890, 0.6, true);
    return R.finish();
  },
  gears() {
    const R = room(ROOM, WARM), { S, M } = R;
    panelShell(R);
    flagstones(R, IRON, false);
    const hole = M().rect(60, 60, 360, 150);
    S(hole.grow(6), IRON, { R: 4, bias: 0.1 }); R.p.fill(hole, 0x0c1018);
    R.banner(26, 80); R.banner(454, 80);
    R.lamp(240, 130, 230, 0xffb880, 0.6); R.lamp(240, FLOOR + 30, 210, 0xffb880, 0.65, true);
    return R.finish();
  },
  sun() { // the way out: warm light pours through the big window
    const R = room(ROOM, WARM), { S, M, p, glow } = R;
    panelShell(R);
    flagstones(R, IRON, false);
    const x = 222, y = 62, w = 200, h = 128, m = M().rect(x, y, w, h).ellipse(x + w / 2, y, w / 2, 40);
    S(m.grow(8), COPPER, { R: 6 });
    glow.fill(m, (i, j) => mix(0xffffe0, 0xffb050, clamp((j - 20) / 180 + bayer(i, j) * 0.1)));
    // Hazy palm shapes on the other side of the frosted glass
    for (const [px, py, s] of [[262, 190, 1], [388, 190, 0.76]]) { glow.fill(M().stroke(curve([[px, py], [px + 6 * s, py - 40 * s], [px + 2 * s, py - 78 * s]], false), 4 * s).and(m), 0xe89848); for (let i = 0; i < 6; i++) { const a = -2.9 + i * 0.52; glow.fill(M().stroke(curve([[px + 2 * s, py - 78 * s], [px + Math.cos(a) * 26 * s, py + Math.sin(a) * 22 * s - 82 * s], [px + Math.cos(a) * 44 * s, py + Math.sin(a) * 14 * s - 66 * s]], false), (t) => (4.6 - t * 3.6) * s).and(m), 0xe89848); } }
    for (let i = x + 48; i < x + w; i += 50) glow.fill(M().rect(i, 20, 5, 180).and(m), 0x8c4c28);
    for (const j of [y + 14, y + 76]) glow.fill(M().rect(x, j, w, 5).and(m), 0x8c4c28);
    R.lamp(322, 130, 230, 0xffc070, 1.1); R.lamp(330, FLOOR + 40, 230, 0xffb860, 1.2, true);
    R.poster(90, 120);
    return R.finish();
  },
};
/** Strong-room where the penguins keep everything they took away from Santa. */
function vault() {
  const R = room(640, COLD), { S, M, p } = R;
  stoneShell(R, 3);
  flagstones(R);
  for (const [x, w] of [[30, 170], [440, 170]]) for (const y of [120, 172, 224]) {
    S(M().rect(x, y, w, 7), WOOD, { R: 3 });
    for (let i = 0; i < 5; i++) TOYS[(i * 3 + y + x) % 4](R, x + 18 + i * 34, y);
  }
  // Round vault door frame behind the pedestal, and the pedestal itself
  S(M().ellipse(320, 170, 88), STEEL, { R: 14, bias: -0.12 });
  p.fill(M().ellipse(320, 170, 72), (x, y) => mix(0x141834, 0x34406c, clamp((y - 100) / 150 + bayer(x, y) * 0.1)));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; S(M().ellipse(320 + Math.cos(a) * 80, 170 + Math.sin(a) * 80, 4), BRASS, { R: 3 }); }
  S(M().rect(284, 252, 72, 34).ellipse(320, 286, 36, 9), STONE, { R: 8, bias: 0.12 });
  S(M().ellipse(320, 252, 36, 9), tone(0xb82c48), { R: 8 });
  R.lamp(320, 180, 150, 0xffe8b0, 1.15); R.lamp(320, 290, 130, 0xffe0a0, 1.25, true);
  R.lamp(110, 150, 130, 0x88a8f0, 0.5); R.lamp(530, 150, 130, 0x88a8f0, 0.5);
  return R.finish();
}

// --- Island ---------------------------------------------------------------------------------------------------
const LEAF = ramp([0x0c3438, 0x145848, 0x2c8850, 0x60b850, 0xb4e060], 9), SAND = ramp([0x9c6848, 0xc89460, 0xecc484, 0xfce4a8, 0xfff8d0], 9);
const TRUNK = ramp([0x3c2020, 0x6c4030, 0xa06c44, 0xcc9c64, 0xf0cc90], 8);
export function palm(h, seed, lights) {
  const w = 190, k = studio(w, h + 70, [0.5, -0.7, 0.5]), { p, M, S, path } = k, r = rng(seed), bx = 86, lean = (r() - 0.5) * 50, top = [bx + lean, 62], base = [bx, h + 64];
  const trunk = path([base, [bx + lean * 0.1, h * 0.62 + 40], [bx + lean * 0.55, h * 0.3 + 40], top]);
  S(M().stroke(trunk, (t) => 7.4 - t * 3), TRUNK, { R: 6, tex: (x, y) => (Math.floor(y + Math.abs(x - bx) * 0.3) % 9 < 2 ? -0.24 : 0) });
  const frond = (a, len, bias) => {
    const [x, y] = top, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len * 0.6 + 20, mx = x + Math.cos(a) * len * 0.55, my = y + Math.sin(a) * len * 0.62 - 16, spine = path([[x, y], [mx, my], [ex, ey]]), m = M().stroke(spine, 2.4);
    spine.forEach(([u, v], i) => { const t = i / spine.length, q = 19 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12)); if (i % 2 === 0) { m.poly([[u - 3.4, v], [u + 3.4, v], [u + Math.cos(a) * 6, v + q]]); m.poly([[u - 3, v], [u + 3, v], [u + Math.cos(a) * 9, v - q * 0.5]]); } });
    S(m, LEAF, { R: 3, bias });
  };
  for (const [a, l, b] of [[-0.5, 66, -0.2], [-2.6, 66, -0.2], [-1.57, 40, -0.14], [-0.95, 58, -0.04], [-2.2, 58, -0.04], [0.15, 74, 0.02], [3.0, 74, 0.02], [0.75, 52, 0.1], [2.4, 52, 0.1]]) frond(a + (r() - 0.5) * 0.2, l, b);
  for (const [x, y] of [[-6, 6], [5, 7], [0, 11]]) S(M().ellipse(top[0] + x, top[1] + y, 5), tone(0x7c4c2c), { R: 4 });
  const bulbs = [];
  if (lights) for (let i = 0; i < 26; i++) { const t = 0.05 + i / 28, j = Math.min(trunk.length - 1, Math.floor(t * trunk.length)), [x, y] = trunk[j]; bulbs.push({ x: Math.round(x + Math.sin(i * 1.3) * 6), y: Math.round(y), c: [0xff4850, 0xffd848, 0x58e070, 0x58b8ff][i % 4] }); }
  return { canvas: p.canvas(), bulbs, ax: bx, ay: h + 64 };
}
function islandSky(sunset) {
  const p = new Pix(640, VH), stops = sunset ? [[0, 0x2c2460], [0.25, 0x74347c], [0.45, 0xd8506c], [0.6, 0xf88c50], [0.7, 0xffc860], [1, 0xffe8a0]] : [[0, 0x1c84d0], [0.3, 0x40b4e8], [0.5, 0x88dcf0], [0.62, 0xd4f4e8], [0.72, 0xfff0c8], [1, 0xfff0c8]];
  const sx = sunset ? 430 : 120, sy = sunset ? 196 : 62, R = sunset ? 44 : 26;
  for (let y = 0; y < VH; y++) for (let x = 0; x < 640; x++) {
    const t = clamp((Math.floor((y / VH) * 44 + bayer(x, y)) + 0.5) / 44); let i = 1;
    while (i < stops.length - 1 && stops[i][0] < t) i++;
    let c = mix(stops[i - 1][1], stops[i][1], clamp((t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])));
    const d = Math.hypot(x - sx, y - sy);
    if (d < R) c = sunset ? mix(0xffffe0, 0xffd050, clamp((y - sy + R) / (2 * R))) : 0xfffff0; else if (d < R * 4.4) c = mix(c, sunset ? 0xffe090 : 0xffffe8, Math.max(0, Math.floor((1 - (d - R) / (R * 3.4)) ** 2 * 0.62 * 14 + bayer(x, y))) / 14);
    p.set(x, y, c);
  }
  return p.canvas();
}
function puffClouds(w, h, seed, colors, n) { // tiles horizontally
  const p = new Pix(w, h), r = rng(seed), big = new Mask(w * 3, h);
  for (let i = 0; i < n; i++) { const x = w + r() * w, y = h * 0.62 + r() * h * 0.2, s = 12 + r() * 20; for (let k = 0; k < 7; k++) { const q = (k - 3) * s * 0.62, rr = s * (1 - Math.abs(k - 3) * 0.2) * (0.7 + r() * 0.4); for (const o of [-w, 0, w]) big.ellipse(x + q + o, y - rr * 0.36, rr, rr * 0.72); } }
  const t = new Pix(w * 3, h); t.shade(big, colors, { R: 20, light: [-0.4, -0.75, 0.5], dither: 0.7, bias: 0.06 });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = t.get(x + w, y); if (c >= 0) p.set(x, y, c, 235); }
  return p.canvas();
}
function sea(sunset) { // tiles every 640
  const p = new Pix(640, 160), C = sunset ? ramp([0x4c2868, 0x8c3c78, 0xd86068, 0xffa860, 0xfff0a0], 9) : ramp([0x0c5c9c, 0x1484b8, 0x28b0cc, 0x68dcd8, 0xe8fff4], 9);
  for (let y = 0; y < 160; y++) for (let x = 0; x < 640; x++) {
    const d = y / 160, f = 1 / (0.05 + d * 0.5), X = (x / 640) * Math.PI * 2;
    const wave = Math.sin(y * f * 1.1 + Math.sin(X * 3 + y * 0.2) * 1.6 + Math.sin(X * 7 - y * 0.3)) + Math.sin(X * 11 + y * f) * 0.6;
    p.set(x, y, C[clamp(Math.floor((0.62 - d * 0.42 + (wave > 1.15 ? 0.34 : wave * 0.05)) * 9 + bayer(x, y) * 0.8), 0, 8)]);
  }
  return p.canvas();
}
function farIsles() {
  const w = 960, p = new Pix(w, 120), line = (x, s, a) => { const X = (x / w) * Math.PI * 2; return a * Math.max(0, Math.sin(X * 2 + s) * 0.6 + Math.sin(X * 3 + s * 2) * 0.5 + Math.sin(X * 7 + s) * 0.12 - 0.15); };
  for (const [s, a, c] of [[1, 78, [0x70a8c8, 0x88c0d4]], [3.4, 54, [0x3c8c98, 0x58a898]]]) for (let x = 0; x < w; x++) { const h = line(x, s, a), up = line(x + 3, s, a) > h; for (let y = 0; y < h; y++) p.set(x, 119 - y, noise(x * 0.12, y * 0.12, s) > (up ? 0.62 : 0.4) ? c[1] : c[0]); }
  return p.canvas();
}
function jungle(w, h, colors, seed, back) { // leafy wall, tiles horizontally
  const k = studio(w * 2, h, [0.5, -0.7, 0.5]), r = rng(seed);
  for (let i = 0; i < 90; i++) { const x = r() * w, y = h - 8 - (r() ** 1.4) * h * 0.55, s = 13 + r() * 17, b = (y / h - 0.6) * -0.34 + (back ? 0 : 0.04); for (const o of [0, w]) { const m = k.M(); for (let q = 0; q < 6; q++) { const a = q * 1.05 + i; m.ellipse(x + o + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.4, s * 0.5, s * 0.42); } k.S(m, colors, { R: 7, bias: b, outline: back ? undefined : 0x0c2c34 }); } }
  const p = new Pix(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = k.p.get(x + (x < w / 2 ? w : 0), y); if (c >= 0) p.set(x, y, c); }
  return p.canvas();
}
function beachFloor(seed) {
  const p = new Pix(ROOM, VH), k = studio(ROOM, VH, [0.4, -0.75, 0.5]), r = rng(seed + 70);
  for (let y = 246; y < VH; y++) for (let x = 0; x < ROOM; x++) {
    const X = (x / ROOM) * Math.PI * 2, edge = FLOOR - 5 + Math.sin(X * 3) * 3 + Math.sin(X * 8) * 1.5;
    if (y < edge) continue;
    const rip = Math.sin(y * 0.55 + Math.sin(X * 4 + y * 0.03) * 2.4), foam = 347 + Math.sin(X * 5) * 2.4;
    if (y > foam) { p.set(x, y, y < foam + 2.4 ? 0xffffff : mix(0x68dcd8, 0x1c94c0, (y - foam) / 14)); continue; }
    p.set(x, y, SAND[clamp(Math.floor((0.66 + rip * 0.06 + (noise(x * 0.5, y * 0.5, 3) - 0.5) * 0.2 - (y > foam - 7 ? 0.26 : 0) - (y < edge + 4 ? 0.2 : 0)) * 9 + bayer(x, y) * 0.8), 0, 8)]);
  }
  k.p.blit(p);
  // Grass tufts at the back, shells and starfish on the sand
  for (let i = 0; i < 16; i++) { const x = 10 + r() * 460, m = k.M(); for (let j = -3; j <= 3; j++) m.poly([[x + j * 2 - 1.4, FLOOR + 1], [x + j * 2 + 1.4, FLOOR + 1], [x + j * 4.6, FLOOR - 8 - r() * 9]]); k.S(m, LEAF, { R: 2, bias: 0.08 }); }
  for (let i = 0; i < 5; i++) { const x = 20 + r() * 440, y = 272 + r() * 60; if (i % 2) { const m = k.M(); for (let j = 0; j < 5; j++) m.capsule(x, y, 2, x + Math.cos(j * 1.257 - 1.57) * 6, y + Math.sin(j * 1.257 - 1.57) * 4, 1); k.S(m, tone(0xf07858), { R: 2 }); } else k.S(k.M().ellipse(x, y, 4, 3), tone(0xf8d0d8), { R: 3 }); }
  return k.p.canvas();
}
/** The fortress as seen from outside: a block of ice stranded in the jungle. */
function iceFortress() {
  const { p, M, S } = studio(360, 260, [0.5, -0.7, 0.5]), C = ramp([0x3c6cb0, 0x68a0dc, 0xa4d8f4, 0xdcf8ff, 0xffffff], 9), tex = (x, y) => (noise(x * 0.06, y * 0.1, 3) - 0.5) * 0.3 + (y % 26 < 2 || (x + (Math.floor(y / 26) % 2) * 20) % 40 < 2 ? -0.12 : 0);
  for (const [x, y, w] of [[30, 90, 60], [250, 70, 64]]) { S(M().rect(x, y, w, 200), C, { R: 16, tex }); S(M().poly([[x - 6, y], [x + w / 2, y - 60], [x + w + 6, y]]), tone(0x8c2848), { R: 14 }); }
  S(M().rect(76, 120, 190, 140), C, { R: 16, tex });
  for (let x = 76; x < 262; x += 24) S(M().rect(x, 108, 14, 16), C, { R: 4 });
  for (const [x, y] of [[50, 130], [50, 180], [274, 116], [274, 170]]) p.rect(x, y, 14, 22, 0x1c3468);
  p.fill(M().rect(130, 150, 84, 62).ellipse(172, 150, 42, 20), 0x142850); // the window he came through
  for (const [x, y, x2, y2] of [[130, 150, 146, 176], [214, 160, 196, 180], [150, 134, 160, 158], [190, 212, 184, 192], [140, 212, 150, 196]]) S(M().poly([[x - 6, y], [x + 6, y], [x2, y2]]), C, { R: 3 });
  return p.canvas();
}
function hut() {
  const { p, M, S } = studio(170, 150, [0.5, -0.7, 0.5]);
  S(M().rect(26, 62, 118, 84), WOOD, { R: 8, bias: 0.12, tex: (x) => (x % 9 === 0 ? -0.3 : 0) });
  p.rect(66, 86, 36, 60, 0x2c1c1c).rect(112, 88, 20, 20, 0x2c1c1c);
  S(M().poly([[4, 74], [40, 20], [130, 20], [166, 74], [150, 80], [20, 80]]), ramp([0x6c4420, 0xa87830, 0xd8b050, 0xf8e088], 8), { R: 12, tex: (x, y) => (noise(x * 0.5, y * 0.08, 4) - 0.5) * 0.5 });
  for (let i = 0; i < 12; i++) S(M().ellipse(22 + i * 11.4, 80 + Math.sin(i * 1.4) * 3, 2.6), tone([0xf04850, 0xf8d848, 0x58d070, 0x58a8f8][i % 4]), { R: 2 });
  const m = M(); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; m.ellipse(84 + Math.cos(a) * 9, 100 + Math.sin(a) * 9, 3.4); } S(m, LEAF, { R: 3, bias: 0.06 }); p.rect(82, 107, 5, 4, 0xe83848);
  return p.canvas();
}
/** Shaft shown wherever the floor is missing. */
export function pit(w, theme) {
  const p = new Pix(w, VH - FLOOR), C = theme === 'works' ? IRON : theme === 'temple' ? RUIN : STONE;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < w; x++) {
    if (theme === 'beach') { p.set(x, y, mix(0x1c94c0, 0x0c5c9c, clamp(y / p.h + bayer(x, y) * 0.2))); continue; }
    // A broken floor: ragged lips with a lit rim, and brick fading quickly into the dark
    const l = x - Math.round(2 + noise(1, y * 0.22, w) * 7), r = w - 1 - x - Math.round(2 + noise(2, y * 0.22, w) * 7), edge = Math.min(l, r);
    if (edge < 0 || y < 2 + noise(x * 0.2, 5, w) * 3) continue;
    if (edge < 3) { p.set(x, y, mix(C[edge < 1 ? 8 : 4], 0x05060f, edge < 1 ? 0.25 : 0.4)); continue; }
    const u = (x + (Math.floor(y / 14) % 2) * 20) % 40, v = y % 14, t = (u < 2 || v < 2 ? 0 : 0.26) * (1 - y / 38);
    p.set(x, y, t <= 0.02 ? 0x05060f : mix(0x05060f, C[clamp(Math.floor(t * 10 + bayer(x, y) * 0.6), 0, 9)], 0.6));
  }
  return p.canvas();
}

/** Build steps for all scenery; each one fills in part of the `art` object. */
export const placeSteps = [
  (a) => { a.rooms = { start: PRISON.start(1), cells: PRISON.cells(2) }; },
  (a) => { a.rooms.hall = PRISON.hall(3); a.rooms.kitchen = PRISON.kitchen(5); },
  (a) => { a.rooms.frozen = PRISON.frozen(7); a.rooms.vault = vault(); },
  (a) => { a.rooms.belt = WORKS.belt(4); a.rooms.pipes = WORKS.pipes(6); },
  (a) => { a.rooms.gears = WORKS.gears(); a.rooms.sun = WORKS.sun(); a.gears = [gear(46, 14, 0xc87838), gear(32, 10, 0x6898a8), gear(24, 8, 0xd84858)]; },
  (a) => { a.daySky = islandSky(false); a.duskSky = islandSky(true); a.isles = farIsles(); },
  (a) => { a.sea = sea(false); a.duskSea = sea(true); a.puffs = puffClouds(900, 110, 4, ramp([0xa8d0e8, 0xd8f0f8, 0xffffff], 7), 7); a.nearPuffs = puffClouds(1000, 130, 9, ramp([0xc0e0f0, 0xf0fcff, 0xffffff], 7), 6); a.duskPuffs = puffClouds(900, 110, 12, ramp([0x8c3c78, 0xe87070, 0xffd090], 7), 6); },
  (a) => { a.jungleFar = jungle(480, 130, ramp([0x2c7c78, 0x48a088, 0x80c890], 7), 5, true); a.jungleNear = jungle(480, 110, LEAF, 8, false); },
  (a) => { a.rooms.beach = beachFloor(1); a.rooms.beach2 = beachFloor(6); a.hut = hut(); a.fortress = iceFortress(); },
  (a) => { a.palms = [palm(150, 3, true), palm(120, 8, false), palm(172, 15, true)]; },
];
