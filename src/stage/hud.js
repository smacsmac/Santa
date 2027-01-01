// Hearts, sweets, friends and fuel, plus thumb controls on touch screens.
import { drawText } from '../core/font.js';
import { plate, bigText } from './draw.js';
import { JUMP_PAD, ROLL_PAD, SABER_PAD, SWAP_PAD, PAUSE_PAD } from '../core/input.js';
import { css, mix } from '../core/pix.js';
import { glow } from '../core/fx.js';
import { tr } from '../core/lang.js';
import { TURBO } from './player.js';
import { SABERS, hue, tint, rod } from './saber.js';

/** Five hearts from x on; the one just lost flickers. */
function hearts(g, S, h, x) {
  const { props } = S.art;
  for (let i = 0; i < 5; i++) {
    const full = i < h.hearts, beat = full && h.hearts === 1 && S.t % 40 < 8 ? 1 : 0, lost = i === h.hearts && h.ache > 0;
    g.drawImage(full || (lost && S.t % 6 < 3) ? props.heart : props.heartEmpty, x + i * 20, 7 - beat);
  }
}
/** Fuel gauge, with a cup of cocoa next to it. */
function tank(g, S, h, x) {
  const { t } = S, turbo = h.turbo > 0, f = turbo ? h.turbo / TURBO : h.fuel / 100, low = !turbo && f < 0.25 && t % 20 < 10;
  plate(g, x, 30, 142, 28, 0.5);
  g.drawImage(S.art.props.cocoa[0], x + 3, 28);
  g.fillStyle = '#08041a'; g.fillRect(x + 30, 41, 106, 11);
  g.fillStyle = low ? '#701828' : '#2c2848'; g.fillRect(x + 32, 43, 102, 7);
  const w = Math.round(102 * f);
  g.fillStyle = low ? '#ff5040' : turbo ? ['#40d8f0', '#58f0a0', '#f8e050', '#ff80b0'][(t >> 2) & 3] : f >= 1 ? '#58c850' : '#f0a030'; g.fillRect(x + 32, 43, w, 7);
  g.fillStyle = low ? '#ffb0a0' : turbo ? '#ffffff' : f >= 1 ? '#c0f8a0' : '#ffe080'; g.fillRect(x + 32, 44, w, 2);
  if (h.breathing && w > 4) { g.fillStyle = '#ffffff'; g.fillRect(x + 32 + w - 2, 43, 2, 7); g.globalAlpha = 0.6; g.fillRect(x + 32 + (t * 3) % w, 43, 3, 7); g.globalAlpha = 1; }
}
export function drawHud(g, S) {
  const { art, t } = S, { props } = art, [p, two] = S.team, pair = two && !two.ai;
  const friends = S.saved.size || S.zone !== 'fortress' || p.x > 2800;
  plate(g, 3, 3, friends ? 280 : 168, 26, 0.5);
  hearts(g, S, p, 8);
  g.drawImage(props.candy[0], 114, 8);
  drawText(g, String(S.sweets), 136, 14, { align: 'left', style: 'white' });
  if (friends) for (let i = 0; i < 5; i++) {
    g.globalAlpha = S.saved.has(i) ? 1 : 0.28;
    g.drawImage(art.elves[i].idle[0], 6, 2, 24, 26, 176 + i * 20, 3, 24, 26);
    g.globalAlpha = 1;
  }
  if (p.jet || p.turbo > 0) tank(g, S, p, 3);
  if (pair) {
    const touch = S.game.input.device === 'touch' ? 34 : 0;
    plate(g, 495 - touch, 3, 142, 26, 0.5);
    drawText(g, '2P', 509 - touch, 13, { style: 'gold' });
    hearts(g, S, two, 530 - touch);
    if (two.jet || two.turbo > 0) tank(g, S, two, 495 - touch);
  } else if (two && !two.globe && !S.flight && t % 900 < 200 && !S.script && S.quest.first === false) drawText(g, tr('PLAYER 2: PRESS A BUTTON'), S.game.input.device === 'touch' ? 590 : 630, 13, { align: 'right', style: 'dim' });
  if (S.bossOn && S.boss) bossBar(g, S);
  // Player tags, so nobody loses sight of who is who
  if (pair && !S.flight && !S.script) for (const [i, h] of S.team.entries()) drawText(g, i ? '2P' : '1P', h.x - Math.round(S.cam), h.y - h.z - (h.globe ? 96 : 92), { style: i ? 'gold' : 'red' });
}
/** One long red line, the way end-of-level villains have always had it. */
export function bossBar(g, S, w = 380, x = 320 - w / 2, y = 336) {
  const { boss: b, t } = S, k = (v) => Math.round((w * v) / 100);
  drawText(g, tr(b.name ?? 'THE WARDEN'), x + w / 2, y - 13, { style: 'white' });
  g.fillStyle = '#08041a'; g.fillRect(x - 5, y - 3, w + 10, 18);
  g.fillStyle = '#c89030'; g.fillRect(x - 4, y - 2, w + 8, 16);
  g.fillStyle = '#ffe890'; g.fillRect(x - 4, y - 2, w + 8, 1);
  g.fillStyle = '#08041a'; g.fillRect(x - 2, y, w + 4, 12);
  g.fillStyle = '#38101c'; g.fillRect(x, y + 1, w, 10);
  g.fillStyle = '#ffd890'; g.fillRect(x, y + 1, k(b.shown), 10);
  const c = b.flat && t % 4 < 2 ? ['#ffffff', '#ffffff', '#ffffff'] : ['#ff7868', '#e01c30', '#980c24'];
  g.fillStyle = c[1]; g.fillRect(x, y + 1, k(b.hp), 10);
  g.fillStyle = c[0]; g.fillRect(x, y + 1, k(b.hp), 3);
  g.fillStyle = c[2]; g.fillRect(x, y + 9, k(b.hp), 2);
}
/** The rainbow of blades, opened like a fan above whoever is choosing. */
const FAN = { y: 262, r0: 34, len: 104 }, fanX = 320, spread = (i) => (-162 + i * 18) * (Math.PI / 180);
export function pickerAt(x, y) {
  const d = Math.hypot(x - fanX, y - FAN.y), a = (Math.atan2(y - FAN.y, x - fanX) * 180) / Math.PI;
  return d < 26 || d > 190 || a > 0 && a < 176 ? -1 : Math.max(0, Math.min(SABERS.length - 1, Math.round(((a > 0 ? a - 360 : a) + 162) / 18)));
}
export function drawPicker(g, S) {
  const k = S.picker, open = Math.min(1, k.t / 26), gone = k.done ? k.done / 26 : 0;
  g.fillStyle = `rgba(6,3,20,${0.74 * open * (1 - gone * 0.6)})`;
  g.fillRect(0, 0, 640, 360);
  const c = hue(k.i, S.t);
  glow(g, fanX, FAN.y, 150, tint(k.i, S.t), 0.3 * open);
  SABERS.forEach((_, i) => {
    const on = i === k.i, a = -Math.PI / 2 + (spread(i) + Math.PI / 2) * (1 - (1 - open) ** 3), len = (on ? FAN.len + 34 + Math.sin(k.t * 0.12) * 4 : FAN.len) * open * (on ? 1 : 1 - gone);
    g.globalAlpha = on ? 1 : 0.72 * (1 - gone);
    rod(g, fanX + Math.cos(a) * FAN.r0, FAN.y + Math.sin(a) * FAN.r0, a, len, i, S.t + i * 9, on ? 1.2 : 0.5);
    g.globalAlpha = 1;
  });
  g.drawImage(S.art.props.hilt, fanX - 6, FAN.y - 14 + Math.sin(k.t * 0.07) * 2);
  if (k.t < 20) return;
  drawText(g, tr(k.title), 320, 30, { size: 2, style: 'gold' });
  drawText(g, tr(SABERS[k.i][0]), 320, 292, { size: 2, style: 'white' });
  if (!k.done) { const s = Math.sin(k.t * 0.14) * 2; for (const d of [-1, 1]) { g.fillStyle = css(mix(c, 0xffffff, 0.5)); for (let i = 0; i < 8; i++) g.fillRect(Math.round(320 + d * (110 + s + i)), 300 - 8 + i, 1, 17 - i * 2); } drawText(g, S.how('pick'), 320, 326, { style: S.t % 60 < 42 ? 'steel' : 'dim' }); }
}
export function drawMessages(g, S, y = 66) {
  const h = S.hints[0];
  if (h && !S.script) { const w = h.text.length * 8 + 20, a = Math.min(1, h.t / 10, (h.life - h.t) / 10); g.globalAlpha = a; plate(g, 320 - w / 2, y, w, 18, 0.74); drawText(g, h.text, 320, y + 5, { style: 'gold' }); g.globalAlpha = 1; }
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
  if (input.armed) { // the sabre
    ring(SABER_PAD.x, SABER_PAD.y, SABER_PAD.r, S.p?.swing ? 0.5 : 0.24, '#50f080'); ring(SABER_PAD.x, SABER_PAD.y, SABER_PAD.r - 4, 0.12);
    g.globalAlpha = 0.9; g.fillStyle = '#ffffff';
    for (let i = 0; i < 16; i++) g.fillRect(SABER_PAD.x - 6 + i, SABER_PAD.y + 6 - i, 3, 3);
    for (let i = 0; i < 5; i++) g.fillRect(SABER_PAD.x - 12 + i, SABER_PAD.y + 12 - i, 4, 4);
  }
  if (input.choosy) swapButton(g);
  // The roll: an arrow chasing its tail
  const busy = S.p?.roll;
  ring(ROLL_PAD.x, ROLL_PAD.y, ROLL_PAD.r, busy ? 0.5 : 0.24, '#50c8ff'); ring(ROLL_PAD.x, ROLL_PAD.y, ROLL_PAD.r - 4, 0.12);
  g.globalAlpha = 0.85; g.strokeStyle = g.fillStyle = '#ffffff'; g.lineWidth = 3;
  g.beginPath(); g.arc(ROLL_PAD.x, ROLL_PAD.y, 10, -2.4, 2.1); g.stroke();
  g.beginPath(); g.moveTo(ROLL_PAD.x - 13, ROLL_PAD.y + 9); g.lineTo(ROLL_PAD.x - 2, ROLL_PAD.y + 3); g.lineTo(ROLL_PAD.x - 2, ROLL_PAD.y + 15); g.fill();
  g.fillRect(PAUSE_PAD.x - 6, PAUSE_PAD.y - 6, 4, 13); g.fillRect(PAUSE_PAD.x + 2, PAUSE_PAD.y - 6, 4, 13);
  g.globalAlpha = 1;
}
/** Two arrows passing each other: somebody else's turn. */
export function swapButton(g) {
  const { x, y, r } = SWAP_PAD;
  for (const [q, a, c] of [[r, 0.3, '#b060ff'], [r - 4, 0.12, '#ffffff']]) { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }
  g.globalAlpha = 0.9; g.fillStyle = '#ffffff';
  for (const d of [-1, 1]) { g.fillRect(x - 8, y + d * 4 - 1, 16, 2); for (let i = 0; i < 4; i++) g.fillRect(x + d * (8 - i) - (d < 0 ? 0 : 1), y + d * 4 - i, 1, i * 2 + 1); }
  g.globalAlpha = 1;
}
export const PAUSE_MENU = ['RESUME', 'LAST LANTERN', 'QUIT'];
export const pauseRow = (i) => 150 + i * 30;
export function drawPause(g, S) {
  g.fillStyle = 'rgba(8,4,26,0.66)';
  g.fillRect(0, 0, 640, 360);
  bigText(g, tr('PAUSE'), 320, 80, 'fire', 2);
  PAUSE_MENU.forEach((s, i) => drawText(g, tr(s), 320, pauseRow(i), { size: 2, style: S.choice !== i ? 'steel' : S.clock % 22 < 14 ? 'gold' : 'white' }));
  if (S.game.input.choosy) drawText(g, S.how('swap'), 320, 268, { style: 'steel' });
}
