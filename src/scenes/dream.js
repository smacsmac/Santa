// The door between the cave and the dream. The town is not left behind: it holds
// its breath, and goes on with the very next picture once somebody wakes up.
// Everything beyond the door is only fetched when somebody finds the cave.
import { oops } from '../core/log.js';
import { HEROES, bladeOf } from '../stage/heroes.js';
import { tint } from '../stage/saber.js';

const screen = document.getElementById('screen');

export class Dreaming {
  /** state: shut, busy, ready, or never, on machines that cannot do it. */
  constructor(game) { this.game = game; this.state = 'shut'; this.failed = false; }
  /** The valley takes a few seconds to grow. That is about as long as five elves need to say hello. */
  open() {
    if (this.state === 'busy' || this.state === 'ready') return;
    this.state = 'busy';
    import('../dream/dream.js').then((book) => { this.book = book; this.can ??= book.able(); this.state = this.can ? 'ready' : 'never'; if (this.can) book.prepare(); }).catch((e) => { oops('the dream is not there:', e); this.state = 'shut'; });
  }
  /** Nobody is in the cave any more: the valley would only take up room. */
  shut() { this.book?.forget(); if (this.state === 'ready') this.state = 'shut'; }

  enter({ town, seat }) {
    const { game } = this, { input, sound } = game, duo = town.team.length > 1, blade = (i, t) => { const p = town.team[i] ?? town.team[0]; return tint(bladeOf(HEROES[p.look].sword ? 'santa' : p.look, p.seat), t); };
    this.seat = seat; input.playing = input.armed = input.choosy = input.belled = input.bucking = input.aiming = input.typing = false; input.hole = null; sound.hush();
    this.dream = new this.book.Dream({
      input, sound, seat, pair: duo, tint: blade, calm: game.calm, memory: town.dream,
      toGame: (x, y) => { const r = screen.getBoundingClientRect(); return [((x - r.left) / r.width) * 640, ((y - r.top) / r.height) * 360]; }, rect: () => screen.getBoundingClientRect(),
      save: (mem) => { town.dream = { ...mem }; town.save(); }, fail: () => { this.failed = true; this.dream?.close(); }, swap: () => (this.seat = 1 - this.seat),
      again: () => (this.anew = true),
      end: (mem) => { town.dream = { ...mem }; this.dream = null; input.clear(); if (this.anew) { this.anew = false; town.save(); this.enter({ town, seat: this.seat }); } else game.rouse(); },
    });
    this.dream.load().catch((e) => { console.error(e); this.dream?.o.fail(); });
  }
  /** Called for every picture the screen can show, however many that are. */
  everyFrame(dt) { this.dream?.live(dt); }
  update() {}
  draw() {}
}
