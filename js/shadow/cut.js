// Scissors: short lists of points become smooth SVG path data, and small sums used by every puppet.
import { clamp } from '../util.js';

/** curve('0,0 10,-5 20,0!') gives SVG path data that runs smoothly through the points. '!' marks a sharp corner, '|' starts another piece, '~' at the start of a piece leaves it open. k, ox, oy scale and move it. */
export function curve(src, k = 1, ox = 0, oy = 0) {
  return src.split('|').map(piece => {
    const open = piece.includes('~'), P = piece.replace('~', '').trim().split(/\s+/).map(t => { const [x, y] = t.replace('!', '').split(',').map(Number); return { x: x * k + ox, y: y * k + oy, c: t.endsWith('!') }; });
    return spline(P, open);
  }).join('');
}
const r2 = v => Math.round(v * 100) / 100;
/** Smooth path data through points {x, y, c}; c is a corner. The tangent leans towards the nearer neighbour, so round things stay round. */
export function spline(P, open = false) {
  const n = P.length; if (n < 2) return ''; const seg = [];
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b.x - a.x, b.y - a.y) || 1e-6; seg.push({ x: (b.x - a.x) / l, y: (b.y - a.y) / l, l }); }
  const tan = P.map((p, i) => { const s = seg[(i - 1 + n) % n], e = seg[i]; if (p.c || (open && (i === 0 || i === n - 1))) return null; const x = s.x * e.l + e.x * s.l, y = s.y * e.l + e.y * s.l, l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; });
  let d = `M${r2(P[0].x)} ${r2(P[0].y)}`; const m = open ? n - 1 : n;
  for (let i = 0; i < m; i++) { const a = P[i], j = (i + 1) % n, b = P[j], s = seg[i], h = s.l * .37, u = tan[i] || s, v = tan[j] || s; d += u === s && v === s ? `L${r2(b.x)} ${r2(b.y)}` : `C${r2(a.x + u.x * h)} ${r2(a.y + u.y * h)} ${r2(b.x - v.x * h)} ${r2(b.y - v.y * h)} ${r2(b.x)} ${r2(b.y)}`; }
  return d + (open ? '' : 'Z');
}
/** A shape to cut out: body, plus details that let the light through (holes) and hairline cuts (lines). */
export const cut = (src, { k = 1, x = 0, y = 0, holes, lines } = {}) => { const f = s => new Path2D(curve(s, k, x, y)); return { p: src ? f(src) : null, holes: holes ? f(holes) : null, lines: lines ? f(lines) : null }; };
/** Path data for a dot, a row of dots, a ring of lace. */
export const dot = (x, y, r) => `M${r2(x - r)} ${r2(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
export const dots = list => list.map(([x, y, r]) => dot(x, y, r)).join('');
/** A sleeve or a leg hanging from (x, y): width w0 at the top, w1 at the bottom, round at both ends. bulge fattens the middle. */
export function limb(x, y, len, w0, w1, bulge = 0, flat = false) {
  const a = w0 / 2, b = w1 / 2, m = (a + b) / 2 + bulge, P = [{ x: x - a, y }, { x: x - a * .72, y: y - a * .72 }, { x, y: y - a }, { x: x + a * .72, y: y - a * .72 }, { x: x + a, y }, { x: x + m, y: y + len * .5 }];
  if (flat) P.push({ x: x + b, y: y + len, c: true }, { x: x - b, y: y + len, c: true }); else P.push({ x: x + b, y: y + len }, { x: x + b * .72, y: y + len + b * .72 }, { x, y: y + len + b }, { x: x - b * .72, y: y + len + b * .72 }, { x: x - b, y: y + len });
  P.push({ x: x - m, y: y + len * .5 }); return spline(P);
}
export const D = Math.PI / 180;
// 2-D matrices as [a, b, c, d, e, f], the order canvas uses.
export const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
export const put = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
export const inv = m => { const d = m[0] * m[3] - m[1] * m[2] || 1e-6; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
/** Turn by r degrees (clockwise on screen) and scale about (x, y), after moving that point by (dx, dy). */
export const about = (x, y, r, dx = 0, dy = 0, sx = 1, sy = 1) => { const c = Math.cos(r * D), s = Math.sin(r * D), a = c * sx, b = s * sx, e = -s * sy, f = c * sy; return [a, b, e, f, x + dx - a * x - e * y, y + dy - b * x - f * y]; };
/** Timing curves. io: slow in and out. o: arrives softly. i: gathers speed. b: goes a little too far and settles. a: draws back first, then goes too far and settles. s: springs. l: even. */
export const EASE = {
  l: u => u, i: u => u * u * u, o: u => 1 - (1 - u) ** 3, io: u => u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2, q: u => u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2, h: u => u >= 1 ? 1 : 0,
  b: u => { const c = 1.55; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; }, a: u => { const c = 2.1; return u < .5 ? ((2 * u) ** 2 * ((c + 1) * 2 * u - c)) / 2 : ((2 * u - 2) ** 2 * ((c + 1) * (u * 2 - 2) + c) + 2) / 2; },
  s: u => u >= 1 ? 1 : 1 - Math.exp(-6.2 * u) * Math.cos(u * 15), f: u => 1 - (1 - u) ** 5, g: u => u * u
};
/** Smooth wandering between -1 and 1, the same every time for the same seed. */
export const wander = (t, seed = 0) => (Math.sin(t * 1.13 + seed * 7.1) + Math.sin(t * 2.31 + seed * 3.7) * .6 + Math.sin(t * .47 + seed * 11.3) * .8) / 2.4;
/** 0 to 1 to 0 across [a, b], with soft shoulders of width w. */
export const bump = (t, a, b, w = .2) => clamp(Math.min((t - a) / w, (b - t) / w));
