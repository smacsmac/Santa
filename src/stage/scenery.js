// Backgrounds of the walking parts: rooms, parallax, garlands and floor gaps.
import { FLOOR, pit } from '../art/places.js';
import { glow } from '../core/fx.js';

/** Repeat an image sideways; offset grows as the camera moves right. */
export function tile(g, img, offset, y) {
  const w = img.width;
  for (let x = -(((offset % w) + w) % w); x < 640; x += w) g.drawImage(img, Math.round(x), Math.round(y));
}
const BULBS = ['#ff5058', '#ffd848', '#58e070', '#58b8ff'], TINT = [0xff5058, 0xffd848, 0x58e070, 0x58b8ff];
/** Stolen Christmas lights, strung along the prison beam. */
function garland(g, cam, t) {
  const L = 120, i0 = Math.floor(cam / L);
  for (let i = i0; i < i0 + 7; i++) {
    const x0 = i * L - cam, sag = 11 + (i % 3) * 3, y = (u) => 40 + sag * 4 * u * (1 - u) + Math.sin(t * 0.03 + i) * u * (1 - u) * 6;
    g.fillStyle = '#123420';
    for (let x = 0; x < L; x += 2) g.fillRect(Math.round(x0 + x), Math.round(y(x / L)), 2, 2);
    for (let k = 1; k < 7; k++) {
      const u = k / 7, X = Math.round(x0 + u * L), Y = Math.round(y(u)) + 2, c = (i * 7 + k) & 3, on = (t + (i * 5 + k) * 17) % 110 < 78;
      g.fillStyle = on ? BULBS[c] : '#3c3450';
      g.fillRect(X - 1, Y, 4, 5);
      if (on) { g.fillStyle = '#ffffff'; g.fillRect(X, Y + 1, 1, 2); glow(g, X + 1, Y + 3, 11, TINT[c], 0.5); }
    }
  }
}
const pits = new Map();
export function drawPlace(g, S, cam) {
  const { art, t } = S;
  if (S.zone === 'island') {
    const c = cam - 20000;
    g.drawImage(art.daySky, 0, 0);
    tile(g, art.puffs, c * 0.05 + t * 0.12, 44);
    tile(g, art.isles, c * 0.12, 95);
    tile(g, art.sea, c * 0.2 + t * 0.15, 212);
    tile(g, art.nearPuffs, c * 0.18 + t * 0.25, 2);
    tile(g, art.jungleFar, c * 0.4, 136);
    tile(g, art.jungleNear, c * 0.68, 162);
  }
  let theme = '';
  for (const r of S.rooms) {
    if (r.x > cam + 640 || r.x + r.w < cam) continue;
    g.drawImage(art.rooms[r.name], r.x - cam, 0);
    theme = r.theme === 'prison' ? 'prison' : theme;
    if (r.name === 'gears') for (const [i, x, y, d] of [[0, 146, 134, 1], [1, 232, 112, -1], [2, 290, 152, 1], [0, 362, 138, -1]]) { const f = art.gears[i], q = f[(((Math.floor(t / 5) * d) % 6) + 6) % 6]; g.drawImage(q, r.x - cam + x - q.width / 2, y - q.height / 2); }
    if (r.name === 'sun' && S.hole) { // the pane is gone: blue sky, and a few teeth of glass in the frame
      const x = r.x - cam + 222;
      g.save();
      g.beginPath(); g.ellipse(x + 100, 63, 100, 40, 0, Math.PI, 0); g.lineTo(x + 200, 190); g.lineTo(x, 190); g.clip();
      g.drawImage(art.daySky, 300, 40, 200, 170, x, 22, 200, 170);
      g.fillStyle = '#ffe8a8';
      for (const [a, b, c, d, e, f] of [[0, 190, 34, 190, 0, 150], [200, 190, 150, 190, 200, 158], [0, 96, 0, 60, 26, 70], [200, 60, 200, 104, 172, 76], [70, 190, 104, 190, 84, 170], [80, 20, 120, 20, 104, 46]]) { g.beginPath(); g.moveTo(x + a, b); g.lineTo(x + c, d); g.lineTo(x + e, f); g.fill(); }
      g.restore();
    }
  }
  for (const h of S.pits) {
    if (h.x > cam + 640 || h.x + h.w < cam) continue;
    const key = h.theme + h.w;
    if (!pits.has(key)) pits.set(key, pit(h.w, h.theme));
    g.drawImage(pits.get(key), Math.round(h.x - cam), FLOOR);
    if (h.theme === 'beach') { // foam along the shore and lazy glints
      g.fillStyle = '#ffffff';
      for (let y = FLOOR; y < 360; y += 3) { const q = Math.round(2 + Math.sin(y * 0.3 + t * 0.05) * 2); g.fillRect(Math.round(h.x - cam) - 1, y, q + 1, 3); g.fillRect(Math.round(h.x + h.w - cam) - q, y, q + 1, 3); }
      g.globalAlpha = 0.5;
      for (let i = 0; i < h.w / 24; i++) { const y = FLOOR + 6 + ((i * 37) % 90), x = h.x + ((i * 83 + t * 0.2) % (h.w - 24)); g.fillRect(Math.round(x - cam), y, 8 + ((i * 7) % 9), 1); }
      g.globalAlpha = 1;
    }
  }
  if (theme === 'prison') {
    const edge = S.rooms.find((r) => r.theme === 'works')?.x - cam;
    if (edge < 640) { g.save(); g.beginPath(); g.rect(0, 0, edge, 360); g.clip(); garland(g, cam, t); g.restore(); } else garland(g, cam, t);
  }
}
