// Keyboard, gamepads, mouse and touch, reduced to a few game actions.
// Every device keeps its own list, so two players can share one computer.
// hit(a): pressed this tick. down(a): still held. Add a seat (0 or 1) for one player only.

const MAIN = {
  ArrowUp: ['up'], ArrowDown: ['down'], ArrowLeft: ['left'], ArrowRight: ['right'],
  KeyW: ['up'], KeyS: ['down'], KeyA: ['left'], KeyD: ['right'], // physical keys: ZQSD on a French keyboard
  Space: ['ok', 'jump', 'act'], KeyK: ['jump', 'fly'], KeyC: ['roll', 'no', 'deer'], KeyV: ['roll', 'yellow'], KeyJ: ['roll'], KeyX: ['slash', 'tool'], KeyL: ['slash', 'tool'],
  Enter: ['ok', 'start', 'bag'], Escape: ['back', 'start', 'bag', 'no'], KeyP: ['start', 'bag'], KeyI: ['bag'], Backspace: ['back', 'swap', 'no'], Tab: ['swap', 'trade'], KeyE: ['swap', 'next'], KeyQ: ['prev'], KeyR: ['rowNext'], KeyM: ['mute'], KeyF: ['full'],
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, i) => [`Digit${d}`, [`n${i}`]])),
};
/** Player two on the same keyboard. */
const NUMPAD = {
  Numpad8: ['up'], Numpad4: ['left'], Numpad6: ['right'], Numpad5: ['down'], Numpad2: ['down'],
  Numpad0: ['ok', 'jump', 'act'], NumpadDecimal: ['back', 'roll', 'no', 'deer'], Numpad3: ['roll', 'rowNext'], NumpadEnter: ['ok', 'slash', 'tool'], NumpadAdd: ['slash', 'tool', 'yellow'], Numpad9: ['swap', 'next'], Numpad7: ['swap', 'prev'], Numpad1: ['rowPrev'], NumpadSubtract: ['swap', 'trade'], NumpadMultiply: ['bag'], NumpadDivide: ['bag'],
};
const PAD = { 12: ['up'], 13: ['down'], 14: ['left'], 15: ['right'], 0: ['ok', 'jump', 'act'], 3: ['jump', 'fly', 'yellow'], 9: ['ok', 'start', 'bag'], 1: ['back', 'roll', 'no', 'deer'], 5: ['roll', 'rowNext'], 2: ['slash', 'tool'], 7: ['slash', 'next'], 6: ['prev'], 8: ['swap', 'trade'], 4: ['swap', 'rowPrev'] };
export const JUMP_PAD = { x: 594, y: 300, r: 34 }, ROLL_PAD = { x: 520, y: 326, r: 26 }, SABER_PAD = { x: 530, y: 260, r: 26 }, SWAP_PAD = { x: 614, y: 234, r: 18 }, BELL_PAD = { x: 484, y: 306, r: 20 }, HOLD_PAD = { x: 602, y: 222, r: 24 }, PAUSE_PAD = { x: 622, y: 18 };
const isPad = (d) => d.startsWith('pad'), over = (x, y, b) => Math.hypot(x - b.x, y - b.y) < b.r + 8;

export class Input {
  /** toGame converts page coordinates into game pixels. */
  constructor(target, toGame, onGesture) {
    this.devices = { keys: { queue: new Set(), held: new Map() }, numpad: { queue: new Set(), held: new Map() }, touch: { queue: new Set(), held: new Map() } };
    this.any = false;
    this.pointer = { x: -1, y: -1, moved: false, tapped: false, mouse: false, down: false };
    this.playing = false; // true while a level wants thumb controls
    this.armed = false; // true once there is a sabre to press a button for
    this.choosy = false; // true once there is somebody else to change into
    this.belled = false; // true once there is a reindeer to whistle for
    this.bucking = false; // true on the back of a wild one, when a fourth button is needed
    this.typing = false; // true while letters are letters, for writing a name
    this.typed = [];
    this.aiming = false; // true while a finger on the upper part of the picture points at something
    this.hole = null; // (x, y) => true where a finger belongs to a menu, not to the thumb controls
    this.aims = []; // where fingers have pointed this tick
    this.last = 'keys'; // whichever device player one touched last
    // Seats. While `split` is false every device steers player one.
    this.split = false;
    this.duo = false; // two players chosen from the menu, rather than one who is joined on the way
    this.first = 'keys';
    this.pads = []; // gamepads in the order they were picked up
    this.touch = { stick: null, jump: new Set(), tool: new Set() };
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      onGesture();
      if (this.typing && ((/^\p{L}$/u.test(e.key)) || e.key === '-' || e.key === 'Backspace')) { e.preventDefault(); this.typed.push(e.key.toUpperCase()); return; }
      const dev = e.code in NUMPAD ? 'numpad' : 'keys', a = NUMPAD[e.code] ?? MAIN[e.code];
      if (a) e.preventDefault();
      if (e.repeat) return;
      if (a) { this.press(dev, a); this.devices[dev].held.set(e.code, a); }
      if (!a?.includes('mute') && !a?.includes('full') && !/^(Shift|Tab|Caps|NumLock|F\d)/.test(e.code)) this.any = true;
    });
    addEventListener('keyup', (e) => { this.devices.keys.held.delete(e.code); this.devices.numpad.held.delete(e.code); });
    // Nothing may stay pressed when the window loses the keyboard
    const letGo = () => { this.devices.keys.held.clear(); this.devices.numpad.held.clear(); this.touch.stick = null; this.touch.jump.clear(); this.touch.tool.clear(); this.pointer.down = false; };
    addEventListener('blur', letGo);
    document.addEventListener('visibilitychange', letGo);

    const track = (e) => { const [x, y] = toGame(e.clientX, e.clientY); this.pointer.x = x; this.pointer.y = y; this.pointer.mouse = e.pointerType === 'mouse'; return [x, y]; };
    target.addEventListener('pointerdown', (e) => {
      this.pointer.down = true;
      if (e.pointerType === 'mouse') return;
      this.last = 'touch';
      const [x, y] = track(e);
      if (!this.playing || this.hole?.(x, y)) return;
      if (x > 588 && y < 44) { this.press('touch', ['start', 'bag']); return; }
      if (this.aiming && y < 212) this.aims.push([x, y]); // the left half steers as well
      if (x < 320) this.touch.stick = { id: e.pointerId, x0: x, y0: y, x, y };
      else if (!this.hole && over(x, y, ROLL_PAD)) this.press('touch', ['roll']);
      else if (this.bucking && over(x, y, HOLD_PAD)) this.press('touch', ['yellow']);
      else if (this.belled && over(x, y, BELL_PAD)) this.press('touch', ['deer']);
      else if (this.choosy && over(x, y, SWAP_PAD)) this.press('touch', ['swap', 'trade']);
      else if (this.armed && over(x, y, SABER_PAD)) { this.touch.tool.add(e.pointerId); this.press('touch', ['slash', 'tool']); }
      else if (!this.aiming || y >= 212) { this.touch.jump.add(e.pointerId); this.press('touch', ['jump', 'act']); }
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
    const release = (e) => { if (this.touch.stick?.id === e.pointerId) this.touch.stick = null; this.touch.jump.delete(e.pointerId); this.touch.tool.delete(e.pointerId); this.pointer.down = false; };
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
    let turned = 0; // a mouse wheel moves in notches, a touch pad in dribbles
    addEventListener('wheel', (e) => { turned = Math.sign(turned) === Math.sign(e.deltaY) ? turned + e.deltaY : e.deltaY; if (Math.abs(turned) > 45) { this.press('keys', [turned > 0 ? 'next' : 'prev']); turned = 0; } }, { passive: true });
    target.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  press(dev, actions) {
    for (const a of actions) this.devices[dev].queue.add(a);
    if (this.seatOf(dev) === 0) this.last = dev;
  }
  pollPads() {
    const here = [];
    for (const p of navigator.getGamepads?.() ?? []) {
      if (!p) continue;
      const id = `pad${p.index}`, now = new Map();
      here.push(id);
      for (const [i, list] of Object.entries(PAD)) if (p.buttons[i]?.pressed) now.set(i, list);
      if (p.axes[0] < -0.4) now.set('l', ['left']);
      if (p.axes[0] > 0.4) now.set('r', ['right']);
      if (p.axes[1] < -0.4) now.set('u', ['up']);
      if (p.axes[1] > 0.4) now.set('d', ['down']);
      const dev = (this.devices[id] ??= { queue: new Set(), held: new Map() }), was = dev.held;
      dev.held = now;
      for (const [k, list] of now) if (!was.has(k)) { if (!this.pads.includes(id)) this.pads.push(id); this.press(id, list); this.any = true; }
    }
    for (const id of Object.keys(this.devices)) if (isPad(id) && !here.includes(id)) { delete this.devices[id]; this.pads = this.pads.filter((d) => d !== id); }
  }
  // --- Who is holding what ---
  /** Everyone steers player one again. */
  join() { this.split = this.duo = false; }
  /** From now on there are two players; whatever player one is using stays theirs. */
  part(duo = false) {
    if (this.split) { this.duo ||= duo; return; }
    this.first = this.last;
    if (isPad(this.first)) this.pads = [this.first, ...this.pads.filter((d) => d !== this.first)]; else if (!duo) this.pads = [];
    this.split = true;
    this.duo = duo;
  }
  seatOf(dev) {
    if (!this.split) return 0;
    const padFirst = isPad(this.first), n = this.pads.length;
    if (dev === 'numpad') return 1;
    if (dev === 'keys' || dev === 'touch') return this.duo && padFirst && n < 2 ? 1 : 0;
    if (n > 1 && (padFirst || this.duo)) return dev === this.pads[0] ? 0 : 1;
    return padFirst ? 0 : 1; // a single gamepad goes to whoever is not at the keyboard
  }
  of(seat) { const all = Object.entries(this.devices); return (seat === undefined ? all : all.filter(([d]) => this.seatOf(d) === seat)).map(([, v]) => v); }
  /** 'keys', 'pad' or 'touch': which buttons to name in the hints. */
  get device() { return isPad(this.last) ? 'pad' : this.last === 'touch' ? 'touch' : 'keys'; }
  /** Name of what a seat is using, for the select screen. */
  label(seat) {
    const pads = this.pads.filter((d) => this.seatOf(d) === seat);
    if (pads.length) return 'GAMEPAD';
    return seat ? (this.seatOf('keys') === 1 ? 'KEYBOARD' : 'NUMPAD') : this.last === 'touch' ? 'TOUCH' : 'KEYBOARD';
  }

  hit(action, seat) { return this.of(seat).some((d) => d.queue.has(action)); }
  down(action, seat) {
    if ((action === 'jump' || action === 'tool') && this.touch[action].size && (seat === undefined || this.seatOf('touch') === seat)) return true;
    return this.of(seat).some((d) => { for (const list of d.held.values()) if (list.includes(action)) return true; return false; });
  }
  /** Did this seat press anything at all this tick? */
  busy(seat) { return this.of(seat).some((d) => d.queue.size > 0); }
  /** Direction, each axis from -1 to 1. */
  stick(seat) {
    const s = seat === undefined || this.seatOf('touch') === seat ? this.touch.stick : null, f = (d) => (Math.abs(d) < 7 ? 0 : Math.max(-1, Math.min(1, d / 22)));
    if (s) return { x: f(s.x - s.x0), y: f(s.y - s.y0) };
    const on = (a) => (this.down(a, seat) ? 1 : 0);
    return { x: on('right') - on('left'), y: on('down') - on('up') };
  }
  /** Everything a hero needs to know this tick. */
  ctl(seat) { return { ...this.stick(seat), jump: this.down('jump', seat), press: this.hit('jump', seat), roll: this.hit('roll', seat), slash: this.hit('slash', seat) }; }
  /** Forget this frame's presses. */
  clear() {
    for (const d of Object.values(this.devices)) d.queue.clear();
    this.any = false;
    this.pointer.moved = this.pointer.tapped = false;
    this.aims.length = this.typed.length = 0;
  }
}
