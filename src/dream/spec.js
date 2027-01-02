// Measures of everybody who walks through the dream; shared by the workshop and the game.
import { build } from './rig.js';

export const SANTA = build();
export const PENGUIN = build({ k: 0.8, holds: true, hips: [0, 0.27, 0], spine: [0, 0.34, 0], chest: [0, 0.46, 0], head: [0, 0.74, 0.01], hip: [0.1, 0.24, 0], thigh: 0.1, shin: 0.09, ankle: 0.05, arm: [0.235, 0.6, 0], upper: 0.13, fore: 0.12, out: [0.62, -0.78, 0.05], hat: [[0.13, 1.13, -0.16], [0.2, 1.05, -0.24], [0.24, 0.94, -0.27]], beard: [0, 0.8, 0.1], eye: [0.088, 0.945, 0.2], brow: [0.09, 1.03, 0.205], mouth: [0, 0.86, 0.27], pack: [0, 0.5, -0.2], tail: [0, 0.22, -0.24] });
export const BIG = 1.3, Y = (y) => (y - 1.57) * BIG + 1.49;
export const CRACKER = build({ k: 1.75, jaw: true, hips: [0, 0.86, 0], spine: [0, 1.0, 0], chest: [0, 1.2, 0], head: [0, 1.5, 0], hip: [0.135, 0.84, 0], thigh: 0.37, shin: 0.35, ankle: 0.12, arm: [0.35, 1.46, 0], upper: 0.3, fore: 0.28, out: [0.3, -0.95, 0.06], hat: [[0, Y(2.36), 0.15], [0, Y(2.48), 0.18], [0, Y(2.6), 0.15]], beard: [0, Y(1.6), 0.2], eye: [0.09 * BIG, Y(1.845), 0.185 * BIG], brow: [0.095 * BIG, Y(1.925), 0.19 * BIG], mouth: [0, Y(1.7), 0.06], pack: [0, 1.25, -0.22], tail: [0, 0.8, -0.2] });
/** Slim, and a little smaller; the tip of her hat and her braid sway behind her. */
export const PLUM = build({ hip: [0.098, 0.4, 0], arm: [0.182, 0.785, 0], hat: [[-0.02, 1.43, -0.1], [-0.04, 1.5, -0.27], [-0.05, 1.4, -0.43]], braid: true, beard: [0.13, 1.0, -0.19], tail: [0.1, 0.84, -0.13] });
/** As slim as an elf. What sways behind her is no hat, but a long plait: it hangs. */
export const PRINCESS = build({ hangs: true, hip: [0.096, 0.4, 0], arm: [0.18, 0.785, 0], hat: [[0.165, 0.985, -0.185], [0.225, 0.81, -0.235], [0.245, 0.65, -0.235]] });
export const BODY = { plum: PLUM, princess: PRINCESS, santa: SANTA, penguin: PENGUIN, chief: PENGUIN, cracker: CRACKER, knight: CRACKER };
