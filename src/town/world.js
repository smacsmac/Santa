// The island, one region at a time. A region is a grid of ground and a list of
// things; its picture only exists while somebody is there to look at it.
//
//          river             (more to come: the mines behind the forest,
//   beach | farm | forest     a town, and the beach in the north)
import { rng, noise } from '../core/pix.js';
import { T, ROOM } from '../art/town.js';
import { SHOP, INN } from '../art/river.js';
import { CASTLE, PANES } from '../art/court.js';
import { HOUSES } from '../art/city.js';
import { BARN } from '../art/reindeer.js';
import { ROOM2 } from '../art/home.js';
import { CAVE, within } from '../art/cave.js';
import { MINE, within as dug } from '../art/mine.js';
import { dyed } from './folk.js';

export { T };
export const SNOW = 0, EARTH = 1, SOIL = 2, PATH = 3, SAND = 4, SEA = 5, ICE = 6, BANK = 7, WOOD = 8, VOID = 9, WATER = 10, DECK = 11, STREET = 12;
const NAME = ['snow', 'earth', 'soil', 'path', 'sand', null, 'ice', 'snow', 'wood', null, null, null, 'street'];
const RANK = [6, 5, 2, 3, 4, 0, 1, 6, 9, 9, 0, 0, 3], LAPS = [SNOW, EARTH, SAND]; // whoever ranks higher laps over the other
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]], CORNERS = [[1, -1], [1, 1], [-1, 1], [-1, -1]];

/** Running water, with or without planks over it. */
export const wet = (g) => g === WATER || g === DECK;

/**
 * What can stand on the ground. w, d: tiles it covers; hp and tools: what it
 * takes to clear it; gives: [item, least, most]; wide: how far its picture reaches.
 * loose: feet pick it up; low: reindeer jump over it; fruit: what it bears when it
 * is ripe, and nights: how long until it does so again; back: whoever takes it
 * away gets everything back that went into it.
 */
export const KINDS = {
  fir: { hp: 4, tools: ['axe', 'saber'], gives: ['wood', 3, 5], solid: true, high: true, hit: 'chop' },
  stone: { hp: 2, tools: ['pick', 'saber'], gives: ['stone', 2, 3], solid: true, low: true, hit: 'clink' },
  bush: { hp: 1, tools: ['saber', 'axe'], gives: ['holly', 1, 2], solid: true, low: true, hit: 'swish' },
  log: { hp: 2, tools: ['axe', 'saber'], gives: ['wood', 2, 3], solid: true, low: true, hit: 'chop' },
  drift: { hp: 1, tools: ['axe', 'saber'], gives: ['wood', 1, 2], solid: true, low: true, hit: 'chop' },
  shell: { gives: ['shell', 1, 1], loose: true }, urchin: { hp: 1, tools: ['saber', 'shovel', 'pick', 'axe', 'hoe'], hurts: true, hit: 'pop' },
  crop: {}, igloo: { w: 3, d: 3, solid: true, high: true, door: 1 }, igloo2: { w: 5, d: 4, solid: true, high: true, door: 2 }, palm: { hp: 4, tools: ['axe', 'saber'], gives: ['wood', 2, 3], solid: true, high: true, hit: 'chop' }, lamp: { hp: 2, tools: ['axe', 'pick'], gives: ['wood', 3, 3], solid: true, hit: 'chop' }, sign: { solid: true, use: true }, barrier: { w: 3, solid: true, wall: true, use: true },
  crate: { solid: true }, tent: { w: 3, solid: true, use: true, high: true }, fire: { solid: true }, sack: { solid: true, use: true }, boat: { w: 7, d: 2, solid: true, use: true },
  nougat: { solid: true, use: true }, camper: { solid: true, use: true }, chest: { solid: true, use: true }, bed: { w: 2, d: 2, solid: true, use: true }, stove: { solid: true, use: true }, tree: { solid: true, use: true },
  shop: { w: 7, d: 3, solid: true, high: true, door: 3 }, inn: { w: 9, d: 4, solid: true, high: true, door: 4 }, bridge: { w: 9, d: 3 }, railing: { w: 9 }, pier: { w: 4, d: 2 },
  barrel: { solid: true }, bench: { w: 2, hp: 2, tools: ['axe'], gives: ['wood', 6, 6], solid: true, hit: 'chop' }, board: { solid: true, use: true }, snowman: { hp: 1, tools: ['shovel', 'axe', 'pick'], gives: ['snow', 6, 8], solid: true, use: true, hit: 'puff' }, table: { w: 2, solid: true }, guest: { solid: true, use: true }, walrus: { solid: true, use: true }, cook: { solid: true, use: true },
  desk: { w: 6, solid: true, wall: true, use: true }, counter: { w: 7, solid: true, wall: true, use: true }, oven: { w: 3, solid: true, wall: true, use: true }, tank: { w: 6, solid: true, wall: true, use: true },
  // In a bigger igloo
  hearth: { w: 3, solid: true, wall: true, use: true }, books: { w: 2, solid: true, wall: true, use: true }, dresser: { w: 2, solid: true, wall: true, use: true }, armchair: { w: 2, solid: true, use: true }, station: { solid: true, use: true },
  // The forest
  birch: { hp: 3, tools: ['axe', 'saber'], gives: ['wood', 2, 4], solid: true, high: true, hit: 'chop' }, stump: { hp: 3, tools: ['axe', 'saber'], gives: ['wood', 2, 3], solid: true, low: true, hit: 'chop' },
  floss: { hp: 4, tools: ['axe', 'saber'], gives: ['wood', 1, 2], solid: true, high: true, fruit: ['floss', 1, 2], nights: 1, hit: 'chop' }, berries: { solid: true, low: true, fruit: ['berry', 2, 3], nights: 2 }, fern: { hp: 1, tools: ['saber', 'axe', 'hoe'], hit: 'swish' },
  shroom: { gives: ['shroom', 1, 1], loose: true }, moon: { gives: ['moon', 1, 1], loose: true }, snowdrop: { gives: ['snowdrop', 1, 1], loose: true }, bloom: { gives: ['bloom', 1, 1], loose: true }, cone: { gives: ['cone', 1, 1], loose: true }, herb: { gives: ['mint', 1, 1], loose: true },
  ore: { hp: 3, tools: ['pick', 'saber'], gives: ['copper', 1, 2], solid: true, hit: 'clink' }, oak: { w: 5, d: 3, solid: true, high: true, use: true }, squirrel: { solid: true, use: true }, mine: { w: 4, d: 2, solid: true, wall: true, use: true, door: [1, 2] },
  boards: { w: 2, solid: true, wall: true, use: true }, deep: { w: 4, solid: true, wall: true, use: true }, rift: { w: 3, solid: true, wall: true, use: true }, pitlamp: {}, picks: { w: 2, solid: true, use: true }, specs: { solid: true, use: true }, logseat: { solid: true, use: true },
  // The middle of town, and the great hall
  castle: { w: 21, d: 9, solid: true, high: true, door: [9, 10, 11] }, house: { w: 7, d: 3, solid: true, high: true, use: true }, bigtree: { w: 5, d: 2, solid: true, high: true, use: true }, gaslamp: { solid: true }, hedge: { w: 2, solid: true, low: true }, basin: { w: 5, d: 2, solid: true, use: true }, stall: { w: 4, d: 2, solid: true, high: true, use: true },
  swan: { w: 2, solid: true, use: true }, icestar: { w: 2, solid: true, use: true }, choir: { w: 4, solid: true, use: true }, guard: { solid: true, use: true },
  pillar: { solid: true, high: true }, throne: { w: 4, solid: true, wall: true, use: true }, fireplace: { w: 5, solid: true, wall: true, use: true }, sofa: { w: 4, solid: true, use: true }, bar: { w: 8, solid: true, wall: true, use: true }, stool: { solid: true }, punch: { w: 2, solid: true, use: true }, chandelier: {},
  // What Nougat builds besides houses
  press: { w: 2, hp: 3, tools: ['axe', 'pick'], back: true, solid: true, use: true, hit: 'clink' }, trunk: { hp: 3, tools: ['axe'], back: true, solid: true, use: true, hit: 'chop' }, fence: { hp: 1, tools: ['axe', 'saber'], back: true, solid: true, low: true, hit: 'chop' },
  planter: { w: 2, hp: 2, tools: ['axe'], back: true, solid: true, low: true, hit: 'chop' }, birdhouse: { hp: 2, tools: ['axe'], back: true, solid: true, hit: 'chop' }, fountain: { w: 2, d: 2, hp: 4, tools: ['pick'], back: true, solid: true, use: true, hit: 'clink' },
  // A secret
  cave: { w: 4, d: 2, solid: true, high: true, door: [1, 2] }, blaze: { w: 4, d: 2, solid: true, use: true }, perch: { solid: true, use: true }, mural: { w: 11, solid: true, wall: true, use: true }, spring: { w: 5, d: 3, solid: true, use: true }, cot: { w: 2, solid: true, use: true },
  crystal: { solid: true }, crystal2: { solid: true }, glowcap: { solid: true }, tooth: { solid: true },
  hitch: { solid: true, use: true }, stable: { w: 6, d: 4, solid: true, high: true, door: [2, 3] }, bale: { w: 2, solid: true, use: true }, trough: { w: 2, solid: true, use: true },
};
/** Everything that falls over when it is cut. No tree is so much a part of the place that an axe would not do: see Region.gone. */
export const TREES = new Set(['fir', 'birch', 'palm', 'floss']);
/** May somebody take it away? */
export const loose = (t) => !t.fixed || TREES.has(t.kind);
/** Does this tool do anything to this thing? */
export const works = (id, t) => { const k = t && KINDS[t.kind]; return !!k && !(t.grow > 0) && (t.kind === 'chest' || (id === 'saber' && t.kind === 'crop' && ripe(t)) || (!!k.hp && loose(t) && k.tools.includes(id))); };
/** And to this kind of ground? */
export const digs = (id, g, farm) => (id === 'shovel' ? g === SNOW || g === SOIL || g === SAND : id === 'hoe' ? g === SNOW || (g === EARTH && farm) : id === 'pick' && (g === SOIL || g === ICE));
export const BARE = new Set(['fir', 'stone', 'bush', 'log', 'drift']); // may be cleared away to make room for a house
/** What can be sown; a crop remembers its number here in v. again: how long until the same plant is ripe once more. */
export const CROPS = [{ seed: 'seeds', gives: 'cane', nights: 3, puff: '#ff90a8' }, { seed: 'mintseed', gives: 'mint', nights: 2, puff: '#90e8c8' }, { seed: 'strawseed', gives: 'straw', nights: 3, again: 2, puff: '#ff8080' }, { seed: 'pumpseed', gives: 'pumpkin', nights: 4, puff: '#ffb050' }];
export const cropOf = (id) => CROPS.findIndex((c) => c.seed === id);
/** Ready to be picked? Four is ripe, whatever it is. */
export const ripe = (t) => (t.kind === 'crop' || !!KINDS[t.kind].fruit) && t.stage >= 4;

export class Region {
  constructor(name, w, h) { Object.assign(this, { name, w, h, ground: new Uint8Array(w * h), cells: new Map(), things: [], fixed: [], drops: [], bits: [], falls: [], balls: [], prints: [], hearts: [], rays: [], sparks: [], exits: [], gone: new Map(), picture: null, inside: false }); } // gone: trees that belong to the place, but have been cut; where, and which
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
  /** The same for a tree, which is remembered if it was here from the beginning. */
  cut(t) { if (t.fixed) this.gone.set(t.y * this.w + t.x, { kind: t.kind, v: t.v }); this.drop(t); }
  /** Some of them come back overnight. */
  regrow(k, r = Math.random) { for (const [i, q] of this.gone) { const x = i % this.w, y = Math.floor(i / this.w); if (!this.thing(x, y) && r() < k) { this.gone.delete(i); this.put(q.kind, x, y, { fixed: true, v: q.v, stage: 0 }); } } }
  /** Can a pair of feet not stand here? flying: only cliffs and walls count. */
  solid(x, y, flying = false) {
    if (this.exit(x, y)) return false;
    const g = this.at(x, y), t = this.thing(x, y);
    if (g === BANK || g === VOID || (t && KINDS[t.kind].wall)) return true;
    return !flying && (g === SEA || g === WATER || !!(t && KINDS[t.kind].solid));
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
    if (this.inside) { this.picture = art.halls[this.name] ?? (this.big ? dyed(art.room2, this.seat) : art.room[this.seat]) ?? dyed(art.room[0], this.seat); return; }
    this.picture = Object.assign(document.createElement('canvas'), { width: this.w * T, height: this.h * T });
    this.pen = this.picture.getContext('2d');
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this.tile(x, y);
  }
  /** For whoever sees further than this region reaches: the same woods, a little deeper. side: -1 in the west, 1 in the east. */
  verge(g, side) {
    if (side < 0 && this.shore) return; // nothing but the sea
    const { art, h } = this, W = 14, c = ((this.verges ??= {})[side] ??= (() => {
      const c = Object.assign(document.createElement('canvas'), { width: W * T, height: h * T }), q = c.getContext('2d'), X = side < 0 ? -W : this.w, way = this.exits.filter((e) => e.side === (side < 0 ? 'w' : 'e')), open = (y) => way.some((e) => y >= e.from && y < e.from + e.size);
      const hash = (x, y) => (Math.imul(x + 99, 73856093) ^ Math.imul(y + 99, 19349663)) >>> 4;
      for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { const set = art.land[open(y) ? 'path' : 'snow'], n = hash(X + x, y); q.drawImage(set.length > 15 ? set[((X + x + 400) % 4) + (y % 4) * 4] : set[n % set.length], x * T, y * T); if (!open(y)) { q.fillStyle = 'rgba(120,150,210,0.16)'; q.fillRect(x * T, y * T, T, T); } }
      for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) if ((X + x + y + 400) % 2 === 0 && hash(X + x, y) % 100 < 86 && !open(y) && !open(y + 1) && !open(y + 2)) { const f = art.town[`fir${hash(X + x, y) % 3}`]; q.drawImage(f.img, Math.round((x + 0.5) * T - f.x), Math.round((y + 1) * T - 2 - f.y)); }
      return c;
    })());
    g.drawImage(c, side < 0 ? -W * T : this.w * T, 0);
  }
  forget() { this.picture = this.pen = null; this.drops.length = this.bits.length = this.falls.length = this.balls.length = this.prints.length = this.hearts.length = this.rays.length = this.sparks.length = 0; }
  touch(x, y) { if (this.pen) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (this.at(x + i, y + j) !== VOID) this.tile(x + i, y + j); }
  tile(x, y) { this.square(x, y); if (this.banks) this.bankside(x, y); }
  /** Where a stream runs, the ground is cut away along a smooth line, one row of pixels at a time. */
  bankside(x, y) {
    const { art, pen: g } = this, X = x * T, Y = y * T, ice = art.land.ice[(x % 4) + (y % 4) * 4];
    for (let j = 0; j < T; j++) {
      const v = Y + j, q = this.banks[v];
      if (!q || q[1] < X - 2 || q[0] > X + T + 2) continue;
      const [l, r, c] = q, a = Math.max(X, l), b = Math.min(X + T, r), dot = (u, col) => { if (u >= X && u < X + T) { g.fillStyle = col; g.fillRect(u, v, 1, 1); } };
      if (b > a) g.clearRect(a, v, b - a, 1);
      for (const [p, e] of c * 2 >= r - l ? [[l, r]] : c > 0 ? [[l, l + c], [r - c, r]] : []) { const m = Math.max(X, p), n = Math.min(X + T, e); if (n > m) g.drawImage(ice, m - X, j, n - m, 1, m, v, n - m, 1); }
      dot(l - 1, '#ffffff'); dot(l - 2, 'rgba(190,208,238,0.8)'); dot(r, '#ffffff'); dot(r + 1, 'rgba(190,208,238,0.8)');
      dot(l, 'rgba(56,84,150,0.85)'); dot(l + 1, 'rgba(40,70,140,0.5)'); dot(l + 2, 'rgba(40,70,140,0.25)'); dot(r - 1, 'rgba(56,84,150,0.7)'); dot(r - 2, 'rgba(40,70,140,0.35)');
      if (c > 2 && c * 2 < r - l) for (const [u, s] of [[l + c, 1], [r - c - 1, -1]]) { dot(u - s, '#ffffff'); dot(u, 'rgba(20,44,104,0.5)'); dot(u + s, 'rgba(20,44,104,0.25)'); }
    }
  }
  square(x, y) {
    const { art, pen: g } = this, k = this.banks && (wet(this.at(x, y)) || this.at(x, y) === ICE) ? SNOW : this.at(x, y), X = x * T, Y = y * T, h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 4;
    g.clearRect(X, Y, T, T);
    if (k === SEA || k === DECK) { this.lap(g, x, y, k, h); return; }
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
  pack() { return { g: String.fromCharCode(...this.ground.map((v) => v + 48)), t: this.things.filter((t) => !t.fixed).map((t) => [t.kind, t.x, t.y, t.hp, t.v, t.stage ?? 0, t.seat ?? 0, ...(t.n ? [t.n] : [])]), ...(this.gone.size ? { x: [...this.gone.keys()] } : {}) }; }
  unpack(d) {
    for (let i = 0; i < Math.min(d.g.length, this.ground.length); i++) this.ground[i] = (d.g.charCodeAt(i) || 48) - 48;
    for (const t of this.things.filter((q) => !q.fixed)) this.drop(t);
    for (const i of d.x ?? []) { const t = this.cells.get(i); if (t?.fixed && TREES.has(t.kind)) this.cut(t); }
    for (const [kind, x, y, hp, v, stage, seat, n] of d.t) if (KINDS[kind] && !this.thing(x, y)?.fixed) this.put(kind, x, y, { hp: hp || KINDS[kind].hp || 0, v, stage, seat, ...(n ? { n } : {}) });
    this.mend?.(d.g.length < this.ground.length); // what has been added to this place since
  }
}

/** An empty room with its way out at the bottom, `door` tiles wide. */
function hall(name, { w, h }, door, to = 'river') {
  const R = new Region(name, w, h), x = (w - door) / 2;
  R.inside = R.hall = true; R.ground.fill(VOID);
  for (let i = 0; i < door; i++) R.ground[(h - 1) * w + x + i] = WOOD;
  R.exits.push({ side: 's', from: x, size: door, to, door: name });
  return R;
}
const wobble = (x, s) => Math.round(1.6 * Math.sin(x * 0.31 + s) + 1.1 * Math.sin(x * 0.83 + s * 2));
/** Snowy banks all round, with trees on top so nobody wonders what is behind. */
function frame(R, r, [n, e, s, w]) {
  for (let x = 0; x < R.w; x++) for (let y = 0; y < R.h; y++) if (y < n + Math.max(0, wobble(x, 1)) || y >= R.h - s - Math.max(0, wobble(x, 4)) || x < w + Math.max(0, wobble(y, 2)) || x >= R.w - e - Math.max(0, wobble(y, 6))) R.ground[y * R.w + x] = BANK;
}
function woods(R, r) { for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) if (R.at(x, y) === BANK && R.at(x, y + 1) === BANK && (x + y) % 2 === 0 && r() < 0.86) R.put('fir', x, y, { fixed: true, v: Math.floor(r() * 3) }); }
const breach = (R, side, from, size) => { for (let k = 0; k < size; k++) for (let i = 0; i < 6; i++) { const [x, y] = side === 'w' ? [i, from + k] : side === 'e' ? [R.w - 1 - i, from + k] : side === 'n' ? [from + k, i] : [from + k, R.h - 1 - i]; if (R.at(x, y) === BANK || i < 4) R.ground[y * R.w + x] = PATH; } };
/** Open a way through the bank. */
function gate(R, side, from, size, to, back) {
  breach(R, side, from, size);
  if (to) R.exits.push({ side, from, size, to, back }); else {
    const [x, y] = side === 'e' ? [R.w - 3, from] : [from, 2];
    if (side === 'e') for (let k = 0; k < size; k++) R.put('barrier', R.w - 2, from + k, { fixed: true, w: 2, slim: true, says: side }); else R.put('barrier', x, y, { fixed: true, says: side });
  }
}
const road = (R, pts) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let k = 0; k <= n; k++) { const x = Math.round(x0 + ((x1 - x0) * k) / n), y = Math.round(y0 + ((y1 - y0) * k) / n); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (R.at(x + a, y + b) !== BANK) R.ground[(y + b) * R.w + x + a] = PATH; } } };

/** The same for a road that is newer than the saved game: whatever has grown there makes way. */
function lane(R, side, from, size, pts) {
  breach(R, side, from, size); road(R, pts);
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), out = { n: [0, -9, 0, 0], s: [0, 0, 0, 9], w: [-9, 0, 0, 0], e: [0, 0, 9, 0] }[side];
  for (let y = Math.max(0, Math.min(...ys) - 1 + out[1]); y <= Math.min(R.h - 1, Math.max(...ys) + 2 + out[3]); y++) for (let x = Math.max(0, Math.min(...xs) - 1 + out[0]); x <= Math.min(R.w - 1, Math.max(...xs) + 2 + out[2]); x++) { const t = R.at(x, y) === PATH && R.thing(x, y); if (t && !t.fixed) R.drop(t); }
}

export const SPOT = { nougat: [13, 25], sack: [16, 25], farmGate: 27, beachGate: 20, fire: [20, 14], tent: [21, 11], boat: [6, 19], riverRoad: 42, farmRoad: 20, shop: [8, 17], inn: [36, 23], bridge: [21, 28], pier: [7, 30], forestGate: 25, oak: [30, 15], squirrel: [35, 19], mine: [53, 8], riverTown: 11, forestTown: 38, townRiver: 46, townForest: 44, castle: [35, 20], bigtree: [43, 55], basin: [43, 37], rink: { x: 67, y: 28.5, rx: 8, ry: 5 }, cave: [28, 53] };
const RIVERWAY = [[38, 12], [44, 12], [51, 12]], WOODWAY = [[38, 22], [39, 14], [39, 3]];
/** Where the reindeer live: a hollow of grass south of the restaurant. */
export const MEADOW = { x: 43, y: 36.5, rx: 7, ry: 5 };
/** And the others, deeper in the woods: a clearing among birches. */
export const GLADE = { x: 48, y: 37, rx: 8, ry: 5 };
/** The frozen pond where the moon mushrooms grow, and the rocks with something shining in them. */
const POND = { x: 17, y: 37, rx: 6.5, ry: 4.2 }, ROCKS = { x: 53, y: 14.5, rx: 9, ry: 4.6 };
/** Behind the last trees of the farm: fourteen more rows, and a clearing in them. y: where the farm ends for everybody who does not know about it. */
export const DELL = { y: 50, rows: 14, x: 30.4, cy: 57.4, rx: 7.6, ry: 3.7, gap: 37 };
/** What grows there, and comes back. */
const DELLS = [['shroom', 25, 57], ['shroom', 34, 59], ['moon', 26, 59], ['snowdrop', 36, 57], ['bloom', 32, 60], ['shroom', 24, 58]];
/** Nobody builds in the clearing, or across the way to it. */
export const secret = (x, y) => y >= DELL.y - 2 || (y >= DELL.y - 5 && Math.abs(x - DELL.gap - 0.5) < 3);
const inRing = (q, x, y, more = 0) => ((x - q.x) / (q.rx + more)) ** 2 + ((y - q.y) / (q.ry + more)) ** 2;
/** Where the feet are after going in, and after coming out again. */
export const HALLS = { shop: { in: [7.5, 9.7], out: [SPOT.shop[0] + 3.5, SPOT.shop[1] + 3] }, inn: { in: [9, 11.7], out: [SPOT.inn[0] + 4.5, SPOT.inn[1] + 4] }, stable: { in: [7.5, 9.7] }, castle: { in: [CASTLE.w / 2, CASTLE.h - 1.3], out: [SPOT.castle[0] + 10.5, SPOT.castle[1] + 9] }, cave: { in: [CAVE.w / 2, CAVE.h - 1.3], out: [SPOT.cave[0] + 2, SPOT.cave[1] + 2] }, mine: { in: [MINE.w / 2, MINE.h - 1.3], out: [SPOT.mine[0] + 2, SPOT.mine[1] + 2] } }; // the stable stands wherever it was built
/** More forest in the south, with something in it. */
function deepen(R, r) {
  const { y: Y, rows, x: cx, cy, rx, ry, gap } = DELL, W = R.w, way = (y) => gap - (y > 51 ? 2 : y > 49 ? 1 : 0), ground = new Uint8Array(W * (Y + rows)).fill(BANK); ground.set(R.ground);
  Object.assign(R, { ground, h: Y + rows, dell: Y, open: 0 });
  for (let y = Y; y < R.h - 1; y++) for (let x = 1; x < W - 1; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + (noise(x / 2, y / 2, 5) - 0.5) * 0.36 < 1) ground[y * W + x] = SNOW;
  const [X, top] = SPOT.cave; for (let i = -1; i < 5; i++) for (let j = 0; j < 4; j++) ground[(top + j) * W + X + i] = SNOW;
  for (let i = -1; i < 3; i++) for (let j = 1; j < 3; j++) ground[(top + j + 1) * W + X + i + 1] = PATH;
  for (let y = Y; y < 57; y++) for (let i = 0; i < 2; i++) ground[y * W + way(y) + i] = SNOW;
  for (let y = Y - 1; y < R.h; y++) for (let x = 0; x < W; x++) if (R.at(x, y) === BANK && (R.at(x, y + 1) === BANK || y === R.h - 1) && (x + y) % 2 === 0 && !R.thing(x, y) && Math.abs(x - gap - 0.5) > (y < 52 ? 1.6 : 0) && r() < 0.9) R.put('fir', x, y, { fixed: true, v: Math.floor(r() * 3) });
  R.put('cave', X, top, { fixed: true }); for (const [k, x, y, v] of [['stump', 26, 56], ['fir', 24, 56, 3], ['log', 35, 60], ['stone', 27, 60, 1], ['lamp', 33, 55]]) if (R.at(x, y) === SNOW) R.put(k, x, y, { fixed: true, v });
  for (const [k, x, y] of DELLS) if (!R.thing(x, y)) R.put(k, x, y);
  // The way in, and the trees that hide it. Farms that are older than this get both the next time somebody comes home
  R.mend = (old = true) => {
    if (!old) return;
    if ([0, 1, 2].some((i) => ['igloo', 'stable'].includes(R.thing(gap - 1 + i, Y - 3)?.kind))) for (let x = gap - 5; x < gap + 7; x++) { if (R.thing(x, Y - 2)?.fixed) R.drop(R.thing(x, Y - 2)); if (R.at(x, Y - 2) === BANK) R.ground[(Y - 2) * W + x] = SNOW; } // somebody has built a home right in front of it: then one can walk round it
    for (let y = Y - 4; y < Y; y++) for (let x = gap - (y < Y - 2 ? 2 : 0); x < gap + (y < Y - 2 ? 4 : 2); x++) { for (const t of [R.thing(x, y)]) if (t?.fixed) R.drop(t); if (R.at(x, y) === BANK) R.ground[y * W + x] = SNOW; }
    for (let y = Y - 3; y < Y + 3; y++) for (let i = 0; i < 2; i++) { const x = way(y) + i; if (!R.thing(x, y) && R.at(x, y) === SNOW) R.put(y > Y ? (i ? 'fern' : 'bush') : 'fir', x, y, { v: Math.floor(r() * 3) }); }
  };
  R.mend();
}
const MAKE = {
  /** Four thousand steps of snow, more or less: 64 by 50 tiles. */
  farm(seed) {
    const R = new Region('farm', 64, 50), r = rng(seed);
    frame(R, r, [3, 2, 2, 2]);
    // The frozen stream runs from the northern gate down to a pond
    for (let y = 2; y < 16; y++) for (let i = 0; i < 3; i++) { const x = 51 + Math.round(1.4 * Math.sin(y * 0.6)) + i; R.ground[y * R.w + x] = ICE; }
    for (let y = 10; y < 23; y++) for (let x = 42; x < 62; x++) if (((x - 52) / 7) ** 2 + ((y - 16.5) / 4.2) ** 2 + (noise(x / 3, y / 3, 9) - 0.5) * 0.5 < 1 && R.at(x, y) !== BANK) R.ground[y * R.w + x] = ICE;
    gate(R, 'w', SPOT.farmGate, 3, 'beach', SPOT.beachGate); gate(R, 'e', 27, 3, 'forest', SPOT.forestGate); gate(R, 'n', SPOT.riverRoad, 3, 'river', SPOT.farmRoad);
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
    deepen(R, rng(seed + 31));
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
    const [px, py] = SPOT.pier;
    R.mend = () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const t = R.thing(px + i, py + j); if (t && !t.fixed) R.drop(t); if (R.at(px + i, py + j) === SEA) R.ground[(py + j) * R.w + px + i] = DECK; } for (const t of [...R.things]) if (t.kind === 'urchin' && Math.hypot(t.x - px - 4, t.y - py) < 5) R.drop(t); };
    for (const [k, x, y, o] of [['pier', px, py, { flip: true }], ['sign', px + 5, py - 1, { says: 'sea' }], ['barrel', px + 6, py + 1], ['boat', ...SPOT.boat], ['tent', ...SPOT.tent], ['fire', ...SPOT.fire], ['crate', 25, 12], ['crate', 26, 12], ['sign', 31, 19, { says: 'beach' }], ['lamp', 29, 18], ['lamp', 33, 24]]) R.put(k, x, y, { fixed: true, ...o });
    for (const [x, y] of [[15, 8], [19, 27], [15, 33], [22, 36], [17, 38], [24, 6], [13, 28]]) if (!R.solid(x, y)) R.put('palm', x, y, { fixed: true });
    for (let y = 4; y < R.h - 3; y++) for (let x = 1; x < R.w - 3; x++) {
      if (R.thing(x, y) || Math.hypot(x - 20, y - 17) < 7 || Math.hypot(x - 15, y - 22) < 5) continue;
      const g = R.at(x, y), u = r();
      if (g === SAND) { if (u < 0.02) R.put('drift', x, y); } else if (g === SNOW && x < 31) { if (u < 0.05) R.put('fir', x, y, { v: Math.floor(r() * 3) }); else if (u < 0.075) R.put('stone', x, y, { v: 1 }); else if (u < 0.1) R.put('bush', x, y); }
    }
    for (const [kind, n, wide] of [['urchin', 4, 4], ['shell', 3, 9]]) for (let k = 0, left = n; k < 400 && left; k++) { const y = 4 + Math.floor(r() * (R.h - 8)), x = Math.ceil(shore(y)) + Math.floor(r() * wide); if (R.at(x, y) === SAND && !R.thing(x, y) && Math.hypot(x - 14, y - 21) > 5) { R.put(kind, x, y); left--; } }
    R.mend();
    return R;
  },
  /** North of the farm: the stream, with a shop on one bank and a restaurant on the other. */
  river(seed) {
    const R = new Region('river', 54, 46), r = rng(seed + 11), bend = [[0, 26], [7, 26.4], [14, 29], [26, 24.6], [38, 29.5], [46, 31]];
    frame(R, r, [3, 2, 2, 2]);
    const mid = (y) => { let i = 1; while (i < bend.length - 1 && y > bend[i][0]) i++; const [a, x] = bend[i - 1], [b, z] = bend[i], k = (y - a) / (b - a); return x + (z - x) * (0.5 - 0.5 * Math.cos(Math.PI * k)); };
    R.mid = mid;
    // Left bank, right bank and how far the ice reaches in, for every row of pixels; the last few round it off
    const end = (R.h - 2) * T - 5;
    R.banks = Array.from({ length: end }, (_, v) => {
      const y = v / T, calm = Math.min(1, Math.max(0, (y - 5) / 2)), c = (mid(y) + 0.5) * T, half = (2.75 + 0.3 * Math.sin(y * 0.7) * calm) * T * Math.sqrt(1 - Math.max(0, 1 - (end - v) / 26) ** 2), rough = (s) => calm * (2 * Math.sin(v * 0.081 + s) + 1.3 * Math.sin(v * 0.23 + s * 3)), cold = Math.max(0, y - 33.4) * 7.6;
      return [Math.round(c - half + rough(1)), Math.round(c + half + rough(4)), Math.round(cold && cold + 3 * Math.sin(v * 0.11) + 1.6 * Math.sin(v * 0.31))].map((q, i) => (i > 1 ? Math.max(0, q) : q));
    });
    for (let x = 19; x < 34; x++) for (let y = 0; y < 8; y++) R.ground[y * R.w + x] = y < 5 ? BANK : SNOW; // the ledge the water falls from
    for (let y = 0; y < R.h - 2; y++) {
      // Mostly under water means water; mostly under ice means ice
      for (let x = 18; x < 40; x++) { let n = 0, open = 0; for (const j of [3, 9, 15]) { const [l, r, c] = R.banks[y * T + j] ?? [0, 0, 0]; for (let i = 1; i < T; i += 3) { const u = x * T + i; if (u >= l && u < r) { n++; if (u >= l + c && u < r - c) open++; } } } if (n > 7) R.ground[y * R.w + x] = open > 5 ? WATER : ICE; }
    }
    gate(R, 's', SPOT.farmRoad, 3, 'farm', SPOT.riverRoad); gate(R, 'n', 10, 3); gate(R, 'n', 40, 3); gate(R, 'e', SPOT.riverTown, 3, 'town', SPOT.townRiver);
    const [sx, sy] = SPOT.shop, [ix, iy] = SPOT.inn, [bx, by] = SPOT.bridge, pier = Math.floor(mid(21) - 2.7) - 1;
    const keep = new Set(); for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) if (R.at(x, y) === WATER || R.at(x, y) === ICE) keep.add(y * R.w + x);
    road(R, [[20, 43], [20, 37], [17, 30], [bx, by + 1]]); road(R, [[17, 30], [13, 24], [sx + 3, sy + 3]]); road(R, [[13, 22], [pier, 21]]); road(R, [[10, 4], [16, 10], [17, 17], [16, 21]]);
    road(R, [[bx + 8, by + 1], [34, 29], [ix + 4, iy + 5], [ix + 4, iy + 4]]); road(R, [[40, 4], [38, 12], [32, 18], [32, 29]]); road(R, RIVERWAY);
    for (const i of keep) if (R.ground[i] === PATH) R.ground[i] = WATER;
    for (let x = 0; x < 9; x++) for (let y = 0; y < 3; y++) { const i = (by + y) * R.w + bx + x; R.ground[i] = R.ground[i] === WATER ? DECK : PATH; }
    for (let x = 0; x < 4; x++) for (let y = 0; y < 2; y++) { const i = (20 + y) * R.w + pier + x; R.ground[i] = R.ground[i] === WATER ? DECK : PATH; }
    woods(R, r);
    for (const [k, x, y, o] of [['bridge', bx, by], ['railing', bx, by + 2], ['pier', pier, 20], ['shop', sx, sy], ['inn', ix, iy], ['sign', 18, 39, { says: 'river' }], ['lamp', 23, 38], ['lamp', 18, 27], ['lamp', 30, 27], ['lamp', sx - 1, sy + 4], ['lamp', ix - 1, iy + 4], ['lamp', ix + 9, iy + 4], ['barrel', sx + 5, sy + 3], ['barrel', sx + 6, sy + 3], ['sign', sx + 1, sy + 3, { says: 'shop' }],
      ['board', ix + 2, iy + 4], ['table', ix + 6, iy + 6], ['table', ix + 9, iy + 7], ['snowman', 32, 23], ['bench', pier - 3, 25], ['bench', 31, 33], ['fir', ix - 2, iy + 3, { v: 3 }], ['fir', sx + 8, sy + 1, { v: 3 }], ['lamp', 14, 9], ['lamp', 42, 9], ['lamp', 47, 10], ['sign', 42, 14, { says: 'town' }], ['sign', 37, 31, { says: 'meadow' }]]) R.put(k, x, y, { fixed: true, ...o });
    // Grass shows through where the reindeer scratch, and no tree gets old there
    R.mend = () => { lane(R, 'e', SPOT.riverTown, 3, RIVERWAY); for (let y = 30; y < 43; y++) for (let x = 34; x < 52; x++) { const q = ((x - MEADOW.x) / (MEADOW.rx + 0.8)) ** 2 + ((y - MEADOW.y) / (MEADOW.ry + 0.6)) ** 2, t = R.thing(x, y); if (q > 1) continue; if (t && !t.fixed) R.drop(t); if (R.at(x, y) === SNOW && noise(x / 2.4, y / 2.1, 61) - q * 0.18 > 0.42) R.ground[y * R.w + x] = EARTH; } };
    const calm = (x, y) => [[sx + 3, sy + 3, 8, 5], [ix + 4, iy + 5, 9, 6], [24, 29, 9, 4], [pier, 20, 5, 4], [21, 41, 5, 4], [MEADOW.x, MEADOW.y, MEADOW.rx + 2, MEADOW.ry + 1.5]].reduce((m, [a, b, p, q]) => Math.max(m, 1 - Math.hypot((x - a) / p, (y - b) / q)), 0);
    for (let y = 3; y < R.h - 2; y++) for (let x = 2; x < R.w - 2; x++) {
      if (R.at(x, y) !== SNOW || R.thing(x, y) || calm(x, y) > 0.2 || [...SIDES, ...CORNERS].some(([i, j]) => [PATH, BANK, WATER, ICE, DECK].includes(R.at(x + i, y + j)))) continue;
      const wood = noise(x / 6, y / 6, 33), u = r();
      if (u < (wood > 0.52 ? 0.24 : 0.05) && !(R.thing(x - 1, y)?.kind === 'fir' && R.thing(x, y - 1)?.kind === 'fir')) R.put('fir', x, y, { v: Math.floor(r() * 3) });
      else if (u > 0.975) R.put('bush', x, y); else if (u > 0.955) R.put('stone', x, y, { v: Math.floor(r() * 2) }); else if (u > 0.94) R.put('log', x, y);
    }
    R.mend();
    return R;
  },
  /** East of the farm: the forest, with an old tree in the middle that somebody lives in. */
  forest(seed) {
    const R = new Region('forest', 66, 50), r = rng(seed + 23), [ox, oy] = SPOT.oak, [mx, my] = SPOT.mine;
    frame(R, r, [3, 2, 2, 2]);
    for (let x = mx - 9; x < R.w; x++) for (let y = 0; y < my + 1 - Math.max(0, Math.round(Math.abs(x - mx - 2) * 0.32 - 1.6 + Math.sin(x * 0.9) * 0.7)); y++) R.ground[y * R.w + x] = BANK; // the cliff with the mine in it
    for (let y = 30; y < 45; y++) for (let x = 7; x < 27; x++) if (inRing(POND, x, y) + (noise(x / 3, y / 3, 19) - 0.5) * 0.5 < 1 && R.at(x, y) !== BANK) R.ground[y * R.w + x] = ICE;
    gate(R, 'w', SPOT.forestGate, 3, 'farm', 27); gate(R, 'n', SPOT.forestTown, 3, 'town', SPOT.townForest); road(R, WOODWAY);
    road(R, [[2, 26], [11, 26], [18, 23], [26, 22], [34, 22], [38, 22]]); road(R, [[38, 22], [44, 19], [50, 14], [mx + 1, my + 2]]); road(R, [[36, 22], [40, 28], [44, 32]]); road(R, [[23, 23], [22, 29], [20, 32]]);
    woods(R, r);
    for (const [k, x, y, o] of [['mine', mx, my], ['oak', ox, oy], ['squirrel', ...SPOT.squirrel], ['sign', 7, 24, { says: 'forest' }], ['lamp', 6, 28], ['lamp', 28, 20], ['lamp', 37, 20], ['lamp', mx - 2, my + 1], ['lamp', mx + 5, my + 1], ['sign', 41, 30, { says: 'glade' }], ['bench', 27, 25], ['bench', 23, 32], ['sign', mx - 4, my + 3, { says: 'mine' }], ['sign', 41, 20, { says: 'uptown' }], ['lamp', 41, 12], ['lamp', 37, 7]]) R.put(k, x, y, { fixed: true, ...o });
    // Grass where the reindeer scratch
    R.mend = () => { lane(R, 'n', SPOT.forestTown, 3, WOODWAY); for (let y = 29; y < 45; y++) for (let x = 36; x < 60; x++) { const q = inRing(GLADE, x, y, 0.7), t = R.thing(x, y); if (q > 1) continue; if (t && !t.fixed && KINDS[t.kind].solid) R.drop(t); if (R.at(x, y) === SNOW && noise(x / 2.4, y / 2.1, 67) - q * 0.18 > 0.4) R.ground[y * R.w + x] = EARTH; } };
    const calm = (x, y) => [[ox + 2.5, oy + 4, 9, 5], [mx + 2, my + 3, 6, 4], [GLADE.x, GLADE.y, GLADE.rx + 2, GLADE.ry + 1.6], [POND.x, POND.y, POND.rx + 1.6, POND.ry + 1.4]].reduce((m, [a, b, p, q]) => Math.max(m, 1 - Math.hypot((x - a) / p, (y - b) / q)), 0);
    const beside = (x, y, list) => [...SIDES, ...CORNERS].some(([i, j]) => list.includes(R.at(x + i, y + j)));
    for (let y = 3; y < R.h - 2; y++) for (let x = 2; x < R.w - 2; x++) {
      if (R.at(x, y) !== SNOW || R.thing(x, y) || beside(x, y, [PATH, BANK]) || (y < oy + 1 && y > oy - 3 && Math.abs(x - ox - 2) < 6)) continue;
      const deep = noise(x / 7, y / 7, 41), light = noise(x / 8 + 40, y / 8, 43), u = r(), tall = R.thing(x - 1, y)?.kind && R.thing(x, y - 1)?.kind;
      if (calm(x, y) > 0.12) continue;
      if (u < (deep > 0.5 ? 0.3 : 0.12) && !tall) { if (light > 0.56) R.put('birch', x, y, { v: Math.floor(r() * 2) }); else R.put('fir', x, y, { v: [0, 1, 2, 4, 4, 5][Math.floor(r() * 6)] }); }
      else if (u > 0.985) R.put('stump', x, y); else if (u > 0.974) R.put('stone', x, y, { v: Math.floor(r() * 2) }); else if (u > 0.962) R.put('bush', x, y); else if (u > 0.93) R.put('fern', x, y); else if (u > 0.92) R.put('log', x, y);
    }
    // Birches around the clearing, sweets in odd corners
    for (let k = 0; k < 26; k++) { const a = (k / 26) * 6.283 + r() * 0.1, x = Math.round(GLADE.x + Math.cos(a) * (GLADE.rx + 2.6)), y = Math.round(GLADE.y + Math.sin(a) * (GLADE.ry + 2.2)); if (r() < 0.62 && R.at(x, y) === SNOW && !R.thing(x, y) && !beside(x, y, [PATH, BANK])) R.put('birch', x, y, { v: k % 3 ? 1 : 0 }); }
    for (const [kind, n] of WILD) for (let i = 0; i < n; i++) { const at = nook(R, kind, r); if (at) R.put(kind, ...at, { stage: KINDS[kind].fruit ? 4 : 0, v: 0 }); }
    for (let i = 0; i < 8; i++) { const at = nook(R, 'ore', r); if (at) R.put('ore', ...at, { v: i < 6 ? 0 : 1 }); }
    R.mend();
    return R;
  },
  /** North of the forest and east of the river: the middle of town, with a castle in the middle of that. */
  town(seed) {
    const R = new Region('town', 90, 66), r = rng(seed + 37), [cx, cy] = SPOT.castle, [bx, by] = SPOT.bigtree, [fx, fy] = SPOT.basin, { rink } = SPOT;
    frame(R, r, [3, 3, 2, 3]);
    const pave = (x, y, w, h, g = STREET) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (R.at(i, j) !== BANK && R.at(i, j) !== VOID) R.ground[j * R.w + i] = g; }, disc = (x, y, rx, ry, g) => { for (let j = Math.floor(y - ry); j <= y + ry; j++) for (let i = Math.floor(x - rx); i <= x + rx; i++) if (((i + 0.5 - x) / rx) ** 2 + ((j + 0.5 - y) / ry) ** 2 < 1 && R.at(i, j) !== BANK) R.ground[j * R.w + i] = g; };
    gate(R, 'w', SPOT.townRiver, 3, 'river', SPOT.riverTown); gate(R, 's', SPOT.townForest, 3, 'forest', SPOT.forestTown);
    R.mend = () => { // streets, and paths through the gardens
      pave(30, 29, 31, 20); pave(4, 46, 82, 3); pave(43, 48, 5, 16); pave(10, 57, 70, 3); pave(10, 14, 70, 3); pave(10, 14, 3, 46); pave(77, 14, 3, 46);
      disc(bx + 2.5, by + 1, 7, 6, STREET); disc(bx + 2.5, by + 1, 5.4, 4.4, PATH); disc(fx + 2.5, fy + 1, 6, 4.4, PATH);
      pave(13, 29, 17, 2, PATH); pave(22, 19, 2, 22, PATH); disc(23, 30, 4.4, 3.6, PATH); disc(rink.x, rink.y, rink.rx + 2, rink.ry + 1.8, PATH); disc(rink.x, rink.y, rink.rx, rink.ry, ICE); pave(61, 35, 16, 2, PATH);
    };
    R.mend(); woods(R, r);
    R.rink = rink;
    const put = (k, x, y, o) => R.put(k, x, y, { fixed: true, ...o }), home = (id, x, y) => { const v = HOUSES.findIndex((h) => h.id === id); put('house', x, y, { v, w: HOUSES[v].w }); };
    put('castle', cx, cy); put('guard', cx + 7, cy + 9); put('guard', cx + 13, cy + 9); put('bigtree', bx, by); put('basin', fx, fy); put('choir', 36, 43);
    for (const [id, x] of [['red', 15], ['blue', 23], ['red', 31], ['blue', 52], ['red', 60], ['blue', 69]]) home(id, x, 11);
    for (const [id, x] of [['bakery', 14], ['post', 23], ['toys', 62], ['books', 70]]) home(id, x, 43);
    for (const [id, x] of [['sweets', 14], ['red', 23], ['tailor', 30], ['blue', 54], ['school', 61], ['red', 70]]) home(id, x, 54);
    for (const [x, y, v] of [[31, 31, 0], [31, 37, 1], [56, 31, 1], [56, 37, 0]]) put('stall', x, y, { v });
    // Lamps, and strings of light from one to the next. A string: where it begins, and how many tiles long it is
    R.wires = [];
    const row = (y, xs, wire = true) => xs.forEach((x, i) => { put('gaslamp', x, y); if (wire && i && x - xs[i - 1] < 12) R.wires.push([xs[i - 1] + 0.5, y + 1, x - xs[i - 1]]); });
    row(49, [7, 14, 21, 28, 35, 41]); row(49, [49, 55, 62, 69, 76, 83]); row(60, [14, 21, 28, 35, 41]); row(60, [49, 55, 62, 69, 76]); row(17, [14, 22, 30, 60, 68, 76]); row(35, [37, 53], false); row(41, [37, 53], false); row(29, [38, 52], false);
    for (const y of [22, 27, 36, 41]) { put('gaslamp', 13, y); put('gaslamp', 76, y); }
    // The garden in the west: hedges, ice sculptures and somewhere to sit
    put('swan', 22, 29, {}); for (const [x, y] of [[16, 24], [28, 24], [16, 36], [28, 36]]) put('icestar', x, y);
    for (const y of [20, 27, 32, 39]) for (const x of [14, 16, 18, 26, 28, 30]) if (R.at(x, y) === SNOW && R.at(x + 1, y) === SNOW && !R.thing(x, y) && !R.thing(x + 1, y)) put('hedge', x, y);
    for (const [k, x, y, o] of [['bench', 19, 25], ['bench', 25, 25], ['bench', 19, 35], ['bench', 25, 35], ['bench', 62, 21], ['bench', 70, 21], ['bench', 66, 38], ['snowman', 59, 25], ['snowman', 75, 33], ['sign', 6, 44, { says: 'townW' }], ['sign', 42, 62, { says: 'townS' }], ['sign', 60, 33, { says: 'rink' }], ['fir', 20, 22, { v: 3 }], ['fir', 26, 22, { v: 3 }], ['fir', 20, 38, { v: 3 }], ['fir', 26, 38, { v: 3 }], ['fir', 32, 27, { v: 3 }], ['fir', 58, 27, { v: 3 }], ['fir', 59, 21, { v: 3 }], ['fir', 75, 21, { v: 3 }], ['bench', 40, 45], ['bench', 50, 45], ['snowman', 82, 44], ['barrel', 21, 45], ['barrel', 69, 45]]) if (!R.thing(x, y)) put(k, x, y, o);
    // Trees outside the streets, a few of them with something on
    for (let y = 4; y < R.h - 2; y++) for (let x = 3; x < R.w - 3; x++) if ((x < 9 || x > 80 || y < 8 || y > 61) && R.at(x, y) === SNOW && !R.thing(x, y) && ![...SIDES, ...CORNERS].some(([i, j]) => [PATH, STREET, BANK].includes(R.at(x + i, y + j))) && !(R.thing(x - 1, y)?.kind === 'fir' || R.thing(x, y - 1)?.kind === 'fir') && r() < 0.2) put('fir', x, y, { v: r() < 0.15 ? 3 : Math.floor(r() * 3) });
    return R;
  },
  castle() {
    const R = hall('castle', CASTLE, 4, 'town'), W = CASTLE.w, put = (k, x, y, o) => R.put(k, x, y, { fixed: true, ...o });
    for (let y = 5; y < CASTLE.h - 1; y++) for (let x = 1; x < W - 1; x++) if (y > 7 || x < 18) R.ground[y * W + x] = WOOD;
    R.panes = PANES;
    for (const [k, x, y, o] of [['fireplace', 3, 4], ['throne', 12, 5], ['tree', 10, 5], ['tree', 17, 5], ['bar', 19, 7], ['guest', 22, 6, { who: 'fox' }], ['sofa', 4, 8], ['guest', 2, 8, { who: 'rose' }], ['guest', 9, 9, { who: 'owl' }], ['guest', 6, 10, { who: 'leo' }], ['guest', 3, 14, { who: 'amelie' }], ['guest', 7, 13, { who: 'praline' }], ['guest', 16, 14, { who: 'albert' }],
      ['guest', 25, 8, { who: 'pierrot', high: true }], ['stool', 19, 8], ['pillar', 10, 8], ['pillar', 17, 8], ['pillar', 10, 12], ['pillar', 17, 12], ['punch', 22, 12], ['table', 20, 14], ['table', 25, 11]]) put(k, x, y, o);
    return R;
  },
  shop() {
    const R = hall('shop', SHOP, 1);
    for (let y = 3; y < 10; y++) for (let x = 1; x < R.w - 1; x++) if (y > (x < 9 ? 5 : 3) || (x < 3 && y > 4)) R.ground[y * R.w + x] = WOOD;
    R.panes = [[40, 34]];
    R.put('desk', 3, 5, { fixed: true }); R.put('walrus', 5, 4, { fixed: true }); R.put('tank', 9, 3, { fixed: true, w: 5 }); R.put('barrel', 1, 4, { fixed: true }); R.put('barrel', 13, 9, { fixed: true });
    return R;
  },
  inn() {
    const R = hall('inn', INN, 2);
    for (let y = 4; y < 12; y++) for (let x = 1; x < R.w - 1; x++) if (y > 5 || x < 10) R.ground[y * R.w + x] = WOOD;
    R.panes = [[62, 34], [188, 34]];
    for (const [k, x, y, o] of [['counter', 10, 5], ['cook', 13, 4], ['oven', 5, 3], ['tree', 1, 4], ['board', 9, 4], ['table', 4, 8], ['table', 13, 8], ['guest', 3, 8, { who: 'pip' }], ['guest', 15, 8, { who: 'lili' }]]) R.put(k, x, y, { fixed: true, ...o });
    return R;
  },
  /** Rock all round, a fire in the middle, and elves round it; whether there are four or five of them, the story decides. gone: what has been picked there today. */
  cave() {
    const R = hall('cave', CAVE, 2, 'farm'), put = (k, x, y, o) => R.put(k, x, y, { fixed: true, ...o }); R.dark = true;
    for (let y = 0; y < CAVE.h; y++) for (let x = 0; x < CAVE.w; x++) if (within(x + 0.5, y + 0.5) > 0.3 || (y > 15 && (x === 16 || x === 17))) R.ground[y * CAVE.w + x] = WOOD;
    for (const [k, x, y, o] of [['mural', 12, 5], ['blaze', 15, 10], ['guest', 13, 10, { who: 'basil' }], ['guest', 13, 12, { who: 'rosie' }], ['guest', 18, 8, { who: 'berry' }], ['guest', 20, 10, { who: 'ginger', flip: true }], ['perch', 20, 12],
      ['spring', 3, 8], ['glowcap', 9, 7], ['glowcap', 3, 13], ['crystal', 2, 11], ['crystal2', 10, 13], ['crystal', 24, 8], ['crystal2', 9, 14], ['tooth', 11, 15], ['tooth', 22, 15], ['crystal', 23, 14], ['tooth', 24, 7], ['cot', 27, 8, { v: 0 }], ['cot', 29, 10, { v: 1 }], ['cot', 27, 12, { v: 2 }], ['crate', 30, 8], ['crate', 31, 9], ['barrel', 25, 13], ['glowcap', 31, 12]]) put(k, x, y, o);
    for (const [k, x, y] of [['shroom', 8, 11], ['moon', 8, 8], ['shroom', 5, 13], ['bloom', 19, 15], ['shroom', 25, 10], ['moon', 30, 13]]) if (!R.solid(x, y)) R.put(k, x, y);
    return R;
  },
  /** Behind the boards: rails from the gate to the door. What else is in it, see furnish() in mine.js. */
  mine() {
    const R = hall('mine', MINE, 2, 'forest'); R.dark = true;
    for (let y = 0; y < MINE.h; y++) for (let x = 0; x < MINE.w; x++) if (dug(x + 0.5, y + 0.5) > 0.35 || (y > 14 && (x === 13 || x === 14))) R.ground[y * MINE.w + x] = WOOD;
    for (const [k, x, y] of [['deep', 3.5, 6], ['rift', 21, 6], ['pitlamp', 9, 5], ['pitlamp', 17, 5], ['pitlamp', 25, 7], ['crate', 15, 7], ['crate', 16, 7], ['barrel', 10, 7], ['picks', 11, 7], ['crystal', 24, 12], ['crystal2', 23, 13], ['crystal2', 4, 13], ['tooth', 3, 12], ['barrel', 25, 9], ['glowcap', 20, 14], ['tooth', 18, 14]]) R.put(k, Math.floor(x), y, { fixed: true });
    return R;
  },
  stable() {
    const R = hall('stable', BARN, 3, 'farm');
    for (let y = 5; y < BARN.h - 1; y++) for (let x = 1; x < R.w - 1; x++) R.ground[y * R.w + x] = WOOD;
    for (const [k, x, y] of [['bale', 1, 9], ['bale', 1, 8], ['trough', 12, 8]]) R.put(k, x, y, { fixed: true });
    return R;
  },
  /** big: with a second room behind an archway. The first one stays as it was. */
  home(seat, big = false) {
    const R = new Region(`home${seat}`, (big ? ROOM2 : ROOM).w, ROOM.h);
    Object.assign(R, { inside: true, big, seat, panes: [[88, 34], [172, 34], ...(big ? [[430, 31]] : [])] });
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) R.ground[y * R.w + x] = y > 2 && y < 9 && x > 0 && x < R.w - 1 && ((x !== 12 && x !== 13) || (y > 4 && y < 8)) ? WOOD : VOID;
    R.ground[9 * R.w + 6] = WOOD;
    R.exits.push({ side: 's', from: 6, size: 1, to: 'farm', door: seat });
    R.put('bed', 1, 3, { fixed: true }); R.put('stove', 4, 3, { fixed: true }); R.put('chest', 9, 3, { fixed: true }); R.put('tree', 11, 3, { fixed: true });
    if (big) for (const [k, x, y] of [['books', 14, 3], ['hearth', 17, 3], ['dresser', 20, 3], ['station', 14, 8], ['armchair', 21, 7]]) R.put(k, x, y, { fixed: true });
    return R;
  },
};
export const make = (name, seed, big) => (name.startsWith('home') ? MAKE.home(Number(name[4]), big) : MAKE[name](seed));
/** In front of the door of an igloo, small or big: in tiles. */
export const porch = (h) => (h.big ? [h.x + 2.5, h.y + 4] : [h.x + 1.5, h.y + 3]);
export const isHome = (t) => t?.kind === 'igloo' || t?.kind === 'igloo2';

/** How much of everything the forest likes to have. */
const WILD = [['floss', 5], ['berries', 13], ['shroom', 9], ['moon', 5], ['snowdrop', 9], ['bloom', 5], ['cone', 8], ['herb', 5]];
/** A good place for it: mushrooms near trees, moon mushrooms by the pond, ore below the cliff. */
function nook(R, kind, r) {
  const tree = (x, y) => [...SIDES, ...CORNERS].some(([i, j]) => ['fir', 'birch'].includes(R.thing(x + i, y + j)?.kind)), way = (x, y, g) => SIDES.some(([i, j]) => g.includes(R.at(x + i, y + j)));
  for (let k = 0; k < 260; k++) {
    const q = kind === 'moon' ? POND : kind === 'ore' ? ROCKS : null, a = r() * 6.283, d = q === ROCKS ? Math.sqrt(r()) : 1.05 + r() * 0.5, x = q ? Math.round(q.x + Math.cos(a) * q.rx * d) : 3 + Math.floor(r() * (R.w - 6)), y = q ? Math.round(q.y + Math.sin(a) * q.ry * d) : 4 + Math.floor(r() * (R.h - 8));
    if (R.at(x, y) !== SNOW || R.thing(x, y) || way(x, y, [PATH]) || inRing(GLADE, x, y) < (KINDS[kind].solid ? 1.5 : 0.7) || (Math.abs(x - SPOT.oak[0] - 2) < 5 && y > SPOT.oak[1] - 3 && y < SPOT.oak[1] + 6 && KINDS[kind].solid)) continue;
    if ((kind === 'shroom' || kind === 'cone') && k < 200 && !tree(x, y)) continue;
    if (!KINDS[kind].high && [1, 2].some((j) => KINDS[R.thing(x, y + j)?.kind]?.high)) continue; // and nothing tall in front of it
    if (KINDS[kind].solid && SIDES.some(([i, j]) => R.solid(x + i, y + j))) continue; // there has to be a way round it
    return [x, y];
  }
  return null;
}
const tally = (R, kind, v) => R.things.filter((t) => t.kind === kind && (v === undefined || t.v === v)).length;

/** What a night does to a place. */
export function overnight(R, r = Math.random) {
  if (R.inside) return;
  const free = (g) => { for (let k = 0; k < 60; k++) { const x = 2 + Math.floor(r() * (R.w - 4)), y = 3 + Math.floor(r() * ((R.dell ?? R.h) - 6)); if (R.at(x, y) === g && !R.thing(x, y) && !SIDES.some(([i, j]) => R.at(x + i, y + j) === PATH)) return [x, y]; } return null; };
  for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
    const g = R.at(x, y), t = R.thing(x, y);
    if (t?.kind === 'crop') { t.stage = Math.min(4, Math.max(1, t.stage) + 3 / CROPS[t.v].nights); continue; }
    if (t && KINDS[t.kind].fruit) { t.stage = Math.min(4, t.stage + 4 / KINDS[t.kind].nights); continue; }
    if (t) continue;
    if (g === EARTH && r() < 0.45) R.set(x, y, SNOW); else if (g === SOIL && r() < 0.12) R.set(x, y, EARTH);
  }
  if (R.name !== 'farm') R.regrow(0.12);
  if (R.name === 'forest') { // whatever has been picked comes back, a little every night; so does the ore, but slowly
    if (tally(R, 'floss') < 5 && r() < 0.4) { const at = nook(R, 'floss', r); if (at) R.put('floss', ...at, { stage: 0 }); }
    for (const [kind, n] of WILD) if (!KINDS[kind].fruit) for (let i = tally(R, kind); i < n; i++) { const at = r() < 0.55 && nook(R, kind, r); if (at) R.put(kind, ...at); }
    for (const [v, n, p] of [[0, 5, 0.8], [1, 2, 0.34]]) if (tally(R, 'ore', v) < n && r() < p) { const at = nook(R, 'ore', r); if (at) R.put('ore', ...at, { v }); }
  }
  if (R.dell) for (const [k, x, y] of DELLS) if (!R.thing(x, y) && r() < 0.6) R.put(k, x, y);
  const grow = R.name === 'beach' ? [['shell', SAND, 4 - R.things.filter((t) => t.kind === 'shell').length], ['drift', SAND, 1], ['urchin', SAND, 5 - R.things.filter((t) => t.kind === 'urchin').length]] : [['bush', SNOW, 3 - Math.floor(R.things.filter((t) => t.kind === 'bush').length / 30)], ['log', SNOW, 1], ['stone', SNOW, 1], ...(R.name === 'farm' ? [['snowdrop', SNOW, 3 - tally(R, 'snowdrop')], ['cone', SNOW, 2 - tally(R, 'cone')]] : [])];
  for (const [kind, g, n] of grow) for (let i = 0; i < n; i++) { const at = free(g); if (at) R.put(kind, ...at); }
}
