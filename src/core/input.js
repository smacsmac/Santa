// Keyboard, gamepad, mouse and touch, reduced to a few game actions.
// hit(a): pressed this tick. down(a): still held. stick: where to walk.

const KEYS = {
  ArrowUp: ['up'], ArrowDown: ['down'], ArrowLeft: ['left'], ArrowRight: ['right'],
  KeyW: ['up'], KeyS: ['down'], KeyA: ['left'], KeyD: ['right'], // physical keys: ZQSD on a French keyboard
  Space: ['ok', 'jump'], KeyK: ['jump'], KeyX: ['jump'], KeyC: ['roll'], KeyV: ['roll'], KeyJ: ['roll'],
  Enter: ['ok', 'start'], NumpadEnter: ['ok', 'start'], Escape: ['back', 'start'], KeyP: ['start'], Backspace: ['back'], KeyM: ['mute'], KeyF: ['full'],
};
const PAD = { 12: ['up'], 13: ['down'], 14: ['left'], 15: ['right'], 0: ['ok', 'jump'], 3: ['jump'], 9: ['ok', 'start'], 1: ['back', 'roll'], 2: ['roll'], 5: ['roll'] };
export const JUMP_PAD = { x: 594, y: 300, r: 34 }, ROLL_PAD = { x: 520, y: 326, r: 26 }, PAUSE_PAD = { x: 622, y: 18 };

export class Input {
  /** toGame converts page coordinates into game pixels. */
  constructor(target, toGame, onGesture) {
    this.queue = new Set();
    this.keys = new Map(); // key code => its actions, while held
    this.any = false;
    this.pointer = { x: -1, y: -1, moved: false, tapped: false };
    this.pad = {};
    this.playing = false; // true while a level wants thumb controls
    this.device = 'keys';
    this.touch = { stick: null, jump: new Set() };
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      onGesture();
      const a = KEYS[e.code];
      if (a) e.preventDefault();
      if (e.repeat) return;
      this.device = 'keys';
      if (a) { a.forEach((v) => this.queue.add(v)); this.keys.set(e.code, a); }
      if (!a?.includes('mute') && !a?.includes('full') && !/^(Shift|Tab|Caps|F\d)/.test(e.code)) this.any = true;
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    // Nothing may stay pressed when the window loses the keyboard
    const letGo = () => { this.keys.clear(); this.touch.stick = null; this.touch.jump.clear(); };
    addEventListener('blur', letGo);
    document.addEventListener('visibilitychange', letGo);

    const track = (e) => { const [x, y] = toGame(e.clientX, e.clientY); this.pointer.x = x; this.pointer.y = y; return [x, y]; };
    target.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      this.device = 'touch';
      const [x, y] = track(e);
      if (!this.playing) return;
      if (x > 588 && y < 44) this.queue.add('start');
      else if (x < 320) this.touch.stick = { id: e.pointerId, x0: x, y0: y, x, y };
      else if (Math.hypot(x - ROLL_PAD.x, y - ROLL_PAD.y) < ROLL_PAD.r + 10) this.queue.add('roll');
      else { this.touch.jump.add(e.pointerId); this.queue.add('jump'); }
    });
    target.addEventListener('pointermove', (e) => {
      const [x, y] = track(e), s = this.touch.stick;
      this.pointer.moved = true;
      if (s?.id !== e.pointerId) return;
      s.x = x;
      s.y = y;
      // The stick follows the thumb, so changing direction is always quick
      const d = Math.hypot(x - s.x0, y - s.y0);
      if (d > 30) { s.x0 += ((x - s.x0) * (d - 30)) / d; s.y0 += ((y - s.y0) * (d - 30)) / d; }
    });
    const release = (e) => { if (this.touch.stick?.id === e.pointerId) this.touch.stick = null; this.touch.jump.delete(e.pointerId); };
    target.addEventListener('pointercancel', release);
    // Act on release: that is the moment phones accept as permission to play sound
    target.addEventListener('pointerup', (e) => {
      release(e);
      if (e.button > 0) return;
      onGesture();
      track(e);
      this.pointer.tapped = true;
      this.any = true;
    });
    for (const type of ['touchend', 'click']) target.addEventListener(type, onGesture); // older iPhones
    target.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  pollPads() {
    for (const p of navigator.getGamepads?.() ?? []) {
      if (!p) continue;
      const now = {};
      for (const [i, list] of Object.entries(PAD)) if (p.buttons[i]?.pressed) for (const a of list) now[a] = true;
      if (p.axes[0] < -0.4) now.left = true;
      if (p.axes[0] > 0.4) now.right = true;
      if (p.axes[1] < -0.4) now.up = true;
      if (p.axes[1] > 0.4) now.down = true;
      const was = this.pad[p.index] ?? {};
      for (const a of Object.keys(now)) if (!was[a]) { this.queue.add(a); this.any = true; this.device = 'pad'; }
      this.pad[p.index] = now;
    }
  }
  hit(action) { return this.queue.has(action); }
  down(action) {
    if (action === 'jump' && this.touch.jump.size) return true;
    for (const list of this.keys.values()) if (list.includes(action)) return true;
    return Object.values(this.pad).some((p) => p[action]);
  }
  /** Walking direction, each axis from -1 to 1. */
  get stick() {
    const s = this.touch.stick, f = (d) => (Math.abs(d) < 7 ? 0 : Math.max(-1, Math.min(1, d / 22)));
    if (s) return { x: f(s.x - s.x0), y: f(s.y - s.y0) };
    return { x: (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0), y: (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0) };
  }
  /** Forget this frame's presses. */
  clear() {
    this.queue.clear();
    this.any = false;
    this.pointer.moved = this.pointer.tapped = false;
  }
}
