// The snow launcher. The easy way: pick a lane, and the snowball finds whoever is
// in it. The hard way: a free sight. A computer sailor helps out when nobody else does.
import { laneX, LANE, near } from './view.js';
import { stamp } from './stamp.js';
import { openings, lane2 } from './pirates.js';
import { AIMS } from '../art/crew.js';
import { drawText } from '../core/font.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const GAUGE = 45; // mints for one giant snowball

export class Gunner {
  constructor() { Object.assign(this, { lane: 1, x: 320, y: 150, vx: 0, vy: 0, cool: 0, shots: [], turn: (AIMS - 1) / 2, snow: 0, target: null, hand: 0, think: 0, shown: 0, last: null }); }
  get ready() { return this.snow >= GAUGE; }
  feed(S, n) { const was = this.ready; this.snow = Math.min(GAUGE, this.snow + n); if (this.ready && !was) { S.sound('star'); S.pop('GIANT SNOWBALL!'); S.tell('giant'); } }
  /** Everything a snowball can do something about. */
  marks(S) { return [...S.foes.filter((f) => f.kind !== 'boss' && !f.out && f.z > -70 && f.z < 1300 && !(f.kind === 'chaser' && f.warn > 0)), ...openings(S), ...S.items.filter((q) => q.shot && !q.gone && !q.home && q.z > 60 && q.z < 1150)]; }
  /** Most urgent thing in a lane: pirates, then presents, then obstacles; the nearest first. */
  pick(S, lane) {
    const x = laneX(lane), rank = (q) => (q.foe ? 0 : q.name === 'gift' ? 1 : 2) * 5000 + Math.max(0, q.z);
    return this.marks(S).filter((q) => Math.abs(q.x - x) < LANE * 0.52).sort((a, b) => rank(a) - rank(b))[0] ?? null;
  }
  /** Whatever is under the sight. */
  under(S, x, y, slack) {
    let best = null, near2 = 1e9;
    for (const q of this.marks(S)) { const [X, Y, s, r] = q.mid(S), d = Math.hypot(X - x, Y - y) - r * s; if (d < slack && d < near2) { best = q; near2 = d; } }
    return best;
  }
  /** person: { x, y (stick), left, right, fire } or null; ahead: a lone captain fires; touches: taps and clicks on the picture. */
  update(S, person, ahead, touches) {
    if (this.cool > 0) this.cool--;
    if (this.hand > 0) this.hand--;
    const wide = S.hard && !!person;
    if (person) {
      if (S.hard) {
        this.vx += (person.x * 5.4 - this.vx) * 0.28; this.vy += (person.y * 4.4 - this.vy) * 0.28;
        this.x = clamp(this.x + this.vx, 14, 626); this.y = clamp(this.y + this.vy, 56, 344);
        this.target = this.under(S, this.x, this.y, 9);
      } else { if (person.left) this.go(S, -1); if (person.right) this.go(S, 1); this.follow(S); }
      if (person.fire) this.fire(S, this.target, S.hard);
    } else if (!this.hand) this.auto(S); else if (this.target && (this.target.gone || this.target.out)) this.target = null;
    // A lone captain can fire straight ahead too
    if (ahead) { this.lane = S.boat.lane; this.hand = 80; this.target = this.pick(S, this.lane); this.fire(S, this.target); }
    for (const [x, y, held] of touches) { // the pointer: aim where it is, throw where it clicks
      this.hand = 150;
      const q = this.under(S, x, y, S.hard ? 14 : 44), [wx, wz] = S.view.water(x, Math.max(y, 100));
      this.x = x; this.y = y;
      if (!S.hard || !person) this.lane = clamp(Math.round(wx / LANE) + 1, 0, 2);
      this.target = q;
      if (!held) this.fire(S, q, true, wz);
    }
    if (!wide && !this.hand) { const [x, y] = this.spot(S); this.x += (x - this.x) * 0.24; this.y += (y - this.y) * 0.24; } else if (!S.hard && this.target) { const [x, y] = this.target.mid(S); this.x += (x - this.x) * 0.3; this.y += (y - this.y) * 0.3; }
    // Turn the launcher towards the sight
    const [bx, by] = S.boat.at(S), a = Math.atan2(this.x - bx, Math.max(20, by - 70 - this.y)), want = clamp(((a / 0.95 + 1) / 2) * (AIMS - 1), 0, AIMS - 1);
    this.soft = (this.soft ?? want) + (want - (this.soft ?? want)) * 0.3;
    this.turn = Math.round(this.soft);
    for (const q of this.shots) this.fly(S, q);
    this.shots = this.shots.filter((q) => !q.gone);
    this.shown += (this.snow - this.shown) * 0.14;
  }
  go(S, d) { const to = clamp(this.lane + d, 0, 2); if (to !== this.lane) { this.lane = to; S.sound('move'); } }
  follow(S) { this.target = this.pick(S, this.lane); }
  spot(S) { return this.target ? this.target.mid(S) : S.view.at(laneX(this.lane), 16, 430); }
  /** The computer's sailor: takes a moment to notice, and is never in a hurry. */
  auto(S) {
    const slow = S.hard ? 74 : 58, list = this.marks(S).filter((q) => (q.port ? q.age > 26 : q.foe ? q.age > slow && q.z < 1000 : (q.name === 'gift' || q.name === 'tentacle') && q.z < 700));
    if (!this.target || this.target.gone || this.target.out || !this.target.port && !list.includes(this.target)) { this.target = list.sort((a, b) => a.z - b.z)[0] ?? null; this.think = this.target?.port ? 9 : 24; }
    if (this.target) this.lane = clamp(Math.round(this.target.x / LANE) + 1, 0, 2);
    if (!this.target || S.script || S.lost) return;
    if (this.think > 0) this.think--; else if (!this.cool) { this.fire(S, this.target, S.hard && Math.random() < 0.3); this.cool = S.hard ? 74 : 62; this.think = 16; }
  }
  fire(S, target, free = false, wz = null) {
    if (this.cool > 0 || S.lost || S.script) return;
    this.cool = S.hard ? 17 : 21;
    S.boat.kick = 9;
    const big = this.ready && !!target?.foe, [x0, y0] = S.boat.muzzle(S), [px, py, ps] = target && !free ? target.mid(S) : free ? [this.x, this.y, target ? target.mid(S)[2] : 0.4] : S.view.at(laneX(this.lane), 8, 430), z = target ? target.z : wz ?? (free ? S.view.water(this.x, Math.max(100, this.y))[1] : 430);
    if (big) { this.snow = 0; S.sound('horn'); }
    S.sound('launch');
    this.shots.push({ x0, y0, px, py, z: clamp(z, -60, 1300), s: ps, t: 0, T: Math.round(clamp(11 + z / 42, 10, 34) * (big ? 1.25 : 1)), target: free ? null : target, big, free });
    for (let i = 0; i < 6; i++) S.fx.add({ kind: 'snow', x: x0, y: y0, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2.4, r: 2, life: 18 });
  }
  fly(S, q) {
    const k = ++q.t / q.T, live = q.target && !q.target.gone && !q.target.out;
    if (live) { [q.px, q.py] = q.target.mid(S); q.z = q.target.z; }
    q.x = q.x0 + (q.px - q.x0) * k;
    q.y = q.y0 + (q.py - q.y0) * k - Math.sin(k * Math.PI) * (26 + q.T * 0.9);
    q.size = (1 - k) * 1.1 + k * Math.max(0.34, near(q.z) * 1.1);
    if (S.t % 2) S.fx.add({ kind: 'snow', x: q.x + (Math.random() - 0.5) * 5, y: q.y, vx: 0, vy: 0, r: q.big ? 4 : 2, life: q.big ? 24 : 13 });
    if (k < 1) return;
    q.gone = true;
    const hit = live ? q.target : this.under(S, q.px, q.py, q.free ? (S.hard ? 9 : 26) : 4);
    for (let i = 0; i < (q.big ? 60 : 9); i++) S.fx.add({ kind: 'snow', x: q.px, y: q.py, vx: (Math.random() - 0.5) * (q.big ? 13 : 3.4), vy: -Math.random() * (q.big ? 7 : 2.4), r: 2 + (Math.random() * (q.big ? 4 : 2) | 0), life: 30 + Math.random() * 20 });
    if (q.big) { this.blizzard(S, hit); return; }
    if (hit) hit.struck(S); else if (S.boss && !S.boss.out && q.z > 400) S.sound('clunk'); else S.sound('land');
  }
  /** A giant snowball: everything out there gets some of it. */
  blizzard(S, hit) {
    S.sound('slam');
    S.shake(10);
    S.flash = S.game.calm ? 0.2 : 0.5;
    S.pop('BRRR!');
    if (S.boss && !S.boss.out) S.boss.struck(S, true); else if (hit) hit.struck(S, true);
    for (const f of S.foes) if (f !== hit && f !== S.boss && !f.out) f.struck(S, true);
    for (const q of S.items) if (q.solid && q.shot && !q.gone && q.z > 40 && q.z < 1200) q.struck(S);
  }
  /** The chosen lane lights up; under everything else. */
  lay(g, S) { if (S.gunner && !S.hard && !S.script) lane2(g, S, this.lane, 0.15, '255,236,140'); }
  draw(g, S) {
    for (const q of this.shots) if (q.big) stamp(g, S.art.bigsnow[Math.floor(S.t / 5) % 4], q.x, q.y, Math.max(0.6, q.size * 1.25), 0.5, 0.5); else stamp(g, S.art.props.snowball, q.x, q.y, Math.max(0.3, q.size * 1.5), 0.5, 0.5);
    if (S.script || S.lost) return;
    const seen = S.gunner || this.hand > 0, x = Math.round(this.x), y = Math.round(this.y), on = !!this.target, r = Math.round((on ? 15 : 19) + Math.sin(S.t * 0.16) * 1.5);
    if (!seen && !on) return;
    const c = !seen ? 'rgba(255,255,255,0.5)' : this.ready ? '#80e8ff' : on ? '#ff5060' : '#ffffff';
    for (const [col, o] of [['rgba(8,4,26,0.8)', 1], [c, 0]]) { // four corners and a dot
      g.fillStyle = col;
      for (const a of [-1, 1]) for (const b of [-1, 1]) { g.fillRect(x + a * r - (a > 0 ? 7 : 0) - o, y + b * r - (b > 0 ? 2 : 0) - o, 7 + o * 2, 2 + o * 2); g.fillRect(x + a * r - (a > 0 ? 2 : 0) - o, y + b * r - (b > 0 ? 7 : 0) - o, 2 + o * 2, 7 + o * 2); }
      if (seen) g.fillRect(x - 1 - o, y - 1 - o, 3 + o * 2, 3 + o * 2);
    }
    if (S.gunner && S.players > 1) drawText(g, `${S.who[1] + 1}P`, x + r + 9, y - r - 4, { style: 'gold' });
  }
}
