// Hearts, sweets, friends and fuel, plus thumb controls on touch screens.
import { drawText } from '../core/font.js';
import { plate, bigText } from './draw.js';
import { JUMP_PAD, ROLL_PAD, PAUSE_PAD } from '../core/input.js';
import { tr } from '../core/lang.js';
import { TURBO } from './player.js';

export function drawHud(g, S) {
  const { art, t } = S, { props } = art;
  const friends = S.saved.size || S.zone !== 'fortress' || S.p.x > 2800;
  plate(g, 3, 3, friends ? 280 : 168, 26, 0.5);
  if (S.p.jet) plate(g, 3, 30, 142, 28, 0.5);
  for (let i = 0; i < 5; i++) {
    const full = i < S.hearts, beat = full && S.hearts === 1 && t % 40 < 8 ? 1 : 0, lost = i === S.hearts && S.ache > 0;
    g.drawImage(full || (lost && t % 6 < 3) ? props.heart : props.heartEmpty, 8 + i * 20, 7 - beat);
  }
  g.drawImage(props.candy[0], 114, 8);
  drawText(g, String(S.sweets), 136, 14, { align: 'left', style: 'white' });
  if (friends) for (let i = 0; i < 5; i++) {
    g.globalAlpha = S.saved.has(i) ? 1 : 0.28;
    g.drawImage(art.elves[i].idle[0], 6, 2, 24, 26, 176 + i * 20, 3, 24, 26);
    g.globalAlpha = 1;
  }
  if (S.p.jet) {
    const turbo = S.p.turbo > 0, f = turbo ? S.p.turbo / TURBO : S.p.fuel / 100, low = !turbo && f < 0.25 && t % 20 < 10;
    g.drawImage(props.cocoa[0], 6, 28);
    g.fillStyle = '#08041a'; g.fillRect(33, 41, 106, 11);
    g.fillStyle = low ? '#701828' : '#2c2848'; g.fillRect(35, 43, 102, 7);
    const w = Math.round(102 * f);
    g.fillStyle = low ? '#ff5040' : turbo ? ['#40d8f0', '#58f0a0', '#f8e050', '#ff80b0'][(t >> 2) & 3] : f >= 1 ? '#58c850' : '#f0a030'; g.fillRect(35, 43, w, 7);
    g.fillStyle = low ? '#ffb0a0' : turbo ? '#ffffff' : f >= 1 ? '#c0f8a0' : '#ffe080'; g.fillRect(35, 44, w, 2);
  }
  if (S.bossOn && S.boss) {
    const label = tr('THE WARDEN');
    plate(g, 517 - label.length * 8, 3, label.length * 8 + 119, 26, 0.5);
    drawText(g, label, 525, 13, { align: 'right', style: 'red' });
    for (let i = 0; i < 5; i++) g.drawImage(i < S.boss.hp ? props.heart : props.heartEmpty, 533 + i * 19, 6);
  }
}
export function drawMessages(g, S) {
  const h = S.hints[0];
  if (h && !S.script) { const w = h.text.length * 8 + 20, a = Math.min(1, h.t / 10, (h.life - h.t) / 10); g.globalAlpha = a; plate(g, 320 - w / 2, 66, w, 18, 0.74); drawText(g, h.text, 320, 71, { style: 'gold' }); g.globalAlpha = 1; }
  const s = S.shout;
  if (s) { const k = Math.min(1, s.t / 8), life = s.long ? 110 : 64; if (s.t < life - 14 || s.t % 4 < 2) bigText(g, s.text, 320, 118, 'fire', s.text.length > 16 ? 1 : k < 1 ? 1 : 2); }
}
export function drawThumbs(g, input, S) {
  if (input.device !== 'touch') return;
  const s = input.touch.stick, ring = (x, y, r, a, c = '#ffffff') => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };
  const bx = s ? s.x0 : 56, by = s ? s.y0 : 300;
  ring(bx, by, 32, 0.16); ring(s ? s.x : bx, s ? s.y : by, 14, 0.4);
  const on = input.touch.jump.size;
  ring(JUMP_PAD.x, JUMP_PAD.y, JUMP_PAD.r, on ? 0.45 : 0.2, '#ff5050'); ring(JUMP_PAD.x, JUMP_PAD.y, JUMP_PAD.r - 4, on ? 0.3 : 0.12);
  g.globalAlpha = 0.8; g.fillStyle = '#ffffff';
  for (let i = 0; i < 9; i++) g.fillRect(JUMP_PAD.x - i, JUMP_PAD.y - 10 + i, i * 2 + 1, 1);
  g.fillRect(JUMP_PAD.x - 3, JUMP_PAD.y - 1, 7, 11);
  // The roll: an arrow chasing its tail
  const busy = S.p?.roll;
  ring(ROLL_PAD.x, ROLL_PAD.y, ROLL_PAD.r, busy ? 0.5 : 0.24, '#50c8ff'); ring(ROLL_PAD.x, ROLL_PAD.y, ROLL_PAD.r - 4, 0.12);
  g.globalAlpha = 0.85; g.strokeStyle = g.fillStyle = '#ffffff'; g.lineWidth = 3;
  g.beginPath(); g.arc(ROLL_PAD.x, ROLL_PAD.y, 10, -2.4, 2.1); g.stroke();
  g.beginPath(); g.moveTo(ROLL_PAD.x - 13, ROLL_PAD.y + 9); g.lineTo(ROLL_PAD.x - 2, ROLL_PAD.y + 3); g.lineTo(ROLL_PAD.x - 2, ROLL_PAD.y + 15); g.fill();
  g.fillRect(PAUSE_PAD.x - 6, PAUSE_PAD.y - 6, 4, 13); g.fillRect(PAUSE_PAD.x + 2, PAUSE_PAD.y - 6, 4, 13);
  g.globalAlpha = 1;
}
export const PAUSE_MENU = ['RESUME', 'LAST LANTERN', 'QUIT'];
export const pauseRow = (i) => 150 + i * 30;
export function drawPause(g, S) {
  g.fillStyle = 'rgba(8,4,26,0.66)';
  g.fillRect(0, 0, 640, 360);
  bigText(g, tr('PAUSE'), 320, 80, 'fire', 2);
  PAUSE_MENU.forEach((s, i) => drawText(g, tr(s), 320, pauseRow(i), { size: 2, style: S.choice !== i ? 'steel' : S.clock % 22 < 14 ? 'gold' : 'white' }));
}
