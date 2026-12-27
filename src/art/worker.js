// Background painter: same drawing code, but "canvases" are plain pixel buffers.
import { Pix } from '../core/pix.js';
import { steps } from './levelart.js';

const buffers = [];
Pix.prototype.canvas = function () { buffers.push(this.d.buffer); return { pixels: this.d.buffer, w: this.w, h: this.h }; };
const art = {};
steps.forEach((step, i) => { step(art); postMessage({ progress: (i + 1) / steps.length }); });
postMessage({ art }, [...new Set(buffers)]);
