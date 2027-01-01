// What the temple is made of: its front on the beach, the altar with the
// sabre, vines, crystals that open doors, and the cell at the far end.
import { sprite, spot } from './draw.js';
import { glow } from '../core/fx.js';
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { hilt } from './saber.js';
import { LANE } from './player.js';
import { SANTA } from '../art/santa.js';

/** Flickering light on the wall. */
function flame(g, S, x, y, k = 1) {
  glow(g, x, y - 4, 44, 0xff9030, 0.42 + 0.1 * Math.sin(S.t * 0.31 + x));
  for (let i = 0; i < 9; i++) { const u = ((S.t * 0.5 + i * 7) % 26) / 26, w = Math.max(1, Math.round((1 - u) * 7 * k)); g.fillStyle = u < 0.3 ? '#fff4b0' : u < 0.6 ? '#ffb030' : '#e05020'; g.fillRect(Math.round(x + Math.sin(S.t * 0.2 + i * 2.1) * 3 * u - w / 2), Math.round(y - u * 22 * k), w, 3); }
}
export const torch = (x) => ({ kind: 'decor', x, y: 262, z: 0, key: 0, update() {}, draw(g, S) { sprite(g, S.art.props.torch, x, 176); flame(g, S, x, 132); } });
/** Points at the bottom of a hole, so nobody mistakes it for a way down. */
export const spikes = (x, w) => ({
  kind: 'decor', x: x + w / 2, y: 262, z: 0, key: -1, update() {},
  draw(g) { for (let i = x + 12; i < x + w - 14; i += 14) { const h = 20 + ((i * 7) % 9); g.fillStyle = '#1c140c'; g.beginPath(); g.moveTo(i - 1, 361); g.lineTo(i + 6, 358 - h); g.lineTo(i + 13, 361); g.fill(); g.fillStyle = '#8c7850'; g.beginPath(); g.moveTo(i + 1, 361); g.lineTo(i + 6, 361 - h); g.lineTo(i + 7, 361); g.fill(); } },
});

/** The temple from outside. open: 1 shows a lit doorway, 0 a slab of stone. */
export const facade = (x, open) => ({
  kind: 'facade', x, y: 264, z: 0, key: 1, open: open ? 1 : 0, update() {},
  draw(g, S) {
    const { temple } = S.art, L = Math.round(x - temple.ax), T = 270 - temple.canvas.height, dx = L + temple.door.x, dy = T + temple.door.y, { w, h } = temple.door;
    g.drawImage(temple.canvas, L, T);
    const up = Math.round(this.open * (h - 6));
    if (up) { g.fillStyle = '#140c0c'; g.fillRect(dx, dy + h - up, w, up); g.globalAlpha = 0.5; g.fillStyle = '#7c3c14'; g.fillRect(dx + 8, dy + h - Math.min(up, h - 20), w - 16, Math.min(up, h - 20)); g.globalAlpha = 1; glow(g, x, dy + h - 24, 56, 0xffa040, 0.5 * this.open); }
    if (up < h - 6 || !up) g.drawImage(temple.slab, 0, up, w, h - up, dx, dy, w, h - up);
    for (const s of [-1, 1]) flame(g, S, x + s * 74, dy + 34, 1.2);
  },
});
/** Heavy slab across the corridor. Opens for its crystals, or when the story says so. */
export const slabDoor = (x, id, need = 0) => ({
  kind: 'slab', id, x, y: LANE, z: 0, key: LANE - 20, block: true, stop: 400, wide: 16, lift: 0, lit: 0, need,
  unlock(S) { if (this.on) return; this.on = true; S.sound('door'); S.shake(4); },
  update(S) {
    if (need && this.lit >= need) this.unlock(S);
    if (this.on && this.lift < 200) { this.lift += 2.2; if (S.t % 4 === 0) S.dust(x + (Math.random() - 0.5) * 40, LANE + 10, 2); }
    this.block = this.lift < 70;
  },
  draw(g, S) {
    const img = S.art.props.slab, Y = Math.round(LANE + 22 - this.lift);
    g.drawImage(img, x - 24, Y - img.height);
    for (let i = 0; i < need; i++) { const c = i < this.lit; if (c) glow(g, x, Y - 150 + i * 26, 20, 0x40f0e0, 0.8); g.fillStyle = c ? '#b0fff0' : '#2c2418'; g.fillRect(x - 4, Y - 154 + i * 26, 8, 8); }
  },
});
/** Curtain of vines: only a sabre gets through. */
export const vines = (x) => ({
  kind: 'vines', x, y: LANE, z: 0, key: LANE + 1, block: true, stop: 400, wide: 8, half: 16, high: 200, left: 2, jolt: 0,
  cut(S, p) {
    S.sound('zap');
    this.jolt = 14;
    for (let i = 0; i < 9; i++) S.bit(S.art.props.leaf[i % 2], x + (Math.random() - 0.5) * 30, LANE - 20 - Math.random() * 120, p.face * (1 + Math.random() * 3), -1 - Math.random() * 2, i);
    if (--this.left <= 0) { this.gone = true; S.sound('crack'); for (let i = 0; i < 14; i++) S.bit(S.art.props.leaf[i % 2], x + (Math.random() - 0.5) * 40, 60 + Math.random() * 240, (Math.random() - 0.5) * 3, -Math.random() * 2, i); }
  },
  update() { if (this.jolt) this.jolt--; },
  draw(g, S) { const img = S.art.props.vines, sway = Math.sin(S.t * 0.03 + x) * 1.5 + Math.sin(this.jolt * 1.3) * this.jolt * 0.4; for (let y = 0; y < img.height; y += 6) g.drawImage(img, 0, y, img.width, 6, Math.round(x - img.width / 2 + (sway * y) / 160), y + (this.left < 2 && y > 190 ? 400 : 0), img.width, 6); },
});
/** Struck by a sabre it lights up, and helps to open the door with the same id. */
export const crystal = (id, x, z) => ({
  kind: 'crystal', id, x, y: LANE, z, key: LANE - 2, half: 14, high: 34,
  cut(S) {
    if (this.on) return;
    this.on = true;
    S.sound('star'); S.sound('zap');
    for (let i = 0; i < 16; i++) S.twinkle(x + (Math.random() - 0.5) * 40, LANE - z - 18 + (Math.random() - 0.5) * 40);
    const d = S.things.find((q) => q.kind === 'slab' && q.id === id);
    if (d) d.lit++;
  },
  update() {},
  draw(g, S) {
    const Y = LANE - z + (this.on ? Math.sin(S.t * 0.06) * 2 : 0);
    if (!S.pitAt(x)) spot(g, x, LANE, 24, 0.3);
    if (this.on) glow(g, x, Y - 18, 46, 0x40f0e0, 0.7); else glow(g, x, Y - 18, 24, 0x4080a0, 0.25 + 0.15 * Math.sin(S.t * 0.08));
    sprite(g, S.art.props.crystal[this.on ? 1 : 0], x, Y);
  },
});
/** Where the sabre has been waiting, in a shaft of light. */
export const altar = (x, empty) => ({
  kind: 'altar', x, y: 292, z: 0, key: 290, empty, lift: 0, power: 0, update() {},
  draw(g, S) {
    const k = this.power;
    g.globalCompositeOperation = 'lighter';
    for (const [w, a] of [[30, 0.1], [54, 0.07]]) { g.fillStyle = `rgba(255,240,190,${a + 0.03 * Math.sin(S.t * 0.04) + k * 0.12})`; g.beginPath(); g.moveTo(x - w * 0.4, 0); g.lineTo(x + w * 0.4, 0); g.lineTo(x + w, 296); g.lineTo(x - w, 296); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    sprite(g, S.art.props.altar, x, 300);
    if (this.empty) return;
    const y = 236 - this.lift + Math.sin(S.t * 0.05) * 3;
    glow(g, x, y, 34, 0xfff0c0, 0.5 + k * 0.4);
    hilt(g, S, x, y);
    if (S.t % 9 === 0) S.twinkle(x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 40);
  },
});
/** Behind these bars somebody is waiting. */
/** thief: nobody had expected that one in there. */
export const cell = (x, thief = false) => ({
  kind: 'cell', x, y: 280, z: 0, key: 280, lift: 0, shut: true, pose: thief ? 'walk' : 'sit', face: -1, t: 0, thief,
  head() { return { x: this.x, y: this.pose === 'sit' ? 214 : 200 }; },
  update() { this.t++; },
  draw(g, S) {
    const set = S.art[thief ? 'digger' : 'princess'], list = set[this.pose] ?? set.idle;
    if (this.shut !== 'empty' && thief) { spot(g, x, 284, 30, 0.4); sprite(g, list[this.pose === 'walk' ? (this.t % 160 < 40 ? Math.floor(this.t / 6) % list.length : 0) : Math.floor(this.t / 10) % list.length], x, 287, this.face < 0); } else if (this.shut !== 'empty') { spot(g, x, 284, 34, 0.4); sprite(g, list[Math.floor(this.t / 14) % list.length], x, 284, this.face < 0, SANTA.cx, SANTA.foot); }
    if (this.lift < 166) { // the gate slides up into the arch
      const img = S.art.props.jail, cut = Math.max(0, Math.round(this.lift) - 4);
      g.drawImage(img, 0, cut, img.width, img.height - cut, x - 65, 292 - img.height - Math.round(this.lift) + cut, img.width, img.height - cut);
    }
    if (this.shut === true) { glow(g, x - 46, 240, 24, 0xffd060, 0.35 + 0.2 * Math.sin(S.t * 0.1)); sprite(g, S.art.props.lock, x - 46, 262); }
  },
});
/** An open door: whoever stands in front of it and pushes up goes in. */
export const gateway = (x, go) => ({
  kind: 'gateway', x, y: 264, z: 0, key: LANE + 40, near: 0,
  update(S) {
    const who = S.script ? null : S.people.find((h) => Math.abs(h.x - x) < 36 && h.ground && !h.stun); this.near = who ? Math.min(1, this.near + 0.08) : Math.max(0, this.near - 0.08);
    if (who && (who.second ? S.ctl2 : S.ctl).y < -0.6) { this.gone = true; go(); }
  },
  draw(g, S) { if (this.near < 0.05 || S.script) return; const y = 232 - 60 * this.near + Math.round(Math.sin(S.t * 0.14) * 2); g.globalAlpha = this.near; drawText(g, tr('UP: GO IN'), x, y, { style: 'gold' }); g.fillStyle = '#ffd048'; for (let i = 0; i < 7; i++) g.fillRect(x - i, y - 14 + i, i * 2 + 1, 1); g.globalAlpha = 1; },
});
/** Daylight at the end. */
export const wayOut = (x) => ({
  kind: 'decor', x, y: 262, z: 0, key: 1, on: 0, update() {},
  draw(g) { const k = this.on; if (!k) return; g.globalAlpha = k; g.fillStyle = '#fffbe0'; g.fillRect(x - 30, 262 - 128, 60, 128); g.globalAlpha = 1; glow(g, x, 210, 100, 0xfff0b0, k); },
});

