// The island, one region at a time. A region is a grid of ground and a list of
// things; its picture only exists while somebody is there to look at it.
//
//   beach | farm        (more to come: forest and mines to the east,
//    west |  C  A  B      stream and town to the north)
import { rng, noise } from '../core/pix.js';
import { T, ROOM } from '../art/town.js';

export { T };
export const SNOW = 0, EARTH = 1, SOIL = 2, PATH = 3, SAND = 4, SEA = 5, ICE = 6, BANK = 7, WOOD = 8, VOID = 9;
const NAME = ['snow', 'earth', 'soil', 'path', 'sand', null, 'ice', 'snow', 'wood', null];
const RANK = [6, 5, 2, 3, 4, 0, 1, 6, 9, 9], LAPS = [SNOW, EARTH, SAND]; // whoever ranks higher laps over the other
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]], CORNERS = [[1, -1], [1, 1], [-1, 1], [-1, -1]];

/**
 * What can stand on the ground. w, d: tiles it covers; hp and tools: what it
 * takes to clear it; gives: [item, least, most]; wide: how far its picture reaches.
 */
export const KINDS = {
  fir: { hp: 4, tools: ['axe'], gives: ['wood', 3, 5], solid: true, high: true, hit: 'chop' },
  stone: { hp: 2, tools: ['pick'], gives: ['stone', 2, 3], solid: true, hit: 'clink' },
  bush: { hp: 1, tools: ['saber', 'axe'], gives: ['holly', 1, 2], solid: true, hit: 'swish' },
  log: { hp: 2, tools: ['axe', 'saber'], gives: ['wood', 2, 3], solid: true, hit: 'chop' },
  drift: { hp: 1, tools: ['axe', 'saber'], gives: ['wood', 1, 2], solid: true, hit: 'chop' },
  shell: { gives: ['shell', 1, 1], loose: true }, urchin: { hp: 1, tools: ['saber', 'shovel', 'pick', 'axe', 'hoe'], hurts: true, hit: 'pop' },
  crop: {}, igloo: { w: 3, d: 3, solid: true, high: true }, palm: { solid: true, high: true }, lamp: { solid: true }, sign: { solid: true, use: true }, barrier: { w: 3, solid: true, wall: true, use: true },
  crate: { solid: true }, tent: { w: 3, solid: true, use: true, high: true }, fire: { solid: true }, sack: { solid: true, use: true }, boat: { w: 7, d: 2, solid: true, use: true },
  nougat: { d: 2, solid: true, use: true }, camper: { solid: true, use: true }, chest: { solid: true, use: true }, bed: { w: 2, d: 2, solid: true, use: true }, stove: { solid: true, use: true }, tree: { solid: true, use: true },
};
export const BARE = new Set(['fir', 'stone', 'bush', 'log', 'drift']); // may be cleared away to make room for a house

export class Region {
  constructor(name, w, h) { Object.assign(this, { name, w, h, ground: new Uint8Array(w * h), cells: new Map(), things: [], fixed: [], drops: [], bits: [], falls: [], balls: [], prints: [], exits: [], picture: null, inside: false }); }
  at(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? VOID : this.ground[y * this.w + x]; }
  thing(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? undefined : this.cells.get(y * this.w + x); }
  set(x, y, g) { if (this.at(x, y) !== VOID) { this.ground[y * this.w + x] = g; this.touch(x, y); } }
  /** o.fixed: part of the place itself, so it is not written to the saved game. */
  put(kind, x, y, o = {}) {
    const k = KINDS[kind], t = { kind, x, y, w: k.w ?? 1, d: k.d ?? 1, hp: k.hp ?? 0, v: 0, shake: 0, ...o };
    this.things.push(t);
    for (let j = 0; j < t.d; j++) for (let i = 0; i < t.w; i++) this.cells.set((y + j) * this.w + x + i, t);
    return t;
  }
  drop(t) { this.things = this.things.filter((q) => q !== t); for (let j = 0; j < t.d; j++) for (let i = 0; i < t.w; i++) if (this.thing(t.x + i, t.y + j) === t) this.cells.delete((t.y + j) * this.w + t.x + i); }
  /** Can a pair of feet not stand here? flying: only cliffs and walls count. */
  solid(x, y, flying = false) {
    if (this.exit(x, y)) return false;
    const g = this.at(x, y), t = this.thing(x, y);
    if (g === BANK || g === VOID || (t && KINDS[t.kind].wall)) return true;
    return !flying && (g === SEA || !!(t && KINDS[t.kind].solid));
  }
  exit(x, y) { return this.exits.find((e) => (e.side === 'w' ? x < 0 : e.side === 'e' ? x >= this.w : e.side === 's' ? y >= this.h : y < 0) && (e.side === 'w' || e.side === 'e' ? y >= e.from && y < e.from + e.size : x >= e.from && x < e.from + e.size)); }
  /** Nearest tile to land on. */
  refuge(px, py) {
    const X = Math.floor(px / T), Y = Math.floor(py / T);
    let best = null, d0 = Infinity;
    for (let r = 0; r < 14 && (!best || r * T < d0 + T); r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r || this.at(X + i, Y + j) === VOID || this.solid(X + i, Y + j)) continue;
      const x = (X + i + 0.5) * T, y = (Y + j + 0.7) * T, d = Math.hypot(x - px, y - py);
      if (d < d0) { d0 = d; best = [x, y]; }
    }
    return best;
  }

  // --- The picture --------------------------------------------------------------------------------------
  paint(art) {
    this.art = art;
    if (this.inside) { this.picture = art.room[this.seat]; return; }
    this.picture = Object.assign(document.createElement('canvas'), { width: this.w * T, height: this.h * T });
    this.pen = this.picture.getContext('2d');
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this.tile(x, y);
  }
  forget() { this.picture = this.pen = null; this.drops.length = this.bits.length = this.falls.length = this.balls.length = this.prints.length = 0; }
  touch(x, y) { if (this.pen) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (this.at(x + i, y + j) !== VOID) this.tile(x + i, y + j); }
  tile(x, y) {
    const { art, pen: g } = this, k = this.at(x, y), X = x * T, Y = y * T, h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 4;
    g.clearRect(X, Y, T, T);
    if (k === SEA) { this.lap(g, x, y, k, h); return; }
    const set = art.land[NAME[k]], extra = art.specks[NAME[k]];
    g.drawImage(set.length > 15 ? set[(x % 4) + (y % 4) * 4] : set[h % set.length], X, Y);
    if (extra && k !== BANK && h % 6 === 0) g.drawImage(extra[(h >> 4) % extra.length], X, Y);
    if (k === BANK) {
      g.fillStyle = 'rgba(120,150,210,0.16)'; g.fillRect(X, Y, T, T);
      if (this.at(x, y + 1) !== BANK && this.at(x, y + 1) !== VOID) g.drawImage(art.land.cliff[h % 3], X, Y);
      else for (const [i, j] of [[-1, 0], [1, 0], [0, -1]]) if (this.at(x + i, y + j) < BANK) for (let q = 0; q < T; q++) { // the rim of the ledge: a soft, uneven roll of snow
        const at = (i ? y : x) * T + q, o = Math.round(2 + 1.3 * Math.sin(at * 0.31) + 1.1 * Math.sin(at * 0.83 + 1)), dot = (n, c) => { g.fillStyle = c; if (i) g.fillRect(i < 0 ? X + n : X + T - 1 - n, Y + q, 1, 1); else g.fillRect(X + q, Y + n, 1, 1); };
        dot(o, 'rgba(120,140,205,0.5)'); dot(o + 1, 'rgba(255,255,255,0.75)'); dot(o + 2, 'rgba(255,255,255,0.4)'); if (at % 3) dot(Math.max(0, o - 1), 'rgba(120,140,205,0.2)');
      }
      return;
    }
    this.lap(g, x, y, k, h);
    if (this.at(x, y - 1) === BANK) { g.drawImage(art.land.cliff[((Math.imul(x, 73856093) ^ Math.imul(y - 1, 19349663)) >>> 4) % 3], 0, T, T, 6, X, Y, T, 6); g.fillStyle = 'rgba(40,50,100,0.28)'; g.fillRect(X, Y + 6, T, 3); }
  }
  lap(g, x, y, k, h) {
    const { fringe } = this.art, X = x * T, Y = y * T, over = (i, j) => { const o = this.at(x + i, y + j), m = o === BANK ? SNOW : o; return LAPS.includes(m) && RANK[m] > RANK[k] && !(o === BANK && j < 0) ? m : -1; }, near = SIDES.map(([i, j]) => over(i, j));
    for (const m of [SAND, EARTH, SNOW]) {
      const set = fringe[NAME[m]];
      near.forEach((o, s) => { if (o === m) g.drawImage(set[s + (((h >> s) & 1) << 3)], X, Y); });
      CORNERS.forEach(([i, j], c) => { if (over(i, j) === m && near[c === 0 || c === 3 ? 0 : 2] !== m && near[c < 2 ? 1 : 3] !== m) g.drawImage(set[4 + c], X, Y); });
    }
  }

  // --- Saving ---------------------------------------------------------------------------------------------
  pack() { return { g: String.fromCharCode(...this.ground.map((v) => v + 48)), t: this.things.filter((t) => !t.fixed).map((t) => [t.kind, t.x, t.y, t.hp, t.v, t.stage ?? 0, t.seat ?? 0]) }; }
  unpack(d) {
    for (let i = 0; i < this.ground.length; i++) this.ground[i] = (d.g.charCodeAt(i) || 48) - 48;
    for (const t of this.things.filter((q) => !q.fixed)) this.drop(t);
    for (const [kind, x, y, hp, v, stage, seat] of d.t) if (KINDS[kind]) this.put(kind, x, y, { hp, v, stage, seat });
  }
}

const wobble = (x, s) => Math.round(1.6 * Math.sin(x * 0.31 + s) + 1.1 * Math.sin(x * 0.83 + s * 2));
/** Snowy banks all round, with trees on top so nobody wonders what is behind. */
function frame(R, r, [n, e, s, w]) {
  for (let x = 0; x < R.w; x++) for (let y = 0; y < R.h; y++) if (y < n + Math.max(0, wobble(x, 1)) || y >= R.h - s - Math.max(0, wobble(x, 4)) || x < w + Math.max(0, wobble(y, 2)) || x >= R.w - e - Math.max(0, wobble(y, 6))) R.ground[y * R.w + x] = BANK;
}
function woods(R, r) { for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) if (R.at(x, y) === BANK && R.at(x, y + 1) === BANK && (x + y) % 2 === 0 && r() < 0.86) R.put('fir', x, y, { fixed: true, v: Math.floor(r() * 3) }); }
/** Open a way through the bank. */
function gate(R, side, from, size, to, back) {
  for (let k = 0; k < size; k++) for (let i = 0; i < 6; i++) { const [x, y] = side === 'w' ? [i, from + k] : side === 'e' ? [R.w - 1 - i, from + k] : side === 'n' ? [from + k, i] : [from + k, R.h - 1 - i]; if (R.at(x, y) === BANK || i < 4) R.ground[y * R.w + x] = PATH; }
  if (to) R.exits.push({ side, from, size, to, back }); else {
    const [x, y] = side === 'e' ? [R.w - 3, from] : [from, 2];
    if (side === 'e') for (let k = 0; k < size; k++) R.put('barrier', R.w - 2, from + k, { fixed: true, w: 2, slim: true, says: side }); else R.put('barrier', x, y, { fixed: true, says: side });
  }
}
const road = (R, pts) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let k = 0; k <= n; k++) { const x = Math.round(x0 + ((x1 - x0) * k) / n), y = Math.round(y0 + ((y1 - y0) * k) / n); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (R.at(x + a, y + b) !== BANK) R.ground[(y + b) * R.w + x + a] = PATH; } } };

export const SPOT = { nougat: [13, 25], sack: [16, 25], farmGate: 27, beachGate: 20, fire: [20, 14], tent: [21, 11], boat: [6, 19] };
const MAKE = {
  /** Four thousand steps of snow, more or less: 64 by 50 tiles. */
  farm(seed) {
    const R = new Region('farm', 64, 50), r = rng(seed);
    frame(R, r, [3, 2, 2, 2]);
    // The frozen stream runs from the northern gate down to a pond
    for (let y = 2; y < 16; y++) for (let i = 0; i < 3; i++) { const x = 51 + Math.round(1.4 * Math.sin(y * 0.6)) + i; R.ground[y * R.w + x] = ICE; }
    for (let y = 10; y < 23; y++) for (let x = 42; x < 62; x++) if (((x - 52) / 7) ** 2 + ((y - 16.5) / 4.2) ** 2 + (noise(x / 3, y / 3, 9) - 0.5) * 0.5 < 1 && R.at(x, y) !== BANK) R.ground[y * R.w + x] = ICE;
    gate(R, 'w', SPOT.farmGate, 3, 'beach', SPOT.beachGate); gate(R, 'e', 27, 3); gate(R, 'n', 42, 3);
    road(R, [[2, 28], [14, 28], [22, 27], [34, 29], [46, 28], [62, 28]]); road(R, [[42, 4], [43, 14], [41, 22], [42, 28]]);
    woods(R, r);
    for (const [k, x, y, o] of [['sack', ...SPOT.sack], ['sign', 6, 26, { says: 'farm' }], ['lamp', 10, 25], ['lamp', 19, 25], ['lamp', 40, 26], ['sign', 45, 26, { says: 'cross' }], ['fir', 8, 24, { v: 3 }], ['lamp', 6, 30]]) R.put(k, x, y, { fixed: true, ...o });
    const calm = (x, y) => Math.max(0, 1 - Math.hypot((x - 13) / 9, (y - 26) / 5)) + 0.75 * Math.max(0, 1 - Math.hypot((x - 29) / 9, (y - 18) / 7));
    for (let y = 1; y < R.h - 1; y++) for (let x = 1; x < R.w - 1; x++) {
      if (R.at(x, y) !== SNOW || R.thing(x, y) || SIDES.some(([i, j]) => [PATH, BANK].includes(R.at(x + i, y + j)))) continue;
      const q = calm(x, y), wood = noise(x / 6, y / 6, 21), u = r();
      if (q > 0.45) continue;
      const k = 1 - q;
      if (u < k * (wood > 0.55 ? 0.24 : 0.045) && !(R.thing(x - 1, y)?.kind === 'fir' && R.thing(x, y - 1)?.kind === 'fir')) R.put('fir', x, y, { v: Math.floor(r() * 3) });
      else if (u > 1 - 0.032 * k) R.put('stone', x, y, { v: Math.floor(r() * 2) }); else if (u > 1 - 0.062 * k) R.put('bush', x, y); else if (u > 1 - 0.074 * k) R.put('log', x, y);
    }
    return R;
  },
  /** The western beach, where the boat ran aground. */
  beach(seed) {
    const R = new Region('beach', 38, 42), r = rng(seed + 5);
    frame(R, r, [3, 3, 2, 0]);
    const shore = (y) => 9 + 1.8 * Math.sin(y * 0.22 + 0.6) + 0.9 * Math.sin(y * 0.53);
    R.shore = shore;
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) { const d = x - shore(y); if (d < 0) R.ground[y * R.w + x] = SEA; else if (d < 9 + 2 * Math.sin(y * 0.4 + 2) && R.at(x, y) !== BANK) R.ground[y * R.w + x] = SAND; }
    gate(R, 'e', SPOT.beachGate, 3, 'farm', SPOT.farmGate); gate(R, 'n', 16, 3);
    road(R, [[36, 21], [28, 21], [23, 20]]);
    woods(R, r);
    for (const [k, x, y, o] of [['boat', ...SPOT.boat], ['tent', ...SPOT.tent], ['fire', ...SPOT.fire], ['crate', 25, 12], ['crate', 26, 12], ['sign', 31, 19, { says: 'beach' }], ['lamp', 29, 18], ['lamp', 33, 24]]) R.put(k, x, y, { fixed: true, ...o });
    for (const [x, y] of [[15, 8], [19, 27], [15, 33], [22, 36], [17, 38], [24, 6], [13, 28]]) if (!R.solid(x, y)) R.put('palm', x, y, { fixed: true });
    for (let y = 4; y < R.h - 3; y++) for (let x = 1; x < R.w - 3; x++) {
      if (R.thing(x, y) || Math.hypot(x - 20, y - 17) < 7 || Math.hypot(x - 15, y - 22) < 5) continue;
      const g = R.at(x, y), u = r();
      if (g === SAND) { if (u < 0.02) R.put('drift', x, y); } else if (g === SNOW && x < 31) { if (u < 0.05) R.put('fir', x, y, { v: Math.floor(r() * 3) }); else if (u < 0.075) R.put('stone', x, y, { v: 1 }); else if (u < 0.1) R.put('bush', x, y); }
    }
    for (const [kind, n, wide] of [['urchin', 4, 4], ['shell', 3, 9]]) for (let k = 0, left = n; k < 400 && left; k++) { const y = 4 + Math.floor(r() * (R.h - 8)), x = Math.ceil(shore(y)) + Math.floor(r() * wide); if (R.at(x, y) === SAND && !R.thing(x, y) && Math.hypot(x - 14, y - 21) > 5) { R.put(kind, x, y); left--; } }
    return R;
  },
  home(seat) {
    const R = new Region(`home${seat}`, ROOM.w, ROOM.h);
    Object.assign(R, { inside: true, seat });
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) R.ground[y * R.w + x] = y > 2 && y < 9 && x > 0 && x < 12 ? WOOD : VOID;
    R.ground[9 * R.w + 6] = WOOD;
    R.exits.push({ side: 's', from: 6, size: 1, to: 'farm', door: seat });
    R.put('bed', 1, 3, { fixed: true }); R.put('stove', 4, 3, { fixed: true }); R.put('chest', 9, 3, { fixed: true }); R.put('tree', 11, 3, { fixed: true });
    return R;
  },
};
export const make = (name, seed) => (name.startsWith('home') ? MAKE.home(Number(name[4])) : MAKE[name](seed));

/** What a night does to a place. */
export function overnight(R, r = Math.random) {
  if (R.inside) return;
  const free = (g) => { for (let k = 0; k < 60; k++) { const x = 2 + Math.floor(r() * (R.w - 4)), y = 3 + Math.floor(r() * (R.h - 6)); if (R.at(x, y) === g && !R.thing(x, y) && !SIDES.some(([i, j]) => R.at(x + i, y + j) === PATH)) return [x, y]; } return null; };
  for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
    const g = R.at(x, y), t = R.thing(x, y);
    if (t?.kind === 'crop') { t.stage = Math.min(4, Math.max(1, t.stage) + 1); continue; }
    if (t) continue;
    if (g === EARTH && r() < 0.45) R.set(x, y, SNOW); else if (g === SOIL && r() < 0.12) R.set(x, y, EARTH);
  }
  const grow = R.name === 'beach' ? [['shell', SAND, 4 - R.things.filter((t) => t.kind === 'shell').length], ['drift', SAND, 1], ['urchin', SAND, 5 - R.things.filter((t) => t.kind === 'urchin').length]] : [['bush', SNOW, 3 - Math.floor(R.things.filter((t) => t.kind === 'bush').length / 30)], ['log', SNOW, 1], ['stone', SNOW, 1]];
  for (const [kind, g, n] of grow) for (let i = 0; i < n; i++) { const at = free(g); if (at) R.put(kind, ...at); }
}
