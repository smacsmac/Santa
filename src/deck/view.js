// The second half of the crossing is seen from the side. The boat keeps its
// place on the screen; heights are counted from the water: up is positive.
export const WL = 236, BX = 304; // waterline and middle of the boat on the screen
export const DEEP = -150; // as far down as the boat can go
export const FLOOR = -186; // the sand
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
/** Always the same "random" number from 0 to 1 for the same n. */
export const pick = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
