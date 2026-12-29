// The second half of the crossing is seen from the side, and from further away
// than the rest of the game. The boat keeps its place on the screen; heights are
// counted from the water: up is positive.
export const VW = 960, VH = 540, NEAR = VW / 640; // size of the picture, and how much closer the first half was
export const WL = 330, BX = 400; // waterline and middle of the boat in it
export const DEEP = -150; // as far down as the boat can go
export const FLOOR = -186; // the sand
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
/** Always the same "random" number from 0 to 1 for the same n. */
export const pick = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
