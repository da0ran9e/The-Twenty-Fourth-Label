// Paper and lamplight: small painting helpers for the film. Everything soft is a ready-made picture that is only stretched, never blurred while the film runs.
import { seeded, TAU } from '../../util.js';
import { curve } from '../cut.js';
import { sheet } from '../stage.js';

export const INK = '#130908';
const kept = new Map(), FALL = [[0, 1], [.12, .86], [.28, .58], [.45, .32], [.62, .15], [.8, .045], [1, 0]];
/** A round soft spot of light. rgb: '255,220,150'. */
export const spot = rgb => { if (!kept.has(rgb)) { const c = sheet(96, 96), g = c.getContext('2d'), r = g.createRadialGradient(48, 48, 0, 48, 48, 48); for (const [u, a] of FALL) r.addColorStop(u, `rgba(${rgb},${a})`); g.fillStyle = r; g.fillRect(0, 0, 96, 96); kept.set(rgb, c); } return kept.get(rgb); };
export const glow = (g, x, y, r, rgb, a = 1, add = true, ry = r) => { if (a <= .004) return; const was = g.globalAlpha, op = g.globalCompositeOperation; if (add) g.globalCompositeOperation = 'lighter'; g.globalAlpha = was * Math.min(1, a); g.drawImage(spot(rgb), x - r, y - ry, r * 2, ry * 2); g.globalAlpha = was; g.globalCompositeOperation = op; };
export const fade = (g, x0, y0, x1, y1, ...stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([u, c]) => q.addColorStop(u, c)); return q; };
export const ring = (g, x, y, r, ...stops) => { const q = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([u, c]) => q.addColorStop(u, c)); return q; };
/** Fill a shape written in the short form of cut.js. */
export const cutout = (g, src, fill, line, w = .7) => { const p = new Path2D(curve(src)); if (fill) { g.fillStyle = fill; g.fill(p); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(p); } return p; };
/** The threads and flecks one sees in tissue paper held against a lamp. */
export function fibres(g, x, y, w, h, n = 260, seed = 5, a = .07) { const r = seeded(seed); g.save(); g.lineCap = 'round'; for (let i = 0; i < n; i++) { const X = x + r() * w, Y = y + r() * h, L = 4 + r() * 22, q = r() * TAU, b = (r() - .5) * 14; g.strokeStyle = r() < .55 ? `rgba(255,240,210,${a * (.5 + r())})` : `rgba(60,20,10,${a * (.4 + r())})`; g.lineWidth = .25 + r() * .55; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(q) * L * .5 - Math.sin(q) * b, Y + Math.sin(q) * L * .5 + Math.cos(q) * b, X + Math.cos(q) * L, Y + Math.sin(q) * L); g.stroke(); } g.restore(); }
/** A coloured paper chain hung between points. */
export function chain(g, pts, seed = 2, k = 1) { const r = seeded(seed), C = ['#d4472f', '#f2b93f', '#5f9150', '#5c8fc6', '#e98a7c']; let n = 0; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.round(L / (9 * k)); for (let j = 0; j < m; j++) { const u = j / m, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u + Math.sin(u * Math.PI) * L * .17; g.save(); g.translate(x, y); g.rotate((r() - .5) * 1.4 + (n % 2 ? 1.2 : 0)); g.strokeStyle = C[n++ % 5]; g.globalAlpha = .85; g.lineWidth = 2.5 * k; g.beginPath(); g.ellipse(0, 0, 6 * k, 3.7 * k, 0, 0, TAU); g.stroke(); g.restore(); } } }
/** Falling snow for the film, drawn over everything at two sizes. box: the piece of the world it fills. wind: centimetres a second. */
export class Flakes { constructor(n, box, o = {}) { const r = seeded(o.seed || 3); this.b = box; this.o = { wind: 0, fall: 46, size: 1, col: '#f4f8ff', ...o }; this.p = Array.from({ length: n }, () => [r(), r(), .35 + r(), r() * TAU]); this.dx = 0; this.dy = 0; }
  update(t, dt) { this.t = t; this.dx += this.o.wind * dt; this.dy += this.o.fall * dt; }
  draw(g, a = 1) { const [x, y, w, h] = this.b, o = this.o; g.fillStyle = o.col; g.globalAlpha = a; g.beginPath(); for (const [u, v, s, q] of this.p) { const X = x + (((u * w + this.dx * (.6 + s * .5)) % w) + w) % w + Math.sin(this.t * .8 + q) * 7, Y = y + (v * h + this.dy * (.5 + s * .6)) % h, R = s * 1.05 * o.size; if (o.streak) { g.moveTo(X, Y); g.ellipse(X, Y, R * o.streak, R * .55, Math.atan2(o.fall, o.wind), 0, TAU); } else { g.moveTo(X + R, Y); g.arc(X, Y, R, 0, TAU); } } g.fill(); g.globalAlpha = 1; } }
/** Steam and smoke: soft discs that rise, grow and thin out. */
export class Vapour { constructor(rgb = '255,236,224', o = {}) { this.rgb = rgb; this.o = { rise: 40, wind: -30, grow: 34, life: 3, size: 12, a: .5, ...o }; this.p = []; this.r = seeded(o.seed || 8); this.due = 0; }
  puff(t, x, y, vx = 0, vy = 0, k = 1) { this.p.push([t, x, y, vx + (this.r() - .5) * 14, vy + (this.r() - .5) * 10, k * (.7 + this.r() * .6)]); if (this.p.length > 90) this.p.shift(); }
  stream(t, dt, rate, x, y, vx, vy, k) { for (this.due += dt * rate; this.due > 1; this.due--) this.puff(t, x, y, vx, vy, k); }
  draw(g, t) { const o = this.o; for (const [t0, x, y, vx, vy, k] of this.p) { const a = t - t0; if (a < 0 || a > o.life) continue; const u = a / o.life, s = 1 - Math.exp(-a * 1.6), r = (o.size + o.grow * u) * k; glow(g, x + vx * s + o.wind * a, y + vy * s - o.rise * a * (.6 + .4 * u), r, this.rgb, o.a * Math.min(1, a * 5) * (1 - u) ** 1.4, false); } } }
/** The label that travels through the whole story, seen from a little way off: cream paper, corners cut, a line or two in ink. */
export function label(g, x, y, rot = 0, k = 1, o = {}) {
  g.save(); g.translate(x, y); if (o.shine) glow(g, 0, 0, 40 * k * (o.wide || 1), '255,226,150', o.shine); g.rotate(rot * Math.PI / 180); g.scale(k * (o.sx ?? 1), k); g.beginPath(); for (const [a, b] of [[-12, -4], [-8.6, -7.6], [12, -7.6], [12, 7.6], [-8.6, 7.6], [-12, 4]]) g.lineTo(a, b); g.closePath(); g.moveTo(-7.7, 0); g.arc(-9, 0, 1.3, 0, TAU, true); g.fillStyle = o.col || '#fff0c6'; g.fill();
  g.strokeStyle = '#3a2116'; g.lineWidth = .9; g.lineCap = 'round'; const words = (yy, a, b, u) => { if (u <= 0) return; g.beginPath(); const e = a + (b - a) * Math.min(1, u); for (let q = a; q <= e; q += .5) { const h = Math.sin(q * 3.1 + yy) * 1.05 + Math.sin(q * 1.37 + yy * 2) * .7; q === a ? g.moveTo(q, yy + h) : g.lineTo(q, yy + h); } g.stroke(); }; words(-3, -5, 8, o.one ?? 1); words(3, -5, 4.6, o.two ?? 1); g.restore();
}
