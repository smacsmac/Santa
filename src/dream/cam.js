// Where one looks from. Follows gently, never through a hill, and keeps both fighters in the picture.
import { clamp, lerp, damp, turn, dampAngle, add, sub, mul, mad, mix3, norm, len, flat, step } from './math.js';

export class Cam {
  constructor(W) { this.W = W; this.yaw = 0; this.pitch = 0.2; this.dist = 4.8; this.reach = 4.8; this.at = [0, 0, 0]; this.eye = [0, 0, 0]; this.to = [0, 0, 0]; this.fov = 0.86; this.jolt = 0; this.bars = 0; this.cine = null; this.mix = 1; this.calm = 9; this.zoom = 1; this.clock = 0; this.side = 1; this.lift = 0; this.tight = 0; }
  shake(n) { if (!this.W.still) this.jolt = Math.min(0.8, Math.max(this.jolt, n)); }
  behind(hero) { this.yaw = hero.yaw + Math.PI; this.pitch = 0.16; this.at = add(hero.p, [0, 1.15, 0]); this.dist = this.reach = 4.8; this.lift = 0; }
  /** Show a scene: f(seconds) gives { eye, to, fov }. Without one, glide back to whoever is playing. */
  play(f, cut = false) { if (!f && this.cine) { this.back = { eye: [...this.eye], to: [...this.to], fov: this.fov }; this.mix = cut ? 1 : 0; } this.cine = f; this.t = 0; }
  step(dt, look, hero, foe, o = {}) {
    const W = this.W, moved = Math.hypot(look[0], look[1]) > 1e-4; this.clock += dt; this.calm = moved ? 0 : this.calm + dt; this.yaw -= look[0]; this.pitch = clamp(this.pitch + look[1], -0.5, 1.25);
    const u = Math.hypot(hero.v[0], hero.v[2]), soar = hero.state === 'soar', head = [hero.p[0], hero.p[1] + (hero.state === 'swim' ? 1.05 : 1.18), hero.p[2]]; let want = (soar ? 6 : 4.7) * this.zoom + clamp((u - 5.4) * 0.22, 0, 0.7), aim = head, fov = soar ? 1.0 : 0.86 + 0.1 * step(5.6, 8, u);
    if (foe) { // keep both of them in sight, him in front and the other one behind
      const d = sub(foe.p, hero.p), n = Math.hypot(d[0], d[2]), a = Math.atan2(-d[0], -d[2]); if (Math.abs(turn(a + 0.3 - this.yaw)) + 0.05 < Math.abs(turn(a - 0.3 - this.yaw))) this.side = 1; else if (Math.abs(turn(a - 0.3 - this.yaw)) + 0.05 < Math.abs(turn(a + 0.3 - this.yaw))) this.side = -1;
      this.yaw = dampAngle(this.yaw, a + this.side * lerp(0.66, 0.2, clamp((n - 1) / 6)), 5.5, dt); this.pitch = damp(this.pitch, 0.2 + clamp((3 - n) * 0.07, 0, 0.16) + foe.tall * 0.012, 4, dt); want = clamp(3.9 + n * 0.28 + foe.tall * 0.35, 4, 8.4); const g = hero.state === 'swim' ? 0.26 : 0.4; aim = [lerp(head[0], foe.p[0], g), lerp(head[1], foe.p[1] + foe.tall * 0.55, g), lerp(head[2], foe.p[2], g)]; fov = 0.84;
    } else if (o.guard) { this.yaw = dampAngle(this.yaw, hero.yaw + Math.PI, 7, dt); this.pitch = damp(this.pitch, 0.18, 5, dt); want = 4.1; } else if (o.near && this.calm > 0.7) { const b = o.near, d = sub(b.p, hero.p), n = Math.hypot(d[0], d[2]), a = turn(Math.atan2(-d[0], -d[2]) + this.side * 0.34 - this.yaw); this.yaw += Math.sin(a * 0.5) * 3.4 * dt; this.pitch = damp(this.pitch, 0.26, 2, dt); want = clamp(5 + n * 0.16, 5, 7.4); fov = 0.92; } else if (this.calm > 1.1 && u > 1) { const d = turn(hero.yaw + Math.PI - this.yaw); this.yaw += Math.sin(d) * (soar ? 1.5 : 0.85) * clamp(u / 5) * (Math.abs(d) > 2.6 ? 0.25 : 1) * dt; const down = W.ground.normal(hero.p[0], hero.p[2], 2), f = hero.fwd, slope = down[0] * f[0] + down[2] * f[2]; this.pitch = damp(this.pitch, soar ? 0.36 : clamp(0.15 + slope * 0.45, 0.02, 0.42), 1.1, dt); }
    this.aimed = this.aimed ? mix3(this.aimed, aim, 1 - Math.exp(-(foe ? 7 : 16) * dt)) : aim; const airy = ['air', 'hop', 'flip'].includes(hero.state); this.at[0] = damp(this.at[0], aim[0], foe ? 8 : 18, dt); this.at[2] = damp(this.at[2], aim[2], foe ? 8 : 18, dt); this.at[1] = damp(this.at[1], aim[1], airy ? 4.5 : soar ? 9 : 10, dt); if (Math.abs(this.at[1] - aim[1]) > 2.4) this.at[1] = aim[1] + Math.sign(this.at[1] - aim[1]) * 2.4;
    this.dist = damp(this.dist, want, 4, dt); 
    // Little room behind us? Then look from higher up.
    let free = this.room(this.pitch), lift = 0; if (free < 2.6) for (const up of [0.3, 0.6, 0.9]) { if (this.pitch + up > 1.3) break; const f = this.room(this.pitch + up); if (f > free + 0.7) { lift = up; if (f > 2.6) break; } }
    this.lift = damp(this.lift, lift, lift > this.lift ? 7 : 1.6, dt); const tilt = Math.min(1.3, this.pitch + this.lift), dir = this.away(tilt); if (this.lift > 0.01) free = this.room(tilt);
    // A wall right behind us: step to the side where there is more room.
    if (free < (this.tight > 0.3 ? 3.7 : 1.9) && !foe && this.calm > 0.5) { this.tight += dt; if (this.tight > 0.3) { const at = (o) => this.room(tilt, this.yaw + o), l = Math.max(at(0.5), at(1), at(1.5)), r = Math.max(at(-0.5), at(-1), at(-1.5)); if (Math.max(l, r) > free + 0.5) this.yaw += (l > r ? 2.4 : -2.4) * dt; } } else this.tight = 0;
    this.reach = free < this.reach ? damp(this.reach, free, 22, dt) : damp(this.reach, free, 3.2, dt); let eye = mad(this.at, dir, this.reach), to = this.at, f = fov; const low = Math.max(W.ground.heightAt(...eye) + 0.24, 0.1), high = W.ground.under(...eye) ? W.ground.ceiling(eye[0], eye[2]) - 0.2 : 1e9; if (eye[1] < low || eye[1] > high) eye = [eye[0], Math.max(low, Math.min(high, eye[1])), eye[2]];
    this.view = damp(this.view ?? fov, f, 4, dt); f = this.view; if (this.cine) { this.t += dt; const s = this.cine(this.t); eye = [s.eye[0], Math.max(s.eye[1], W.ground.heightAt(...s.eye) + 0.12), s.eye[2]]; to = s.to; f = s.fov ?? 0.8; } else if (this.mix < 1) { const p = sub(this.back.eye, head), q = sub(eye, head), a = Math.atan2(p[0], p[2]), w = turn(Math.atan2(q[0], q[2]) - a); this.mix = Math.min(1, this.mix + dt / (1.15 + 0.22 * Math.abs(w))); const k = step(0, 1, this.mix); eye = this.round(head, p, q, a, w, k); to = mix3(this.back.to, to, k); f = lerp(this.back.fov, f, k); }
    this.bars = damp(this.bars, foe || this.cine ? 1 : 0, 7, dt); this.eye = eye; this.to = to; this.fov = f; this.jolt = Math.max(0, this.jolt - dt * 2.2); const j = this.jolt * this.jolt * 0.55, c = this.clock * 43; this.shown = { eye: add(eye, [Math.sin(c) * j, Math.cos(c * 1.3) * j, Math.sin(c * 0.8) * j]), to: add(to, [Math.sin(c * 1.1 + 2) * j, Math.cos(c * 0.9) * j, 0]), fov: f };
  }
  away(pitch, yaw = this.yaw) { const c = Math.cos(pitch); return [Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c]; }
  /** How far one can step back before there is a hill, a stone or the water in the way. */
  room(pitch, yaw) {
    const { W } = this, dir = this.away(pitch, yaw), inside = W.ground.under(...this.at);
    for (let d = 0.5; d <= this.dist + 0.3; d += 0.25) { const q = mad(this.at, dir, d), floor = W.ground.heightAt(...q); if (q[1] < (floor < -0.16 ? 0.12 : floor + 0.28) || (inside && q[1] > W.ground.ceiling(q[0], q[2]) - 0.3)) return Math.max(1.1, d - 0.35); for (const [x, z, r, top] of W.solid.at(q[0], q[2])) { if (r <= 0.45 || q[1] >= top + 0.1) continue; const e = Math.hypot(q[0] - x, q[2] - z); if (e < r + 0.18 || (e < 1.35 * r - 0.17 && e < Math.hypot(this.at[0] - x, this.at[2] - z))) return Math.max(1.1, d - 0.4); } } // large things have corners
    return this.dist;
  }
  /** From p to q the way around somebody, never straight through them. */
  round(c, p, q, a, w, k) { const r = lerp(Math.hypot(p[0], p[2]), Math.hypot(q[0], q[2]), k), x = c[0] + Math.sin(a + w * k) * r, z = c[2] + Math.cos(a + w * k) * r; const y = c[1] + lerp(p[1], q[1], k); return [x, Math.max(y, this.W.ground.heightAt(x, y, z) + 0.3), z]; }
  get flatForward() { if (!this.cine) return [-Math.sin(this.yaw), 0, -Math.cos(this.yaw)]; const d = sub(this.to, this.eye), n = Math.hypot(d[0], d[2]) || 1; return [d[0] / n, 0, d[2] / n]; }
}
