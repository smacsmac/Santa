// Level 2, Christmas Town: an island to live on. Only the regions somebody is
// standing in are kept built; the others wait as a short line of text.
import { drawText } from '../core/font.js';
import { stroll, drawCitizen, drawHellos } from '../town/citizens.js';
import { fizzle, wither, drawPetals } from '../town/drinks.js';
import { drawWires, drawHall, DRESS, CITYLIGHT, REACH } from '../town/city.js';
import { HOUSES } from '../art/city.js';
import { glow, Snow } from '../core/fx.js';
import { css, mix, clamp } from '../core/pix.js';
import { tr } from '../core/lang.js';
import { saved, keepFarm } from '../core/save.js';
import { note, oops } from '../core/log.js';
import { sprite, spot, turned } from '../stage/draw.js';
import { base, owned, partner, KINDS as HEROKINDS, bladeOf } from '../stage/heroes.js';
import { tint } from '../stage/saber.js';
import { WALKER, BIG } from '../art/walkers.js';
import { T, SOIL, SEA, KINDS, TREES, SPOT, CROPS, cropOf, ripe, works, digs, make, overnight, isHome, porch } from '../town/world.js';
import { drawTrain, DRESSER } from '../town/cosy.js';
import { fish, isRod, drift, drawShoal, drawDuck, drawFloat, drawReel, bang, dish, FISH } from '../town/fishing.js';
import { TANK } from '../art/river.js';
import { Farmer, FACE, ZOOMS } from '../town/farmer.js';
import { FOLK, COLOUR, numberOf, nameOf as folkName, plain, welcome, dyed, farms } from '../town/folk.js';
import { ITEMS, COLS, ROWS, FINDS, stow, room, count } from '../town/items.js';
import { milking, standUp, watch, contents, links, drawPail, drawMilking, drawReady } from '../town/dairy.js';
import { flutter, drawBird } from '../town/birds.js';
import { openBag, openBox, panel, drawPanel } from '../town/panel.js';
import { Purse, purses } from '../town/purse.js';
import { EFFECTS, felt } from '../town/effects.js';
import { binHelp } from '../town/bin.js';
import { TALKS, TALE, drawBox, answer, christen, petting } from '../town/talk.js';
import { greet, missed, reunion, marvel, slumber, drawVote } from '../town/elves.js';
import { furnish, shaft, trot, muster, lendHer, beside, chatter, drawElder, drawCart, dayIn, isPlum, shutIn, MURK } from '../town/mine.js';
import { FIRE, kindle, tend, hiss, calls, explore, depth, drawTracks, drawElf, drawCave, shine, gloom, frameOf } from '../town/cave.js';
import { newHerd, gather, packHerd, roomFor, roam, wildNear, friendNear, leapOn, hold, mount, whistle, saddle, tagAlong, herdSleeps, lodge, beam, herdOf, getOff, slideOff, along, drawDeer, drawHearts, drawSigns } from '../town/reindeer.js';
import { missing, hiding, shut, lend, settleChest, hopping } from '../town/toolbox.js';
import { PLANS, plotting, ghost, plotSign, raise } from '../town/build.js';
import { DAWN, LATE, PACE, daylight, dark, sky } from '../town/clock.js';
import { settle, drawRay, drawSpark, ageOf, shineOf } from '../town/trail.js';
import { drawHud, drawClock, drawHint, drawShout, drawNight, drawZoom, slotAt, gripped, panelAt, PANEL, button } from '../town/hud.js';

const DAYLIGHT = 0xffffff, PERSON = { y: 50 }, SEAT = [[-28, 16], [28, 16], [0, 26], [-34, -4]];
const near = (v, w, d) => v + clamp(w - v, -d, d);
/** Does this player hold a lantern fish? */
const shines = (p) => p.held?.id === 'lantern' && !p.asleep;

const WHOLE = { x: 0, y: 0, w: 640, h: 360 };
export class Town {
  constructor(game) { this.game = game; }
  /**
   * farm: which one of the saved farms; a number without a farm yet, and a new
   * boat runs aground. name: what a new one is called. looks: who plays today.
   */
  enter({ farm = null, name = '', looks = null, apart = false } = {}) {
    const party = this.game.party ?? { players: 1, heroes: ['santa'] }, all = farms();
    this.party = { ...party, heroes: [...(looks ?? party.heroes)] };
    this.slot = farm ?? all.length;
    this.from = all[this.slot] ?? null;
    this.name = this.from?.name ?? name; this.apart = apart; // everybody with a purse of their own
    this.ready = false;
    this.clock = 0;
    this.game.levelArt.need();
    if (this.game.levelArt.art && this.game.scene === this) this.load();
  }
  leave() {
    if (this.ready) { for (const p of this.team) if (p.ui) shut(this, p); this.save(); }
    this.game.sound.hush();
    const { input } = this.game;
    if (input) { input.playing = input.armed = input.choosy = input.belled = input.typing = false; input.hole = null; }
    this.regions = {}; this.packs = {}; // free the pictures
    this.game.scenes.dream.shut();
    this.ready = false;
  }
  /** Opens the farm. If something in it will not do, everybody is woken up at home instead of wherever they were; and if even that does not help, the farm is left exactly as it is. */
  load() {
    const t = performance.now(), who = () => `farm ${this.slot + 1}, day ${this.from?.day ?? 1}: ${this.party.heroes.slice(0, this.party.players).map((h) => `${h} in ${this.from?.people?.[numberOf(h)]?.place ?? 'the boat'}`).join(', ')}`;
    const copy = () => this.from && JSON.parse(JSON.stringify(this.from)); // what is saved stays as it is until the farm is saved again
    try { this.open(copy()); } catch (e) {
      this.ready = false; oops('the farm does not open,', who(), e); if (!this.from) throw e; const d = copy();
      for (const [i, p] of (d.people ?? []).entries()) if (p) Object.assign(p, d.homes?.[i] ? { place: `home${i}`, x: 3.6 * T, y: 4.8 * T } : { place: 'beach', x: (SPOT.boat[0] + 7.2) * T, y: (SPOT.boat[1] + 2.4) * T }, { fx: {} });
      for (const q of d.herd ?? []) if (q.owner !== null) Object.assign(q, { place: 'farm', mode: 'stay', x: 30 * T, y: 20 * T });
      try { this.open(d); note('it opens from home'); } catch (e2) { this.ready = false; throw e2; }
    }
    note('open:', who(), `${Math.round(performance.now() - t)} ms`);
  }
  open(d) {
    const { input } = this.game, n = this.party.players;
    Object.assign(this, {
      art: this.game.levelArt.art, ready: true, t: 0, regions: {}, packs: d?.regions ?? {}, seed: d?.seed ?? 1 + Math.floor(Math.random() * 9999), day: d?.day ?? 1, time: d?.time ?? DAWN + 120, money: d?.money ?? 0, homes: FOLK.map((_, i) => d?.homes?.[i] ?? null),
      sack: d?.sack ?? Array(COLS * ROWS).fill(null), purses: d?.purses ? purses(d.purses) : d || !this.apart ? null : purses(), sacks: d?.sacks ?? {}, chests: FOLK.map((_, i) => d?.chests?.[i] ?? null), told: new Set(d?.told ?? []), fish: d?.fish ?? {}, dish: d?.dish ?? { day: 0, n: 0 }, sizes: d?.sizes ?? {}, herd: d?.herd ?? newHerd(), posts: FOLK.map((_, i) => d?.posts?.[i] ?? null), barn: d?.barn ?? null, trunks: d?.trunks ?? {}, found: new Set(d?.found ?? []), gifts: d?.gifts ?? {}, people: FOLK.map((_, i) => d?.people?.[i] ?? null), lenses: null, script: null, box: null, cut: null, actors: null, boatAt: null, dark: 0, shout: null, card: null, shakes: 0, over: false, tuned: null, held: [{}, {}], c: {},
      fire: kindle(), dream: { s: [], gifts: [], seen: false, done: false, ...d?.dream }, picked: d?.picked ?? [], ask: null, haze: 0, glare: 0, elder: null, woke: -9999,
    });
    this.flakes = [new Snow(60, 0.5, 640, 360), new Snow(26, 0.9, 640, 360)];
    if (n > 1) input.part(true); else input.join();
    this.team = this.party.heroes.slice(0, n).map((look, seat) => this.settler(seat, look));
    this.herd = gather(this.herd, this.chests, this.team);
    for (const q of this.herd) if (q.owner !== null && q.place === 'stable' && (q.mode === 'home' || !this.team.some((p) => p.own === q.owner && p.place === 'stable'))) lodge(this, q); // home is the post now
    this.buckets();
    this.visit();
    this.ripe = d?.ripe ?? false;
    this.game.sound.hush();
    if (d) { this.dark = 1; this.script = this.wake(); } else { for (const p of this.team) p.hidden = true; this.script = TALE.arrive(this); this.script.next(); }
    this.tune();
    if (d && this.told.has('met') && !this.told.has('zoom')) { this.told.add('zoom'); for (const p of this.team) this.hint(p, this.how('zoom', p)); }
    if (d && !this.told.has('looks')) for (const p of this.team) if (herdOf(this, p).length) { this.told.add('looks'); this.hint(p, 'NEW: ASK YOUR REINDEER ABOUT ITS LOOK, ITS COAT AND ITS NOSE!'); }
    if (d && this.told.has('met') && !this.told.has('river')) for (const p of this.team) this.hint(p, 'THE ROAD TO THE RIVER IS OPEN, NORTH OF THE FARM!');
    if (d && !this.told.has('saddle') && herdOf(this, this.team[0]).length) { this.told.add('saddle'); for (const p of this.team) this.hint(p, this.how('saddle', p)); }
    if (d && this.told.has('met') && !this.told.has('town') && this.told.has('river')) for (const p of this.team) this.hint(p, 'NEW: THE TOWN CENTRE AND ITS CASTLE! EAST OF THE RIVER, OR NORTH OF THE FOREST.');
    for (const p of this.team) if (p.quest > 2 && !this.told.has(`lost${p.own}`) && missing(this, p).some((id) => !hiding(this, p, id, false))) { this.told.add(`lost${p.own}`); this.hint(p, 'HAVE YOU LOST A TOOL? NOUGAT CAN HELP YOU!'); }
    if (d && this.told.has('met') && !this.told.has('forest')) for (const p of this.team) this.hint(p, 'NEW: THE FOREST, EAST OF THE FARM! AND A BUCKET IN YOUR CHEST.');
  }
  /** Somebody takes up their life where they left it, or begins a new one. */
  settler(seat, look) {
    const own = numberOf(look), p = new Farmer(seat, look, this.people[own] ?? this.newcomer(seat));
    p.view = this.party.players > 1 ? { x: seat * 321, y: 0, w: 319, h: 360 } : { x: 0, y: 0, w: 640, h: 360 };
    this.chests[own] ??= this.chest();
    if (!this.regionOk(p.place)) Object.assign(p, this.newcomer(seat), { bag: p.bag, quest: p.quest });
    const R = this.region(p), at = R.solid(...p.tile()) ? R.refuge(p.x, p.y) : null;
    if (at) [p.x, p.y] = at;
    if (R.inside && R.solid(...p.tile())) { p.x = (R.w / 2) * T; p.y = (R.h - 2) * T; }
    return p;
  }
  /** Who is who, for signs. */
  get looks() { return this.party?.heroes; }
  regionOk(name) { return (['farm', 'beach', 'river', 'forest', 'town', 'shop', 'inn', 'stable', 'castle', 'cave', 'mine'].includes(name) || /^home[0-7]$/.test(name)) && (!name.startsWith('home') || !!this.homes[name[4]]) && (name !== 'stable' || !!this.barn); }
  chest() { return [{ id: 'axe', n: 1 }, { id: 'pick', n: 1 }, { id: 'hoe', n: 1 }, { id: 'pail', n: 1 }, { id: 'seeds', n: 10 }, ...Array(COLS * ROWS - 5).fill(null)]; }
  /** One for everybody whose chest is older than the forest. */
  buckets() {
    for (const [i, box] of this.chests.entries()) if (box && !this.told.has(`pail${i}`)) {
      const bag = this.team.find((p) => p.own === i)?.bag ?? this.people[i]?.bag;
      if (count(box, 'pail') || (bag && count(bag, 'pail')) || !stow(box, 'pail', 1) || (bag && !stow(bag, 'pail', 1))) this.told.add(`pail${i}`);
    }
  }
  /** Everybody starts on the beach with a shovel and whatever they fight with. */
  newcomer(seat) { const bag = Array(COLS * ROWS).fill(null); bag[0] = { id: 'shovel', n: 1 }; bag[1] = { id: 'saber', n: 1 }; const [x, y] = SPOT.boat; return { place: 'beach', x: (x + 7.2 + seat * 1.4) * T, y: (y + 2.4) * T, dir: 'd', bag }; }
  *wake() { for (let i = 24; i >= 0; i--) { this.dark = i / 24; yield; } }

  // --- Regions ---------------------------------------------------------------------------------------------
  build0(name) {
    const R = make(name, this.seed, !!this.homes[name[4]]?.big);
    if (this.packs[name]) R.unpack(this.packs[name]);
    if (name.startsWith('home')) settleChest(this, R);
    if (name === 'farm') R.put('nougat', ...SPOT.nougat, { fixed: true });
    if (name === 'cave' && this.picked[0] === this.day) for (const t of R.things.filter((q) => KINDS[q.kind].loose && this.picked.includes(`${q.x},${q.y}`))) R.drop(t); // tomorrow there will be more
    if (name === 'mine') furnish(this, R);
    return (this.regions[name] = R);
  }
  region(p) { return this.regions[p.place] ?? this.build0(p.place); }
  sizeOf(name) { const R = this.regions[name] ?? this.build0(name); return [R.w, R.h]; }
  /** Paint what is needed, put away what is not. */
  visit() {
    for (const p of this.team) { const R = this.region(p); if (!R.picture) R.paint(this.art); }
    for (const [name, R] of Object.entries(this.regions)) if (!this.team.some((p) => p.place === name)) { if (!R.inside) this.packs[name] = R.pack(); delete this.regions[name]; }
    this.camp(); this.circle(); muster(this);
    const { dream: door } = this.game.scenes; if (this.regions.cave) door.open(); else { door.shut(); this.fire = kindle(); }
  }
  /** Somebody has picked this in the cave today. */
  pluck(t) { if (this.picked[0] !== this.day) this.picked = [this.day]; this.picked.push(`${t.x},${t.y}`); }
  arrived(p) {
    this.visit(); this.shout = null; tagAlong(this, p);
    if (p.place === 'river' && !this.told.has('river')) { this.told.add('river'); this.shout = { text: tr('THE RIVER'), over: tr('CHRISTMAS TOWN'), t: 0 }; this.sting('found'); }
    if (p.place === 'forest' && !this.told.has('forest')) { this.told.add('forest'); this.shout = { text: tr('THE FOREST'), over: tr('CHRISTMAS TOWN'), t: 0 }; this.sting('found'); }
    if (p.place === 'town' && !this.told.has('town')) { this.told.add('town'); this.shout = { text: tr('THE TOWN CENTRE'), over: tr('CHRISTMAS TOWN'), t: 0 }; this.sting('found'); }
    if (p.place === 'castle' && !this.told.has('castle')) { this.told.add('castle'); this.shout = { text: tr('THE CASTLE'), over: tr('CHRISTMAS TOWN'), t: 0 }; this.sting('win'); }
    if (p.place === 'cave' && !this.told.has('cave')) { this.told.add('cave'); this.shout = { text: tr('THE ELVES\' CAVE'), over: tr('CHRISTMAS TOWN'), t: 0 }; this.sting('win'); }
    if (p.place === 'beach' && !this.told.has('seafish') && p.bag.some((s) => s && isRod(s.id))) { this.told.add('seafish'); this.hint(p, 'YOU CAN FISH HERE TOO! OTHER FISH LIVE IN THE SEA.'); }
    this.save(); this.tune();
  }
  /** Whoever nobody plays looks after the camp on the beach; only Plum would rather sit with the other elves. */
  crew() { const mine = this.team.map((p) => p.look), friends = HEROKINDS.filter((k) => k !== 'elf' && !mine.includes(k) && (owned().includes(k) || this.people[numberOf(k)] || (this.team.length < 2 && k === partner(mine[0])))); return [...mine, ...friends]; }
  camp() {
    const R = this.regions.beach;
    if (!R) return;
    for (const t of R.things.filter((q) => q.kind === 'camper')) R.drop(t);
    if (this.actors) return;
    const [x, y] = SPOT.fire;
    this.crew().slice(this.team.length).forEach((who, i) => R.put('camper', x + [2, -2, 0][i], y + [1, 1, 3][i], { who, fixed: true, flip: !i }));
  }
  /** Plum's place by the fire: her glasses, or Plum herself as soon as she is back and nobody plays her. */
  circle() { const R = this.regions.cave; if (!R) return; const kind = !this.told.has('plum') ? 'specs' : this.team.some(isPlum) ? 'logseat' : 'guest', t = R.thing(15, 8); if (t?.kind === kind) return; if (t) R.drop(t); R.put(kind, 15, 8, { fixed: true, ...(kind === 'guest' ? { who: 'elder' } : {}) }); }
  settle() { this.actors = null; for (const p of this.team) { Object.assign(p, this.newcomer(p.seat), { bag: p.bag, hidden: false, dir: 'd', cam: null }); } this.camp(); }
  save() {
    if (!this.ready || this.actors) return;
    for (const [name, R] of Object.entries(this.regions)) if (!R.inside) this.packs[name] = R.pack();
    const back = this.team.filter((p) => p.ui?.hand).map((p) => lend(this, p)).reverse();
    this.team.forEach((p) => { this.people[p.own] = p.pack(); });
    const { name, seed, day, time, homes, sack, purses: own, sacks, chests, told, people, packs, ripe, fish: caught, dish: menu, sizes, herd, posts, barn, trunks, found } = this;
    this.slot = keepFarm(this.slot, { v: 2, name, seed, day, time, money: this.wealth(), homes, sack, ...(own ? { purses: own, sacks } : {}), chests, told: [...told], people, regions: { ...packs }, ripe, fish: caught, dish: menu, sizes, herd: packHerd(herd), posts, barn, trunks, found: [...found], gifts: this.gifts, dream: this.dream, picked: this.picked });
    for (const give of back) give();
  }

  // --- One tick ----------------------------------------------------------------------------------------------
  update(input) {
    this.clock++;
    if (!this.ready) { if (this.game.levelArt.art && this.clock > 1) this.load(); else return; }
    this.t++;
    const free = !this.script && !this.team[0].busy;
    input.playing = input.armed = free;
    input.aiming = false;
    input.bucking = free && !!this.team[0].tame;
    input.choosy = free && !input.bucking && !!this.other(this.team[0]);
    input.belled = input.bucking || (free && !!herdOf(this, this.team[0]).length);
    input.typing = this.team.some((p) => p.ui?.naming && this.device(p) !== 'numpad' && this.device(p) !== 'pad');
    input.hole = (x, y) => this.over2(x, y);
    if (this.shakes > 0) this.shakes--;
    if (this.shout && ++this.shout.t > 190) this.shout = null;
    if (this.card) { this.card.t++; }
    for (const p of this.team) { const n = this.coins(p); p.purse = (p.purse ?? n) + clamp(n - (p.purse ?? n), -7, 7); }
    if (this.script) { this.c = input.menu(this.held[0]); if (this.box) { const k = answer(this.box, input.pointer.x, input.pointer.y); if (input.pointer.tapped) this.box.tap = true; if (k >= 0) this.box.over = k; } if (this.script.next().done) this.script = null; if (!this.ready || this.game.scene !== this) return; } else { for (const p of this.team) this.play(p, input); if (this.ready && this.game.scene === this) for (const p of this.team) if (p.pillion) along(this, p); }
    if (!this.ready || this.game.scene !== this) return;
    if (!this.script) this.pass();
    if (!this.actors) { roam(this); trot(this); }
    if (this.glare > 0) this.glare = Math.max(0, this.glare - 0.03);
    for (const R of Object.values(this.regions)) if (R.picture) this.live(R);
    for (const [i, f] of this.flakes.entries()) f.update(this.t + i * 400);
    this.noises();
  }
  /** Taps on the bar and the clock are not taps on the world. */
  over2(x, y) { const [p] = this.team, vx = x - p.view.x; return (vx > 0 && vx < p.view.w && slotAt(p.view.w, vx, y) >= 0) || (x > panelAt(this) && x < panelAt(this) + PANEL.w && y < 60); }
  play(p, input) {
    const seat = this.team.length > 1 ? p.seat : undefined, m = input.menu(this.held[seat ?? 0], seat), mouse = p.seat ? null : input.pointer, { view: v } = p;
    p.c = m;
    for (const q of p.got) q.t++;
    p.got = p.got.filter((q) => q.t < 100);
    if (p.hints[0] && !p.box && !p.ui && !p.plot && !this.shout && ++p.hints[0].t > p.hints[0].life) p.hints.shift();
    if (!input.typing) { const d = input.hit('further', seat) - input.hit('closer', seat); if (d) p.lens(this, d); else if (input.hit('zoom', seat)) p.lens(this, 1, true); }
    if (p.ui) {
      const end = panel(this, p, { ...m, ok: m.a }, mouse, input.typing ? input.typed : [], { key: input.down('act', seat), point: !!mouse?.down, turn: input.hit('next', seat) - input.hit('prev', seat) });
      if (end) { p.ui = null; this.sound('move'); if (end === 'quit') { this.save(); this.game.go('title', { menu: true }); } else this.save(); }
      p.tick++; return;
    }
    if (p.script) {
      if (p.box) { const k = mouse ? answer(p.box, mouse.x - v.x, mouse.y) : -1; if (k >= 0 && (mouse.moved || mouse.tapped)) p.box.over = k; else if (m.dy) p.box.over = undefined; if (mouse?.tapped && (!p.box.choices || k >= 0 || p.box.n < p.box.str.length)) p.box.tap = true; }
      if (p.plot) plotting(this, p, m, mouse);
      if (p.script.next().done) { p.script = null; p.box = null; }
      p.tick++; p.moving = false; if (p.air) p.update(this, {}); return;
    }
    if (p.asleep) { if (m.no && this.team.length > 1) { p.asleep = false; this.sound('move'); } if (this.team.every((q) => q.asleep)) this.script = this.night(false); return; }
    if (p.going) { p.update(this, {}); return; }
    const R = this.region(p);
    if (R.name === 'cave' && !p.air && p.y < 16.5 * T && !this.team.some((q) => q.script)) {
      const scene = !this.told.has('elves') ? greet : !this.told.has('plum') && (isPlum(p) || this.elder?.place === 'cave') ? reunion : !this.told.has('lost') ? missed : null; if (scene) { p.script = scene(this, p); p.act = null; return; }
    }
    if (p.line) { fish(this, p, { ...input.stick(seat), press: !!(m.x || m.a || mouse?.tapped), blue: input.down('tool', seat) || !!(mouse?.mouse && mouse.down), hold: input.down('tool', seat) || input.down('act', seat) || (!p.seat && (input.touch.jump.size > 0 || (input.pointer.mouse && input.pointer.down))), quit: m.no || m.menu }); p.update(this, {}); return; }
    if (p.tame) { const k = mouse?.tapped && mouse.mouse && gripped(this, p, mouse.x - v.x, mouse.y); hold(this, p, { green: m.a || k === 'green', blue: m.x || k === 'blue', yellow: input.hit('yellow', seat) || k === 'yellow', red: input.hit('deer', seat) || k === 'red' }); return; }
    if (p.milk) { milking(this, p, { green: m.a, blue: m.x, any: mouse?.tapped && mouse.mouse, quit: m.no || m.menu }); return; }
    if (m.menu) { p.ui = openBag(p); this.sound('move'); return; }
    if (p.pillion) { // in the back, there is not much to do but look about, have a snack and throw snowballs
      p.pick(this, { turn: input.hit('next', seat) - input.hit('prev', seat), flip: input.hit('rowNext', seat) - input.hit('rowPrev', seat), digit: [...Array(10).keys()].find((i) => input.hit(`n${i}`, seat)) });
      if (input.hit('yellow', seat) || input.hit('deer', seat)) saddle(this, p); else if (input.hit('tool', seat)) p.use(this, R); else if (input.hit('act', seat) && !p.hopped) { p.hopped = 12; this.sound('bells'); } // whee!
      p.update(this, {}); return;
    }
    if (input.hit('deer', seat)) whistle(this, p);
    const rode = input.hit('yellow', seat) && saddle(this, p); // on some devices this button does something else as well, but not both at once
    if (input.hit('trade', seat)) this.trade(p);
    p.pick(this, { turn: input.hit('next', seat) - input.hit('prev', seat), flip: input.hit('rowNext', seat) - input.hit('rowPrev', seat), digit: [...Array(10).keys()].find((i) => input.hit(`n${i}`, seat)) });
    let use = !rode && input.hit('tool', seat), act = !rode && input.hit('act', seat);
    if (mouse?.tapped) {
      const x = mouse.x - v.x, i = x >= 0 && x < v.w ? slotAt(v.w, x, mouse.y) : -1;
      if (i >= 0) p.pick(this, { digit: i }); else if (mouse.mouse && x >= 0 && x < v.w && p.cam) { // a click in the world: turn there, then use whatever makes sense
        this.turn(p, x, mouse.y);
        if (this.over2(mouse.x, mouse.y)) p.ui = openBag(p); else if (p.press < 14 && (this.usable(p, R) || wildNear(this, p) || friendNear(this, p) || calls(this, p, R))) act = true; else use = p.press < 14;
      } else if (this.over2(mouse.x, mouse.y)) { p.ui = openBag(p); this.sound('move'); return; }
    }
    // A mouse button that stays down next to the water winds up for a long throw
    if (mouse?.mouse && mouse.down && !mouse.tapped && p.held && !p.act && !p.air && !p.ride) { const reel = isRod(p.held.id); if (++p.press > 9 && (!reel || p.press === 10) && p.cam && !this.over2(mouse.x, mouse.y) && mouse.x < v.x + v.w) { this.turn(p, mouse.x - v.x, mouse.y); use = !(this.usable(p, R) || friendNear(this, p)) && (reel || p.again(R)); } } else if (!mouse?.down) p.press = 0;
    // Nobody has to press again and again to fell a tree: it goes on for as long as the button is down
    if (!use && !act && !rode && input.down('tool', seat) && p.again(R)) use = true;
    if (act && !p.air && calls(this, p, R)) { p.act = null; p.moving = false; this.script = slumber(this, p); return; }
    if (use) p.use(this, R);
    const wild = act && (!p.ride || roomFor(this, p)) && wildNear(this, p);
    if (wild) { leapOn(this, R, p, wild); if (p.tame) return; } else if (act && !p.air) {
      const t = this.usable(p, R), d = !t && friendNear(this, p);
      if (t) this.interact(p, R, t); else if (d) { p.script = petting(this, p, d); p.act = null; } else if (beside(this, p)) { p.script = chatter(this, p); p.act = null; } else p.hop(this, R);
    } else if (!rode && (input.hit('fly', seat) || (act && p.air))) p.hop(this, R);
    if (p.busy && !p.going) { p.moving = false; return; }
    p.update(this, { ...input.stick(seat), up: input.down('act', seat) || input.down('fly', seat) || (!p.seat && input.touch.jump.size > 0) });
    if (p.going && this.team.length < 2) this.game.sound.hush();
  }
  /** Towards a point of the player's own view. */
  turn(p, x, y) { const z = this.scale(p), dx = x / z + p.cam[0] - p.x, dy = y / z + p.cam[1] - (p.y - 12); p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd'; p.way = null; }
  /** What the green button would do here. */
  usable(p, R) {
    if (p.air) return null;
    const [x, y] = p.target(), [a, b] = p.tile(), ok = (t) => t && !(t.grow > 0) && (KINDS[t.kind].use || ripe(t)) ? t : null;
    const t = [[x, y], [a, b], ...p.lean()].map((q) => ok(R.thing(...q))).find(Boolean); if (t) return t;
    // Somebody is easier to talk to than that: it is enough to stand next to them, unless they are behind one's back
    let best = null, d0 = 27; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = R.thing(a + i, b + j); if (!q || !ok(q) || !(q.kind === 'nougat' || q.kind === 'camper' || this.pic(q) === PERSON)) continue; const dx = (q.x + 0.5) * T - p.x, dy = (q.y + 0.5) * T + 4 - p.y, n = Math.hypot(dx, dy), [fx, fy] = FACE[p.dir]; if (n < d0 && dx * fx + dy * fy > -n * 0.3) { d0 = n; best = q; } }
    return best;
  }
  interact(p, R, t) {
    const k = t.kind;
    if (ripe(t)) { this.harvest(p, R, t); return; }
    if (k === 'sack') { p.ui = openBox(p, this.sackOf(p), this.purses ? 'YOUR RED SACK' : 'THE RED SACK', true); this.sound('confirm'); return; }
    if (k === 'chest' && !this.told.has('hopper')) { this.told.add('hopper'); this.hint(p, 'HIT THIS CHEST WITH A TOOL, AND IT HOPS SOMEWHERE ELSE!'); }
    if (k === 'chest') { p.ui = openBox(p, (this.chests[R.seat] ??= this.chest()), 'CHEST'); this.sound('door'); return; }
    if (k === 'trunk') { p.ui = openBox(p, (this.trunks[t.v] ??= Array(30).fill(null)), 'BIG CHEST'); this.sound('door'); return; }
    if (k === 'dresser') { p.ui = openBox(p, (this.trunks[DRESSER + R.seat] ??= Array(30).fill(null)), 'DRESSER'); this.sound('door'); return; }
    if (k === 'hitch' && t.seat !== p.own) { this.sound('deny'); this.hint(p, tr('THIS POST BELONGS TO: {name}').replace('{name}', tr(folkName(t.seat)))); return; }
    if (k === 'tank') { p.ui = { album: true, t: 0 }; this.sound('confirm'); return; }
    if (t.w === 1 && t.d === 1 && R.thing(...p.target()) !== t) { const dx = (t.x + 0.5) * T - p.x, dy = (t.y + 0.7) * T - p.y; if (Math.hypot(dx, dy) > 9) { p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd'; p.way = null; } } // face to face
    p.script = TALKS[k === 'barrier' ? 'sign' : k === 'tent' ? 'bed' : k](this, p, t);
    p.act = null;
    this.sound('confirm');
  }
  /** The next hero in line whom nobody is playing: friends made so far, and everybody who has lived here before. */
  other(p) { for (let k = 1; k < FOLK.length; k++) { const i = (p.own + k) % FOLK.length; if ((plain(i) ? welcome(this, i) : this.people[i]) && !this.team.some((q) => q.own === i || q.going?.become === FOLK[i])) return FOLK[i]; } return null; }
  /** Somebody else's turn. Everybody has a life of their own here, so the picture goes to wherever that hero is. */
  trade(p) {
    const look = this.other(p);
    if (!look || p.air || p.tame || p.milk) { this.sound('deny'); return; }
    if (p.place === 'mine' && shutIn(this)) { this.sound('deny'); this.hint(p, 'FIRST, WE NEED A WAY OUT OF HERE!'); return; }
    if (p.ride) getOff(this, p, true); if (p.pillion) slideOff(this, p, undefined, true);
    p.going = { become: look, t: 0 }; p.act = p.line = p.way = null; this.sound('swish'); this.sound('star');
  }
  become(p, look) {
    this.people[p.own] = p.pack(); lendHer(this, look); if (isPlum(p)) this.elder = null;
    const q = (this.team[p.seat] = this.settler(p.seat, look));
    q.going = p.going; q.fade = 1; q.cheer = 60; this.party.heroes[p.seat] = look;
    this.herd = gather(this.herd, this.chests, this.team, true); this.buckets();
    this.visit(); this.tune(); this.save();
    this.hint(q, tr('NOW YOU ARE: {name}').replace('{name}', tr(folkName(q.own))));
  }
  /** How large the world looks to this player: 1 is as large as it gets. Rooms are small enough as they are. */
  scale(p) { return this.region(p).inside ? 1 : ZOOMS[p.zoom] ?? 1; }

  /** A name for a new friend, and hands for it: talk.js knows the words. */
  christen(p, d, first) { return christen(this, p, d, first); }
  mount(p, d) { mount(this, p, d); }

  // --- Trees, stones, sweets ----------------------------------------------------------------------------------------
  /** One blow. id: what with. A sabre does for wood and stone as well, but half of it goes up in smoke. */
  chip(R, t, p, id) {
    const k = KINDS[t.kind], x = (t.x + t.w / 2) * T, y = (t.y + t.d - 0.2) * T, tree = TREES.has(t.kind);
    if (t.grow > 0) return;
    if (t.kind === 'trunk' && (this.trunks[t.v]?.some(Boolean) || this.team.some((q) => q.ui?.box && q.ui.box === this.trunks[t.v]))) { this.sound('deny'); t.shake = 8; this.hint(p, 'EMPTY IT FIRST!'); return; }
    this.sound(k.hit); t.shake = 12;
    R.bits.push(...this.puff(x, y - 10, 5, { fir: '#a86c3c', birch: '#f4f0ec', palm: '#b88448', floss: '#ffb0d8', stump: '#a86c3c', log: '#c88c50', drift: '#f4ecd8', stone: '#a8b0cc', ore: t.v ? '#d8e4f4' : '#f09848', bush: '#74cc68', fern: '#c8e8f4', urchin: '#a868d0', snowman: '#ffffff', fence: '#ff8090', press: '#f09848', fountain: '#a8b0cc' }[t.kind] ?? '#c88c50'));
    if (tree) R.bits.push(...this.puff(x, y - 40, 6, '#ffffff', 14));
    const strong = p.fx.power || p.fx.giant;
    if (strong) R.bits.push(...this.puff(x, y - 12, 8, '#ff9030', 16));
    if ((t.hp -= strong ? 2 : 1) > 0) { if (!this.told.has('keepon')) { this.told.add('keepon'); this.hint(p, this.how('keepon', p)); } return; }
    if (k.back) { // Nougat's work comes apart as neatly as it was put together
      R.drop(t); this.sound('crack'); delete this.trunks[t.kind === 'trunk' ? t.v : -1];
      for (const [what, n] of [...Object.entries(PLANS[t.kind].cost), ...(t.kind === 'press' ? contents(t) : [])]) this.drop(R, what, n, x, y);
      return;
    }
    let [what, a, b] = k.gives ?? [], n = what ? a + Math.floor(Math.random() * (b - a + 1)) : 0; if (t.kind === 'ore' && t.v) { what = 'silver'; n = 1; } if (t.kind === 'fir' && t.v === 5) n = 1;
    const half = id === 'saber' && n > 1 && ['wood', 'stone', 'copper'].includes(what);
    if (half) { n = Math.max(1, Math.floor(n / 2 + Math.random() * 0.99)); if (!this.told.has(`half${what}`)) { this.told.add(`half${what}`); this.hint(p, { wood: 'IT WORKS! BUT WITH THE AXE, YOU GET TWICE AS MUCH WOOD.', stone: 'IT WORKS! BUT WITH THE PICKAXE, YOU GET TWICE AS MANY STONES.', copper: 'IT WORKS! BUT WITH THE PICKAXE, YOU GET MORE COPPER.' }[what]); } }
    if (tree) { if (ripe(t)) this.drop(R, KINDS[t.kind].fruit[0], 1, x, y + 4, true); this.fell(R, t, p.x < x ? 1 : -1, n); return; }
    R.drop(t);
    if (what) this.drop(R, what, n, x, y);
    if (t.kind === 'stone' || t.kind === 'ore') this.sound('crack');
  }
  fell(R, t, side, wood = 0) { const [, a, b] = KINDS[t.kind].gives, pic = this.pic(t); R.cut(t); R.falls.push({ pic, x: (t.x + 0.5) * T, y: (t.y + 1) * T - 2, side, t: 0, wood: wood || a + Math.floor(Math.random() * (b - a + 1)) }); this.sound('creak'); }
  /** Whatever is ripe: a crop, or what a bush or a tree bears. */
  harvest(p, R, t) {
    const x = (t.x + 0.5) * T, y = (t.y + 0.7) * T, { fruit } = KINDS[t.kind], c = CROPS[t.v];
    this.sound('pop'); p.cheer = 0;
    if (fruit) { const [what, a, b] = fruit; t.stage = 0; t.shake = 12; this.drop(R, what, a + Math.floor(Math.random() * (b - a + 1)), x, y + 4, true); R.bits.push(...this.puff(x, y - (KINDS[t.kind].high ? 44 : 8), 9, what === 'floss' ? '#ffb0d8' : '#98a8f4', 20)); return; }
    if (c.again) t.stage = 4 - (3 / c.nights) * c.again; else { R.drop(t); R.set(t.x, t.y, SOIL); }
    this.drop(R, c.gives, c.gives === 'pumpkin' ? 1 : 1 + (Math.random() < 0.6 ? 1 : 0) + (Math.random() < 0.12 ? 1 : 0), x, y, true);
    if (!c.again && Math.random() < 0.16) this.drop(R, c.seed, 1, x, y, true);
    R.bits.push(...this.puff(x, y - 12, 8, c.puff)); this.told.add('harvested');
    if (!R.things.some((q) => q.kind === 'crop' && ripe(q))) this.ripe = false;
  }
  /** Something nobody here has ever held before: worth a word. */
  first(p, id) { if (this.found.has(id) || !FINDS[id]) return; this.found.add(id); this.hint(p, FINDS[id]); }
  drop(R, id, n, x, y) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; R.drops.push({ id, x, y, z: 8, vx: Math.cos(a) * 0.9, vy: Math.sin(a) * 0.5, vz: 2.2 + Math.random(), t: 0 }); } }
  bitsAt(R, x, y, n, c) { R.bits.push(...this.puff((x + 0.5) * T, (y + 0.7) * T, n, c)); }
  puff(x, y, n, c, wide = 7) { return Array.from({ length: n }, () => ({ x: x + (Math.random() - 0.5) * wide, y: y + (Math.random() - 0.5) * 4, z: 4 + Math.random() * 4, vx: (Math.random() - 0.5) * 1.8, vy: (Math.random() - 0.5) * 0.9, vz: 0.8 + Math.random() * 1.6, t: 0, life: 24 + Math.random() * 14, c, r: Math.random() < 0.4 ? 3 : 2 })); }
  got(p, id, n) { const q = p.got.find((o) => o.id === id); if (q) { q.n += n; q.t = Math.min(q.t, 14); } else { p.got.unshift({ id, n, t: 0 }); if (p.got.length > 4) p.got.pop(); } }

  /** Everything in a region that moves by itself. */
  live(R) {
    const here = this.team.filter((p) => p.place === R.name && !p.hidden && !p.going);
    explore(this, R, here);
    if (R.name === 'cave') { const by = tend(this, R); if (by && !this.told.has('violet') && !by.busy) by.script = marvel(this, by); }
    if (R.name === 'mine') shaft(this, R, here);
    drift(this, R);
    flutter(this, R);
    stroll(this, R);
    wither(R); for (const p of here) fizzle(this, R, p);
    for (const t of R.things) { if (t.shake > 0) t.shake--; if (t.hop > 0 && !--t.hop) { this.sound('stomp'); this.bitsAt(R, t.x, t.y, 7, '#e8dcc8'); } if (t.grow > 0) raise(this, R, t); else if (t.kind === 'press') watch(this, R, t); }
    for (const b of R.bits) { b.t++; b.x += b.vx; b.y += b.vy; b.z += b.vz; b.vz -= 0.14; if (b.z < 0) { b.z = 0; b.vz = 0; b.vx *= 0.7; b.vy *= 0.7; } }
    R.bits = R.bits.filter((b) => b.t < b.life);
    settle(R);
    for (const q of R.prints) q.t++;
    if (R.prints[0]?.t > 900) R.prints.shift();
    for (const f of R.falls) if (++f.t === 44) { this.sound('slam'); this.shake(3); const X = f.x + f.side * 30; for (let i = 0; i < 4; i++) R.bits.push(...this.puff(f.x + f.side * i * 16, f.y - 4, 5, '#ffffff', 14)); this.drop(R, 'wood', f.wood, X - f.side * 12, f.y); }
    R.falls = R.falls.filter((f) => f.t < 54);
    for (const d of R.drops) {
      d.t++;
      const p = d.t > 22 && here.filter((q) => room(q.bag, d.id) && !q.ui).map((q) => [Math.hypot(q.x - d.x, q.y - d.y), q]).sort((a, b) => a[0] - b[0])[0];
      if (p && p[0] < 44) { const [n, q] = p, k = Math.min(1, (3.4 + d.t * 0.02) / Math.max(1, n)); d.x += (q.x - d.x) * k; d.y += (q.y - d.y) * k; d.z += (12 - d.z) * 0.2; if (n < 9) { d.gone = true; stow(q.bag, d.id, 1); this.got(q, d.id, 1); this.first(q, d.id); this.sound('candy'); } continue; }
      d.z += d.vz; d.vz -= 0.2; if (d.z < 0) { d.z = 0; d.vz = d.vz < -1 ? -d.vz * 0.4 : 0; d.vx *= 0.5; d.vy *= 0.5; }
      if (!R.solid(Math.floor((d.x + d.vx) / T), Math.floor((d.y + d.vy) / T), true)) { d.x += d.vx; d.y += d.vy; }
    }
    if (R.drops.some((d) => d.gone)) R.drops = R.drops.filter((d) => !d.gone);
    for (const b of R.balls) {
      b.x += b.vx; b.y += b.vy; b.z += b.vz; b.vz -= 0.09;
      const t = R.thing(Math.floor(b.x / T), Math.floor(b.y / T)), p = here.find((q) => q !== b.by && Math.hypot(q.x - b.x, q.y - 6 - b.y) < 13);
      if (t?.kind === 'blaze') { hiss(this, R, b.by); b.gone = true; } else if (p) { p.shove = [b.vx * 0.9, b.vy * 0.9]; this.sound('stomp'); this.sound('squeak'); b.gone = true; } else if (t && KINDS[t.kind].solid) { b.gone = true; t.shake = 10; this.sound(['camper', 'nougat', 'guest', 'snowman', 'squirrel', 'guard', 'choir'].includes(t.kind) ? 'squeak' : 'stomp'); if (KINDS[t.kind].high) R.bits.push(...this.puff(b.x, b.y - 30, 12, '#ffffff', 26)); } else if (b.z < 0) b.gone = true;
      if (b.gone) R.bits.push(...this.puff(b.x, b.y - b.z, 9, '#ffffff'));
    }
    R.balls = R.balls.filter((b) => !b.gone);
  }
  // --- Time ------------------------------------------------------------------------------------------------------------
  pass() {
    if (shutIn(this) && this.team.some((p) => p.place === 'mine')) return; // the clock waits until the door is open
    if (this.team.every((p) => p.busy)) return; // nobody loses an evening to a conversation
    const was = this.time;
    this.time += PACE;
    const at = (m) => was < m && this.time >= m;
    if (at(480) || at(1080) || at(1260)) this.tune();
    if (Math.floor(was / 60) !== Math.floor(this.time / 60)) this.save();
    if (Math.floor(was / 30) !== Math.floor(this.time / 30)) for (const t of this.regions.farm?.things ?? []) if (t.kind === 'crop' && t.stage === 0 && Math.random() < 0.4) t.stage = 1;
    if (at(1080)) for (const p of this.team) this.hint(p, 'NIGHT IS FALLING...');
    if (at(1440)) for (const p of this.team) this.hint(p, 'IT IS LATE! GO TO BED BEFORE TWO!');
    if (this.time >= LATE) this.script = this.night(true);
  }
  /** Too many urchins: somebody kind carries you home. */
  faint(p) {
    if (p.ride) getOff(this, p, true); if (p.pillion) slideOff(this, p, undefined, true); p.tame = null; if (p.milk) standUp(p);
    p.air = false; p.z = 0; p.hearts = 3;
    const home = this.homes[p.own];
    if (home) p.travelTo(`home${p.own}`, 4.2 * T, 5.4 * T, 'd'); else p.travelTo('beach', (SPOT.tent[0] + 1.5) * T, (SPOT.tent[1] + 1.6) * T, 'd');
    this.sound('tumble'); this.hint(p, 'NOUGAT CARRIED YOU HOME. TAKE CARE!');
  }
  *night(tired) {
    if (tired) { for (const p of this.team) { if (p.ui) shut(this, p); p.act = p.script = p.box = p.plot = p.line = null; if (p.tame) { p.tame.d.mode = 'graze'; p.tame = null; } if (p.milk) standUp(p); p.going = null; p.fade = 0; p.look2 = null; } this.sound('tumble'); }
    const { sound } = this.game;
    for (let i = 0; i <= 50; i++) { this.dark = i / 50; if (i === 20) this.sting('lullaby'); yield; }
    // What was in the sack is worth its weight in coins
    const bills = this.sell(), sum = Math.max(...bills.map((b) => b.sum));
    if (bills.some((b) => b.sold.some((s) => s.id === 'cane'))) this.told.add('sold');
    this.card = { t: 0, day: this.day, bills };
    for (const name of ['farm', 'beach', ...['river', 'forest'].filter((k) => this.packs[k] || this.regions[k])]) { const R = this.regions[name] ?? this.build0(name); overnight(R); if (name === 'farm') this.ripe = R.things.some((t) => t.kind === 'crop' && ripe(t)); }
    if (this.regions.town) this.regions.town.regrow(0.3); else if (this.packs.town?.x) this.packs.town.x = this.packs.town.x.filter(() => Math.random() > 0.3); // the town has a gardener
    for (const p of this.team) p.purse = this.coins(p);
    this.day++; this.time = DAWN; this.fire = kindle();
    herdSleeps(this);
    for (const p of this.team) {
      const home = this.homes[p.own];
      Object.assign(p, { asleep: false, air: false, z: 0, hearts: tired ? 3 : 5, dir: 'd', cam: null, slip: [0, 0], inv: 0, rescue: null, fx: {} }, home ? { place: `home${p.own}`, x: 3.6 * T, y: 4.8 * T } : { place: 'beach', x: (SPOT.tent[0] + 1.5 + p.seat) * T, y: (SPOT.tent[1] + 1.6) * T });
    }
    this.visit();
    this.save();
    for (let i = 0; ; i++) {
      if (i > 18) { let more = false; for (const b of this.card.bills) { const was = b.shown; b.shown = Math.min(b.sum, was + Math.max(0.5, sum / 70)); more ||= b.shown > was; } if (more && i % 5 === 0) this.sound('coin'); }
      if (i > 40 && (this.c.ok || this.c.menu || this.game.input.pointer.tapped)) break;
      yield;
    }
    this.sound('confirm');
    this.card = null;
    this.sting('morning');
    this.tune();
    for (let i = 40; i >= 0; i--) { this.dark = i / 40; yield; }
    if (tired) for (const p of this.team) this.hint(p, 'THAT WAS A LATE NIGHT! GO TO BED EARLIER.');
    if (this.ripe && !this.told.has('harvested')) for (const p of this.team) this.hint(p, 'YOUR CANDY CANES ARE RIPE!');
    sound.duck?.(1, 0.1);
  }

  // --- Sound -------------------------------------------------------------------------------------------------------------
  sound(name) { this.game.sound.play(name); }
  sting(name) { this.game.sound.sting(name); }
  shake(n) { this.shakes = n * 2; this.game.shake(n); }
  tune() { const late = this.time > 1080, { place } = this.team[0], name = place === 'inn' ? 'inn' : place === 'castle' ? 'castle' : place === 'cave' || place === 'mine' ? 'cave' : place === 'town' && this.time < 1260 ? 'town' : place === 'stable' ? 'farm' : late ? 'sunset' : place === 'forest' ? 'forest' : place === 'river' || place === 'shop' ? 'river' : 'farm'; if (name !== this.tuned) { this.tuned = name; this.game.sound.playMusic(name); } }
  noises() {
    const { sound } = this.game, sea = this.cut ? 1 : Math.max(0, ...this.team.map((p) => (p.place === 'beach' ? clamp(1.1 - (p.x / T - 9) / 16, 0.12, 1) : 0)));
    sound.loop('surf', this.card ? 0 : sea * 0.6);
    sound.loop('brook', this.card ? 0 : Math.max(0, ...this.team.map((p) => { const R = this.regions[p.place]; return R?.mid ? clamp(1.25 - Math.abs(p.x / T - R.mid(p.y / T)) / 12, 0.1, 1) * clamp(1.5 - p.y / T / 46, 0.6, 1) : 0; })));
    if (!this.cut) sound.loop('burn', this.team.some((p) => p.burn > 1) ? 0.55 : Math.max(0, ...this.team.map((p) => (p.place === 'cave' ? clamp(1.2 - Math.hypot(p.x - FIRE.x, p.y - FIRE.y) / 260, 0.2, 1) * (0.1 + 0.3 * this.fire.flare) : 0))));
  }
  hint(p, str) { const s = tr(str); if (!str || p.hints.some((h) => h.text === s)) return; p.hints = [...p.hints.slice(-1), { text: s, t: 0, life: 80 + s.length * 3 }]; }
  /** Names of the buttons, for whatever this player is holding. */
  device(p) { const { input } = this.game; return this.team.length < 2 ? input.device : { GAMEPAD: 'pad', NUMPAD: 'numpad', KEYBOARD: 'keys', TOUCH: 'touch' }[input.label(p.seat)]; }
  how(what, p) {
    const d = this.device(p);
    return {
      walk: { keys: 'ARROWS: WALK - SPACE: TALK OR FLY', pad: 'STICK: WALK - GREEN BUTTON: TALK OR FLY', numpad: '8456: WALK - 0: TALK OR FLY', touch: 'LEFT THUMB: WALK - GREEN BUTTON: TALK OR FLY' }[d],
      tool: { keys: 'X: USE THE TOOL - 1 TO 0: CHOOSE ANOTHER ONE', pad: 'BLUE BUTTON: USE THE TOOL - TRIGGERS: CHOOSE ANOTHER ONE', numpad: 'ENTER: USE THE TOOL - 7 AND 9: CHOOSE ANOTHER ONE', touch: 'BLUE BUTTON: USE THE TOOL - TAP THE BAR TO CHOOSE' }[d],
      plot: { keys: 'ARROWS: CHOOSE - SPACE: BUILD HERE - ESC: LATER', pad: 'STICK: CHOOSE - GREEN: BUILD HERE - RED: LATER', numpad: '8456: CHOOSE - 0: BUILD HERE - DOT: LATER', touch: 'TAP A PLACE, THEN TAP IT AGAIN TO BUILD' }[d],
      cast: { keys: 'NEXT TO THE WATER, PRESS X. WHEN IT BITES, PRESS SPACE!', pad: 'NEXT TO THE WATER, PRESS THE BLUE BUTTON. WHEN IT BITES, PRESS THE GREEN ONE!', numpad: 'NEXT TO THE WATER, PRESS ENTER. WHEN IT BITES, PRESS 0!', touch: 'NEXT TO THE WATER, TOUCH THE BLUE BUTTON. WHEN IT BITES, TOUCH THE GREEN ONE!' }[d],
      far: { keys: 'HOLD X TO THROW FURTHER. THE BIG FISH ARE FAR OUT!', pad: 'HOLD THE BLUE BUTTON TO THROW FURTHER. THE BIG FISH ARE FAR OUT!', numpad: 'HOLD ENTER TO THROW FURTHER. THE BIG FISH ARE FAR OUT!', touch: 'HOLD THE BLUE BUTTON TO THROW FURTHER. THE BIG FISH ARE FAR OUT!' }[d],
      eat: { keys: 'X: EAT OR DRINK WHAT YOU HOLD', pad: 'BLUE BUTTON: EAT OR DRINK WHAT YOU HOLD', numpad: 'ENTER: EAT OR DRINK WHAT YOU HOLD', touch: 'BLUE BUTTON: EAT OR DRINK WHAT YOU HOLD' }[d],
      reel: { keys: 'HOLD SPACE: THE CANDY CANE GOES UP. KEEP THE FISH INSIDE!', pad: 'HOLD THE GREEN BUTTON: THE CANDY CANE GOES UP. KEEP THE FISH INSIDE!', numpad: 'HOLD 0: THE CANDY CANE GOES UP. KEEP THE FISH INSIDE!', touch: 'HOLD THE GREEN BUTTON: THE CANDY CANE GOES UP. KEEP THE FISH INSIDE!' }[d],
      tame: { keys: 'HOLD TIGHT! SPACE, X, C OR V: PRESS THE ONE YOU SEE.', numpad: 'HOLD TIGHT! 0, ENTER, DOT OR PLUS: PRESS THE ONE YOU SEE.', pad: 'HOLD TIGHT! GREEN, BLUE, RED OR YELLOW: PRESS THE ONE YOU SEE.', touch: 'HOLD TIGHT! GREEN, BLUE, RED OR YELLOW: TOUCH THE ONE YOU SEE.' }[d],
      milk: { keys: 'LEFT HAND, RIGHT HAND! SPACE AND X IN TURN, OR CLICK.', pad: 'LEFT HAND, RIGHT HAND! GREEN AND BLUE IN TURN.', numpad: 'LEFT HAND, RIGHT HAND! 0 AND ENTER IN TURN.', touch: 'LEFT HAND, RIGHT HAND! GREEN AND BLUE IN TURN.' }[d],
      press: { keys: 'GO TO THE MACHINE AND PRESS SPACE: IN GOES THE MILK!', pad: 'GO TO THE MACHINE AND PRESS THE GREEN BUTTON: IN GOES THE MILK!', numpad: 'GO TO THE MACHINE AND PRESS 0: IN GOES THE MILK!', touch: 'GO TO THE MACHINE AND TOUCH THE GREEN BUTTON: IN GOES THE MILK!' }[d],
      ride: { keys: 'SPACE: BIG LEAP - V: GET ON, GET OFF, OR WHISTLE', pad: 'GREEN: BIG LEAP - YELLOW: GET ON, GET OFF, OR WHISTLE', numpad: '0: BIG LEAP - PLUS: GET ON, GET OFF, OR WHISTLE', touch: 'GREEN: BIG LEAP - RED: GET ON, GET OFF, OR WHISTLE' }[d],
      plum: { keys: 'TAB: SOMEBODY ELSE\'S TURN. PLUM IS WAITING!', pad: 'THE SMALL BUTTON ON THE LEFT: SOMEBODY ELSE\'S TURN. PLUM IS WAITING!', numpad: 'MINUS: SOMEBODY ELSE\'S TURN. PLUM IS WAITING!', touch: 'PURPLE BUTTON: SOMEBODY ELSE\'S TURN. PLUM IS WAITING!' }[d],
      effect: { keys: 'ESC: THE MENU, WHERE YOU CAN REMOVE AN EFFECT', pad: 'START: THE MENU, WHERE YOU CAN REMOVE AN EFFECT', numpad: 'IN THE BAG, YOU CAN REMOVE AN EFFECT', touch: 'IN THE BAG, YOU CAN REMOVE AN EFFECT' }[d],
      hopon: { keys: 'V: HOP ON BEHIND', pad: 'YELLOW: HOP ON BEHIND', numpad: 'PLUS: HOP ON BEHIND', touch: 'RED: HOP ON BEHIND' }[d],
      saddle: { keys: 'NEW: V GETS YOU STRAIGHT ONTO YOUR REINDEER!', pad: 'NEW: THE YELLOW BUTTON GETS YOU STRAIGHT ONTO YOUR REINDEER!', numpad: 'NEW: PLUS GETS YOU STRAIGHT ONTO YOUR REINDEER!', touch: 'THE RED BUTTON GETS YOU STRAIGHT ONTO YOUR REINDEER!' }[d],
      keepon: { keys: 'NEW: HOLD X, AND YOU KEEP GOING UNTIL IT FALLS!', pad: 'NEW: HOLD THE BLUE BUTTON, AND YOU KEEP GOING UNTIL IT FALLS!', numpad: 'NEW: HOLD ENTER, AND YOU KEEP GOING UNTIL IT FALLS!', touch: 'NEW: HOLD THE BLUE BUTTON, AND YOU KEEP GOING UNTIL IT FALLS!' }[d],
      zoom: { keys: 'B: SEE MORE OF THE FARM, OR LESS', pad: 'RIGHT STICK, UP OR DOWN: SEE MORE OF THE FARM, OR LESS', numpad: 'SLASH: SEE MORE OF THE FARM, OR LESS', touch: 'IN THE BAG: ZOOM, TO SEE MORE OF THE FARM' }[d],
      throw: { keys: 'CHOOSE A PLANT, STAND BY THE FIRE, AND PRESS X', pad: 'CHOOSE A PLANT, STAND BY THE FIRE, AND PRESS THE BLUE BUTTON', numpad: 'CHOOSE A PLANT, STAND BY THE FIRE, AND PRESS ENTER', touch: 'CHOOSE A PLANT, STAND BY THE FIRE, AND TOUCH THE BLUE BUTTON' }[d],
      map: { keys: 'SPACE: TICK THE BOX - ESC: CLOSE', pad: 'GREEN: TICK THE BOX - RED: CLOSE', numpad: '0: TICK THE BOX - .: CLOSE', touch: 'TAP THE BOX TO TICK IT' }[d],
      look: { keys: 'ARROWS: CHOOSE - SPACE: READY', pad: 'STICK: CHOOSE - GREEN: READY', numpad: '8456: CHOOSE - 0: READY', touch: 'TAP WHAT YOU LIKE' }[d],
      split: { keys: 'LEFT, RIGHT: 1 - UP, DOWN: 10', pad: 'LEFT, RIGHT: 1 - UP, DOWN: 10', numpad: '4 AND 6: 1 - 8 AND 5: 10', touch: 'SLIDE, OR TAP + AND -' }[d],
      name: { keys: 'TYPE A NAME, OR CHOOSE LETTERS', pad: 'GREEN: CHOOSE - RED: ERASE', numpad: '0: CHOOSE - DOT: ERASE', touch: 'TAP THE LETTERS' }[d],
    }[what];
  }
  helps(p, ui) {
    const d = this.device(p), n = this.team.length > 1;
    if (ui.cur.zone === 'bin') return binHelp(ui, d);
    if (ui.cur.zone === 'fx') return [EFFECTS[felt(p)[ui.cur.i]]?.stuck ? null : { keys: 'SPACE: REMOVE THE EFFECT', pad: 'GREEN: REMOVE THE EFFECT', numpad: '0: REMOVE THE EFFECT', touch: 'TAP AN EFFECT TO REMOVE IT' }[d], ...(n || d === 'touch' ? [] : [{ keys: 'ESC: CLOSE', pad: 'RED: CLOSE', numpad: '.: CLOSE' }[d]])].filter(Boolean).map(tr).join(' - ');
    if (ui.hand?.from) return tr('NOW CHOOSE ANOTHER SQUARE'); // a part of something
    if (d === 'touch') return tr(ui.hand ? 'TAP A SQUARE, THEN ANOTHER ONE' : 'TAP: TAKE - HOLD: DIVIDE');
    const s = !ui.hand && ui.cur.zone !== 'foot' && ui.cur.zone !== 'fx' && (ui.cur.zone === 'box' ? ui.box : p.bag)[ui.cur.i], hold = s?.n > 1 && !ITEMS[s.id].tool && { keys: 'HOLD SPACE: DIVIDE', pad: 'HOLD GREEN: DIVIDE', numpad: 'HOLD 0: DIVIDE' }[d];
    const one = { keys: 'SPACE: TAKE OR PUT', pad: 'GREEN: TAKE OR PUT', numpad: '0: TAKE OR PUT' }[d], two = { keys: 'X: SEND OVER', pad: 'BLUE: SEND OVER', numpad: 'ENTER: SEND OVER' }[d], end = { keys: 'ESC: CLOSE', pad: 'RED: CLOSE', numpad: '.: CLOSE' }[d];
    return (n ? (hold ? [hold] : ui.box ? [two, end] : [one, end]) : hold ? [hold, ui.box ? two : one, end] : ui.box ? [one, two, end] : [one, end]).map(tr).join(' - ');
  }

  // --- The picture -----------------------------------------------------------------------------------------------------------
  draw(g) {
    if (!this.ready) { this.waiting(g); return; }
    const { t, wide, reins } = this, duo = this.team.length > 1 && !this.cut;
    if (!wide) { g.fillStyle = '#000000'; g.fillRect(0, 0, 640, 360); }
    if (this.dark < 1) {
      if (this.cut) this.world(g, { x: 0, y: 0, w: 640, h: 360 }, this.regions[this.cut.place], null, this.cut);
      else if (reins) this.world(wide?.[0].pen ?? g, { x: 0, y: 0, w: wide?.[0].w ?? 640, h: wide?.[0].h ?? 360 }, this.region(reins), reins);
      else for (const [i, p] of this.team.entries()) if (wide) this.world(wide[i].pen, { x: 0, y: 0, w: wide[i].w, h: wide[i].h }, this.region(p), p); else this.world(g, p.view, this.region(p), p);
      if (duo && !reins) for (let y = 0; y < 360; y++) { g.fillStyle = '#140c1e'; g.fillRect(318, y, 1, 1); g.fillRect(321, y, 1, 1); g.fillStyle = (y + 1) % 14 < 7 ? '#e03048' : '#fff8f0'; g.fillRect(319, y, 1, 1); g.fillStyle = y % 14 < 7 ? '#e03048' : '#fff8f0'; g.fillRect(320, y, 1, 1); }
      if (!this.cut) {
        if (reins) { const v = reins.view; reins.view = WHOLE; this.signs(g, reins); reins.view = v; }
        for (const p of this.team) this.inView(g, p.view, () => { if (!reins) this.signs(g, p); drawHud(g, this, p); if (p.zoomed) drawZoom(g, this, p); drawHint(g, this, p); drawReel(g, this, p); if (p.ui) drawPanel(g, this, p); if (p.box) drawBox(g, this, p.box, p.view.w); if (p.plot) plotSign(g, this, p); if (p.fade) { g.fillStyle = `rgba(4,2,16,${p.fade})`; g.fillRect(0, 0, p.view.w, 360); } if (p.asleep && !this.script) drawText(g, tr('WAITING FOR THE OTHER PLAYER...'), p.view.w / 2, 300, { style: 'white' }); });
        if (!this.team.some((p) => p.ui) || (duo && !this.team.every((p) => p.ui))) drawClock(g, this);
      }
    }
    if (this.dark > 0) { g.fillStyle = `rgba(4,2,16,${this.dark})`; g.fillRect(0, 0, 640, 360); }
    if (this.haze > 0) { const k = this.haze; g.fillStyle = css(mix(0xa050ff, 0x08031c, clamp(k * 1.6 - 0.6, 0, 1)), Math.min(1, k * 1.5)); g.fillRect(0, 0, 640, 360); } // eyelids
    if (this.glare > 0) { g.fillStyle = `rgba(236,244,255,${Math.min(1, this.glare)})`; g.fillRect(0, 0, 640, 360); }
    if (this.box) drawBox(g, this, this.box, 640);
    drawVote(g, this);
    drawShout(g, this);
    drawNight(g, this);
    if (t < 2) return;
  }
  waiting(g) { g.fillStyle = '#05030c'; g.fillRect(0, 0, 640, 360); drawText(g, tr('LOADING'), 320, 160, { style: 'steel' }); g.fillStyle = '#343c70'; g.fillRect(258, 178, 124, 8); g.fillStyle = '#e83038'; g.fillRect(260, 180, Math.round(120 * (this.game.levelArt.progress ?? 0)), 4); }
  /** Two on one reindeer need only one picture, a large one: whoever holds the reins, if there is somebody in the back. */
  get reins() { return (this.team ?? []).find((p) => p.pillion)?.pillion ?? null; }
  /** Whoever sees more of the world has it painted on a larger sheet of their own; what is drawn in draw() lies on top of it. See present() in main.js. */
  get wide() {
    const { reins } = this, all = reins ? [reins] : this.team; if (!this.ready || this.cut || !all.some((p) => this.scale(p) < 1)) return null;
    this.lenses ??= [];
    return all.map((p, i) => {
      const v = reins ? WHOLE : p.view, z = this.scale(p), w = Math.ceil(v.w / z - 0.001), h = Math.ceil(v.h / z - 0.001);
      let L = this.lenses[i];
      if (L?.w !== w || L.h !== h) { const img = Object.assign(document.createElement('canvas'), { width: w, height: h }), pen = img.getContext('2d', { alpha: false }); pen.imageSmoothingEnabled = false; L = this.lenses[i] = { img, pen, w, h }; }
      return Object.assign(L, { x: v.x, y: v.y, z });
    });
  }
  /** What is written over the world: always the same size, however far away the world is. */
  signs(g, p) {
    const R = this.region(p), z = this.scale(p), [cx, cy] = p.cam.map(Math.round), at = (x, y) => [Math.round((x - cx) * z), Math.round((y - cy) * z)];
    if (!R.inside || R.hall) this.mark(g, p, R, at);
    drawSigns(g, this, p, R, at);
    drawMilking(g, this, p, at);
  }
  inView(g, v, fn) { g.save(); g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip(); g.translate(v.x, v.y); fn(); g.restore(); }
  /** Where the picture of this player is centred. */
  camera(p, v, R) {
    const at = p.plot ? [(p.plot.x + p.plot.plan.w / 2) * T, (p.plot.y + p.plot.plan.d / 2) * T] : p.look2 ?? [p.x, p.y - 14 - p.z * 0.3], W = R.w * T, H = depth(p, R) * T, bar = R.inside ? 0 : 26 / (p.deep > 0 || !R.dell ? this.scale(p) : 1), lim = (c, size, all, more = 0) => (all <= size ? Math.round((all - size) / 2) : clamp(c - size / 2, 0, all + more - size));
    const x = lim(at[0], v.w, W), y = lim(at[1] + (R.dark && !p.look2 ? -66 : 10), v.h, H, bar) + (R.name === 'mine' ? 36 : 0), far = !p.cam || Math.hypot(p.cam[0] - x, p.cam[1] - y) > 900 || p.seen !== v.w; p.seen = v.w;
    p.cam = far ? [x, y] : [p.cam[0] + (x - p.cam[0]) * (p.look2 || p.plot ? 0.1 : 0.22), p.cam[1] + (y - p.cam[1]) * (p.look2 || p.plot ? 0.1 : 0.22)];
    return p.cam.map(Math.round);
  }
  pic(t) {
    const a = this.art.town, { kind: k } = t;
    if (k === 'house') return a.house[t.v]; if (k === 'stall') return a[`stall${t.v}`]; if (k === 'choir') return a.choir[t.solo > 0 ? Math.floor(this.t / 9) % 3 : Math.floor(this.t / 40) % 3]; if (k === 'chandelier') return a[`chandelier${Math.floor(this.t / 9) % 2}`];
    if (k === 'blaze') return a.blaze[this.fire.hue > 0.98 ? 1 : 0][frameOf(this)]; if (k === 'cot') return a.cots[t.v]; if (k === 'mine') return shutIn(this) ? a.mine : a.mineOpen;
    if (k === 'walrus' || k === 'cook' || k === 'guest' || k === 'squirrel' || k === 'guard') return PERSON;
    if (k === 'fir') return a[`fir${t.v}`]; if (k === 'stone') return a[`stone${t.v % 2}`]; if (k === 'crop') return a.crops[t.v][Math.floor(t.stage)]; if (k === 'birch' || k === 'ore') return a[`${k}${t.v}`]; if (KINDS[k].fruit) return a[`${k}${ripe(t) ? 1 : 0}`];
    if (k === 'press') return a.press[t.v % 10 ? Math.floor(this.t / 9) % 4 : 0]; if (k === 'fountain') return a.fountain[Math.floor(this.t / 8) % 3]; if (k === 'fence') return a.fence[t.x === undefined ? 0 : links(this.regions.farm, t)];
    if (k === 'trunk') return this.team.some((p) => p.ui && p.ui.box === this.trunks[t.v]) ? a.trunkOpen : a.trunk; if (k === 'fire') return a.fire[Math.floor(this.t / 7) % 3]; if (k === 'tree') return a.fir3;
    if (k === 'chest') return this.team.some((p) => p.ui && p.ui.box === this.chests[Number(p.place[4])] && p.ui.title === 'CHEST') ? a.chestOpen : a.chest;
    if (k === 'hitch') return this.hers(a.hitch, t.seat);
    return a[k];
  }
  /** Things that come in the colours of their owner. */
  hers(list, i) { return (list[i] ??= { ...list[0], img: dyed(list[0].img, i) }); }
  world(g, v, R, p, cut = null) {
    const [cx, cy] = cut ? [Math.round(clamp(cut.x - 320, 0, R.w * T - 640)), Math.round(clamp(cut.y - 180, 0, R.h * T - 360))] : this.camera(p, v, R), { t, art } = this, x0 = Math.floor(cx / T), y0 = Math.floor(cy / T), x1 = Math.ceil((cx + v.w) / T), y1 = Math.ceil((cy + v.h) / T);
    this.inView(g, v, () => {
      g.fillStyle = R.inside ? '#0c1030' : '#e8f0fc'; g.fillRect(0, 0, v.w, v.h);
      g.translate(-cx, -cy);
      for (const q of R.panes ?? []) { const [x, y, w, h] = q.length > 2 ? q : [q[0] - 11, q[1] - 11, 22, 22]; g.fillStyle = css(sky(this.time)); g.fillRect(x, y, w, h); g.fillStyle = '#ffffff'; for (let i = 0; i < (w * h) / 80; i++) g.fillRect(x + 2 + ((i * 7 + Math.floor(t / 9)) % (w - 4)), y + 2 + ((i * 5 + (i % 3) * 13 + Math.floor(t / 5)) % (h - 4)), 1, 1); }
      if (R.shore) this.sea(g, R, x0, y0, x1, y1);
      if (!R.inside) for (const [s, X] of [[-1, cx], [1, cx + v.w - R.w * T]]) if (X * s > 0) R.verge(g, s); // more to see than there is: woods on both sides
      if (R.mid) this.brook(g, cy, Math.min(cy + v.h, R.h * T));
      drawShoal(g, R);
      const sx = Math.max(0, cx), sy = Math.max(0, cy), sw = Math.min(R.picture.width, cx + v.w) - sx, sh = Math.min(R.picture.height, cy + v.h) - sy;
      g.drawImage(R.picture, sx, sy, sw, sh, sx, sy, sw, sh);
      if (R.name === 'shop') this.tank(g);
      if (R.mid) this.spray(g);
      for (const q of R.prints) { g.globalAlpha = 0.5 * Math.min(1, (900 - q.t) / 300); g.fillStyle = q.sand ? '#c8a468' : '#a8bce0'; g.fillRect(Math.round(q.x) - 1, Math.round(q.y) - 2, 3, 3); }
      g.globalAlpha = 1; drawTracks(g, R);
      drawPetals(g, R, (x, y, m) => x > cx - m && x < cx + v.w + m && y > cy - m && y < cy + v.h + m);
      const list = [], seen = (x, y, pad, tall = 90) => x > cx - pad && x < cx + v.w + pad && y > cy - 20 && y < cy + v.h + tall, here = this.team.filter((q) => q.place === R.name && !q.hidden);
      for (const q of R.things) { const x = (q.x + q.w / 2) * T, y = (q.y + q.d) * T - 2; if (seen(x, y, ...(REACH[q.kind] ?? [90]))) list.push([q.kind === 'shell' || (q.kind === 'crop' && !q.stage) ? y - 14 : q.kind === 'bed' ? y - 30 : q.kind === 'bridge' || q.kind === 'pier' ? q.y * T - 8 : y, () => this.thing(g, R, q, x, y, here)]); }
      if (R.big) drawTrain(g, this, R, list);
      for (const b of R.birds ?? []) if (seen(b.x, b.y, 20)) list.push([b.y + (b.z > 8 ? 60 : 0), () => drawBird(g, this, b)]);
      for (const q of here) { list.push([q.y + (q.air ? 6 : 0), () => q.draw(g, this)]); { const z = q.front; if (z !== null) list.push([z, () => q.drawFront(g, this)]); } if (q.milk) list.push([q.milk.d.y + 1, () => drawPail(g, this, q)]); if (q.line) list.push([q.line.fy, () => drawFloat(g, this, q)]); }
      for (const q of R.folk ?? []) if (!q.gone && seen(q.x, q.y, 20)) list.push([q.y, () => drawCitizen(g, this, q)]);
      for (const d of R.ducks ?? []) if (seen(d.x, d.y, 20)) list.push([d.y, () => drawDuck(g, this, R, d)]);
      for (const a of (cut && this.actors) || []) list.push([a.y, () => { spot(g, a.x, a.y - 1, a.z ? 13 : 18, 0.34); const s = a.dir === 'l' || a.dir === 'r' ? 's' : a.dir; sprite(g, art.walk[a.look][s][a.pose !== 'stand' ? a.pose : (t + a.x) % 170 < 7 ? 'blink' : (t + a.x * 3) % 500 < 340 ? 'smile' : 'stand'] ?? art.walk[a.look][s].stand, a.x, a.y - a.z, a.dir === 'l', WALKER.cx, WALKER.foot); }]);
      for (const f of R.falls) list.push([f.y, () => { const k = Math.min(1, f.t / 44), pic = f.pic; g.save(); g.globalAlpha = f.t > 44 ? (54 - f.t) / 10 : 1; g.translate(f.x, f.y); g.rotate(f.side * k * k * 1.5); g.drawImage(pic.img, -pic.x, -pic.y); g.restore(); }]);
      for (const d of R.drops) list.push([d.y, () => { spot(g, d.x, d.y, 9, 0.3); g.drawImage(art.icons[d.id], Math.round(d.x - 7), Math.round(d.y - 13 - d.z), 14, 14); }]);
      for (const q of R.rays) if (seen(q.x, q.y, 40)) list.push([q.y + (q.low ? -4 : 5), () => drawRay(g, q.x, q.y - q.z, q.a, q.len, ageOf(q))]);
      for (const q of R.sparks) if (seen(q.x, q.y, 40)) list.push([q.y + 5.5, () => drawSpark(g, q, q.x, q.y - q.z)]);
      for (const b of R.balls) list.push([b.y, () => { spot(g, b.x, b.y, 7, 0.3); g.fillStyle = '#9cb4dc'; g.fillRect(Math.round(b.x) - 3, Math.round(b.y - b.z) - 2, 6, 5); g.fillStyle = '#ffffff'; g.fillRect(Math.round(b.x) - 2, Math.round(b.y - b.z) - 3, 4, 5); }]);
      if (!cut && this.elder?.place === R.name && seen(this.elder.x, this.elder.y, 20)) list.push([this.elder.y + (this.elder.z ? 6 : 0), () => drawElder(g, this)]); if (R.cart) list.push([R.cart.y + 2, () => drawCart(g, this, R.cart)]);
      for (const d of cut ? [] : this.herd) if (d.place === R.name && d.mode !== 'ride' && seen(d.x, d.y, 40)) list.push([d.y + (d.z ? 6 : 0), () => drawDeer(g, this, d)]);
      if (p && !p.busy && !p.air && !p.ride && !p.pillion) this.aim(g, p, R);
      if (p && !p.busy && !p.air && !p.ride && !p.pillion) list.push([((p.act?.at ?? p.aimed(R))[1] + 1) * T - 1.8, () => this.aim(g, p, R, true)]); // on top of the tree, but not on top of whoever stands in front of it
      if (p?.plot) ghost(g, this, p);
      for (const [, fn] of list.sort((a, b) => a[0] - b[0])) fn();
      if (R.wires) drawWires(g, this, R, cx, cy, v); if (R.name === 'castle') drawHall(g, this, R, here); if (R.name === 'cave') drawCave(g, this);
      for (const b of R.bits) { g.globalAlpha = Math.min(1, (b.life - b.t) / 10); g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y - b.z), b.r, b.r); }
      g.globalAlpha = 1;
      drawHearts(g, R);
      if (p?.plot) ghost(g, this, p, true);
    });
    this.inView(g, v, () => {
      if (!R.inside && (this.day + 1) % 3) for (const f of this.flakes.slice(0, (this.day + 1) % 3)) for (let y = 0; y < v.h; y += 360) for (let x = 0; x < v.w; x += 640) { g.save(); g.translate(x, y); f.draw(g); g.restore(); }
      this.light(g, v, R, cx, cy);
    });
  }
  sea(g, R, x0, y0, x1, y1) {
    const { waves, foam } = this.art, img = waves[Math.floor(this.t / 22) % 4], f = Math.floor(this.t / 16);
    for (let y = y0 - (y0 & 1); y < y1; y += 2) for (let x = x0 - (x0 & 1); x < Math.min(x1, 16); x += 2) g.drawImage(img, x * T, y * T);
    for (let y = y0; y < y1; y++) for (let x = Math.max(0, x0); x < Math.min(x1, 16); x++) if (R.at(x, y) === SEA) [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([i, j], s) => { const o = R.at(x + i, y + j); if (o !== SEA && o < 9) g.drawImage(foam[s][(f + y) % 4], x * T, y * T); });
  }
  /** The river: one long picture of running water sliding under the ground, and a second one for the fall. */
  brook(g, cy, end) {
    const { t, art } = this, W = 400, H = 440, X = 18 * T, make2 = (img) => { const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), q = c.getContext('2d'); for (let y = 0; y < H; y += 40) for (let x = 0; x < W; x += 40) q.drawImage(img, x, y); return c; };
    this.flow ??= [make2(art.stream), make2(art.fall)];
    const o = 40 - (Math.floor(t * 0.45) % 40);
    for (let y = Math.max(0, Math.floor(cy / 40) * 40); y < end; y += H - 40) { const h = Math.min(H - 40, end - y); g.drawImage(this.flow[0], 0, o, W, h, X, y, W, h); }
    if (cy < 5 * T) { const f = 40 - (Math.floor(t * 2.1) % 40); g.drawImage(this.flow[1], 0, f, W, 2 * T, X, 3 * T, W, 2 * T); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(X, 3 * T - 1, W, 2); g.fillStyle = 'rgba(16,36,92,0.25)'; g.fillRect(X, 5 * T, W, 5); }
  }
  /** Foam and mist where the water lands. */
  spray(g) { const { t } = this; for (let i = 0; i < 22; i++) { const a = (t * 0.9 + i * 29) % 46, x = 24.4 * T + ((i * 47) % 98) + Math.sin(i * 9 + t * 0.03) * 3, r = 3 + a * 0.1; g.fillStyle = `rgba(255,255,255,${0.62 * (1 - a / 46)})`; g.beginPath(); g.ellipse(x, 5 * T + 3 - a * 0.22 + (i % 3) * 3, r, r * 0.66, 0, 0, 7); g.fill(); } }
  /** Moustache's tank: whoever has been caught gets a room in it. */
  tank(g) {
    const { t, art } = this, { x, y, w, h } = TANK;
    g.save(); g.beginPath(); g.rect(x, y, w, h - 5); g.clip();
    Object.keys(FISH).filter((id) => this.fish[id]).forEach((id, i) => {
      const low = id === 'nut' || id === 'flake', v = 0.12 + (i % 4) * 0.05, L = w - 22, q = (t * v + i * 47) % (L * 2), left = q > L, X = x + 1 + (left ? L * 2 - q : q), Y = low ? y + h - 24 : y + 1 + ((i * 11) % (h - 32)) + Math.sin(t * 0.04 + i * 2) * 2;
      g.save(); g.translate(Math.round(X + 10), Math.round(Y)); if (!left) g.scale(-1, 1); g.drawImage(art.icons[id], -10, 0); g.restore();
    });
    g.fillStyle = 'rgba(230,250,255,0.75)'; for (let i = 0; i < 7; i++) { const k = (t * 0.35 + i * 23) % h; g.fillRect(Math.round(x + 44 + (i % 3) * 3 + Math.sin(k * 0.2 + i) * 2), Math.round(y + h - 18 - k), i % 2 ? 2 : 1, i % 2 ? 2 : 1); }
    g.fillStyle = 'rgba(255,255,255,0.14)'; for (let i = 0; i < h; i++) g.fillRect(x + 66 - Math.floor(i * 0.5), y + i, 9, 1);
    g.restore();
  }
  /** Moustache, Cinnamon and their guests. */
  person(g, q, x, y) {
    const { t, art } = this, who = q.who ?? q.kind, set = art.keeper[who], face = who === 'elder' ? 'elf' : who, talk = [this, ...this.team].find((p) => p.box?.who === face && p.box.n < p.box.str.length) && t % 14 < 7, big = !q.who, hop = q.shake ? Math.round(Math.abs(Math.sin(q.shake * 0.8)) * 4) : 0;
    if (set.joy) { drawElf(g, this, q, x, y, set, talk); return; }
    if (set.foot) { // from the castle: each of them has a size, and habits, of their own
      if (q.spin > 0) q.spin--; const dance = who === 'praline', whirl = dance && (q.spin > 0 || t % 420 < 130), up = who === 'pierrot' ? 13 : 0, high = whirl ? Math.abs(Math.sin(t * 0.16)) * 6 : 0; if (up) sprite(g, art.town.stool.img, x, y, false, art.town.stool.x, art.town.stool.y); else if (who !== 'fox') spot(g, x, y - 1, who === 'rose' || who === 'guard' ? 30 : 22, 0.3);
      const sway = who === 'rose' ? Math.sin(t * 0.045) * 1.4 : 0, img = talk || (who === 'amelie' && q.solo > 0 && t % 60 < 30) ? set.talk : (t + q.x * 37) % 190 < 7 || (who === 'amelie' && t % 500 < 90) ? set.blink : set.stand; g.save(); g.translate(Math.round(x), Math.round(y - up - hop - high)); if (whirl) g.scale(Math.cos(t * 0.13) > 0 ? 1 : -1, 1); if (sway) g.rotate(sway * 0.02); sprite(g, img, 0, whirl || dance ? 0 : (t + q.x * 20) % 80 < 40 ? 0 : 1, false, set.cx, set.foot); g.restore(); if (q.solo > 0) q.solo--; return;
    }
    if (!big || who === 'squirrel') spot(g, x, y - 1, big ? 26 : 16, 0.36);
    sprite(g, talk ? set.talk : (t + q.x * 37) % 190 < 7 ? set.blink : set.stand, x, y - hop + ((t + q.x * 20) % 80 < 40 ? 0 : 1), false, big ? BIG.cx : WALKER.cx, big ? BIG.foot : WALKER.foot);
  }
  thing(g, R, q, x, y, here) {
    const { t, art } = this, k = KINDS[q.kind], bx = q.shake ? Math.round(Math.sin(q.shake * 1.7) * q.shake * 0.22) : 0;
    if (q.hop > 0) { const [a, b, c] = hopping(q); x += a; y += b - c; }
    if (q.kind === 'nougat') { this.nougat(g, R, q, x, y); return; }
    if (q.kind === 'camper') { spot(g, x, y - 1, 18, 0.38); const s = art.walk[q.who].d; sprite(g, (t + q.x * 50) % 170 < 7 ? s.blink : (t + q.x * 90) % 700 > 640 ? s.cheer : (t + q.x * 90) % 700 > 260 ? s.smile : s.stand, x + bx, y, false, WALKER.cx, WALKER.foot); return; }
    if (q.kind === 'tank') return;
    if (q.kind === 'mural' || q.kind === 'spring' || q.kind === 'rift') { DRESS[q.kind](g, this, q, x, y, R); return; } // painted on the wall, and cut into the floor
    const pic = this.pic(q);
    if (pic === PERSON) { this.person(g, q, x, y); return; }
    if (q.kind === 'boat' && this.boatAt) { x += this.boatAt[0]; y += this.boatAt[1]; if (this.boatAt[0] < -60) { g.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 12; i++) g.fillRect(Math.round(x - 60 - i * 9), Math.round(y - 2 + Math.sin(i + t * 0.3) * 3), 7, 2); } glow(g, x - 84, y - 26, 26, 0xff9040, 0.8 * clamp(-this.boatAt[0] / 100, 0, 1)); }
    if (k.door > 2 || Array.isArray(k.door) || q.kind === 'house') { g.fillStyle = 'rgba(40,52,104,0.32)'; g.beginPath(); g.ellipse(x, y, pic.img.width * 0.46, 7, 0, 0, 7); g.fill(); } else if (k.solid && !R.inside && q.kind !== 'boat') spot(g, x, y - 1, { fir: 34, palm: 24, igloo: 74, igloo2: 124, bench: 38, snowman: 28, table: 34, tent: 56, lamp: 14, sign: 16, fire: 26, hitch: 18, birch: 22, floss: 26, fence: 12, birdhouse: 14, planter: 40, press: 48, fountain: 50, stump: 26, berries: 28, ore: 28, oak: 120, mine: 90, gaslamp: 16, hedge: 44, basin: 108, bigtree: 96, stall: 84, swan: 46, icestar: 38, choir: 80 }[q.kind] ?? 24, 0.3);
    if (q.grow > 0) { // the walls rise course by course
      const h = Math.round(pic.img.height * (1 - q.grow / q.total)); if (h > 0) g.drawImage(pic.img, 0, pic.img.height - h, pic.img.width, h, Math.round(x - pic.x), Math.round(y - pic.y + pic.img.height - h), pic.img.width, h);
      const n = art.nougat, side = Math.floor(q.grow / 90) % 2 ? 1 : -1; sprite(g, q.grow % 26 < 13 ? n.ham0 : n.ham1, x + side * (q.w * 10 + 22), y + 4, side > 0, BIG.cx, BIG.foot); return;
    }
    // Whoever walks behind something tall stays in sight
    const hides = k.high && here.some((p) => p.y < y - 3 && p.y > y - pic.y + 14 && Math.abs(p.x - x) < pic.img.width * 0.42);
    q.see = near(q.see ?? 1, hides ? 0.45 : 1, 0.08);
    g.globalAlpha = this.team.some((p) => p.plot?.old === q) ? 0.35 : q.see; // about to be somewhere else
    if (q.kind === 'crop' && ripe(q)) { const s = Math.round(Math.sin(t * 0.06 + q.x) * 1.2); g.drawImage(pic.img, 0, 0, pic.img.width, 18, Math.round(x - pic.x + s), Math.round(y - pic.y), pic.img.width, 18); g.drawImage(pic.img, 0, 18, pic.img.width, pic.img.height - 18, Math.round(x - pic.x), Math.round(y - pic.y + 18), pic.img.width, pic.img.height - 18); if ((t + q.x * 31) % 80 < 10) { g.fillStyle = '#ffffff'; const a = Math.round(x - 8 + ((q.x * 7 + q.y * 5) % 14)), b = Math.round(y - 26); g.fillRect(a - 2, b, 5, 1); g.fillRect(a, b - 2, 1, 5); } } else sprite(g, pic.img, x + bx, y, !!q.flip, pic.x, pic.y);
    if (q.kind === 'press') drawReady(g, this, q, x, y);
    if (isHome(q)) { const f = this.hers(art.town.flag, q.seat); sprite(g, f.img, x + 1, y - (q.kind === 'igloo' ? 57 : 87) + (t % 60 < 30 ? 0 : 1), false, f.x, f.y); }
    if ((q.kind === 'shop' || q.kind === 'inn' || q.kind === 'igloo2' || (q.kind === 'house' && HOUSES[q.v].smoke)) && q.see > 0.9) { const [a, b] = { shop: [50, 134], inn: [62, 160], igloo2: [42, 77] }[q.kind] ?? HOUSES[q.v].smoke; for (let i = 0; i < 5; i++) { const k = ((t * 0.35 + i * 22) % 110) / 110; g.fillStyle = `rgba(236,240,252,${0.5 * (1 - k)})`; g.beginPath(); g.arc(x + a + Math.sin(k * 5 + i) * 4 + k * 14, y - b - k * 44, 3 + k * 7, 0, 7); g.fill(); } }
    if (DRESS[q.kind]) DRESS[q.kind](g, this, q, x, y, R);
    if (q.kind === 'oven' || q.kind === 'hearth') { const f = art.town.fire[Math.floor(t / 7) % 3]; g.save(); g.beginPath(); g.rect(x - 15, y - 26, 30, 24); g.clip(); sprite(g, f.img, x, y - 2, false, f.x, f.y); g.restore(); }
    g.globalAlpha = 1;
    if (q.kind === 'bed') { const s = this.team.find((p) => p.asleep && p.place === R.name), z = art.town.quilt; if (s) { g.drawImage(art.walk[s.look].d.blink ?? art.walk[s.look].d.stand, 0, 0, WALKER.w, 30, Math.round(x - 18), Math.round(y - 50), WALKER.w, 30); if (t % 80 < 60) drawText(g, 'Z', x + 12 + (t % 80) * 0.1, y - 48 - (t % 80) * 0.3, { style: 'white' }); } sprite(g, z.img, x, y, false, z.x, z.y); }
    if (q.kind === 'tent' && this.team.some((p) => p.asleep && p.place === R.name)) drawText(g, 'Z Z', x + 8, y - 50 - (t % 60) * 0.2, { style: 'white' });
  }
  nougat(g, R, q, x, y) {
    if (R.things.some((o) => o.grow > 0)) return;
    const { t, art: { nougat: n } } = this, talk = this.team.find((p) => p.box?.who === 'nougat'), wave = this.team.some((p) => p.quest === 0 && p.place === 'farm' && Math.hypot(p.x - x, p.y - y) < 230) && !talk;
    spot(g, x, y - 1, 30, 0.38);
    sprite(g, talk && talk.box.n < talk.box.str.length && t % 14 < 7 ? n.talk : wave ? (t % 24 < 12 ? n.wave0 : n.wave1) : t % 190 < 7 ? n.blink : n.stand, x + (q.shake ? Math.sin(q.shake) * 2 : 0), y, false, BIG.cx, BIG.foot);
  }
  /** The square a tool would touch. */
  aim(g, p, R, top = false) {
    const q = p.held, id = q?.id;
    if (!q || (!ITEMS[id].tool && cropOf(id) < 0) || id === 'pail' || isRod(id) || p.busy || p.line) return;
    let [x, y] = p.act?.at ?? p.aimed(R), hit = works(id, R.thing(x, y));
    if (R.inside && !hit) return;
    if (cropOf(id) >= 0) { const ok = (a, b) => R.at(a, b) === SOIL && !R.thing(a, b); if (!ok(x, y)) { const [a, b] = p.tile(); if (ok(a, b)) { x = a; y = b; } } hit = ok(x, y); } else if (!hit && !R.thing(x, y)) { if (id === 'saber' || R.solid(x, y, true)) return; hit = digs(id, R.at(x, y), R.name === 'farm'); }
    if (top && !hit) return;
    const X = x * T, Y = y * T, k = p.act ? 1 : 0.5 + 0.5 * Math.sin(this.t * 0.12), o = top ? 0 : 1;
    if (!top && hit) { g.fillStyle = `rgba(255,216,88,${0.2 + 0.14 * k})`; g.fillRect(X + 1, Y + 1, T - 2, T - 2); }
    const corner = (c, e, n) => { g.fillStyle = c; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const a = X + (i ? T - 1 : 0), b = Y + (j ? T - 1 : 0); g.fillRect(i ? a - n + 1 - e : a - e, b - e, n + e * 2, 1 + e * 2); g.fillRect(a - e, j ? b - n + 1 - e : b - e, 1 + e * 2, n + e * 2); } };
    if (!hit) { corner('rgba(255,255,255,0.6)', 0, 4); return; }
    if (top) g.globalAlpha = R.thing(x, y) ? 0.75 : 0; corner('rgba(70,40,20,0.7)', 1, 5); corner(k > 0.5 ? '#ffffff' : '#ffd048', 0, 5); g.globalAlpha = 1;
  }
  /** A little arrow over whatever the green button would use, and marks over people with news. at: from a place in the region to this view. */
  mark(g, p, R, at) {
    const bob = Math.round(Math.sin(this.t * 0.12) * 2), over = (x, y, up = 0) => { const [X, Y] = at(x, y); return [X, Y - up + bob]; };
    if (R.name === 'farm') { const [a, b] = SPOT.nougat; if (!this.team.some((q) => q.box) && !p.script && (p.quest === 0 || p.quest === 2 || (p.quest === 1 && count(p.bag, 'snow') >= 20))) bang(g, ...over((a + 0.5) * T, (b + 1) * T - 47)); }
    if (R.folk) drawHellos(g, R, at);
    const news = this.news(p, R);
    if (news && !this.team.some((q) => q.box)) bang(g, ...over((news.x + news.w / 2) * T, (news.y + 1) * T - 51));
    if (!p.busy) for (const t of R.things) if (isHome(t) && !t.grow && Math.abs(p.x - (t.x + t.w / 2) * T) < 46 && p.y > (t.y + t.d - 1) * T && p.y < (t.y + t.d) * T + 46) { // whose home is this?
      const s = tr(folkName(t.seat)), W = s.length * 8 + 12, [x, y] = at((t.x + t.w / 2) * T, (t.y + t.d) * T - (t.kind === 'igloo' ? 82 : 112)); g.fillStyle = COLOUR[t.seat]; g.fillRect(x - W / 2, y - 1, W, 1); g.fillRect(x - W / 2, y - 16, W, 1); g.fillStyle = 'rgba(8,4,26,0.66)'; g.fillRect(x - W / 2, y - 15, W, 14); drawText(g, s, x, y - 12, { style: t.seat === p.own ? 'gold' : 'white' });
    }
    if (p.busy || p.line || p.tame || p.milk) return;
    // Reindeer first: the button itself over a wild one, an arrow over a friend
    const w = roomFor(this, p) && wildNear(this, p), arrow = (x, y) => { for (const [o, c] of [[1, '#140c1e'], [0, '#58e060']]) { g.fillStyle = c; for (let i = -o; i < 6 + o; i++) g.fillRect(x - 5 - o + Math.max(0, i), y + i, 11 + o * 2 - Math.max(0, i) * 2, 1); } };
    if (w) { button(g, this, p, 'green', ...over(w.x, w.y - 52, 26), this.t % 30 < 10); return; }
    if (p.air) return;
    if (!this.script && !p.script && calls(this, p, R)) { const [x, y] = over(FIRE.x, FIRE.y - 112); button(g, this, p, 'green', x, y, this.t % 30 < 10); drawText(g, tr('INTO THE DREAM!'), x, y - 30, { style: 'gold' }); return; }
    const t = this.usable(p, R), d = !t && friendNear(this, p);
    if (d) { arrow(...over(d.x, d.y - 74, 22)); return; } const e = !t && beside(this, p); if (e && !e.moving) { arrow(...over(e.x, e.y - 46, 14)); return; }
    if (!t || (news && (t === news || t.kind === 'desk' || t.kind === 'counter' || t.kind === 'bar'))) return;
    const high = t.kind === 'press' && t.stage ? 88 : t.kind === 'oak' || t.kind === 'house' ? 74 : t.kind === 'bigtree' ? 60 : t.kind === 'throne' || t.kind === 'fireplace' ? 98 : t.kind === 'nougat' ? 42 : t.kind === 'guard' ? 68 : t.who && this.art.keeper[t.who]?.foot ? (this.art.keeper[t.who].tall ?? this.art.keeper[t.who].foot - 4) + (t.high ? 13 : 0) : this.pic(t)?.y;
    arrow(...over((t.x + t.w / 2) * T, high === undefined ? (t.y - 1) * T : (t.y + t.d) * T - high, 8));
  }
  /** Who has something to say to this player? */
  news(p, R) {
    if (R.name === 'shop' && !p.bag.some((s) => s && isRod(s.id))) return R.things.find((t) => t.kind === 'walrus');
    if (R.name === 'inn' && (!this.told.has('cook') || (dish(this).left > 0 && count(p.bag, dish(this).id) > 0))) return R.things.find((t) => t.kind === 'cook');
    if (R.name === 'castle' && !this.told.has('fox')) return R.things.find((t) => t.who === 'fox');
    if (R.name === 'town' && this.gifts[p.own] !== this.day) return R.things.find((t) => t.kind === 'bigtree');
    if (R.name === 'forest' && (!this.told.has('pistachio') || (!this.told.has('cheesegift') && (count(p.bag, 'cheese') || count(p.bag, 'brie'))))) return R.things.find((t) => t.kind === 'squirrel');
    return null;
  }
  /** Evening colours, and every lamp a hole in the dark. */
  light(g, v, R, cx, cy) {
    let c = daylight(this.time);
    const k = R.dark ? 1 : dark(this.time);
    if (R.dark) c = R.name === 'mine' ? MURK : gloom(this); else if (R.inside) c = mix(mix(c, 0xffe8c8, 0.62), DAYLIGHT, 0.25);
    if (c === DAYLIGHT) return;
    const L = (this.lamp ??= Object.assign(document.createElement('canvas'), { width: 320, height: 180 })), w = v.w / 2, h = v.h / 2;
    if (L.width < w || L.height < h) { L.width = Math.max(L.width, Math.ceil(w)); L.height = Math.max(L.height, Math.ceil(h)); }
    const q = L.getContext('2d'), on = (x, y, r, col, a) => { const X = (x - cx) / 2, Y = (y - cy) / 2; if (X > -r && X < w + r && Y > -r && Y < h + r) glow(q, X, Y, r, col, a); };
    q.fillStyle = css(c); q.fillRect(0, 0, L.width, L.height);
    if (k > 0) {
      const f = 0.9 + 0.1 * Math.sin(this.t * 0.31) * Math.sin(this.t * 0.17);
      for (const t of R.things) {
        const x = (t.x + t.w / 2) * T, y = (t.y + t.d) * T;
        if (CITYLIGHT[t.kind]) CITYLIGHT[t.kind](on, k, f, x, y, t, this); else if (t.kind === 'lamp') { on(x + 13, y - 18, 48, 0xffb060, k * 0.75); on(x + 13, y - 24, 14, 0xffe8b0, k * 0.7); } else if (t.kind === 'fire') { on(x, y - 8, 64, 0xff9848, k * f); on(x, y - 10, 24, 0xffe0a0, k * f); } else if (t.kind === 'igloo' && !t.grow) { on(x, y - 6, 34, 0xffa050, k * 0.75); on(x, y - 30, 40, 0x80c0ff, k * 0.3); } else if (t.kind === 'igloo2' && !t.grow) { on(x, y - 8, 46, 0xffa050, k * 0.85); for (const e of [-44, 44]) on(x + e, y - 20, 28, 0xffc870, k * 0.8); on(x, y - 56, 44, 0xffc0b0, k * 0.4); } else if (t.kind === 'hearth') on(x, y - 14, 80, 0xffa050, k * f); else if (t.kind === 'station') on(x, y - 14, 26, 0xffd890, k * 0.7); else if (t.kind === 'fir' && t.v === 3) on(x, y - 30, 34, 0xffb0a0, k * 0.8); else if (t.kind === 'boat') on(x + 60, y - 54, 30, 0xffc070, k); else if (t.kind === 'stove') { on(x, y - 8, 60, 0xffa050, k * f * 0.8); } else if (t.kind === 'sack') on(x, y - 16, 24, 0xffd080, k * 0.6); else if (t.kind === 'shop') { on(x - 40, y - 26, 34, 0xffc060, k); on(x + 40, y - 26, 34, 0xffc060, k); on(x, y - 8, 42, 0xffb060, k * 0.8); on(x, y - 70, 40, 0xc0d0ff, k * 0.35); } else if (t.kind === 'inn') { for (const d of [-57, 57]) on(x + d, y - 30, 50, 0xffc060, k); on(x, y - 14, 52, 0xffb060, k * 0.9); on(x, y - 118, 54, 0xffd890, k * 0.7); } else if (t.kind === 'bridge') { for (const d of [-70, -24, 24, 70]) on(x + d, y - 66, 26, 0xffc890, k * 0.7); } else if (t.kind === 'railing') { for (const d of [-70, -24, 24, 70]) on(x + d, y - 8, 26, 0xffc890, k * 0.7); } else if (t.kind === 'stable' && !t.grow) { on(x, y - 20, 50, 0xffb060, k); for (const e of [-41, 41]) on(x + e, y - 30, 34, 0xffc870, k); } else if (t.kind === 'hitch') on(x, y - 24, 24, 0xffb0a0, k * 0.5); else if (t.kind === 'oven') on(x, y - 14, 74, 0xffa050, k * f); else if (t.kind === 'table') on(x, y - 26, 30, 0xffd080, k * 0.8 * f); else if (t.kind === 'tank') on(x - 4, y - 30, 70, 0x90d8ff, k * 0.8); else if (t.kind === 'crop' && ripe(t)) on(x, y - 14, 12, [0xff90b0, 0x90ffd0, 0xff9090, 0xffb060][t.v], k * 0.6); else if (t.kind === 'moon') { on(x, y - 10, 44, 0x60a8ff, k * 0.8); on(x, y - 10, 18, 0xc0f0ff, k * 0.7); } else if (t.kind === 'oak') { on(x - 22, y - 58, 30, 0xffc860, k); on(x + 19, y - 66, 32, 0xffc860, k); on(x, y - 14, 40, 0xffb060, k * 0.8); on(x, y - 130, 84, 0xffd8a0, k * 0.55); } else if (t.kind === 'mine') { for (const e of [-34, 34]) on(x + e, y - 34, 34, 0xffb860, k); } else if (t.kind === 'floss' && ripe(t)) on(x, y - 46, 28, 0xffa0d0, k * 0.5); else if (t.kind === 'ore') on(x, y - 12, 14, t.v ? 0xc0d8ff : 0xffa860, k * 0.5); else if (t.kind === 'squirrel') on(x, y - 24, 30, 0xffd890, k * 0.7); else if (t.kind === 'fountain' && !t.grow) { on(x, y - 44, 40, 0xffe080, k * 0.9); on(x, y - 14, 34, 0x80c8ff, k * 0.6); } else if (t.kind === 'press' && t.v % 10) on(x - 10, y - 20, 28, 0xffa050, k * 0.8 * f);
      }
      if (R.wires) for (const [a, b, n] of R.wires) for (let i = 1; i < 4; i++) on((a + (n * i) / 4) * T, b * T - 40, 26, [0xffb0a0, 0xffe0a0, 0xa0d0ff][i - 1], k * 0.55);
      if (R.rink) on(R.rink.x * T, R.rink.y * T, 150, 0x90b8ff, k * 0.4);
      if (R.name === 'mine') dayIn(on, this, R, daylight(this.time)); if (this.elder?.place === R.name) on(this.elder.x, this.elder.y - 14, 34, 0x90d8e8, k * 0.55);
      if (R.name === 'castle') { on(14 * T, 180, 190, 0xffd890, k * 0.8); on(23 * T, 70, 90, 0xffb878, k * 0.8); }
      for (const d of this.herd) if (d.place === R.name) { const c = beam(this, d), y = d.y - (this.team.find((p) => p.ride === d || p.tame?.d === d)?.z ?? d.z ?? 0); if (c) on(d.x + (d.dir === 'l' ? -27 : d.dir === 'r' ? 27 : 0), y - 32, 46, c, k * 0.85); else on(d.x, y - 16, 26, 0xb0a8c0, k * 0.4); } // noses are lamps, except black ones
      for (const [i, q] of R.rays.entries()) if (i % 4 === 0) on(q.x, q.y - q.z, 26, shineOf(q), k * 0.7 * (1 - ageOf(q)));
      for (const q of R.sparks) on(q.x, q.y - q.z, 13, shineOf(q), k * 0.7 * (1 - q.t / q.life));
      if (R.name === 'stable') for (let i = 0; i < 4; i++) on(50 + i * 67, 60, 74, 0xffb868, k * 0.6);
      if (R.name === 'farm') on((SPOT.nougat[0] + 0.5) * T, SPOT.nougat[1] * T, 30, 0xffd890, k * 0.7);
      for (const p of this.team) if (p.place === R.name && !p.hidden) { if (shines(p)) { const f = 0.94 + 0.06 * Math.sin(this.t * 0.07); on(p.x, p.y - 14 - p.z, 96, 0xffc070, k * 0.62 * f); on(p.x, p.y - 14 - p.z, 44, 0xffd890, k * 0.28 * f); } else on(p.x, p.y - 12 - p.z, 34, 0xc8b8a0, k * 0.55); if (p.burn > 1) on(p.x, p.y - p.z, 30, 0xff9040, k); if (p.act?.id === 'saber' || p.lit > 0.3) on(p.x + FACE[p.dir][0] * 14, p.y - 12 + FACE[p.dir][1] * 12, 26, tint(bladeOf(p.look, p.seat), this.t), k); }
    }
    if (k > 0) for (const p of this.team) if (p.place === R.name && p.fx.stars && !p.hidden) { on(p.x, p.y - 14 - p.z, 96, 0xffe8a0, k * 0.75); on(p.x, p.y - 14 - p.z, 40, 0xffffff, k * 0.35); }
    g.save(); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(L, 0, 0, Math.ceil(w), Math.ceil(h), 0, 0, Math.ceil(w) * 2, Math.ceil(h) * 2); g.restore();
    g.imageSmoothingEnabled = false; if (R.name === 'cave') shine(g, this, cx, cy);
    if (k > 0.2) for (const t of R.things) if (t.kind === 'lamp' || t.kind === 'fire' || t.kind === 'gaslamp') { const x = (t.x + 0.5) * T - cx + (t.kind === 'lamp' ? 13 : 0), y = (t.y + 1) * T - cy - (t.kind === 'lamp' ? 24 : t.kind === 'fire' ? 12 : 51); if (x > -40 && x < v.w + 40 && y > -40 && y < v.h + 40) glow(g, x, y, 22, 0xffb060, 0.5 * k); }
    if (k > 0) for (const p of this.team) if (p.place === R.name && !p.hidden && !p.going && shines(p)) { // the lantern fish swims along, as if the night were water
      const s = p.dir === 'l' ? 1 : -1, x = p.x - cx + s * 17 + Math.sin(this.t * 0.03) * 3, y = p.y - cy - p.z - (p.ride || p.pillion ? 66 : 38) + Math.sin(this.t * 0.06) * 3, a = Math.min(1, k * 2);
      glow(g, p.x - cx, p.y - cy - p.z - 14, 70, 0xffb850, 0.16 * k); glow(g, x, y, 24, 0xffe078, 0.6 * k); g.globalAlpha = a; g.save(); g.translate(Math.round(x), Math.round(y)); if (s < 0) g.scale(-1, 1); g.drawImage(this.art.icons.lantern, -10, -10); g.restore(); g.globalAlpha = 1;
    }
  }
}
Object.assign(Town.prototype, Purse);
