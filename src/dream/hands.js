// Hands for the dream: sticks that can lean a little or a lot, a mouse to look around with, thumbs on glass.
import { clamp } from './math.js';

const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', KeyK: 'jump', KeyX: 'hit', KeyL: 'hit', KeyC: 'roll', KeyJ: 'roll', ShiftLeft: 'dash', ShiftRight: 'dash', KeyZ: 'guard', KeyQ: 'guard', KeyV: 'call', KeyE: 'call', Enter: 'start', Escape: 'start', KeyP: 'start', Numpad8: 'up', Numpad5: 'down', Numpad2: 'down', Numpad4: 'left', Numpad6: 'right', Numpad0: 'jump', NumpadEnter: 'hit', NumpadAdd: 'hit', NumpadDecimal: 'roll', Numpad7: 'guard', Numpad9: 'guard', KeyF: 'force', KeyR: 'force', Numpad1: 'force', Numpad3: 'dash', NumpadMultiply: 'start', NumpadSubtract: 'call', NumpadDivide: 'behind', Delete: 'turnL', PageDown: 'turnR' };
const PAD = ['jump', 'roll', 'hit', 'call', 'guard', 'force', 'guard', 'hit', 'start', 'start', 'dash', 'behind', 'up', 'down', 'left', 'right'];
/** Where the thumbs go, in pixels of the picture. */
export const THUMBS = { jump: { x: 594, y: 300, r: 34 }, hit: { x: 528, y: 262, r: 27 }, roll: { x: 520, y: 326, r: 26 }, guard: { x: 602, y: 224, r: 25 }, call: { x: 458, y: 330, r: 20 }, start: { x: 622, y: 18, r: 20 }, force: { x: 545, y: 203, r: 24 } };

export class Hands {
  /** input: the hands of the game, to know whose gamepad is whose. seat: who dreams. toGame: from the page to the picture. */
  constructor(input, seat, toGame, lock) { Object.assign(this, { input, seat, toGame, lock, keys: new Map(), was: new Set(), now: new Set(), taps: new Set(), mouse: [0, 0], swipe: [0, 0], touch: { stick: null, look: null, on: new Map(), guard: false }, device: input.device, pads: {}, over: null, caught: false, at: [320, 180] }); this.list = []; }
  /** With two of them in one dream, the keys on the right are not for whoever sits on the left. alone: nobody else is here. */
  owns(dev) { return this.alone !== false || this.input.seatOf(dev) === this.seat; }
  get kind() { return this.device !== 'keys' ? this.device : this.alone === false && this.seat && !this.owns('keys') ? 'numpad' : this.caught ? 'mouse' : 'keys'; }
  start() {
    const on = (t, k, f, o) => { t.addEventListener(k, f, o); this.list.push([t, k, f, o]); }, body = document.body;
    on(window, 'keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const a = this.menu && e.code === 'Enter' ? 'ok' : KEYS[e.code]; if (!a) return; e.preventDefault(); if (!this.owns(/^Numpad|^Delete$|^PageDown$/.test(e.code) ? 'numpad' : 'keys')) return; if (!e.repeat) { this.taps.add(a); this.seen('keys'); } this.keys.set(e.code, a); }); on(window, 'keyup', (e) => this.keys.delete(e.code)); on(window, 'blur', () => this.drop()); on(document, 'visibilitychange', () => this.drop());
    on(document, 'pointerlockchange', () => { if (!this.owns('keys')) return; const held = document.pointerLockElement === this.lock; if (this.caught && !held && !this.free) this.taps.add('start'); this.caught = held; this.free = false; });
    on(body, 'pointerdown', (e) => {
      if (!this.owns(e.pointerType === 'mouse' ? 'keys' : 'touch')) return;
      const [x, y] = this.toGame(e.clientX, e.clientY); this.at = [x, y]; this.tapped = [x, y]; if (e.pointerType === 'mouse') { this.seen('keys'); if (this.menu) { this.taps.add('click'); return; } if (!this.caught && !this.tried) { this.catch(); return; } const a = e.button === 2 ? 'guard' : e.button === 1 ? 'call' : 'hit'; this.keys.set(`mouse${e.button}`, a); this.taps.add(a); return; }
      this.seen('touch'); if (this.menu) { this.taps.add('click'); return; } for (const k in THUMBS) { const b = THUMBS[k]; if (k === 'force' && !this.skilled) continue; if (Math.hypot(x - b.x, y - b.y) < b.r + 7) { if (k === 'guard') { this.touch.guard = !this.touch.guard; if (this.touch.guard) this.taps.add('guard'); } else { this.touch.on.set(e.pointerId, k); this.taps.add(k); } return; } } if (x < 290) this.touch.stick = { id: e.pointerId, x0: x, y0: y, x, y }; else this.touch.look = { id: e.pointerId, x, y };
    });
    on(body, 'pointermove', (e) => {
      if (!this.owns(e.pointerType === 'mouse' ? 'keys' : 'touch')) return;
      const [x, y] = this.toGame(e.clientX, e.clientY); if (e.pointerType === 'mouse') { this.at = [x, y]; this.moved = true; if (this.menu) return; this.mouse[0] += e.movementX; this.mouse[1] += e.movementY; return; } const s = this.touch.stick, l = this.touch.look; if (s?.id === e.pointerId) { s.x = x; s.y = y; const d = Math.hypot(x - s.x0, y - s.y0); if (d > 46) { s.x0 += ((x - s.x0) * (d - 46)) / d; s.y0 += ((y - s.y0) * (d - 46)) / d; } } else if (l?.id === e.pointerId) { this.swipe[0] += x - l.x; this.swipe[1] += y - l.y; l.x = x; l.y = y; }
    });
    const up = (e) => { if (e.pointerType === 'mouse') { this.keys.delete(`mouse${e.button}`); return; } const t = this.touch; if (t.stick?.id === e.pointerId) t.stick = null; if (t.look?.id === e.pointerId) t.look = null; t.on.delete(e.pointerId); }; on(body, 'pointerup', up); on(body, 'pointercancel', up);
  }
  /** The mouse belongs to the camera now; Escape gives it back. */
  catch() { this.tried = true; try { this.lock.requestPointerLock?.()?.catch?.(() => {}); } catch { /* not allowed here: the mouse looks around without it */ } setTimeout(() => { if (!this.caught) this.tried = true; }, 400); }
  release() { if (document.pointerLockElement === this.lock) { this.free = true; document.exitPointerLock(); } this.tried = false; }
  drop() { this.keys.clear(); this.touch.stick = this.touch.look = null; this.touch.on.clear(); }
  stop() { this.release(); for (const [t, k, f, o] of this.list) t.removeEventListener(k, f, o); this.list = []; }
  seen(d) { this.device = d; }
  /** The gamepads of whoever dreams; alone, any of them will do. */
  *mine() { for (const p of navigator.getGamepads?.() ?? []) if (p && p.connected !== false) { const id = `pad${p.index}`; if (!this.input.split || this.input.seatOf(id) === this.seat) yield p; } }
  /** What the hands want at this moment. */
  read(dt) {
    const held = new Set(this.keys.values()), tap = new Set(this.taps), T = this.touch; this.taps.clear(); let x = 0, y = 0, lx = 0, ly = 0; for (const a of T.on.values()) held.add(a); if (T.guard) held.add('guard');
    const on = (k) => (held.has(k) || tap.has(k) ? 1 : 0); x = on('right') - on('left'); y = on('down') - on('up'); if (x && y) { x *= 0.7071; y *= 0.7071; } if (T.stick) { const f = (v) => v / 44; x = f(T.stick.x - T.stick.x0); y = f(T.stick.y - T.stick.y0); const d = Math.hypot(x, y); if (d < 0.16) x = y = 0; else if (d > 1) { x /= d; y /= d; } }
    for (const p of this.mine()) { // a stick leans from nothing to everything, with a little quiet in the middle
      const lean = (a, b, q = 0.16) => { const d = Math.hypot(a, b); if (!(d > q)) return [0, 0]; const k = clamp((d - q) / (0.94 - q)) / d; return [a * k, b * k]; }, [a, b] = lean(p.axes[0] ?? 0, p.axes[1] ?? 0), [c, d] = lean(p.axes[2] ?? 0, p.axes[3] ?? 0, 0.13), was = (this.pads[p.index] ??= new Set()), now = new Set(); if (Math.hypot(a, b) > Math.hypot(x, y)) { x = a; y = b; } const f = Math.hypot(c, d); lx += c * (0.45 + 0.55 * f) * 3.1 * dt; ly += d * (0.45 + 0.55 * f) * 2.1 * dt; if (a || b || c || d) this.seen('pad');
      PAD.forEach((k, i) => { const B = p.buttons[i]; if (B && (B.pressed || B.value > 0.28)) { now.add(i); held.add(k); if (!was.has(i)) { tap.add(k); this.seen('pad'); } } }); this.pads[p.index] = now; const D = [[14, -1, 0], [15, 1, 0], [12, 0, -1], [13, 0, 1]]; for (const [i, dx, dy] of D) if (now.has(i)) { if (dx) x = dx; if (dy) y = dy; } const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } if (f > 0.1) this.last = 'stick';
    }
    lx += (on('turnR') - on('turnL')) * 2.4 * dt + this.mouse[0] * 0.0024 + this.swipe[0] * 0.0068; ly += this.mouse[1] * 0.0021 + this.swipe[1] * 0.0056; if (!this.caught && this.tried && this.device === 'keys' && !this.menu && this.moved) { const e = (this.at[0] - 320) / 320; if (Math.abs(e) > 0.9) lx += Math.sign(e) * 2.2 * dt; } this.mouse = [0, 0]; this.swipe = [0, 0];
    if (!this.skilled) for (const s of [held, tap]) if (s.delete('force')) s.add('roll'); // as long as he has not learned it, that button rolls
    const menu = this.steps(x, y, dt); return { x, y, look: [lx, ly], held, tap, dx: menu[0], dy: menu[1], device: this.device };
  }
  /** Directions for a menu: once, and again and again while held. */
  steps(x, y, dt) { const k = Math.abs(x) > Math.abs(y) ? [Math.sign(Math.round(x)), 0] : [0, Math.sign(Math.round(y))], key = k.join(); if (key !== this.key) { this.key = key; this.rep = 0.38; return k; } this.rep -= dt; if (this.rep < 0 && key !== '0,0') { this.rep = 0.11; return k; } return [0, 0]; }
  buzz(k, ms) { for (const p of this.mine()) try { p.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(k), weakMagnitude: clamp(k * 0.7) })?.catch?.(() => {}); } catch { /* some cannot */ } if (this.device === 'touch') navigator.vibrate?.(Math.min(40, ms * 0.3)); }
}
