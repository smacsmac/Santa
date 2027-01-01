// Santa's Jetpack - start-up, main loop and scene switching.
import { note, oops, flush, listen } from './core/log.js';
import { Pix, bayer, mix } from './core/pix.js';
import { Input } from './core/input.js';
import { drawText } from './core/font.js';
import { buildSamples } from './audio/samples.js';
import { Sound } from './audio/engine.js';
import * as village from './art/village.js';
import { logo } from './art/logo.js';
import { santaHero } from './art/hero.js';
import { villagers } from './art/people.js';
import { panels, PANEL_BOX } from './art/roster.js';
import { Backdrop } from './scenes/backdrop.js';
import { Title } from './scenes/title.js';
import { Select } from './scenes/select.js';
import { Levels } from './scenes/levels.js';
import { Farms } from './scenes/farms.js';
import { Pads } from './scenes/pads.js';
import { Goodbye } from './scenes/goodbye.js';
import { Options } from './scenes/options.js';
import { Stage } from './scenes/stage.js';
import { Crew } from './scenes/crew.js';
import { Voyage } from './scenes/voyage.js';
import { Deck } from './scenes/deck.js';
import { Town } from './scenes/town.js';
import { Dreaming } from './scenes/dream.js';
import { LevelArt } from './art/levelart.js';
import { tr } from './core/lang.js';

listen();

const W = 640, H = 360; // 2.5x the SNES, and an exact fit for 720p, 1080p, 1440p and 4K
const screen = document.getElementById('screen'), out = screen.getContext('2d', { alpha: false });
const buffer = document.createElement('canvas');
buffer.width = W;
buffer.height = H;
const pen = buffer.getContext('2d', { alpha: false });
pen.imageSmoothingEnabled = false;

// Some scenes show more of the world: they paint it on a larger canvas of their
// own, and what they draw here lies on top like a sheet of glass.
const glass = document.createElement('canvas');
glass.width = W;
glass.height = H;
const over = glass.getContext('2d');
over.imageSmoothingEnabled = false;

/** Fit the window; pixels are enlarged by a whole number, then eased to size. A larger world needs a number that suits both. */
function resize() {
  const s = Math.min(innerWidth / W, innerHeight / H), need = Math.max(1, Math.min(6, Math.ceil(s * (devicePixelRatio || 1) - 0.01))), k = game.scene?.wide ? (need > 3 ? 6 : 3) : need;
  screen.width = W * k;
  screen.height = H * k;
  screen.style.width = `${Math.floor(W * s)}px`;
  screen.style.height = `${Math.floor(H * s)}px`;
  out.imageSmoothingEnabled = false;
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const game = {
  art: {}, scenes: {}, scene: null, next: null, wipe: 0, quake: 0,
  get calm() { return calm.matches; },
  shake(n) { if (!calm.matches) this.quake = n; },
  /** Change scene behind a diagonal wipe. */
  go(name, params) { if (!this.next) { this.next = { name, params }; this.wipe = 0; } },
  /** Change scene between one picture and the next. */
  cut(name, params) { note('scene', name); this.scene.leave?.(); this.scene = this.scenes[name]; this.scene.enter(params); },
  /** Another scene for a while. This one stays exactly as it is, and waits. */
  nap(name, params) { note('scene', name); this.asleep = this.scene; this.scene = this.scenes[name]; this.scene.enter(params); },
  rouse() { note('back again'); if (this.asleep) { this.scene = this.asleep; this.asleep = null; } },
};
/** wide: a canvas that shows more of the world, or a list of them: { img, x, y, z, w, h }, z being how large it looks. */
const present = (wide) => {
  if (!!wide !== present.wide) { present.wide = !!wide; resize(); }
  if (Array.isArray(wide)) { // one sheet for each player, and each of them at a distance of its own
    const k = screen.width / W, q = Math.max(0, game.quake) * 0.8, dx = Math.round((Math.random() - 0.5) * q), dy = Math.round((Math.random() - 0.5) * q);
    for (const { img, x, y, z, w, h } of wide) { const s = z * k; out.imageSmoothingEnabled = Math.abs(s - Math.round(s)) > 0.01; out.drawImage(img, (x + dx) * k, (y + dy) * k, w * s, h * s); }
    out.imageSmoothingEnabled = false;
  } else out.drawImage(wide ?? buffer, 0, 0, screen.width, screen.height);
  if (wide) out.drawImage(glass, 0, 0, screen.width, screen.height);
};
present.wide = false;
addEventListener('resize', resize);
resize();

/** Slanted bars for the character select background. */
function slantedBars() {
  const p = new Pix(W + 80, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < p.w; x++) {
    const bar = Math.floor((x + (H - y) * -0.14 + 400) / 40) % 2, t = Math.floor((y / H) * 18 + bayer(x, y)) / 18;
    p.set(x, y, mix(bar ? 0x1c0c30 : 0x120824, bar ? 0x64142c : 0x480e28, t));
  }
  return p.canvas();
}

const steps = [
  () => { game.art.sky = village.sky().canvas(); },
  () => { game.art.cloudsFar = village.clouds(3, 0x1c1440, 0x5c3058).canvas(); game.art.cloudsNear = village.clouds(9, 0x140e30, 0x44244c, 0.5).canvas(); },
  () => { const m = village.mountains(); game.art.mountains = { ...m, canvas: m.pix.canvas() }; },
  () => { const v = village.village(); game.art.village = { ...v, canvas: v.pix.canvas() }; },
  () => { game.art.foreground = village.foreground().canvas(); game.art.people = villagers(); },
  () => { const l = logo(); game.art.logo = { santa: l.santa.canvas(), jetpack: l.jetpack.canvas(), shine: new Pix(l.jetpack.w, l.jetpack.h).fill(l.jetpackMask, 0xffffff).canvas() }; },
  () => { game.art.hero = santaHero(); game.art.bars = slantedBars(); },
  () => { const p = panels(); game.art.panels = { ...p, shade: new Pix(PANEL_BOX.w, PANEL_BOX.h).fill(p.shape, 0x04020c).canvas() }; },
  () => { game.sound = new Sound(buildSamples()); },
];

async function boot() {
  const g = pen;
  for (let i = 0; i < steps.length; i++) {
    g.fillStyle = '#05030c';
    g.fillRect(0, 0, W, H);
    drawText(g, tr('LOADING'), W / 2, 160, { style: 'steel' });
    g.fillStyle = '#343c70';
    g.fillRect(W / 2 - 62, 178, 124, 8);
    g.fillStyle = '#e83038';
    g.fillRect(W / 2 - 60, 180, Math.round((120 * i) / steps.length), 4);
    present();
    // Hand the browser a turn so the bar is actually painted
    await new Promise((r) => setTimeout(r));
    steps[i]();
  }
  const s = document.createElement('canvas');
  s.width = game.art.logo.jetpack.width;
  s.height = game.art.logo.jetpack.height;
  game.scratch = s.getContext('2d');
  game.backdrop = new Backdrop(game.art);
  game.scenes = { title: new Title(game), select: new Select(game), levels: new Levels(game), farms: new Farms(game), goodbye: new Goodbye(game), options: new Options(game), stage: new Stage(game), crew: new Crew(game), voyage: new Voyage(game), deck: new Deck(game), town: new Town(game), dream: new Dreaming(game) };
  game.pads = new Pads(game);
  game.scene = game.scenes.title;
  game.scene.enter();
  game.input = new Input(document.body, (x, y) => { const r = screen.getBoundingClientRect(); return [((x - r.left) / r.width) * W, ((y - r.top) / r.height) * H]; }, () => game.sound.unlock());
  let last = performance.now(), acc = 0;
  const picture = (now) => {
    const ms = now - last;
    last = now;
    if (ms > 800 && !document.hidden && now > 4000) note(`slow: ${(ms / 1000).toFixed(1)} s for one picture, ${game.scene.constructor.name}`);
    if (game.scene.everyFrame) { acc = 0; game.input.pollPads(); always(game.input); game.scene.everyFrame(ms / 1000); game.input.clear(); return; } // this one has a clock, and a canvas, of its own
    acc = Math.min(acc + ms / (1000 / 60), 5);
    while (acc >= 1 && !game.scene.everyFrame) { tick(); acc--; }
    if (!game.scene.everyFrame) render();
  };
  // Whatever happens in one picture, there will be a next one
  const frame = (now) => { try { picture(now); } catch (e) { stumble(e, now); } requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  document.body.dataset.ready = 'true'; try { sessionStorage.removeItem('santa.afresh'); } catch { /* fine */ } note('ready after', Math.round(performance.now()), 'ms');
  // The level is painted behind the scenes while the player is in the menus
  game.levelArt = new LevelArt((art) => game.sound.add(art.samples));
  goBack();
}

// --- When something goes wrong ---------------------------------------------------------------------------------
let falls = 0, fell = 0;
/** One bad picture is only written down. When they all are, the game leaves this place without saving it, and says so. */
function stumble(e, now) {
  oops(`in ${game.scene?.constructor.name}:`, e); falls = now - fell < 1500 ? falls + 1 : 1; fell = now; if (falls < 12 && !(game.scene === game.scenes.town && !game.scene.ready)) return;
  falls = 0; const { town, dream } = game.scenes, farm = game.scene === town; if (game.scene === dream && dream.dream) { try { dream.dream.o.fail(); } catch (e2) { oops('not even that:', e2); } if (game.scene !== dream) return; } // whoever was dreaming wakes up
  if (farm || game.asleep === town) { town.ready = false; try { town.leave(); } catch (e2) { oops(e2); } } game.asleep = null; game.next = null; game.wipe = 0; game.input.clear();
  game.sorry = { t: 420, s: [farm ? 'OOPS! THIS FARM DID NOT WANT TO OPEN.' : 'OOPS! SOMETHING WENT WRONG.', farm ? 'NOTHING IS LOST: IT IS SAVED. TRY AGAIN!' : 'NOTHING IS LOST. LET US GO ON FROM HERE!'] };
  game.scene = game.scenes[farm && game.party ? 'farms' : 'title']; game.scene.enter(farm && game.party ? undefined : { menu: true });
}
const BACK = 'santa.back';
/**
 * When a graphics card stumbles it forgets every picture there is, and only a
 * fresh start brings them back. The game does that by itself, and everybody
 * wakes up where they were.
 */
function revive() {
  if (revive.on) return; revive.on = true; const { town } = game.scenes, at = town?.ready ? { farm: town.slot, party: { ...town.party } } : null; let n = 0; try { n = JSON.parse(sessionStorage.getItem(BACK))?.n ?? 0; } catch { /* the first time */ }
  oops('the graphics card has forgotten the pictures; a fresh start', at ? `on farm ${at.farm + 1}` : ''); try { if (town?.ready) town.save(); sessionStorage.setItem(BACK, JSON.stringify({ ...at, when: Date.now(), n: n + 1 })); } catch { /* then it starts with the title */ }
  flush(); const go = () => location.reload(); if (document.hidden) document.addEventListener('visibilitychange', go, { once: true }); else go();
}
/** After such a start: back to the farm, unless it happens all the time. */
function goBack() {
  let d = null; try { d = JSON.parse(sessionStorage.getItem(BACK)); sessionStorage.removeItem(BACK); } catch { return; } if (!d || Date.now() - d.when > 90000) return;
  setTimeout(() => { try { sessionStorage.removeItem(BACK); } catch { /* fine */ } }, 60000); try { sessionStorage.setItem(BACK, JSON.stringify({ n: d.n, when: 0 })); } catch { /* fine */ }
  game.sorry = { t: 420, s: ['OOPS! THE GRAPHICS CARD STUMBLED.', d.party && d.n < 3 ? 'NOTHING IS LOST: HERE IS YOUR FARM!' : 'NOTHING IS LOST. LET US GO ON FROM HERE!'] }; if (!d.party || d.n > 2) return; note('back to farm', d.farm + 1); game.party = d.party; game.go('town', { farm: d.farm, looks: d.party.heroes });
}
screen.addEventListener('contextlost', () => { oops('the screen has lost its picture'); setTimeout(revive, 500); });

const WIPE = 20;
/** Two buttons that work everywhere. */
function always(input) {
  if (input.hit('mute')) game.sound.toggleMute();
  if (input.hit('full')) { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
}
function tick() {
  const { input } = game;
  input.pollPads();
  always(input);
  if (game.next) {
    if (++game.wipe === WIPE) { const { name, params } = game.next; note('scene', name); game.scene.leave?.(); game.scene = game.scenes[name]; game.scene.enter(params); }
    if (game.wipe >= WIPE * 2) game.next = null;
  }
  // Scenes keep moving during a wipe, but nobody can press anything
  if (game.next) input.clear();
  if (!game.pads.update(input)) game.scene.update(input);
  input.clear();
  if (game.quake > 0) game.quake--;
  if (game.sorry && --game.sorry.t <= 0) game.sorry = null;
}
function render() {
  const { wide } = game.scene, g = wide ? over : pen;
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (wide) g.clearRect(0, 0, W, H); else if (game.quake > 0) g.translate(Math.round((Math.random() - 0.5) * game.quake * 0.8), Math.round((Math.random() - 0.5) * game.quake * 0.8));
  game.scene.draw(g);
  g.setTransform(1, 0, 0, 1, 0, 0);
  game.pads.draw(g);
  if (game.next) {
    const k = game.wipe / WIPE, a = Math.min(1, k), b = Math.max(0, k - 1);
    g.fillStyle = '#05030c';
    for (let y = 0; y < H; y += 24) {
      const x0 = -60 + b * (W + 120) + (24 * 15 - y) * 0.13 - 24, x1 = -60 + a * (W + 120) + (24 * 15 - y) * 0.13;
      g.fillRect(Math.round(x0), y, Math.max(0, Math.round(x1 - x0)), 24);
    }
  }
  if (game.sorry) { const { s, t } = game.sorry; g.globalAlpha = Math.min(1, t / 30); g.fillStyle = 'rgba(8,4,26,0.88)'; g.fillRect(90, 150, 460, 58); s.forEach((l, i) => drawText(g, tr(l), 320, 164 + i * 20, { style: i ? 'white' : 'gold' })); g.globalAlpha = 1; }
  present(wide);
}

window.game = game; // handy from the browser console
boot();
