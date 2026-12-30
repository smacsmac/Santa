// Everything that fits in a pocket, and the pocket itself: three rows of ten.
import { css } from '../core/pix.js';
import { hue } from '../stage/saber.js';
import { bladeOf, HEROES } from '../stage/heroes.js';
import { drawText } from '../core/font.js';

export const ITEMS = {
  shovel: { name: 'SHOVEL', tool: true }, saber: { name: 'LIGHT SABRE', tool: true }, axe: { name: 'AXE', tool: true }, pick: { name: 'PICKAXE', tool: true }, hoe: { name: 'HOE', tool: true },
  seeds: { name: 'CANDY CANE SEEDS', price: 10 }, cane: { name: 'CANDY CANE', price: 35 }, snow: { name: 'SNOW', price: 1 },
  wood: { name: 'WOOD', price: 2 }, stone: { name: 'STONE', price: 2 }, holly: { name: 'HOLLY', price: 6 }, shell: { name: 'SEASHELL', price: 12 },
  rod: { name: 'OLD FISHING ROD', tool: true }, rod2: { name: 'GOLDEN FISHING ROD', tool: true }, bait: { name: 'BAIT', price: 2 }, cocoa: { name: 'HOT CHOCOLATE', price: 6, food: true }, pudding: { name: 'GOLDEN PUDDING', price: 16, food: true },
  flake: { name: 'SNOWFLAKE SOLE', price: 15 }, trout: { name: 'CANDY CANE TROUT', price: 20 }, ginger: { name: 'GINGERBREAD CARP', price: 28 }, bauble: { name: 'BAUBLE FISH', price: 38 }, lantern: { name: 'LANTERN FISH', price: 50 }, star: { name: 'STAR SALMON', price: 70 },
  herring: { name: 'HERRING IN A HAT', price: 16 }, nut: { name: 'NUTCRACKER CRAB', price: 32 }, horse: { name: 'REINDEER SEAHORSE', price: 55 }, gold: { name: 'ROYAL PIKE', price: 250 },
};
export const COLS = 10, ROWS = 3, FULL = 99, SEED_COST = 20, BAIT_COST = 5, ROD_COST = 400, COCOA_COST = 15, PUDDING_COST = 40;
export const nameOf = (id, look) => (id === 'saber' && look && HEROES[look].sword ? 'SWORD' : ITEMS[id].name);
/** Put n of something into a list of squares; returns what did not fit. */
export function stow(list, id, n = 1) {
  const max = ITEMS[id].tool ? 1 : FULL;
  for (const s of list) if (s?.id === id && s.n < max) { const k = Math.min(n, max - s.n); s.n += k; n -= k; if (!n) return 0; }
  for (let i = 0; i < list.length && n; i++) if (!list[i]) { const k = Math.min(n, max); list[i] = { id, n: k }; n -= k; }
  return n;
}
export const count = (list, id) => list.reduce((a, s) => a + (s?.id === id ? s.n : 0), 0);
export function take(list, id, n = 1) { for (let i = list.length - 1; i >= 0 && n; i--) if (list[i]?.id === id) { const k = Math.min(n, list[i].n); list[i].n -= k; n -= k; if (!list[i].n) list[i] = null; } return n; }
export const room = (list, id) => list.some((s) => !s || (s.id === id && !ITEMS[id].tool && s.n < FULL));

/** An item in a square of twenty pixels; x, y is the top left corner. */
export function drawItem(g, S, id, x, y, p, n = 1) {
  const { icons } = S.art;
  if (id === 'saber') {
    const c = p ? bladeOf(p.look, p.seat) : 5;
    if (c === 'steel') g.drawImage(icons.sword, x, y);
    else { g.drawImage(icons.hilt, x, y); for (let i = 0; i < 9; i++) { g.fillStyle = css(hue(c, S.t, i / 9)); g.fillRect(x + 7 + i, y + 9 - i, 3, 3); } g.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) g.fillRect(x + 8 + i, y + 10 - i, 1, 1); }
  } else g.drawImage(icons[id], x, y);
  if (n > 1) drawText(g, String(n), x + 21, y + 13, { align: 'right', style: 'white' });
}
