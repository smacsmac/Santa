// Ears: every sound comes from somewhere. Wind, fire, birds and the hum of the blades never quite stop.
import { MIX } from '../audio/engine.js';
import { TUNES, CUES } from './tunes.js';
import { clamp, damp, sub, dot, len, norm, cross } from './math.js';

Object.assign(MIX, { pianoL: { v: 0.5, a: 0.001, r: 0.6, e: 0.3, ring: true }, piano: { v: 0.44, a: 0.001, r: 0.6, e: 0.4, ring: true }, pianoH: { v: 0.36, a: 0.001, r: 0.6, e: 0.5, ring: true } });
/** What each event sounds like: [sample, volume, speed, how much the speed wanders, echo] */
const VOICE = {
  light: [['ignite', 0.5, 1.06, 0.04, 0.3]], dark: [['ignite', 0.22, 0.72, 0.03, 0.2]], jump: [['throw', 0.2, 0.9, 0.1], ['grassA', 0.3, 0.9, 0.1]], hop: [['throw', 0.34, 1.25, 0.08, 0.15], ['grassB', 0.3, 1, 0.1]], roll: [['tumble', 0.34, 1.1, 0.06], ['grassC', 0.3, 0.8, 0.1]], land: [['grassB', 0.55, 0.78, 0.08], ['land', 0.3, 0.9, 0.08]],
  wade: [['wadeA', 0.3, 1, 0.16]], splash: [['splash', 0.5, 1.05, 0.1, 0.2]], jet: [['puff', 0.5, 0.7, 0.06, 0.2]], jetoff: [['puff', 0.22, 0.5, 0.06]], swing: [['swing', 0.42, 1, 0.09, 0.12], ['throw', 0.16, 0.8, 0.1]], charge: [['power', 0.34, 1, 0]], full: [['twinkle', 0.24, 1.3, 0, 0.3]], whirl: [['heavy', 0.6, 1.35, 0.03, 0.3], ['swing', 0.5, 0.8, 0]], slam: [['boom', 0.62, 1, 0.05, 0.3], ['crack', 0.3, 0.8, 0.1]], rush: [['swing', 0.5, 1.5, 0, 0.3], ['twinkle', 0.2, 1.6, 0]],
  parry: [['parry', 0.6, 0.94, 0.02, 0.6], ['clash', 0.5, 1.2, 0, 0.4]], block: [['clash', 0.8, 0.92, 0.07, 0.25]], ouch: [['ouch', 0.5, 1, 0.05], ['wood', 0.4, 1, 0.1]], tink: [['clink', 0.34, 1.5, 0.03, 0.35]], whoosh: [['throw', 0.4, 0.66, 0.08]], honk: [['quack', 0.4, 0.9, 0.1, 0.2]], slide: [['tumble', 0.4, 1.3, 0.08]], bonk: [['clunk', 0.5, 0.9, 0.06, 0.2], ['boing', 0.25, 1, 0]], thud: [['wood', 0.5, 0.9, 0.1]], poof: [['puff', 0.6, 0.9, 0.06, 0.3], ['pop', 0.4, 0.8, 0.1], ['twinkle', 0.2, 1.4, 0.05, 0.4]], yelp: [['quack', 0.42, 1.5, 0.12, 0.3]], squeak: [['squeak', 0.22, 0.82, 0.1, 0.1]], notice: [['alert', 0.13, 1, 0, 0.3], ['quack', 0.3, 1.2, 0.1, 0.2]],
  flip: [['throw', 0.32, 1.35, 0.06, 0.1], ['twinkle', 0.1, 1.8, 0.05, 0.3]], wings: [['gust', 0.34, 1.5, 0.05, 0.15], ['throw', 0.3, 0.55, 0.05]], fold: [['throw', 0.22, 0.8, 0.06]], breath: [['gust', 0.26, 2.3, 0.05]], launch: [['puff', 0.7, 0.6, 0.04, 0.3], ['boom', 0.34, 1.4, 0.05, 0.2], ['gust', 0.34, 1.3, 0.05, 0.1]], burst: [['force', 0.45, 1.35, 0.03, 0.3], ['gust', 0.42, 1.5, 0.05, 0.1]],
  hoof: [['wood', 0.2, 1.55, 0.12], ['grassC', 0.2, 0.9, 0.1]], jingle: [['jingle', 0.26, 1, 0.03, 0.15]], snort: [['snort', 0.5, 1, 0.06]], neigh: [['neigh', 0.3, 1, 0.05, 0.15]], whistle: [['whistle', 0.4, 1, 0.02, 0.4]], pat: [['grassB', 0.45, 0.8, 0.1], ['ember', 0.14, 1.2, 0.08]],
  gulp: [['wadeA', 0.3, 1.7, 0.1]], page: [['grassC', 0.5, 1.5, 0.08], ['throw', 0.12, 1.7, 0.05]], purr: [['purr', 0.7, 1, 0.02]], creak: [['wood', 0.24, 1.7, 0.04], ['clack', 0.07, 0.5, 0.05]],
  whee: [['gust', 0.3, 1.45, 0.05], ['twinkle', 0.2, 1.3, 0.05]], puffed: [['gust', 0.34, 1.5, 0.05], ['ouch', 0.16, 0.72, 0.04]], grab: [['grassB', 0.4, 0.66, 0.08], ['wood', 0.2, 1.3, 0.1]], grip: [['grassC', 0.2, 1.15, 0.12], ['wood', 0.07, 1.7, 0.1]], brr: [['gust', 0.16, 2.1, 0.06]], swish: [['throw', 0.24, 0.6, 0.1], ['grassA', 0.3, 0.6, 0.1]], bump: [['wood', 0.5, 0.8, 0.08], ['boing', 0.16, 1.2, 0]], kindle: [['ignite', 0.4, 0.8, 0.03, 0.3], ['puff', 0.5, 0.8, 0.05, 0.2]],
  force: [['force', 0.95, 0.94, 0.03, 0.4], ['gust', 0.5, 1.7, 0.05, 0.2], ['boom', 0.34, 1.5, 0.05, 0.2]], hush: [['throw', 0.16, 0.6, 0.05]], grind: [['grind', 0.7, 0.7, 0.06, 0.3], ['boom', 0.3, 0.6, 0.05, 0.3]],
  hit: [['cut', 0.85, 1, 0.1, 0.1], ['wood', 0.6, 1.2, 0.1]], stomp: [['wood', 0.5, 0.66, 0.06], ['clack', 0.12, 0.7, 0.05]], clack: [['clack', 0.6, 0.85, 0.05, 0.4]], wind: [['gear', 0.4, 1, 0, 0.2]], bell: [['bong', 0.6, 1, 0.01, 0.5]], star: [['twinkle', 0.4, 1, 0, 0.5]], cookie: [['munch', 0.4, 1, 0.06], ['heal', 0.16, 1.2, 0]], heart: [['twinkle', 0.14, 1.9, 0.06]], ember: [['ember', 0.13, 1, 0.16, 0.5]], gift: [['pop', 0.4, 0.9, 0], ['star', 0.2, 1, 0, 0.3]], slow: [['slow', 0.5, 1, 0, 0.4]], fastagain: [['slow', 0.2, 1.7, 0]], rise: [['gear', 0.3, 0.6, 0, 0.4], ['wood', 0.5, 0.5, 0]], move: [['move', 0.12, 1, 0]], ok: [['confirm', 0.2, 1, 0]], gust: [['gust', 0.4, 1, 0.1, 0.1]], wave: [['gust', 0.3, 1.9, 0.05]], boom: [['boom', 0.34, 0.6, 0, 0.6]], pop: [['boom', 0.16, 1.5, 0.2, 0.5], ['twinkle', 0.08, 1.5, 0.2, 0.4]],
};
const LOOPS = { air: 'air', crackle: 'crackle', cricket: 'cricket', hum: 'hum', hum3: 'hum', burn: 'burn', brook: 'brook', roll: 'air', slide: 'air' };
export class Ears {
  constructor(sound, samples) { this.s = sound; sound.add(samples); for (const k in TUNES) sound.songs[`dream ${k}`] ??= TUNES[k](); this.loops = {}; this.list = [{ at: [0, 0, 0], right: [1, 0, 0] }]; this.bird = 3; this.last = {}; }
  get on() { return this.s.ctx && this.s.mixer && !this.s.quiet; }
  /** Whoever listens: everybody through their own eyes. */
  hear(cams) { this.list = cams.map(({ eye, to }) => ({ at: eye, right: norm(cross(norm(sub(to, eye)), [0, 1, 0])) })); }
  get at() { return this.list[0].at; }
  /** How loud and from which side something at p is heard. */
  place(p, reach = 34) { if (!p) return [1, 0]; let best = [0, 0]; for (const [i, o] of this.list.entries()) { const d = sub(p, o.at), n = len(d), v = clamp(1 - Math.max(0, n - 5) / reach) ** 1.5; if (!i || v > best[0]) best = [v, this.list.length > 1 ? (i - 0.5) * 0.9 : clamp((dot(d, o.right) / Math.max(3, n)) * 0.75, -0.75, 0.75)]; } return best; }
  say(name, p, v = 1, rate = 1) { const now = this.s.ctx?.currentTime ?? 0; if (now - (this.last[name] ?? -1) < 0.022) return; this.last[name] = now; for (const [sample, vol, speed, wander = 0, echo = 0] of VOICE[name] ?? []) this.sound(sample, vol * v, speed * rate * (1 + (Math.random() * 2 - 1) * wander), echo, p); }
  step(p, v) { this.sound(['grassA', 'grassB', 'grassC'][Math.floor(Math.random() * 3)], 0.1 + 0.2 * v, 0.85 + Math.random() * 0.3, 0, p); }
  sound(name, vol, rate, echo, p) {
    if (!this.on) return; const M = this.s.mixer, b = M.bank[name]; if (!b) return; const [near, side] = this.place(p), v = vol * near * this.slow(rate)[0]; if (v < 0.004) return; const c = this.s.ctx, src = c.createBufferSource(), g = c.createGain(), pan = c.createStereoPanner(); src.buffer = b.buffer; src.playbackRate.value = rate * this.slow(rate)[1]; g.gain.value = v; pan.pan.value = side; src.connect(g).connect(pan).connect(M.fx); if (echo) { const q = c.createGain(); q.gain.value = echo; pan.connect(q).connect(M.send); } src.start();
  }
  slow() { return [1, this.drag ?? 1]; }
  loop(key, v, rate = 1, side = 0) {
    if (!this.on) return; let l = this.loops[key]; const c = this.s.ctx, M = this.s.mixer; if (!l) { if (v < 0.01) return; const b = M.bank[LOOPS[key]]; if (!b) return; const src = c.createBufferSource(), g = c.createGain(), pan = c.createStereoPanner(); g.gain.value = 0; src.buffer = b.buffer; src.loop = true; src.connect(g).connect(pan).connect(M.fx); src.start(0, Math.random() * 0.5); l = this.loops[key] = { src, g, pan, v: 0, r: 1 }; }
    const t = c.currentTime; if (Math.abs(l.v - v) > 0.004) { l.g.gain.setTargetAtTime(v, t, 0.06); l.v = v; } if (Math.abs(l.r - rate) > 0.01) { l.src.playbackRate.setTargetAtTime(rate, t, 0.04); l.r = rate; } l.pan.pan.value = clamp(side, -0.8, 0.8);
  }
  /** Everything that sounds all the time. o: { wind, fire: [p...], night, blade: how fast it moves, lit, foe: the same for the other blade, jet, water } */
  around(dt, o) {
    this.loop('air', 0.06 + 0.16 * o.wind, 0.85 + 0.5 * o.wind); let f = 0, side = 0; for (const p of o.fires) { const [v, s] = this.place(p, 11); if (v > f) { f = v; side = s; } } this.loop('crackle', f * 0.5, 1, side); this.loop('cricket', o.night * 0.045); this.loop('hum', o.lit * (0.045 + 0.05 * clamp(o.blade / 9)), 1 + clamp(o.blade / 16, 0, 0.9)); const [a, b] = o.foe ? this.place(o.foe.p, 16) : [0, 0]; this.loop('hum3', o.foe ? a * o.foe.lit * (0.07 + 0.08 * clamp(o.foe.speed / 9)) : 0, 0.62 + clamp(o.foe ? o.foe.speed / 22 : 0, 0, 0.6), b); this.loop('burn', o.jet * 0.2, 1.1); this.loop('brook', o.water * 0.05, 0.8); this.loop('slide', (o.slide ?? 0) * 0.3, 1.5 + 0.9 * (o.slide ?? 0));
    this.bird -= dt; if (this.bird < 0) { this.bird = 2 + Math.random() * 6; const a2 = Math.random() * 6.28, d = 8 + Math.random() * 16, p = [this.at[0] + Math.cos(a2) * d, this.at[1] + 5, this.at[2] + Math.sin(a2) * d]; if (o.night > 0.6) { if (Math.random() < 0.3) this.sound('owl', 0.16, 0.95 + Math.random() * 0.1, 0.5, p); } else if (!o.quiet) this.sound(Math.random() < 0.5 ? 'chirp' : 'warble', 0.075, 0.75 + Math.random() * 0.45, 0.45, p); }
  }
  music(name) { const k = name && `dream ${name}`; if (k === this.song) return; this.song = k; if (k) this.s.playMusic(k); else this.s.stopMusic(); }
  cue(name) { if (!this.on) return; const { events, eighth } = CUES[name](), t0 = this.s.ctx.currentTime + 0.04; for (const e of events) this.s.mixer.note(e, t0 + e.t * eighth, e.len * eighth); }
  duck(v, s) { this.s.duck(v, s); }
  stop() { for (const l of Object.values(this.loops)) { const t = this.s.ctx.currentTime; l.g.gain.setTargetAtTime(0, t, 0.1); l.src.stop(t + 0.6); } this.loops = {}; this.music(null); this.song = null; }
}
