// The hours of a day in Christmas Town: ten minutes pass in seven seconds, the
// morning starts at six, and by two at night everybody is asleep on their feet.
import { mix, css, clamp } from '../core/pix.js';
import { language } from '../core/lang.js';

export const DAWN = 360, LATE = 1560, PACE = 10 / 420; // minutes per tick
export const DAYS = ['MON.', 'TUE.', 'WED.', 'THU.', 'FRI.', 'SAT.', 'SUN.'], SEASONS = ['WINTER', 'SPRING', 'SUMMER', 'AUTUMN'];
export const weekday = (d) => DAYS[(d - 1) % 7], date = (d) => ((d - 1) % 28) + 1, season = () => SEASONS[0]; // the other seasons are still on their way
export function hour(t) {
  const m = Math.floor(t / 10) * 10, h = Math.floor(m / 60) % 24, mm = String(m % 60).padStart(2, '0');
  return language() === 'fr' ? `${h}:${mm}` : `${h % 12 || 12}:${mm} ${h < 12 ? 'AM' : 'PM'}`;
}
/** Colour that everything outside is multiplied with: in winter it is dark by seven. */
const LIGHT = [[360, 0xccc4ec], [430, 0xfff0f0], [500, 0xffffff], [960, 0xffffff], [1020, 0xffd8b0], [1080, 0xe098a0], [1140, 0x7c70b8], [1230, 0x4c5498], [1560, 0x3c4488]];
const SKY = [[360, 0x8c80c8], [420, 0xf8b8a0], [500, 0x88ccf4], [960, 0x88ccf4], [1020, 0xf8b070], [1080, 0xd06088], [1140, 0x503c88], [1230, 0x18184c], [1560, 0x101038]];
const along = (list, t) => { let i = 1; while (i < list.length - 1 && t > list[i][0]) i++; const [a, x] = list[i - 1], [b, y] = list[i]; return mix(x, y, clamp((t - a) / (b - a), 0, 1)); };
export const daylight = (t) => along(LIGHT, t), sky = (t) => along(SKY, t);
/** How much lamps matter: 0 at noon, 1 at night. */
export const dark = (t) => clamp((t - 1000) / 160, 0, 1) || clamp((430 - t) / 70, 0, 0.6);

/** A bauble with the sky in it: sun by day, moon by night. */
export function bauble(g, x, y, t) {
  const r = 14, c = sky(t), k = clamp((t - DAWN) / (LATE - DAWN), 0, 1);
  const disc = (X, Y, R, fill) => { g.fillStyle = fill; for (let j = -R; j <= R; j++) { const w = Math.round(Math.sqrt(R * R + R * 0.8 - j * j)); g.fillRect(X - w, Y + j, w * 2 + 1, 1); } };
  g.fillStyle = '#140c1e'; g.fillRect(x - 4, y - r - 6, 9, 6); g.fillStyle = '#ffc838'; g.fillRect(x - 3, y - r - 5, 7, 5); g.fillStyle = '#fff0a0'; g.fillRect(x - 3, y - r - 5, 2, 5);
  disc(x, y, r + 1, '#140c1e'); disc(x, y, r, '#e8b030'); disc(x, y, r - 2, css(c));
  const sun = t < 1110, q = sun ? (t - DAWN) / (1110 - DAWN) : (t - 1110) / (LATE - 1110), a = Math.PI * (1 - q), sx = Math.round(x + Math.cos(a) * 7.5), sy = Math.round(y + 4 - Math.sin(a) * 9);
  if (!sun) { g.fillStyle = '#ffffff'; for (const [i, j] of [[-6, -4], [5, -7], [2, 2], [-3, 5], [8, 1]]) g.fillRect(x + i, y + j, 1, 1); disc(sx, sy, 3, '#fff8d8'); disc(sx + 2, sy - 1, 2, css(c)); } else { disc(sx, sy, 3, '#fff0a0'); disc(sx, sy, 2, '#ffffff'); }
  g.fillStyle = '#ffffff'; for (let i = -9; i <= 9; i++) g.fillRect(x + i, y + 9 + (Math.abs(i) > 6 ? -1 : 0) + (i % 4 ? 0 : -1), 1, Math.max(1, Math.round(Math.sqrt(144 - i * i)) - 8)); // snow at the bottom
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x - 8, y - 6, 2, 4); g.fillRect(x - 6, y - 8, 2, 2);
  return k;
}
