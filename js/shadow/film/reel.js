// The projector: one canvas, a camera that moves over sheets of paper at different distances, fades, and the order of the scenes.
// All places are in centimetres, floor at y = 0, up is minus y, as for the puppets.
import { clamp } from '../../util.js';
import { Track } from '../track.js';
import { Puppet } from '../puppet.js';
import * as cast from '../people.js';
import { sheet } from '../stage.js';
import { INK } from './paint.js';

/** One scene: its people, its painted sheets, its things to do at a time. make(S) returns { base, cam, update, draw }. */
class Scene {
  constructor(F, make) { this.F = F; this.cast = []; this.todo = []; this.jobs = []; this.camP = this.camL = null; Object.assign(this, make(this)); const [P, L] = this.base; this.camP = new Track(P); this.camL = new Track(L); for (const [t, d, p, l, e] of this.cam) { this.camP.add(t, d, p, e); this.camL.add(t, d, l, e); } this.todo.sort((a, b) => a[0] - b[0]); }
  puppet(who, v = {}, o = {}) { const p = new Puppet(typeof who === 'string' ? cast[who](o) : who, v); if (who === 'pony') p.extra.push(cast.trot); this.cast.push(p); return p; }
  on(t, fn) { this.todo.push([t, fn]); if (this.camP) this.todo.sort((a, b) => a[0] - b[0]); }
  fx(t, name, o) { this.on(t, () => this.F.fx(name, o)); }
  /** Something slow that can be made before the scene begins, a little at a time. */
  job(fn) { this.jobs.push(fn); }
  /** A sheet of paper, painted once: x, y, w, h in centimetres, px pixels to a centimetre, f how far away (1 with the actors, 0 never moves). */
  layer({ x, y, w, h, px = 1, f = 1, paint }) { let c = null; const F = this.F, make = () => { if (c) return; c = sheet(w * px, h * px); const g = c.getContext('2d'); g.scale(px, px); g.translate(-x, -y); paint(g); }; this.jobs.push(make); return { draw(g, a = 1, dx = 0, dy = 0) { make(); F.view(g, f); g.globalAlpha = a; g.drawImage(c, x + dx, y + dy, w, h); g.globalAlpha = 1; } }; }
  /** Do a little of the painting that is still to do; true when all is ready. */
  work(ms) { const t = performance.now(); while (this.jobs.length) { this.jobs.shift()(); if (performance.now() - t > ms) break; } return !this.jobs.length; }
}
export class Reel {
  /** scenes: [[from second, make, colour of the fade into it]]; end: length in seconds. */
  constructor({ w, h, dpr = 1, fx, T, scenes, end }) { this.canvas = sheet(1, 1); this.g = this.canvas.getContext('2d', { alpha: false }); this.stage = sheet(1, 1); this.a = this.stage.getContext('2d'); this.fx = fx || (() => {}); this.T = T; this.list = scenes; this.end = end; this.t = 0; this.i = 0; this.size(w, h, dpr); this.now = new Scene(this, scenes[0][1]); this.next = null; this.vig = sheet(128, 128); const v = this.vig.getContext('2d'), q = v.createRadialGradient(64, 64, 26, 64, 64, 92); q.addColorStop(0, 'rgba(12,5,4,0)'); q.addColorStop(.55, 'rgba(12,5,4,.2)'); q.addColorStop(1, 'rgba(12,5,4,.86)'); v.fillStyle = q; v.fillRect(0, 0, 128, 128); }
  size(w, h, dpr = 1) { this.W = this.canvas.width = this.stage.width = Math.max(2, Math.round(w * dpr)); this.H = this.canvas.height = this.stage.height = Math.max(2, Math.round(h * dpr)); const a = w / h; this.wide = clamp((a - .462) / 1.257); this.over = Math.max(1, a / 1.72); }
  /** A framing [x, y, width] between the one for a phone and the one for a wide screen. */
  frame(P, L) { const a = this.wide; return [P[0] + (L[0] - P[0]) * a, P[1] + (L[1] - P[1]) * a, P[2] * (L[2] / P[2]) ** a * this.over]; }
  view(g, f = 1) { const c = this.cam, b = this.base, s = this.W / (b[2] * (c[2] / b[2]) ** f); g.setTransform(s, 0, 0, s, this.W / 2 - (b[0] + (c[0] - b[0]) * f) * s, this.H / 2 - (b[1] + (c[1] - b[1]) * f) * s); return s; }
  /** Paper people go on a sheet of their own, so that the slits in them are real. o: ink, tint, f, gap, shade: a function that may wash light over them. */
  actors(list, o = {}) { const a = this.a, g = this.g; a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.globalAlpha = 1; a.clearRect(0, 0, this.W, this.H); this.view(a, o.f ?? 1); const look = { ink: o.ink || INK, gap: o.gap ?? .9, line: .45, tint: o.tint, snow: '#eef4fb' }; for (const p of list) { if (!p || p.off) continue; a.save(); if (p.alpha !== undefined) a.globalAlpha = p.alpha; p.draw(a, look, this.t); a.restore(); } if (o.shade) { a.save(); a.globalCompositeOperation = 'source-atop'; o.shade(a); a.restore(); } g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.stage, 0, 0); }
  /** For the test page: begin at scene i. */
  jump(i) { this.i = i; this.t = this.list[i][0]; this.now = new Scene(this, this.list[i][1]); this.next = null; }
  update(dt) {
    const t = this.t += dt, L = this.list; if (this.i < L.length - 1) { const at = L[this.i + 1][0]; if (!this.next && t > at - 5) this.next = new Scene(this, L[this.i + 1][1]); this.next?.work(3); if (t >= at) { this.now.end?.(); this.now = this.next; this.next = null; this.i++; } }
    const S = this.now; S.work(6); while (S.todo.length && S.todo[0][0] <= t) S.todo.shift()[1](); for (const p of S.cast) p.update(t, dt); S.update?.(t, dt);
  }
  draw() {
    const g = this.g, S = this.now, t = this.t, { W, H } = this; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; this.base = this.frame(...S.base); this.cam = this.frame(S.camP.num(t), S.camL.num(t)); S.draw(g, t); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.globalAlpha = S.dark ?? 1; g.drawImage(this.vig, 0, 0, W, H); g.globalAlpha = 1;
    // fades: out over the last .8 s of a scene, in over the first .9 s of the next
    const L = this.list, [a, , c] = L[this.i], n = L[this.i + 1], k = Math.max(clamp(1 - (t - a) / (this.i ? .9 : 1.6)), n ? clamp(1 - (n[0] - t) / .8) : clamp(1 - (this.end - t) / 1.8)); if (k > .003 && !(n && n[0] - t < .8 && !n[2]) && !(this.i && !c && t - a < .9)) { g.globalAlpha = k * k * (3 - 2 * k); g.fillStyle = n && n[0] - t < .8 ? n[2] : this.i ? c : '#080403'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
}
