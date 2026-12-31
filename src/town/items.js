// Everything that fits in a pocket, and the pocket itself: three rows of ten.
import { css } from '../core/pix.js';
import { hue } from '../stage/saber.js';
import { bladeOf, HEROES } from '../stage/heroes.js';
import { drawText } from '../core/font.js';

export const ITEMS = {
  shovel: { name: 'SHOVEL', tool: true }, saber: { name: 'LIGHT SABRE', tool: true }, axe: { name: 'AXE', tool: true }, pick: { name: 'PICKAXE', tool: true }, hoe: { name: 'HOE', tool: true },
  seeds: { name: 'CANDY CANE SEEDS', price: 10 }, cane: { name: 'CANDY CANE', price: 35 }, snow: { name: 'SNOW', price: 1 },
  wood: { name: 'WOOD', price: 2 }, stone: { name: 'STONE', price: 2 }, holly: { name: 'HOLLY', price: 6 }, shell: { name: 'SEASHELL', price: 12 },
  // The forest, and what becomes of it
  pail: { name: 'BUCKET', tool: true }, milk: { name: 'REINDEER MILK', price: 30 }, cheese: { name: 'CHEESE', price: 75 }, brie: { name: 'FOREST CHEESE', price: 110 }, copper: { name: 'COPPER ORE', price: 10 }, silver: { name: 'SILVER ORE', price: 25 },
  shroom: { name: 'HAT MUSHROOM', price: 12 }, moon: { name: 'MOON MUSHROOM', price: 22 }, berry: { name: 'BLUEBERRIES', price: 7 }, snowdrop: { name: 'SNOWDROP', price: 8 }, bloom: { name: 'CHRISTMAS STAR', price: 14 }, cone: { name: 'PINE CONE', price: 4 }, floss: { name: 'COTTON CANDY', price: 9 },
  mint: { name: 'MINT', price: 18 }, straw: { name: 'STRAWBERRIES', price: 18 }, pumpkin: { name: 'PUMPKIN', price: 95 }, mintseed: { name: 'MINT SEEDS', price: 6 }, strawseed: { name: 'STRAWBERRY SEEDS', price: 22 }, pumpseed: { name: 'PUMPKIN SEEDS', price: 20 },
  rod: { name: 'OLD FISHING ROD', tool: true }, rod3: { name: 'CANDY CANE ROD', tool: true }, rod4: { name: 'ICE ROD', tool: true }, rod2: { name: 'GOLDEN FISHING ROD', tool: true }, bait: { name: 'BAIT', price: 2 },
  cocoa: { name: 'HOT CHOCOLATE', price: 6 }, pudding: { name: 'GOLDEN PUDDING', price: 16 }, bread: { name: 'GINGERBREAD SHIELD', price: 12 }, soup: { name: 'DRAGON SOUP', price: 14 }, cloud: { name: 'FEATHER MERINGUE', price: 18 },
  fizz: { name: 'RAINBOW FIZZ', price: 8 }, teeny: { name: 'TEENY TINY TEA', price: 10 }, giant: { name: 'GIANT\'S HOT CHOCOLATE', price: 12 }, bubbles: { name: 'BUBBLE LEMONADE', price: 10 }, petals: { name: 'FLOWER SODA', price: 10 }, starry: { name: 'STAR SYRUP', price: 10 }, mystery: { name: 'MYSTERY PUNCH', price: 6 },
  flake: { name: 'SNOWFLAKE SOLE', price: 15 }, trout: { name: 'CANDY CANE TROUT', price: 20 }, ginger: { name: 'GINGERBREAD CARP', price: 28 }, bauble: { name: 'BAUBLE FISH', price: 38 }, lantern: { name: 'LANTERN FISH', price: 50 }, star: { name: 'STAR SALMON', price: 70 },
  herring: { name: 'HERRING IN A HAT', price: 16 }, nut: { name: 'NUTCRACKER CRAB', price: 32 }, horse: { name: 'REINDEER SEAHORSE', price: 55 }, gold: { name: 'ROYAL PIKE', price: 250 },
};
export const COLS = 10, ROWS = 3, FULL = 99, SEED_COST = 20, BAIT_COST = 5, HOUR = 2520; // ticks in one hour of the town
/**
 * What a meal does. fx: swift (faster on foot), jet (the jetpack never tires),
 * guard (nothing hurts), power (every blow counts twice), sly (as quiet as snow). The drinks from the castle have effects of their own.
 * bar: only sold there.
 */
export const MEALS = {
  cocoa: { fx: 'swift', hearts: 1, hours: 3, cost: 15, says: 'NICE AND WARM! YOU WALK FASTER.', sold: 'CAREFUL, IT IS HOT! ONE MORE HEART, AND WARM FEET THAT WALK FASTER.' },
  pudding: { fx: 'jet', hearts: 5, hours: 3, cost: 40, says: 'WHAT ENERGY! YOUR JETPACK NEVER GETS TIRED.', sold: 'ALL YOUR HEARTS, AND A JETPACK THAT NEVER GETS TIRED. ENJOY!' },
  bread: { fx: 'guard', hearts: 1, hours: 4, cost: 30, says: 'HARD AS A SHIELD! NOTHING CAN HURT YOU NOW.', sold: 'BAKED AS HARD AS A SHIELD! FOR FOUR HOURS, NOTHING CAN HURT YOU.' },
  soup: { fx: 'power', hearts: 1, hours: 4, cost: 35, says: 'STRONG AS A DRAGON! EVERY BLOW COUNTS TWICE.', sold: 'IT TICKLES THE NOSE! FOR FOUR HOURS, EVERY BLOW COUNTS TWICE.' },
  cloud: { fx: 'sly', hearts: 1, hours: 3, cost: 45, says: 'SHHH! YOU ARE AS QUIET AS SNOW. EVEN REINDEER WILL NOT HEAR YOU.', sold: 'LIGHT AS A FEATHER! WHOEVER EATS IT WALKS AS QUIETLY AS SNOW. PERFECT FOR SHY ANIMALS.' },
  cheese: { fx: 'power', hearts: 2, hours: 2, says: 'YUMMY! CHEESE MAKES YOU STRONG. EVERY BLOW COUNTS TWICE.' },
  brie: { fx: 'jet', hearts: 3, hours: 3, says: 'DELICIOUS! AND YOUR JETPACK NEVER GETS TIRED.' },
  // From the bar in the castle; see drinks.js
  fizz: { fx: 'rainbow', hearts: 1, hours: 4, cost: 20, bar: true, says: 'IT TICKLES! A RAINBOW FOLLOWS YOU WHEREVER YOU GO.', sold: 'RAINBOW FIZZ: SIX COLOURS, SIX FLAVOURS, AND FAST FEET! LOOK BEHIND YOU...' },
  teeny: { fx: 'tiny', hearts: 1, hours: 4, cost: 25, bar: true, says: 'OH! YOU ARE AS SMALL AS A MOUSE. AND JUST AS QUIET!', sold: 'A VERY SMALL TEA FOR VERY SMALL PEOPLE. YOU WILL SEE WHAT I MEAN!' },
  giant: { fx: 'giant', hearts: 2, hours: 4, cost: 30, bar: true, says: 'BOOM, BOOM! YOU ARE A GIANT NOW, AND AS STRONG AS ONE.', sold: 'THE GIANT\'S HOT CHOCOLATE: A BIG CUP. A VERY BIG CUP. MIND YOUR HEAD!' },
  bubbles: { fx: 'bubble', hearts: 1, hours: 4, cost: 25, bar: true, says: 'POP! YOU ARE FLOATING IN A SOAP BUBBLE. NOTHING CAN HURT YOU IN THERE.', sold: 'BUBBLE LEMONADE. THE BIGGEST BUBBLE IS FOR YOU: YOU GET TO SIT IN IT!' },
  petals: { fx: 'bloom', hearts: 5, hours: 4, cost: 25, bar: true, says: 'MMM, IT SMELLS OF SPRING! FLOWERS GROW WHEREVER YOU WALK.', sold: 'FLOWER SODA, MADE WITH ROSE PETALS. IT GIVES ALL YOUR HEARTS BACK, AND THE SNOW LOVES IT!' },
  starry: { fx: 'stars', hearts: 1, hours: 4, cost: 25, bar: true, says: 'YOU SPARKLE! AT NIGHT, YOU SHINE LIKE A STAR.', sold: 'STAR SYRUP. DRINK IT IN THE EVENING, AND YOU WILL NOT NEED A LAMP!' },
  mystery: { fx: null, hearts: 1, hours: 4, cost: 15, bar: true, says: '', sold: 'MYSTERY PUNCH! NOT EVEN I KNOW WHAT IT DOES. DO YOU DARE?' },
  flake: { fx: 'sly', hearts: 0, hours: 1.5, says: 'SHHH! YOU ARE AS QUIET AS SNOW. EVEN REINDEER WILL NOT HEAR YOU.' },
};
/** Good for this many hearts, and that is all there is to it. */
export const FOOD = { cane: 1, milk: 2, berry: 1, straw: 1, floss: 1, mint: 1 };
/** Said when somebody finds one for the first time. */
export const FINDS = {
  shroom: 'A HAT MUSHROOM! REINDEER LOVE THEM, AND SO DOES THE CHEESE MACHINE.', moon: 'A MOON MUSHROOM! IT GLOWS IN THE DARK.', berry: 'BLUEBERRIES! THEY GIVE YOU A HEART BACK.', floss: 'COTTON CANDY, STRAIGHT FROM THE TREE!', mint: 'WILD MINT! SOMETIMES THERE ARE SEEDS IN IT.',
  snowdrop: 'A SNOWDROP! NOUGAT NEEDS FLOWERS FOR HIS FLOWER BOXES.', bloom: 'A CHRISTMAS STAR! NOUGAT NEEDS FLOWERS FOR HIS FLOWER BOXES.', cone: 'A PINE CONE. SOMEBODY WILL WANT TO BUY IT!', copper: 'COPPER! THE CHEESE MACHINE IS MADE OF IT.', silver: 'SILVER! THERE IS NOT MUCH OF IT HERE. KEEP IT!',
};
/** What Pistachio sells. */
export const SEEDS = { mintseed: { cost: 12, note: 'MINT GROWS IN TWO NIGHTS. REINDEER LOVE IT!' }, strawseed: { cost: 45, note: 'STRAWBERRIES COME BACK EVERY TWO NIGHTS, ON THE SAME PLANT.' }, pumpseed: { cost: 40, note: 'PUMPKINS TAKE FOUR NIGHTS, BUT THEY ARE WORTH A LOT!' } };
export const DISH_OF = { swift: 'cocoa', jet: 'pudding', guard: 'bread', power: 'soup', sly: 'cloud', rainbow: 'fizz', tiny: 'teeny', giant: 'giant', bubble: 'bubbles', bloom: 'petals', stars: 'starry' };
/** size: more candy cane; pace: how long until a bite; rare: how much it likes rare fish; big: how long they get. */
export const RODS = {
  rod: { size: 0, pace: 1, rare: 1, big: 0.55, gift: 0.16 },
  rod3: { size: 5, pace: 0.8, rare: 0.9, big: 0.8, gift: 0.2, cost: 300, says: 'THE CANDY CANE ROD! FISH BITE SOONER, AND THE CANDY CANE IS LONGER.' },
  rod4: { size: 9, pace: 0.6, rare: 0.78, big: 1.1, gift: 0.25, cost: 1000, says: 'THE ICE ROD! THE BIG ONES CANNOT RESIST IT.' },
  rod2: { size: 14, pace: 0.42, rare: 0.64, big: 1.5, gift: 0.34, cost: 3000, says: 'THE GOLDEN ROD! THE BEST ONE ON THE ISLAND. RARE FISH LOVE IT!' },
};
export const RANKS = Object.keys(RODS);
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
