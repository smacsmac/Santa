// What lives under the mountain of ice cream: jujubes that hop about, and bats made of liquorice.
// Their measures and their few bones. Used by the workshop and by the game.
import { BONES } from './rig.js';
import { add, clamp, lerp, mpose, mmul, mpoint, qeuler, qmul } from './math.js';

const { sin, cos, max, sqrt, abs } = Math;
/** Everybody in here is a root with things on it that can be moved, turned and squashed. */
class Puppet {
  constructor(at) { this.at = at; this.names = Object.keys(at); this.m = {}; this.skin = new Float32Array(BONES * 12); this.size = 1; this.core = [0, -999, 0]; }
  /** parts: a matrix for every bone, seen from the root, which stands at p and is turned by q. */
  put(parts, p, q, size) {
    const root = mpose(p, q, size); this.size = size; this.names.forEach((n, i) => { const r = this.at[n], m = (this.m[n] = mmul(root, parts[n])), a = mmul(m, mpose([-r[0], -r[1], -r[2]], [0, 0, 0, 1])), o = i * 12; for (let k = 0; k < 3; k++) { this.skin[o + k * 4] = a[k]; this.skin[o + k * 4 + 1] = a[4 + k]; this.skin[o + k * 4 + 2] = a[8 + k]; this.skin[o + k * 4 + 3] = a[12 + k]; } });
  }
}
const index = (at) => Object.fromEntries(Object.keys(at).map((n, i) => [n, i]));

// --- Jujubes ---------------------------------------------------------------------------------------------------------------------
/** At rest, one of them is 0.84 wide and 0.78 high. It looks along z. */
export const JUBE = { base: [0, 0, 0], mid: [0, 0.34, 0], top: [0, 0.66, 0], eyeL: [0.15, 0.43, 0.36], eyeR: [-0.15, 0.43, 0.36], mouth: [0, 0.285, 0.43] }, J = index(JUBE);
export class Jelly extends Puppet {
  constructor() { super(JUBE); this.solve({ tall: 1, sway: [0, 0], face: [1, 0] }, [0, -999, 0], 0); }
  /** tall: 1 at rest, less when it is flat; sway: where the top goes, [x, z]; face: [eyes, mouth]; lift: how far off the ground it is, seen from p; roll: degrees. */
  solve({ tall, sway: [sx, sz], face, roll = 0, tip = 0 }, p, yaw, size = 1) {
    const w = 1 / sqrt(clamp(tall, 0.3, 2)), q = (k) => qeuler(sz * 60 * k, 0, -sx * 60 * k), at = (y, k) => [sx * k, y * tall, sz * k], P = { base: mpose([0, 0, 0], [0, 0, 0, 1], [w * 1.03, tall, w * 1.03]), mid: mpose(at(0.34, 0.45), q(0.5), [w, tall, w]), top: mpose(at(0.66, 1), q(1), [w, tall, w]) }, on = (n, sy) => { const r = JUBE[n]; return mmul(P.mid, mpose([r[0], (r[1] - 0.34), r[2] - 0.0], [0, 0, 0, 1], [1, sy / tall, 1])); };
    P.eyeL = on('eyeL', clamp(face[0], 0.08, 1.3)); P.eyeR = on('eyeR', clamp(face[0], 0.08, 1.3)); P.mouth = on('mouth', 1 + face[1] * 1.6); this.put(P, p, qmul(qeuler(0, (yaw * 180) / Math.PI, 0), qeuler(tip, 0, roll)), size); this.core = mpoint(this.m.mid, [0, 0, 0]); this.top = mpoint(this.m.top, [0, 0.12, 0]);
  }
}

// --- Bats ------------------------------------------------------------------------------------------------------------------------
/** A ball with wings; p is its middle. */
export const BAT = { body: [0, 0, 0], armL: [0.2, 0.04, -0.02], tipL: [0.5, 0.1, -0.02], armR: [-0.2, 0.04, -0.02], tipR: [-0.5, 0.1, -0.02], eyeL: [0.1, 0.05, 0.2], eyeR: [-0.1, 0.05, 0.2], earL: [0.12, 0.2, 0], earR: [-0.12, 0.2, 0] }, W = index(BAT);
export class Wings extends Puppet {
  constructor() { super(BAT); this.solve({ flap: 0, fold: 0, turn: [0, 0, 0], face: [1, 0] }, [0, -999, 0], 0); }
  /** flap: degrees up; fold: 1 when it has wrapped itself up; turn: the whole of it, in degrees. */
  solve({ flap, fold, turn, face, ears = 0 }, p, yaw, size = 1) {
    const P = { body: mpose([0, 0, 0], [0, 0, 0, 1]) }; for (const [c, k] of [['L', 1], ['R', -1]]) { const a = BAT[`arm${c}`], t = BAT[`tip${c}`], arm = mmul(mpose(a, [0, 0, 0, 1]), mpose([0, 0, 0.1 * fold], qmul(qeuler(0, -k * 64 * fold, 0), qeuler(0, 0, k * (flap * (1 - fold) - 30 * fold))), 1 - 0.1 * fold)); P[`arm${c}`] = arm; P[`tip${c}`] = mmul(arm, mpose([t[0] - a[0], t[1] - a[1], 0], qmul(qeuler(0, -k * 96 * fold, 0), qeuler(0, 0, k * flap * 0.75 * (1 - fold))))); P[`eye${c}`] = mpose(BAT[`eye${c}`], [0, 0, 0, 1], [1, clamp(face[0], 0.08, 1.3), 1]); P[`ear${c}`] = mpose(BAT[`ear${c}`], qeuler(ears * 0.6, 0, -k * ears)); }
    this.put(P, p, qmul(qeuler(0, (yaw * 180) / Math.PI, 0), qeuler(...turn)), size); this.core = [...p]; this.top = add(p, [0, 0.34 * size, 0]);
  }
}
/** The bones, by number, for the workshop. */
export const JB = J, WB = W;
/** Somewhere between two poses. */
export function between(a, b, t) { const o = {}; for (const k in b) { const x = a[k] ?? b[k], y = b[k]; o[k] = Array.isArray(y) ? y.map((v, i) => lerp(x[i], v, t)) : lerp(x, y, t); } return o; }
/** How a jujube breathes. */
export const wobble = (t, k = 1) => ({ tall: 1 + 0.035 * k * sin(t * 3.1), sway: [0.03 * k * sin(t * 1.7), 0.02 * k * cos(t * 2.3)], face: [1, 0], roll: 0, tip: 0 });
/** Wings up, wings down: quickly down, and slowly up again. */
export const beat = (t, v = 11) => { const u = (t * v) % (Math.PI * 2), s = sin(u - 0.5 * cos(u)); return { flap: 12 + 44 * s, fold: 0, turn: [8, 0, 0], face: [1, 0], ears: 6 * abs(s) }; };
/** Head down, and wrapped up like a sweet. */
export const hang = (t) => ({ flap: 0, fold: 1, turn: [180 + 4 * sin(t * 1.1), 0, 5 * sin(t * 0.8)], face: [0.08, 0], ears: 10 * max(0, sin(t * 0.9)) ** 12 });
