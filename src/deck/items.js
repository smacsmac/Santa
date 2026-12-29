// Things in the way and things worth having, above and below the water.
import { stamp } from '../voyage/stamp.js';
import { glow } from '../core/fx.js';
import { LINES } from '../art/deep.js';
import { BODY } from './boat.js';
import { BX, VW, FLOOR, clamp, pick } from './view.js';

// solid: [half its width, bottom, top] - bump into the front and it hurts, slide over or under it and it does not
// sting: radius - never touch these. sweet: radius - always do.
const KINDS = {
  floe: { solid: [46, -14, 30] }, berg: { solid: [62, -26, 140] }, coral: { solid: [58, FLOOR, -40] },
  mine: { sting: 17 }, jelly: { sting: 18 }, gull: { sting: 16 },
  mint: { sweet: 12 }, treat: { sweet: 16 }, star: { sweet: 20 }, gift: { sweet: 24 }, heart: { sweet: 18 }, cocoa: { sweet: 26 }, chest: { sweet: 30 },
  whale: {}, pole: {},
};
/** o: { h: height, i: which picture, up: 1 or -1 to show an arrow over it } */
export const put = (name, at, o = {}) => ({ name, at, h: 0, t: 0, i: Math.floor(pick(at) * 12), ...KINDS[name], ...o, update, draw, crash, take });

function update(S) {
  this.t++;
  const b = S.boat, x = this.x = BX + this.at - S.far;
  if (x < -170) { this.gone = true; return; }
  if (this.name === 'jelly') this.y = this.h + Math.sin(this.t * 0.03 + this.i) * 20; else if (this.name === 'mine' && this.h > -20) this.y = S.wave(x) + this.h; else if (this.name === 'gull') { this.at -= 0.7; this.y = this.h + Math.sin(this.t * 0.06) * 7; } else this.y = this.h;
  if (S.lost) return;
  const dx = x - BX;
  if (this.solid && !this.broken) {
    const [w, lo, hi] = this.solid;
    if (Math.abs(dx) > w + BODY.long) { this.side = null; return; }
    if (!this.side) this.side = b.h + BODY.low > hi - 14 ? 'over' : b.h + BODY.top < lo + 26 ? 'under' : dx < -w ? 'past' : 'front';
    if (this.side === 'front') { this.crash(S); return; }
    if (this.side === 'over') b.bed = Math.max(b.bed ?? -999, hi - BODY.low - 4); else if (this.side === 'under') b.roof = Math.min(b.roof ?? 999, lo - BODY.dome);
    return;
  }
  const near = clamp(dx, -BODY.slim, BODY.slim), up = clamp(this.y, b.h + (this.sweet ? BODY.low : -8), b.h + (this.sweet ? 96 : 66)), d = Math.hypot(dx - near, this.y - up);
  if (this.sting) { if (d < this.sting && !this.hitOnce) { this.hitOnce = true; if (b.boost > 0) { this.gone = true; S.puff(x, this.y, '#d0a0f0', 14); S.sound('stomp'); S.eat(2, true); } else S.hurt(); } return; }
  if (this.sweet) { if (this.name !== 'chest' ? d < this.sweet : !this.open && Math.abs(dx) < 70 && b.h < -96) this.take(S); return; }
  if (this.name === 'whale' && !this.blown && Math.abs(dx) < 66 && b.h > -30 && b.h < 40 && !S.script) { this.blown = 1; b.launch(S); }
  if (this.blown) this.blown++;
  if (this.name === 'pole' && !this.lit && dx < 20) { this.lit = true; S.reach(this.n); }
}
/** What is left of an iceberg after a boat has gone through it. */
function crash(S) {
  const b = S.boat, safe = b.boost > 0 || b.inv > 0;
  this.broken = true; this.t = 0;
  S.sound(this.name === 'coral' ? 'crack' : 'glass'); S.shake(5);
  const [, lo, hi] = this.solid, c = this.name === 'coral' ? ['#f078a8', '#f8a848', '#50c8d0'] : ['#ffffff', '#c8f0fc', '#8cc8ec'];
  for (let i = 0; i < 26; i++) S.bit(this.x + (Math.random() - 0.5) * 90, Math.max(lo, -60) + Math.random() * (Math.min(hi, 120) - Math.max(lo, -60)), { vx: (Math.random() - 0.3) * 5, vh: Math.random() * 4, r: 4 + Math.random() * 7, color: c[i % 3], life: 46 });
  if (!safe) S.hurt(); else if (b.boost > 0) S.eat(2, true);
}
function take(S) {
  const [x, h] = [this.x, this.y];
  if (this.name === 'chest') { this.open = true; S.sound('door'); S.sound('star'); if (S.boat.hearts < S.full) S.heal(); else { S.eat(10, true); S.say('+10', x, h + 80); } for (let i = 0; i < 16; i++) S.fizz(x + (Math.random() - 0.5) * 50, h + 30 + Math.random() * 20, 2 + Math.random() * 4); return; }
  this.gone = true;
  if (this.name === 'heart') S.heal(); else if (this.name === 'cocoa') { S.rush(); S.tell('cocoa'); } else if (this.name === 'gift') { S.count('gift'); S.unwrap(this); } else { const n = { mint: 1, treat: 5, star: 10 }[this.name]; S.eat(n); if (n > 1) S.say(`+${n}`, x, h + 20); if (n === 10) S.sound('star'); }
  for (let i = 0; i < 6; i++) S.fx.add({ kind: 'spark', x: x + (Math.random() - 0.5) * 14, y: S.y(h) + (Math.random() - 0.5) * 14, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.6) * 1.8, r: 1.5, life: 20 });
}
function draw(g, S) {
  const { art, t } = S, D = art.deep, { x } = this, y = S.y(this.y ?? this.h), put2 = (img, dy, k = 1) => stamp(g, img, x, y + dy, k);
  if (x === undefined || x > VW + 120) return;
  if (this.broken) return;
  switch (this.name) {
    case 'berg': { const img = D.berg[this.i % 2]; g.drawImage(img, Math.round(x - 75), Math.round(S.y(S.wave(x) * 0.4) - LINES.berg)); break; }
    case 'floe': { const img = D.floe[this.i % 3]; g.drawImage(img, Math.round(x - img.width / 2), Math.round(S.y(S.wave(x) * 0.7) - LINES.floe)); break; }
    case 'coral': { const img = D.coral[this.i % 3]; g.drawImage(img, Math.round(x - img.width / 2), Math.round(S.y(FLOOR - 8) - 190)); break; }
    case 'mine': { if (this.h < -20) { g.fillStyle = '#283058'; for (let v = 24; y + v < S.y(FLOOR); v += 7) g.fillRect(Math.round(x + Math.sin(v * 0.05 + t * 0.03) * 3) - 1, Math.round(y + v), 3, 5); } const img = D.mine[Math.floor(t / 14) % 2]; stamp(g, img, x, y, 0.84, 0.5, 0.5); break; }
    case 'jelly': { glow(g, x, y, 44, this.i % 2 ? 0x50a8f0 : 0xf070c0, 0.5); const img = D.jelly[this.i % 2][Math.floor(t / 8 + this.i) % 6]; g.drawImage(img, Math.round(x - 30), Math.round(y - 28)); break; }
    case 'gull': g.drawImage(D.gull[Math.floor(this.t / 5) % 6], Math.round(x - 46), Math.round(y - 36)); break;
    case 'mint': { const img = art.mint[Math.floor(t / 7 + this.i) % 6]; stamp(g, img, x, y, 0.8, 0.5, 0.5); break; }
    case 'treat': stamp(g, art.treat[this.i % art.treat.length], x, y + Math.sin(t * 0.06 + this.i) * 3, 0.95, 0.5, 0.5); break;
    case 'star': glow(g, x, y, 40, 0xffe080, 0.6 + 0.3 * Math.sin(t * 0.1)); g.drawImage(D.star[Math.floor(t / 8) % 4], Math.round(x - 24), Math.round(y - 24)); break;
    case 'gift': put2(D.gift[this.i % 3], 62 + Math.sin(t * 0.05) * 4, 0.86); break;
    case 'heart': stamp(g, art.heart[0], x, y + Math.sin(t * 0.08) * 3, 0.8, 0.5, 0.5); break;
    case 'cocoa': put2(D.cocoa[Math.floor(t / 9) % 4], 22, 0.86); break;
    case 'chest': g.drawImage(D.chest[this.open ? 1 : 0], Math.round(x - 38), Math.round(y - 62)); if (!this.open) glow(g, x, y - 24, 40, 0xffe080, 0.3 + 0.2 * Math.sin(t * 0.08)); break;
    case 'whale': { const dip = this.blown ? Math.min(60, Math.max(0, this.blown - 26) * 0.9) : 0, img = D.whale; if (this.blown && this.blown < 40) { g.fillStyle = '#e8faff'; for (let i = 0; i < 26; i++) { const v = (i / 26) * Math.min(1, this.blown / 8) * 120; g.fillRect(Math.round(x - 14 + Math.sin(i * 7 + t) * (3 + v * 0.12)), Math.round(S.y(92 + v)), 5, 7); } } g.drawImage(img, Math.round(x - 100), Math.round(S.y(Math.sin(t * 0.04) * 3) - LINES.whale + dip)); break; }
    case 'pole': g.drawImage(D.pole[this.lit ? 1 : 0], Math.round(x - 36), Math.round(S.y(S.wave(x)) - LINES.pole)); break;
  }
}
/** A little help for new captains: which way round this one? */
export function arrows(g, S) {
  for (const q of S.items) {
    if (!q.up || q.broken || q.side || q.x === undefined || q.x > BX + 420 || q.x < BX + 30) continue;
    arrow(g, S, q.x - (q.up < 0 ? 78 : 0), S.y(q.up < 0 ? -8 : 78), q.up);
  }
  // A spiky one on its way: nothing for a sabre
  for (const b of S.balls) if (b.kind === 'spike' && b.state === 'in') arrow(g, S, b.x, S.y(b.h + 30), 1);
}
/** d: 1 for up, -1 for down. */
function arrow(g, S, x, y, d) {
  x = Math.round(clamp(x, 30, VW - 24)); y = Math.round(y + Math.sin(S.t * 0.16) * 4 * -d);
  for (const [w, c] of [[18, '#08041a'], [15, S.t % 30 < 20 ? '#ffd840' : '#ffffff']]) { g.fillStyle = c; for (let i = 0; i < w; i++) g.fillRect(x - i, y - d * (w - i), i * 2 + 1, 1); g.fillRect(x - Math.round(w * 0.4), d > 0 ? y : y - w + 2, Math.round(w * 0.8) + 1, w - 2); }
}
