// What the crew needs to know: hearts, sweets, the giant snowball and the way still to go.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { glow } from '../core/fx.js';
import { plate, bigText } from '../stage/draw.js';
import { bossBar, swapButton } from '../stage/hud.js';
import { JUMP_PAD, SABER_PAD, PAUSE_PAD } from '../core/input.js';
import { GAUGE } from './gunner.js';
import { RUSH } from './boat.js';

const bar = (g, x, y, w, k, c, hi, back = '#2c2848') => { g.fillStyle = '#08041a'; g.fillRect(x - 2, y - 2, w + 4, 11); g.fillStyle = back; g.fillRect(x, y, w, 7); const n = Math.round(w * Math.max(0, Math.min(1, k))); g.fillStyle = c; g.fillRect(x, y, n, 7); g.fillStyle = hi; g.fillRect(x, y + 1, n, 2); };
export function drawVoyageHud(g, S) {
  const { t, boat: b, gun } = S, { props } = S.art, touch = S.game.input.device === 'touch' ? 34 : 0;
  plate(g, 3, 3, 14 + S.full * 20 + 58, 26, 0.5);
  for (let i = 0; i < S.full; i++) { const on = i < b.hearts, lost = i === b.hearts && b.ache > 0; g.drawImage(on || (lost && t % 6 < 3) ? props.heart : props.heartEmpty, 8 + i * 20, 7 - (on && b.hearts === 1 && t % 40 < 8 ? 1 : 0)); }
  g.drawImage(props.candy[0], 12 + S.full * 20, 8);
  drawText(g, String(S.sweets), 34 + S.full * 20, 14, { align: 'left', style: 'white' });
  if (b.boost > 0) { // cocoa in the tank
    plate(g, 3, 30, 142, 28, 0.5);
    g.drawImage(props.cocoa[0], 6, 28);
    bar(g, 35, 43, 102, b.boost / RUSH, ['#40d8f0', '#58f0a0', '#f8e050', '#ff80b0'][(t >> 2) & 3], '#ffffff');
  }
  // The snow gauge
  const x = 492 - touch, k = gun.shown / GAUGE;
  plate(g, x, 3, 145, 26, 0.5);
  if (gun.ready) glow(g, x + 15, 16, 24, 0x80e0ff, 0.6 + 0.4 * Math.sin(t * 0.2));
  const r = Math.round(16 + 8 * Math.min(1, k));
  g.drawImage(props.snowball, Math.round(x + 15 - r / 2), Math.round(16 - r / 2 + (gun.ready ? Math.sin(t * 0.3) : 0)), r, r);
  bar(g, x + 34, 12, 104, k, gun.ready && t % 12 < 6 ? '#ffffff' : '#50b8f0', '#d0f4ff');
  if (S.solo && t % 900 > 700 && !S.script && !S.hints[0]) drawText(g, tr('PLAYER 2: PRESS A BUTTON'), 634 - touch, 36, { align: 'right', style: 'dim' });
  if (S.boss && S.bossOn) bossBar(g, S, 280 - touch, 192, 18); else route(g, S);
}
/** A line from here to the Captain, with a flag at every gate. */
function route(g, S) {
  const { starts, end } = S.chart, x = 236, w = 200, y = 14, at = (d) => Math.round(x + (w * Math.min(d, end)) / end);
  g.fillStyle = 'rgba(8,4,26,0.5)'; g.fillRect(x - 6, y - 5, w + 14, 12);
  g.fillStyle = '#5c6c98'; g.fillRect(x, y, w, 2);
  g.fillStyle = '#ffd860'; g.fillRect(x, y, at(S.far) - x, 2);
  starts.slice(1).forEach((d, i) => { const on = S.far >= d; g.fillStyle = on ? '#58d870' : '#e83848'; g.fillRect(at(d), y - 4, 1, 8); if (i < starts.length - 2) g.fillRect(at(d) + 1, y - 4, 5, 3); });
  const X = at(S.far); g.fillStyle = '#08041a'; g.fillRect(X - 5, y - 2, 11, 6); g.fillStyle = '#e03040'; g.fillRect(X - 4, y, 9, 3); g.fillStyle = '#ffffff'; g.fillRect(X - 1, y - 4, 3, 4);
}
export function drawVoyageThumbs(g, S) {
  const { input } = S.game;
  if (input.device !== 'touch') return;
  const s = input.touch.stick, ring = (x, y, r, a, c = '#ffffff') => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; }, bx = s ? s.x0 : 56, by = s ? s.y0 : 300;
  ring(bx, by, 32, 0.16); ring(s ? s.x : bx, s ? s.y : by, 14, 0.4);
  g.fillStyle = '#ffffff'; g.globalAlpha = 0.6;
  for (const d of [-1, 1]) for (let i = 0; i < 6; i++) g.fillRect(Math.round(bx + d * (27 - i)), by - i, 1, i * 2 + 1);
  const on = input.touch.jump.size;
  ring(JUMP_PAD.x, JUMP_PAD.y, JUMP_PAD.r, on ? 0.45 : 0.22, '#ff5050'); ring(JUMP_PAD.x, JUMP_PAD.y, JUMP_PAD.r - 4, on ? 0.3 : 0.12);
  g.globalAlpha = 0.85; g.fillStyle = '#ffffff';
  for (let i = 0; i < 9; i++) g.fillRect(JUMP_PAD.x - i, JUMP_PAD.y - 10 + i, i * 2 + 1, 1);
  g.fillRect(JUMP_PAD.x - 3, JUMP_PAD.y - 1, 7, 11);
  ring(SABER_PAD.x, SABER_PAD.y, SABER_PAD.r, S.gun.cool > 10 ? 0.5 : 0.24, '#50c8ff'); ring(SABER_PAD.x, SABER_PAD.y, SABER_PAD.r - 4, 0.12);
  g.globalAlpha = 0.9; g.drawImage(S.art.props.snowball, SABER_PAD.x - 14, SABER_PAD.y - 14, 28, 28);
  if (input.choosy) swapButton(g);
  g.fillStyle = '#ffffff'; g.fillRect(PAUSE_PAD.x - 6, PAUSE_PAD.y - 6, 4, 13); g.fillRect(PAUSE_PAD.x + 2, PAUSE_PAD.y - 6, 4, 13);
  g.globalAlpha = 1;
}
/** Halfway: what the crew has done so far. */
export function drawTally(g, S) {
  const { card: c } = S, k = Math.min(1, c.t / 40), up = c.up ?? 0, x = c.x ?? 14; // up and x: out of the way of the crew
  if (c.title) { g.globalAlpha = Math.max(0, k - Math.max(0, (c.t - (c.life ?? 999)) / 30)); drawText(g, c.over ?? '', 320, 70 - up, { size: 2, style: 'white' }); bigText(g, c.title, 320, 100 - up, 'fire', 2); if (c.under) drawText(g, c.under, 320, c.rows ? 338 : 146 - up, { style: 'gold' }); g.globalAlpha = 1; }
  if (!c.rows) return;
  plate(g, x, 190, 216, 18 + c.rows.length * 18, 0.6 * Math.min(1, Math.max(0, (c.t - 40) / 20)));
  c.rows.forEach(([name, v], i) => { const n = c.t - 60 - i * 26; if (n < 0) return; drawText(g, tr(name), x + 14, 200 + i * 18, { align: 'left', style: 'steel' }); drawText(g, typeof v === 'number' ? String(Math.round(v * Math.min(1, n / 22))) : v, x + 202, 200 + i * 18, { align: 'right', style: 'white' }); });
}
