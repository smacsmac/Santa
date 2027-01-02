// Whoever dreams: a pair of hands, a pair of eyes, somebody to be, and a little light that comes along.
import { Hands } from './hands.js';
import { KINDS } from './hero3.js';

/** What everybody has for themselves. The dream asks for its `hero` or its `cam`, and gets those of whoever is meant just now. */
const OWN = ['hero', 'cam', 'hands', 'ember', 'film', 'filmTo', 'locked', 'held', 'aimKeep', 'hadOne', 'flick', 'aim', 'guarding', 'blank', 'rollT', 'rushing', 'red', 'glare', 'bladeWas', 'speed', 'cutAt', 'guide', 'treat', 'place', 'placeT', 'eyes', 'hue', 'fight', 'turn', 'freeze'];
/** Who is who, seen from the village. Robin has no dream of his own yet: he becomes whoever is not there. */
export function cast(looks) {
  const base = (l) => ({ elf: 'plum' })[l.replace('2', '')] ?? l.replace('2', ''), kinds = looks.map(base), free = (i) => ['santa', 'princess'].find((k) => !kinds.some((q, j) => j !== i && q === k)) ?? 'santa';
  const list = looks.map((l, i) => { const ok = kinds[i] in KINDS; if (!ok) kinds[i] = free(i); return { kind: kinds[i], mesh: kinds[i] + (ok && l.endsWith('2') ? '2' : '') }; }); if (list[1]?.mesh === list[0].mesh) list[1].mesh = `${list[1].kind}2`; return list;
}
export class Dreamer {
  constructor(o, seat, look, lock) { Object.assign(this, { seat, look, hands: new Hands(o.input, seat, o.toGame, lock), hue: [0.2, 1, 0.4], film: 1, filmTo: 1, named: new Set(), aim: null, speed: 0, guide: 0, placeT: 0, red: 0, glare: 0, freeze: 0, turn: null, fight: false, scene: null, inside: false, dark: 0, low: 0, help: 0, q: null, wish: null }); }
  static lend(dream) { for (const k of OWN) Object.defineProperty(dream.prototype, k, { get() { return this.me[k]; }, set(v) { this.me[k] = v; } }); }
}
