// A gamepad went silent, or there is one too many. The game holds its breath and
// says who has to do what; nobody ends up with the hero of somebody else.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { HEROES } from '../stage/heroes.js';
import { frame } from '../town/panel.js';

const LIVE = ['stage', 'voyage', 'deck', 'town'], GRACE = 40; // most of them are back before anybody notices
const fill = (s, name) => s.replace('{name}', name);

export class Pads {
  constructor(game) { this.game = game; this.on = null; this.t = 0; }
  /** What is the matter? */
  find(input) {
    const { game } = this;
    if (game.next) return null;
    if (input.split && input.asks) return { ask: input.asks };
    if (!input.split && !LIVE.some((k) => game.scenes[k] === game.scene)) return null;
    const seats = [0, 1].filter((s) => input.waits(s) && (input.lost[s].t > GRACE || (this.on?.seats && input.waits(s))));
    return seats.length ? { seats } : null;
  }
  /** True while the game has to wait. */
  update(input) {
    const was = this.on;
    this.on = this.find(input);
    if (!this.on) { if (!was) return false; this.game.sound.play('confirm'); this.t = 0; return true; } // the button that brought it back does nothing else
    if (!was) { this.t = 0; this.side = 0; this.game.sound.hush(); this.game.sound.play('deny'); }
    this.t++;
    if (this.on.ask) this.answer(input); else if (this.t > 20 && (input.hit('start') || input.hit('bag') || input.pointer.tapped)) for (const s of this.on.seats) input.lost[s].go = true; // on without it
    return true;
  }
  answer(input) {
    const id = this.on.ask, q = input.devices[id]?.queue, p = input.pointer, hit = (a) => q?.has(a), side = p.y > 150 && p.y < 230 ? (p.x < 320 ? 0 : 1) : -1;
    if (hit('left')) this.side = 0; if (hit('right')) this.side = 1; if ((p.moved || p.tapped) && side >= 0) this.side = side;
    if (hit('left') || hit('right')) this.game.sound.play('move');
    if (this.t < 12) return;
    if (hit('no') || input.hit('back')) { input.deaf.add(id); input.asks = null; } else if (hit('ok') || (p.tapped && side >= 0)) { input.give(id, this.side); input.asks = null; }
  }
  name(seat) { const { game } = this, look = (game.scene.looks ?? game.party?.heroes)?.[seat]; return look ? tr(HEROES[look].name) : tr(seat ? 'PLAYER 2' : 'PLAYER 1'); }
  draw(g) {
    if (!this.on) return;
    const { t } = this, { ask, seats } = this.on, H = ask ? 150 : 132 + (seats.length > 1 ? 18 : 0), y = Math.round(180 - H / 2);
    g.fillStyle = 'rgba(8,4,26,0.6)'; g.fillRect(0, 0, 640, 360);
    frame(g, 110, y, 420, H, '#1c1438');
    this.pad(g, 320, y + 34, !ask && t % 50 < 25);
    if (ask) {
      drawText(g, tr('WHOSE GAMEPAD IS THIS?'), 320, y + 62, { style: 'fire' });
      for (const s of [0, 1]) { const on = s === this.side, x = s ? 425 : 215; g.fillStyle = on ? (t % 22 < 14 ? '#ffc020' : '#ffffff') : '#3c4478'; g.fillRect(x - 92, y + 78, 184, 30); g.fillStyle = '#141030'; g.fillRect(x - 90, y + 80, 180, 26); drawText(g, `${s + 1}P - ${this.name(s)}`, x, y + 89, { style: on ? 'gold' : 'steel' }); }
      drawText(g, tr('LEFT / RIGHT, THEN GREEN - RED: NOBODY'), 320, y + 124, { style: 'dim' });
      return;
    }
    const [s] = seats, solo = !this.game.input.split;
    drawText(g, tr('GAMEPAD OUT OF REACH!'), 320, y + 62, { style: 'fire' });
    drawText(g, solo ? tr('SWITCH IT ON AND PRESS A BUTTON.') : fill(tr('{name}, SWITCH YOURS ON AND PRESS A BUTTON.'), `${s + 1}P - ${this.name(s)}`), 320, y + 82, { style: 'gold' }); // one after the other, so that nobody changes places
    if (seats.length > 1) drawText(g, fill(tr('THEN: {name}'), `${seats[1] + 1}P - ${this.name(seats[1])}`), 320, y + 100, { style: 'steel' });
    drawText(g, tr(solo ? 'OR GO ON WITH THE KEYBOARD.' : 'ENTER OR START: GO ON WITHOUT IT'), 320, y + H - 20, { style: 'dim' });
  }
  /** A gamepad with its four buttons, and a lamp that looks for company. */
  pad(g, x, y, lamp) {
    const r = (c, X, Y, w, h) => { g.fillStyle = c; g.fillRect(x + X, y + Y, w, h); };
    r('#0a0618', -31, -13, 62, 24); r('#0a0618', -35, -7, 70, 26); r('#d8dcec', -29, -11, 58, 20); r('#d8dcec', -33, -5, 18, 22); r('#d8dcec', 15, -5, 18, 22); r('#f8faff', -29, -11, 58, 3); r('#a4acc8', -20, 7, 40, 2);
    r('#3c4060', -24, -3, 9, 3); r('#3c4060', -21, -6, 3, 9); r('#30b850', 19, 2, 4, 4); r('#e83848', 24, -3, 4, 4); r('#3890ff', 14, -3, 4, 4); r('#f8b818', 19, -8, 4, 4);
    r('#5c6488', -10, 0, 7, 7); r('#5c6488', 4, 0, 7, 7); r(lamp ? '#ff4848' : '#5c2030', -2, -7, 4, 4);
    if (lamp) for (const s of [-1, 1]) for (const d of [0, 1]) r('#ff8878', s * (42 + d * 7) - 1, -6 - d * 3, 2, 10 + d * 6);
  }
}
