// What makes a bigger igloo worth its stones: a fire to sit by, books to look
// into, a dresser with room for everything, and a train.
import { sprite, spot } from '../stage/draw.js';
import { TRACK } from '../art/home.js';

/** A dresser keeps its things where the big chests keep theirs, under a number of its own. */
export const DRESSER = 900;
/** The train goes round its rug, unless somebody has stopped it. list: what the scene is about to paint, by depth. */
export function drawTrain(g, S, R, list) {
  const halt = R.things.find((t) => t.kind === 'station')?.v; R.way = (R.way ?? 0) + (halt ? 0 : 0.013);
  for (let i = 0; i < 3; i++) {
    const a = R.way - i * 0.29, x = TRACK.x + Math.cos(a) * TRACK.rx, y = TRACK.y + Math.sin(a) * TRACK.ry + 3, pic = S.art.town.wagon[i];
    list.push([y, () => {
      spot(g, x, y - 1, 13, 0.3); sprite(g, pic.img, x, y - (Math.floor(a * 14) % 2 ? 0 : 1), Math.sin(a) > 0, pic.x, pic.y);
      if (!i && !halt) for (let k = 0; k < 3; k++) { const u = ((S.t * 0.6 + k * 14) % 42) / 42; g.fillStyle = `rgba(255,255,255,${0.7 * (1 - u)})`; g.beginPath(); g.arc(x + (Math.sin(a) > 0 ? -4 : 4) + u * 5, y - 14 - u * 14, 1.4 + u * 2.6, 0, 7); g.fill(); }
    }]);
  }
}
export const BOOKS = [
  '"THE REINDEER BOOK": A REINDEER THAT IS STROKED EVERY DAY RUNS LIKE THE WIND.', '"COOKING WITH SNOW", BY CINNAMON. PAGE ONE: DO NOT HEAT IT.', '"GREAT CASTLES OF THE NORTH": THE BIGGEST ONE STANDS IN THE MIDDLE OF CHRISTMAS TOWN.', '"THE PIKE WITH THE CROWN": HE ONLY BITES AT NIGHT, FAR FROM THE BANK.',
  '"ONCE UPON A TIME, THERE WAS A SANTA WITH A JETPACK..." I KNOW THIS STORY!', '"KNOTS FOR MITTENS". THE LAST PAGE IS GLUED TOGETHER WITH JAM.', '"MUSHROOMS THAT SHINE": THEY LOVE COLD FEET AND FROZEN PONDS.',
];
