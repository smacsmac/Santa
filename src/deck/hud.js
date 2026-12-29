// Hearts and sweets, the row of balls sent back, and the way still to go.
import { drawText } from '../core/font.js';
import { glow } from '../core/fx.js';
import { plate } from '../stage/draw.js';
import { bossBar, swapButton } from '../stage/hud.js';
import { tr } from '../core/lang.js';
import { hue } from '../stage/saber.js';
import { css } from '../core/pix.js';
import { JUMP_PAD, ROLL_PAD, PAUSE_PAD } from '../core/input.js';
import { RUSH } from '../voyage/boat.js';
import { HEROES } from '../stage/heroes.js';

const bar = (g, x, y, w, k, c) => { g.fillStyle = '#08041a'; g.fillRect(x - 2, y - 2, w + 4, 11); g.fillStyle = '#2c2848'; g.fillRect(x, y, w, 7); const n = Math.round(w * Math.max(0, Math.min(1, k))); g.fillStyle = c; g.fillRect(x, y, n, 7); g.fillStyle = '#ffffff'; g.fillRect(x, y + 1, n, 2); };
export const DUEL_PAD = { x: 54, y: 304, r: 32 }, HOP_PAD = { x: 128, y: 326, r: 26 };
export function drawDeckHud(g, S) {
  const { t, boat: b, guard } = S, { props } = S.art, touch = S.game.input.device === 'touch' ? 34 : 0;
  plate(g, 3, 3, 14 + S.full * 20 + 58, 26, 0.5);
  for (let i = 0; i < S.full; i++) { const on = i < b.hearts, lost = i === b.hearts && b.ache > 0; g.drawImage(on || (lost && t % 6 < 3) ? props.heart : props.heartEmpty, 8 + i * 20, 7 - (on && b.hearts === 1 && t % 40 < 8 ? 1 : 0)); }
  g.drawImage(props.candy[0], 12 + S.full * 20, 8);
  drawText(g, String(S.sweets), 34 + S.full * 20, 14, { align: 'left', style: 'white' });
  if (b.boost > 0) { plate(g, 3, 30, 142, 28, 0.5); g.drawImage(props.cocoa[0], 6, 28); bar(g, 35, 43, 102, b.boost / RUSH, ['#40d8f0', '#58f0a0', '#f8e050', '#ff80b0'][(t >> 2) & 3]); }
  // How many in a row
  const x = 548 - touch;
  plate(g, x, 3, 89, 26, 0.5);
  const c = hue(guard.saber, t);
  glow(g, x + 16, 16, 18, c, 0.5);
  g.fillStyle = css(c); for (let i = 0; i < 13; i++) g.fillRect(x + 11 + i, 20 - i, 3, 3); g.fillStyle = '#ffffff'; for (let i = 1; i < 12; i++) g.fillRect(x + 12 + i, 21 - i, 1, 1); g.fillStyle = '#8894b0'; for (let i = 0; i < 5; i++) g.fillRect(x + 6 + i, 25 - i, 3, 3);
  drawText(g, `X ${guard.combo}`, x + 36, 14, { align: 'left', style: guard.combo >= 5 ? 'gold' : 'white' });
  if (HEROES[S.heroes[1]].shield) { const on = !guard.tired; g.globalAlpha = on ? 1 : 0.35; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + 76, 16, 7, 0, 7); g.fill(); g.fillStyle = '#e02c40'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + 76, 16); g.arc(x + 76, 16, 6, i * 2.094, i * 2.094 + 1.047); g.fill(); } g.globalAlpha = 1; }
  if (S.solo && t % 900 > 700 && !S.script && !S.hints[0]) drawText(g, tr('PLAYER 2: PRESS A BUTTON'), 634 - touch, 36, { align: 'right', style: 'dim' });
  if (S.boss && S.bossOn) bossBar(g, S, 280 - touch, 206, 18); else route(g, S, touch);
}
/** Four stretches, a lantern at the end of each, and the moon to steer by. */
function route(g, S, touch) {
  const x = 216, w = 300 - touch, y = 14, X = Math.round(x + w * Math.min(1, (S.section + S.progress) / 4));
  g.fillStyle = 'rgba(8,4,26,0.5)'; g.fillRect(x - 6, y - 5, w + 14, 12);
  g.fillStyle = '#5c6c98'; g.fillRect(x, y, w, 2);
  g.fillStyle = '#ffd860'; g.fillRect(x, y, X - x, 2);
  for (let i = 1; i < 4; i++) { const u = Math.round(x + (w * i) / 4); g.fillStyle = S.section >= i ? '#58d870' : '#e83848'; g.fillRect(u, y - 4, 1, 8); g.fillRect(u + 1, y - 4, 5, 3); }
  g.fillStyle = '#e8ecff'; g.fillRect(x + w - 1, y - 3, 5, 7); g.fillRect(x + w - 2, y - 2, 7, 5);
  g.fillStyle = '#08041a'; g.fillRect(X - 5, y - 2, 11, 6); g.fillStyle = '#e03040'; g.fillRect(X - 4, y, 9, 3); g.fillStyle = '#ffffff'; g.fillRect(X - 1, y - 4, 3, 4);
}
export function drawDeckThumbs(g, S) {
  const { input } = S.game;
  if (input.device !== 'touch') return;
  const ring = (p, a, c) => { for (const [r, q, k] of [[p.r, a, c], [p.r - 4, 0.12, '#ffffff']]) { g.globalAlpha = q; g.fillStyle = k; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); } g.globalAlpha = 0.9; g.fillStyle = '#ffffff'; }, arrow = ({ x, y }, d) => { for (let i = 0; i < 9; i++) g.fillRect(x - i, y - d * (10 - i), i * 2 + 1, 1); g.fillRect(x - 3, d > 0 ? y - 1 : y - 10, 7, 11); };
  ring(JUMP_PAD, input.touch.jump.size ? 0.45 : 0.22, '#ff5050'); arrow(JUMP_PAD, 1);
  ring(ROLL_PAD, S.boat.sub ? 0.5 : 0.24, '#50c8ff'); arrow(ROLL_PAD, -1);
  ring(DUEL_PAD, S.guard.swing ? 0.5 : 0.24, '#50f080');
  for (let i = 0; i < 20; i++) g.fillRect(DUEL_PAD.x - 7 + i, DUEL_PAD.y + 7 - i, 4, 4); for (let i = 0; i < 6; i++) g.fillRect(DUEL_PAD.x - 15 + i, DUEL_PAD.y + 15 - i, 4, 4);
  if (S.players > 1) { ring(HOP_PAD, S.guard.up ? 0.5 : 0.26, '#c070ff'); arrow(HOP_PAD, 1); }
  if (input.choosy) swapButton(g);
  g.fillStyle = '#ffffff'; g.globalAlpha = 0.9; g.fillRect(PAUSE_PAD.x - 6, PAUSE_PAD.y - 6, 4, 13); g.fillRect(PAUSE_PAD.x + 2, PAUSE_PAD.y - 6, 4, 13); g.globalAlpha = 1;
}
