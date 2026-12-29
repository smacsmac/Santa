// The eye behind the boat: a camera about 30 degrees up, looking over the crew
// at the open sea. Positions are x (across), h (up) and z (ahead of the boat,
// which always sits at z = 0); one unit is one pixel at the boat.
export const HOR = 78, LIFT = 208, DEEP = 360, LANE = 104, BOW = 286; // horizon, height and distance of the eye, lane width, waterline of the boat
export const near = (z) => DEEP / (Math.max(z, -DEEP + 40) + DEEP);
export const FAR = 2600;

/** Where things end up on the screen. The sea bends gently from side to side as the boat changes course. */
export class View {
  constructor() { this.x = 0; this.bend = 0; this.bob = 0; this.turn = 0; }
  /** [x, y, scale] on the screen. */
  at(x, h, z) { const s = near(z); return [320 + (x - this.x) * s + this.curve(z), HOR + this.bob + (LIFT - h) * s, s]; }
  curve(z) { const q = Math.max(0, z) / 1000; return this.bend * q * q * near(z) * 320; }
  /** The other way round: which point on the water is under this pixel? */
  water(px, py) { const s = Math.max(0.09, (py - HOR - this.bob) / LIFT), z = DEEP / s - DEEP; return [(px - 320 - this.curve(z)) / s + this.x, z]; }
}
export const laneX = (i) => (i - 1) * LANE;
