// Before Christmas Town: which farm, and who lives there today? Everything on a
// farm belongs to a hero, so the choice made here brings back the right igloo.
import { drawText } from '../core/font.js';
import { tr, language } from '../core/lang.js';
import { note } from '../core/log.js';
import { saved, changeFarm, dropFarm, FARMS } from '../core/save.js';
import { Particles } from '../core/fx.js';
import { WALKER } from '../art/walkers.js';
import { DEER } from '../art/reindeer.js';
import { FOLK, COLOUR, numberOf, nameOf, welcome, dyed, farms, trade } from '../town/folk.js';
import { suit, nameOf as deerName } from '../town/reindeer.js';
import { naming, drawNaming } from '../town/panel.js';
import { NAME_DONE } from '../town/talk.js';

const CARD = { w: 146, h: 158, y: 46, gap: 10 }, SHOT = { w: 138, h: 98 }, LONGEST = 12;
const BOX = { w: 148, h: 118, x: 10, y: 44, dx: 157, dy: 126 }, ROW = [0, 1, 2, 6, 3, 4, 5, 7]; // the same hero twice, one above the other
const boxX = (i) => BOX.x + (ROW.indexOf(i) % 4) * BOX.dx, boxY = (i) => BOX.y + Math.floor(ROW.indexOf(i) / 4) * BOX.dy;
const IDEAS = { en: ['SNOWFLAKE', 'STARLIGHT', 'CANDY HILL', 'FROSTY FARM', 'PINE HOLLOW', 'GINGERBREAD', 'MERRY FIELDS'], fr: ['FLOCON', 'LES SAPINS', 'BELLE ÉTOILE', 'PETIT NOËL', 'GRAND NORD', 'DOUCE NEIGE', 'BOULE DE GUI'] };
const inside = (p, x, y, w, h) => p.x >= x && p.x < x + w && p.y >= y && p.y < y + h;
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
/** Farms from before there were names. */
export const farmName = (f) => f?.name || tr('OUR FARM');

export class Farms {
  constructor(game) { this.game = game; this.fx = new Particles(); }
  enter() {
    const { party, input } = this.game;
    this.game.levelArt?.need();
    this.players = party?.players ?? 1;
    this.t = 0; this.picked = 0;
    this.hands = [{}, {}]; // what each player keeps pressed
    this.list = farms();
    this.at = Math.min(saved().farm, Math.max(0, this.list.length - 1));
    this.name = ''; this.ui = null;
    if (this.players > 1) input.part(true); else input.join();
    this.show(this.list.length ? 'farms' : 'who'); // nothing to choose from on the first visit
  }
  leave() { this.game.input.typing = false; }
  sound(name) { this.game.sound.play(name); }
  get art() { return this.game.levelArt?.art; }
  get fresh() { return this.at >= this.list.length; }
  get farm() { return this.list[this.at]; }
  get cards() { return Math.min(FARMS, this.list.length + 1); }
  get rows() { return this.fresh ? ['NEW FARM'] : this.sure ? (this.sure > 1 ? ['NO, KEEP IT!', 'YES, ERASE IT'] : ['KEEP MY FARM', 'ERASE THIS FARM']) : ['PLAY', 'CHANGE THE NAME', 'TWO HEROES SWAP THEIR THINGS', 'ERASE THIS FARM']; }
  show(step) {
    this.step = step; this.row = 0; this.sure = 0; this.said = null;
    if (step === 'farms') return;
    const wanted = this.game.party?.heroes ?? ['santa'], n = step === 'who' ? this.players : 1, used = [];
    this.cursors = Array.from({ length: n }, (_, i) => { const open = FOLK.map((_, k) => k).filter((k) => welcome(this.farm, k) && !used.includes(k)), k = numberOf(wanted[i]), at = open.includes(k) ? k : open[0]; used.push(at); return { at, ready: 0, deny: 0, why: '' }; });
    this.first = null; // swapping: who gives
  }
  update(input) {
    const t = ++this.t, p = input.pointer;
    this.fx.update();
    if (t % 3 === 0) this.fx.add({ kind: 'spark', x: Math.random() * 640, y: 364, vx: (Math.random() - 0.5) * 0.8, vy: -1.2 - Math.random() * 1.8, r: 1, life: 60 + Math.random() * 60 });
    input.typing = !!this.ui && input.device === 'keys';
    if (this.picked) { if (++this.picked > 34) this.game.go('town', { farm: this.at, name: this.name, looks: this.cursors.map((c) => FOLK[c.at]) }); return; }
    if (t < 12) return;
    if (this.ui) { this.write(input); return; }
    if (this.step === 'farms') this.choose(input, p); else if (this.step === 'who') this.gather(input, p); else this.swap(input, p);
  }
  // --- Which farm? ---------------------------------------------------------------------------------------------
  cardX(i) { const n = this.cards; return Math.round(320 - (n * CARD.w + (n - 1) * CARD.gap) / 2 + i * (CARD.w + CARD.gap)); }
  rowY(i) { return this.sure ? 238 + i * 26 : i ? 236 + i * 22 : 226; }
  choose(input, p) {
    const m = input.menu(this.hands[0]), was = `${this.at}${this.row}`, { rows } = this;
    const card = p.y >= CARD.y && p.y < CARD.y + CARD.h ? [...Array(this.cards).keys()].findIndex((i) => p.x >= this.cardX(i) && p.x < this.cardX(i) + CARD.w) : -1, row = rows.findIndex((_, i) => Math.abs(p.x - 320) < 170 && Math.abs(p.y - this.rowY(i) - (i || this.sure ? 4 : 8)) < 11);
    if (m.no || input.hit('back') || (p.tapped && p.y > 334 && p.x < 130)) { this.sound('move'); if (this.sure) { this.sure = 0; this.row = 0; } else this.game.go('levels', { at: 2 }); return; }
    if (m.dy) this.row = Math.max(0, Math.min(rows.length - 1, this.row + m.dy));
    if ((p.moved || p.tapped) && row >= 0) this.row = row;
    let go = m.ok || (p.tapped && row >= 0);
    if (!this.sure) {
      if (m.dx) { this.at = (this.at + m.dx + this.cards) % this.cards; this.row = 0; }
      if (p.tapped && card >= 0) { if (card === this.at) { go = true; this.row = 0; } else { this.at = card; this.row = 0; } }
    }
    if (`${this.at}${this.row}` !== was) this.sound('move');
    if (go) this.pick(this.rows[this.row]);
  }
  pick(what) {
    note('farms:', what, `(farm ${this.at + 1} of ${this.list.length})`);
    if (what === 'ERASE THIS FARM' || what === 'YES, ERASE IT') { // asked twice, and the safe answer always comes first
      if (this.sure < 2) { this.sure++; this.row = 0; this.sound('deny'); return; }
      dropFarm(this.at); this.list = farms(); this.at = 0; this.show('farms'); this.sound('tumble');
      return;
    }
    this.sound('confirm');
    if (this.sure) { this.sure = 0; this.row = 0; } else if (what === 'NEW FARM') this.ask({ name: '' }, 'WHAT IS YOUR FARM CALLED?', () => { this.name = this.ui.d.name; this.show('who'); });
    else if (what === 'CHANGE THE NAME') this.ask({ name: this.farm.name || '' }, 'WHAT IS YOUR FARM CALLED?', () => { const { name } = this.ui.d; changeFarm(this.at, (f) => ({ ...f, name })); this.list = farms(); this.row = 0; });
    else if (what === 'PLAY') this.show('who'); else this.show('swap');
  }
  // --- A name, on the same board as the names of the reindeer ----------------------------------------------------------
  idea(not) { const list = IDEAS[language()].filter((s) => s !== not && !this.list.some((f) => f.name === s)); return list[Math.floor(Math.random() * list.length)]; }
  ask(d, ask, then) { this.ui = { naming: true, d, ask, then, str: d.name || this.idea(), idea: (s) => this.idea(s), max: LONGEST, cur: NAME_DONE, t: 0 }; }
  /** The board expects a player and a scene; this is as much of them as it needs. */
  get board() { return { p: { ui: this.ui, view: { x: 0, y: 0, w: 640, h: 360 } }, S: { t: this.t, art: this.art, sound: (n) => this.sound(n), how: () => ({ keys: 'TYPE A NAME, OR CHOOSE LETTERS', pad: 'GREEN: CHOOSE - RED: ERASE', touch: 'TAP THE LETTERS' })[this.game.input.device] } }; }
  write(input) {
    const m = input.menu(this.hands[0]), { S, p } = this.board;
    if (m.no && !this.ui.str) { this.ui = null; this.sound('move'); return; } // nothing left to erase: never mind, then
    if (naming(S, p, { ...m, ok: m.a }, input.pointer, input.typing ? input.typed : []) === 'close') { this.ui.then(); this.ui = null; }
  }
  // --- Who is playing? ---------------------------------------------------------------------------------------------------
  /** Where is the pointer? */
  boxAt(p) { return FOLK.findIndex((_, i) => inside(p, boxX(i), boxY(i), BOX.w, BOX.h)); }
  move(c, m) {
    const was = c.at; let k = ROW.indexOf(was);
    if (m.dx) k = Math.floor(k / 4) * 4 + ((k % 4) + m.dx + 4) % 4;
    if (m.dy) k = (k + 4) % 8;
    c.at = ROW[k];
    if (c.at !== was) { c.deny = 0; this.sound('move'); }
  }
  no(c, why) { note('farms:', FOLK[c.at], why); c.deny = 60; c.why = why; this.sound('deny'); }
  gather(input, p) {
    const over = this.boxAt(p), free = this.cursors.find((c) => !c.ready);
    for (const c of this.cursors) { if (c.deny) c.deny--; if (c.ready) c.ready++; }
    if (this.cursors.every((c) => c.ready > 36)) { this.picked = 1; this.game.sound.duck(0.35, 1.2); return; }
    if (p.tapped && p.y > 334 && p.x < 130) { this.back(); return; }
    // The mouse or a finger speaks for whoever has not chosen yet
    if (free && (p.moved || p.tapped) && over >= 0 && over !== free.at) { free.at = over; free.deny = 0; this.sound('move'); }
    if (free && p.tapped && over >= 0) this.take(free);
    for (const [i, c] of this.cursors.entries()) {
      const m = input.menu(this.hands[i], this.players > 1 ? i : undefined);
      if (m.no) { if (c.ready) { c.ready = 0; this.sound('move'); } else this.back(); return; }
      if (c.ready) continue;
      this.move(c, m);
      if (m.ok) this.take(c);
    }
  }
  take(c) {
    if (!welcome(this.farm, c.at)) this.no(c, 'LOCKED'); else if (this.cursors.some((q) => q !== c && q.ready && q.at === c.at)) this.no(c, 'ALREADY TAKEN!'); else { c.ready = 1; note('farms:', FOLK[c.at], 'plays as player', this.cursors.indexOf(c) + 1); this.sound('confirm'); this.sound('star'); }
  }
  back() { this.sound('move'); if (this.list.length) this.show('farms'); else this.game.go('levels', { at: 2 }); }
  /** If the wrong hero ended up with somebody's igloo: two of them change over everything they own. */
  swap(input, p) {
    const [c] = this.cursors, over = this.boxAt(p), m = input.menu(this.hands[0]);
    if (c.deny) c.deny--;
    if (m.no || (p.tapped && p.y > 334 && p.x < 130)) { if (this.first !== null) { this.first = null; this.sound('move'); } else { this.back(); this.row = 2; } return; }
    if ((p.moved || p.tapped) && over >= 0 && over !== c.at) { c.at = over; this.sound('move'); }
    this.move(c, m);
    if (!m.ok && !(p.tapped && over >= 0)) return;
    if (!welcome(this.farm, c.at)) { this.no(c, 'LOCKED'); return; }
    this.sound('confirm');
    if (this.first === null) { this.first = c.at; this.said = null; return; }
    if (this.first === c.at) { this.first = null; return; }
    const a = this.first, b = c.at;
    changeFarm(this.at, (f) => trade(f, a, b)); this.list = farms();
    this.first = null; this.said = [a, b]; this.sound('star'); this.sound('bells');
  }

  // --- The picture ----------------------------------------------------------------------------------------------------------
  draw(g) {
    const { t } = this;
    g.drawImage(this.game.art.bars, -((t * 0.6) % 80 | 0), 0);
    this.fx.draw(g);
    if (this.step === 'farms') this.drawFarms(g); else this.drawFolk(g);
    drawText(g, tr(this.game.input.device === 'touch' ? 'BACK' : 'ESC: BACK'), 14, 346, { align: 'left', style: 'dim' });
    if (this.ui && this.art) { const { S, p } = this.board; drawNaming(g, S, p); }
  }
  drawFarms(g) {
    const { t, rows } = this;
    drawText(g, tr('CHOOSE YOUR FARM'), 320, 12, { size: 2, style: 'fire' });
    for (let i = 0; i < this.cards; i++) {
      const on = i === this.at, x = this.cardX(i), y = CARD.y - (on ? 2 : 0), f = this.list[i], lit = on && t % 22 < 14;
      g.fillStyle = '#08041a'; g.fillRect(x - 5, y - 5, CARD.w + 10, CARD.h + 10); g.fillStyle = on ? (lit ? '#ffc020' : '#ffffff') : '#3c4478'; g.fillRect(x - 4, y - 4, CARD.w + 8, CARD.h + 8); g.fillStyle = '#141030'; g.fillRect(x, y, CARD.w, CARD.h);
      g.save(); g.beginPath(); g.rect(x + 4, y + 4, SHOT.w, SHOT.h); g.clip();
      if (this.art) this.land(g, f, x + 4, y + 4, i); else { g.fillStyle = '#0c0820'; g.fillRect(x + 4, y + 4, SHOT.w, SHOT.h); drawText(g, tr('LOADING'), x + CARD.w / 2, y + 48, { style: 'dim' }); }
      g.restore();
      if (!f) { drawText(g, tr('NEW FARM'), x + CARD.w / 2, y + 122, { style: on ? 'gold' : 'steel' }); continue; }
      drawText(g, farmName(f), x + CARD.w / 2, y + 110, { style: on ? 'gold' : 'white' });
      drawText(g, `${tr('DAY')} ${f.day}`, x + 8, y + 126, { align: 'left', style: 'steel' });
      if (this.art) { g.drawImage(this.art.icons.coin, x + CARD.w - 26, y + 119); drawText(g, String(f.money), x + CARD.w - 28, y + 126, { align: 'right', style: 'steel' }); }
      FOLK.filter((_, k) => f.people[k]).forEach((look, k, all) => { const X = x + CARD.w / 2 + (k - (all.length - 1) / 2) * 14; g.fillStyle = '#08041a'; g.fillRect(X - 4, y + 142, 9, 9); g.fillStyle = COLOUR[numberOf(look)]; g.fillRect(X - 3, y + 143, 7, 7); });
    }
    rows.forEach((s, i) => {
      const on = i === this.row, big = !i && !this.sure;
      drawText(g, tr(s), 320, this.rowY(i), { size: big ? 2 : 1, style: !on ? 'steel' : t % 22 < 14 ? (this.sure && i ? 'red' : 'gold') : 'white' });
    });
    if (this.sure) drawText(g, fill(tr(this.sure > 1 ? 'REALLY? {name} WILL BE GONE FOR EVER!' : 'ERASE {name}, WITH EVERYTHING ON IT?'), { name: farmName(this.farm) }), 320, 220, { style: 'red' });
    if (!this.sure) for (const d of [-1, 1]) { g.fillStyle = t % 40 < 26 ? '#ffd048' : '#fff8d0'; const X = d < 0 ? this.cardX(0) - 9 : this.cardX(this.cards - 1) + CARD.w + 8; if (this.cards > 1 && X > 8 && X < 632) for (let i = 0; i < 7; i++) g.fillRect(X + d * (6 - i), CARD.y + 74 - i, 1, i * 2 + 1); }
  }
  /** A few steps of the farm itself: whose igloos stand there, and who walks about. */
  land(g, f, x, y, n) {
    const { art, t } = this, a = art.town, set = art.land.snow, put = (q, X, Y) => g.drawImage(q.img, Math.round(x + X - q.x), Math.round(y + Y - q.y));
    for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) g.drawImage(set[(i * 7 + j * 3 + n) % set.length], x + i * 20, y + j * 20);
    if (!f) { put(a.fir1, 24, 58); put(a.fir0, 116, 66); put(a.fir2, 70, 44); put(a.stone0, 40, 86); g.fillStyle = `rgba(20,16,60,${0.35 + 0.08 * Math.sin(t * 0.06)})`; g.fillRect(x, y, SHOT.w, SHOT.h); g.fillStyle = '#ffd048'; g.fillRect(x + 65, y + 36, 8, 28); g.fillRect(x + 55, y + 46, 28, 8); return; }
    put(a[`fir${n % 3}`], 12, 42); put(a[`fir${(n + 1) % 3}`], 128, 48);
    const homes = FOLK.map((_, k) => k).filter((k) => f.homes[k]), k = homes.length > 2 ? 0.55 : homes.length > 1 ? 0.75 : 1;
    homes.forEach((who, i) => {
      const X = x + (SHOT.w * (i + 1)) / (homes.length + 1), Y = y + 62, flag = dyed(a.flag[0].img, who);
      const big = f.homes[who].big, q = big ? a.igloo2 : a.igloo, m = big ? k * 0.8 : k; g.drawImage(q.img, X - q.x * m, Y - q.y * m, q.img.width * m, q.img.height * m);
      g.drawImage(who === 1 ? a.flag[1].img : flag, X - a.flag[0].x * k + 1, Y - (big ? 87 * 0.8 : 57) * k - a.flag[0].y * k, flag.width * k, flag.height * k);
    });
    if (!homes.length) put(a.tent ?? a.fir3, 70, 62);
    const folk = FOLK.map((_, i) => i).filter((i) => f.people[i]);
    folk.forEach((i, q) => { const X = (SHOT.w * (q + 1)) / (folk.length + 1) + Math.sin(t * 0.012 + q * 2 + n) * 5, step = Math.cos(t * 0.012 + q * 2 + n); g.drawImage(art.walk[FOLK[i]].d[(t + q * 37) % 160 < 7 ? 'blink' : 'stand'] ?? art.walk[FOLK[i]].d.stand, Math.round(x + X - WALKER.cx), Math.round(y + 90 + (step > 0 ? 0 : 1) - WALKER.foot)); });
  }
  drawFolk(g) {
    const { t, cursors, art, farm } = this, swap = this.step === 'swap', duo = !swap && this.players > 1;
    drawText(g, tr(swap ? 'WHO SWAPS WITH WHOM?' : duo ? 'WHO IS PLAYING?' : 'WHO ARE YOU TODAY?'), 320, 12, { size: 2, style: 'fire' });
    FOLK.forEach((look, i) => {
      const x = boxX(i), y = boxY(i), open = welcome(farm, i), here = cursors.filter((c) => c.at === i), life = farm?.people?.[i], home = farm?.homes?.[i], pack = farm?.herd?.filter((d) => d.owner === i) ?? [], deer = pack.find((d) => d.main) ?? pack[0];
      const jolt = here.some((c) => c.deny > 46) ? Math.round(Math.sin(t * 1.9) * 3) : 0, X = x + jolt;
      g.fillStyle = '#08041a'; g.fillRect(X - 4, y - 4, BOX.w + 8, BOX.h + 8);
      // Red and gold for the first cursor, blue for the second; both of them when they meet
      here.forEach((c) => { const second = c === cursors[1], q = here.length > 1 && second ? 2 : 0; g.fillStyle = c.ready || t % 22 < 14 ? (second ? '#58b8ff' : '#ffc020') : '#ffffff'; g.fillRect(X - 3 + q, y - 3 + q, BOX.w + 6 - q * 2, BOX.h + 6 - q * 2); });
      if (this.first === i) { g.fillStyle = '#58e060'; g.fillRect(X - 3, y - 3, BOX.w + 6, BOX.h + 6); }
      g.fillStyle = here.length ? '#2c2458' : '#1a1440'; g.fillRect(X, y, BOX.w, BOX.h);
      g.fillStyle = open ? COLOUR[i] : '#3c4478'; g.globalAlpha = 0.85; g.fillRect(X, y, BOX.w, 16); g.globalAlpha = 1;
      drawText(g, open ? tr(nameOf(i)) : '? ? ?', X + BOX.w / 2, y + 4, { style: open ? 'white' : 'dim' });
      if (!art) return;
      g.save(); g.beginPath(); g.rect(X, y + 16, BOX.w, BOX.h - 16); g.clip();
      const pose = art.walk[look].d, act = here.some((c) => c.ready) ? pose.cheer ?? pose.stand : here.length ? pose[['a', 'stand', 'b', 'stand'][Math.floor(t / 9) % 4]] : pose.stand;
      if (!open) g.filter = 'brightness(0)'; if (!open) g.globalAlpha = 0.5;
      g.drawImage(act, X + 34 - WALKER.cx * 2, y + 110 - WALKER.foot * 2, act.width * 2, act.height * 2);
      g.filter = 'none'; g.globalAlpha = 1;
      if (!open) { g.drawImage(this.game.art.panels.lock, X + 92, y + 52); g.restore(); return; }
      if (home) { const f = i === 1 ? art.town.flag[1].img : dyed(art.town.flag[0].img, i), q = home.big ? art.town.igloo2 : art.town.igloo, k = home.big ? 0.56 : 0.68; g.drawImage(q.img, X + 94 - q.x * k, y + 104 - q.y * k, q.img.width * k, q.img.height * k); g.drawImage(f, X + 95 - art.town.flag[0].x * 0.8, y + 104 - (home.big ? 87 : 57) * k - art.town.flag[0].y * 0.8, f.width * 0.8, f.height * 0.8); }
      if (deer) { const d = suit({ art }, deer).d.stand; g.drawImage(d, X + 124 - DEER.cx, y + 108 - DEER.foot); }
      g.restore();
      if (deer) drawText(g, deerName(deer).slice(0, 10), X + BOX.w - 5, y + 21, { align: 'right', style: 'gold' }); // its name
      if (!home && !deer && !here.some((c) => c.ready || c.deny)) drawText(g, tr(life ? 'LIVES IN A TENT' : farm ? 'NEW HERE!' : 'READY TO GO!'), X + BOX.w - 5, y + 20, { align: 'right', style: life ? 'steel' : 'gold' });
    });
    cursors.forEach((c, i) => {
      const x = boxX(c.at), y = boxY(c.at);
      if (duo) { const X = i ? x + BOX.w - 30 : x + 2; g.fillStyle = i ? '#58b8ff' : '#ffc020'; g.fillRect(X, y + BOX.h - 16, 28, 14); drawText(g, `${i + 1}P`, X + 14, y + BOX.h - 13, { style: 'ink' }); }
      if (c.ready || c.deny) { const s = tr(c.deny ? c.why : 'READY!'), W = s.length * 8 + 12; g.fillStyle = 'rgba(8,4,26,0.85)'; g.fillRect(x + BOX.w / 2 - W / 2, y + 54, W, 17); drawText(g, s, x + BOX.w / 2, y + 59, { style: c.deny ? 'red' : 'gold' }); }
    });
    const { input } = this.game;
    if (duo) cursors.forEach((c, i) => drawText(g, `${i + 1}P - ${tr(input.label(i))} - ${welcome(farm, c.at) ? tr(nameOf(c.at)) : '?'}`, i ? 480 : 160, 304, { style: i ? 'steel' : 'gold' }));
    const line = swap ? (this.said ? fill(tr('DONE! {a} AND {b} HAVE SWAPPED EVERYTHING.'), { a: tr(nameOf(this.said[0])), b: tr(nameOf(this.said[1])) }) : tr(this.first === null ? 'IGLOO, CHEST, BAG AND REINDEER: CHOOSE THE FIRST ONE' : 'AND NOW THE OTHER ONE')) : tr('EVERYBODY HAS AN IGLOO, A BAG AND A REINDEER OF THEIR OWN');
    drawText(g, line, 320, swap ? 310 : 322, { style: swap ? 'gold' : 'steel' });
  }
}
