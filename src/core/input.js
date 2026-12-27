// Keyboard, gamepad, mouse and touch, reduced to a few game actions.

const KEYS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', // physical keys: ZQSD on a French keyboard
  Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back', KeyM: 'mute', KeyF: 'full',
};
const PAD = { 12: 'up', 13: 'down', 14: 'left', 15: 'right', 0: 'ok', 9: 'ok', 1: 'back' };

export class Input {
  /** toGame converts page coordinates into game pixels. */
  constructor(target, toGame, onGesture) {
    this.queue = new Set();
    this.any = false;
    this.pointer = { x: -1, y: -1, moved: false, tapped: false };
    this.pad = {};
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      onGesture();
      const a = KEYS[e.code];
      if (a) e.preventDefault();
      if (e.repeat) return;
      if (a) this.queue.add(a);
      if (a !== 'mute' && a !== 'full' && !/^(Shift|Tab|Caps|F\d)/.test(e.code)) this.any = true;
    });
    const track = (e) => { const [x, y] = toGame(e.clientX, e.clientY); this.pointer.x = x; this.pointer.y = y; };
    target.addEventListener('pointermove', (e) => { track(e); this.pointer.moved = true; });
    // Act on release: that is the moment phones accept as permission to play sound
    target.addEventListener('pointerup', (e) => {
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
      for (const [i, a] of Object.entries(PAD)) if (p.buttons[i]?.pressed) now[a] = true;
      if (p.axes[0] < -0.5) now.left = true;
      if (p.axes[0] > 0.5) now.right = true;
      if (p.axes[1] < -0.5) now.up = true;
      if (p.axes[1] > 0.5) now.down = true;
      const was = this.pad[p.index] ?? {};
      for (const a of Object.keys(now)) if (!was[a]) { this.queue.add(a); this.any = true; }
      this.pad[p.index] = now;
    }
  }
  hit(action) { return this.queue.has(action); }
  /** Forget this frame's presses. */
  clear() {
    this.queue.clear();
    this.any = false;
    this.pointer.moved = this.pointer.tapped = false;
  }
}
