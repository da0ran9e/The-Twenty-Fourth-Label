// Writing by hand on a canvas: words are set out from a font, then the whole line is bent, pressed and soaked a little so that no two letters come out alike. Everything is seeded: the same words always look the same.
import { clamp, seeded } from './util.js';
const Q = 2;

/** Smooth random hills, -1..1, the same for the same seed. */
export function cloud(seed) {
  const r = seeded(seed), t = new Float32Array(16384); for (let i = 0; i < 16384; i++) t[i] = r() * 2 - 1;
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = xi & 127, b = xi + 1 & 127, c = (yi & 127) << 7, d = (yi + 1 & 127) << 7, p = t[a + c], q = t[b + c], s = t[a + d], w = t[b + d]; return p + (q - p) * u + (s - p + (p - q - s + w) * u) * v; };
}
const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
/** What different pens do. warp: how far letters are pushed about (px), wave: over what distance; press: thick and thin by pressure; bite: paper grain eating the edge; rim: darker outline where ink dries last; pool: slow light and dark; soft: blur (px); dry: gaps. */
export const PENS = {
  nib: { warp: .85, wave: 17, press: .13, bite: .12, rim: .42, pool: .34, soft: 0, dry: 0, gain: 2.1, bold: .1 },
  pencil: { warp: .8, wave: 15, press: .16, bite: .5, rim: 0, pool: .3, soft: .2, dry: .55, gain: 1.5, bold: .05 },
  carbon: { warp: .9, wave: 18, press: .17, bite: .34, rim: 0, pool: .4, soft: .75, dry: .34, gain: 1.5, bold: .2, halo: .2 },
  print: { warp: .22, wave: 40, press: .06, bite: .16, rim: .22, pool: .16, soft: 0, dry: .12, gain: 2.2, bold: .06 },
  till: { warp: .3, wave: 9, press: .14, bite: .3, rim: .1, pool: .45, soft: .25, dry: .5, gain: 1.7, bold: .12 }
};
/** Draws with paint(g) on an empty w x h sheet and returns it soaked into ink. color: [thin, thick]. Alpha of the drawing is shape; its green (255 full, less paler) is how much ink was on the pen. */
export function ink(w, h, paint, { kind = 'nib', color = ['#42528c', '#171d38'], seed = 1, ...more } = {}) {
  const o = { ...PENS[kind], ...more }, W = Math.ceil(w * Q), H = Math.ceil(h * Q), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.save(); g.scale(Q, Q); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; const back = paint(g); g.restore(); c.back = back;
  const im = g.getImageData(0, 0, W, H), d = im.data, N = W * H; let A = new Uint8ClampedArray(N); const D = new Uint8Array(N); for (let i = 0; i < N; i++) { A[i] = d[i * 4 + 3]; D[i] = d[i * 4 + 1]; d[i * 4 + 3] = 0; }
  if (o.soft) A = soften(A, W, H, o.soft * Q); const far = o.halo ? soften(A, W, H, 5 * Q) : null, C = 8, gw = Math.ceil(W / C), gh = Math.ceil(H / C), full = new Uint8Array((gw + 2) * (gh + 2));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (A[y * W + x] > 3 || far && far[y * W + x] > 3) { const q = ((y >> 3) + 1) * (gw + 2) + (x >> 3) + 1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) full[q + a * (gw + 2) + b] = 1; }
  const n1 = cloud(seed), n2 = cloud(seed + 11), n3 = cloud(seed + 23), n4 = cloud(seed + 31), lo = rgb(color[0]), hi = rgb(color[1]), k = 1 / (o.wave * Q), k2 = 2.7 * k, amp = o.warp * Q;
  const get = (X, Y) => { if (X < 0 || Y < 0 || X >= W - 1 || Y >= H - 1) return 0; const xi = X | 0, yi = Y | 0, u = X - xi, v = Y - yi, i = yi * W + xi; return (A[i] * (1 - u) + A[i + 1] * u) * (1 - v) + (A[i + W] * (1 - u) + A[i + W + 1] * u) * v; };
  for (let cy = 0; cy < gh; cy++) for (let cx = 0; cx < gw; cx++) {
    if (!full[(cy + 1) * (gw + 2) + cx + 1]) continue; const x1 = Math.min(W, cx * C + C), y1 = Math.min(H, cy * C + C);
    for (let y = cy * C; y < y1; y++) for (let x = cx * C; x < x1; x++) {
      const X = x + amp * (n1(x * k, y * k) + .45 * n1(x * k2 + 9, y * k2)), Y = y + amp * (n2(x * k, y * k) + .45 * n2(x * k2, y * k2 + 5)), a = get(X, Y) / 255, i = y * W + x, hz = far ? far[i] / 255 * o.halo : 0; if (a < .02 && hz < .01) continue;
      const g1 = n3(x * .62, y * .62), g2 = n3(x * .21 + 40, y * .21), slow = n4(x * .012, y * .02), t = .5 - o.bold - o.press * n4(x * .045 + 30, y * .045) + o.bite * g1 * .5;
      let m = clamp((a - t) * o.gain + .5); if (o.dry) m *= 1 - o.dry * clamp((g1 * .7 + g2 * .7 - .12) * 2.2); if (a < .06) m *= a / .06;
      const r = 2.2 * Q, rim = o.rim ? 1 - (get(X - r, Y) + get(X + r, Y) + get(X, Y - r) + get(X, Y + r)) / 1020 : 0, j = (Y | 0) * W + (X | 0), full1 = (D[j] || D[i] || 255) / 255, dens = clamp(full1 * (1 - o.pool * (.5 - .5 * slow) - o.rim * .5 + o.rim * rim * .9)), al = clamp(m * (.42 + .58 * dens) + hz * (1 - m) * (.7 + .5 * g2)), p = i * 4;
      d[p] = lo[0] + (hi[0] - lo[0]) * dens; d[p + 1] = lo[1] + (hi[1] - lo[1]) * dens; d[p + 2] = lo[2] + (hi[2] - lo[2]) * dens; d[p + 3] = al * 255;
    }
  }
  g.putImageData(im, 0, 0); return c;
}
/** Two quick box blurs of a single channel. Only the part of the sheet that has been drawn on is worked through, and row by row, because this is what takes longest on a slow machine. */
function soften(A, W, H, s) {
  const r = Math.max(1, Math.round(s * .8)), n = 2 * r + 1, m = 2 * r, out = new Uint8ClampedArray(W * H); let x0 = W, x1 = -1, y0 = -1, y1 = -1; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (A[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y0 < 0) y0 = y; y1 = y; } if (x1 < 0) return out;
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); const w = Math.min(W, x1 + m + 1) - x0, h = Math.min(H, y1 + m + 1) - y0, sum = new Float64Array(w); let a = new Float32Array(w * h), b = new Float32Array(w * h); for (let y = 0; y < h; y++) a.set(A.subarray((y + y0) * W + x0, (y + y0) * W + x0 + w), y * w);
  for (let k = 0; k < 2; k++) {
    for (let y = 0; y < h; y++) { let t = 0; const o = y * w; for (let x = -r; x < w; x++) { if (x + r < w) t += a[o + x + r]; if (x - r - 1 >= 0) t -= a[o + x - r - 1]; if (x >= 0) b[o + x] = t / n; } } [a, b] = [b, a]; sum.fill(0);
    for (let y = -r; y < h; y++) { if (y + r < h) { const o = (y + r) * w; for (let x = 0; x < w; x++) sum[x] += a[o + x]; } if (y - r - 1 >= 0) { const o = (y - r - 1) * w; for (let x = 0; x < w; x++) sum[x] -= a[o + x]; } if (y >= 0) { const o = y * w; for (let x = 0; x < w; x++) b[o + x] = sum[x] / n; } } [a, b] = [b, a];
  }
  for (let y = 0; y < h; y++) out.set(a.subarray(y * w, y * w + w), (y + y0) * W + x0); return out;
}

/** Splits *stress* and ~~struck~~ text into words: [{ t, em, no }]. */
export const words = s => { let em = false, no = false; const l = []; for (const p of s.normalize('NFC').split(/(\*|~~|\s+)/)) { if (p === '*') em = !em; else if (p === '~~') no = !no; else if (p && !/^\s+$/.test(p)) { const last = l.at(-1); if (last && l.glue) last.t += p; else l.push({ t: p, em, no }); } l.glue = false; } return l; };
/** Writes text with g in somebody's hand, wrapped to w. Returns { y, x, lines, marks, h }: where the pen stopped and the boxes of the stressed words.
 *  size, lead (line height in sizes), tilt (radians a word may lean), bob (baseline wander, in sizes), swell (size change), skew (shear), dip (words per penful), each (jitter letter by letter: for people who print), track (extra space between letters, px). */
export function pen(g, text, { x = 0, y = 0, w = 300, font, weight = 400, size = 24, lead = 1.25, seed = 1, tilt = .014, bob = .035, swell = .035, skew = 0, climb = 0, align = 'left', dip = 11, space = 1, each = 0, squeeze = 1, faint = .42, track = 0 } = {}) {
  const r = seeded(seed * 7919 + 13), n = () => r() + r() - 1; g.font = `${weight} ${size}px "${font}"`; g.textBaseline = 'alphabetic'; const gap = g.measureText('n n').width - g.measureText('nn').width + track * 2.4, W = words(text), rows = [[]]; let at = 0;
  for (const q of W) { q.w = g.measureText(q.t).width * squeeze + track * (q.t.length - 1); if (at && at + q.w > w) { rows.push([]); at = 0; } rows.at(-1).push(q); q.x = at; at += q.w + gap * space * (1 + .22 * n()); }
  const marks = []; let count = Math.floor(r() * dip), Y = y, X = x;
  for (const row of rows) {
    const long = row.at(-1).x + row.at(-1).w, off = align === 'center' ? (w - long) / 2 : align === 'right' ? w - long : 0, ph = r() * 6, slope = climb + .004 * n();
    for (const q of row) {
      const px = x + off + q.x, py = Y + Math.sin(ph + q.x / 70) * bob * size * .5 + n() * bob * size * .5 - (q.x + q.w / 2) * slope, k = 1 + swell * n(), wet = 1 - faint * (count++ % dip) / dip * (.75 + .5 * r()); g.save(); g.translate(px + q.w / 2, py); g.rotate(n() * tilt - slope); g.transform(squeeze, 0, -skew, 1, 0, 0); g.scale(k, k); g.fillStyle = `rgb(255,${Math.round(255 * wet)},0)`;
      const u = q.w / squeeze; if (each || track) { let i = 0; for (const ch of q.t) { const l = g.measureText(q.t.slice(0, i)).width, cw = g.measureText(ch).width; g.save(); g.translate(-u / 2 + l + i * track + cw / 2 + n() * each * size * .3, n() * each * size * .5); g.rotate(n() * each * .55); g.fillText(ch, -cw / 2, 0); g.restore(); i += ch.length; } } else g.fillText(q.t, -u / 2, 0);
      if (q.no) { g.lineWidth = size * .06; g.beginPath(); g.moveTo(-u / 2 - 2, -size * .2 + n() * 2); g.lineTo(u / 2 + 3, -size * .24 + n() * 2); g.stroke(); } g.restore(); if (q.em) marks.push({ x: px, y: py, w: q.w, size }); X = px + q.w;
    }
    Y += size * lead;
  }
  return { y: Y - size * lead, x: X, lines: rows.length, marks, h: (rows.length - 1) * size * lead };
}
/** A stroke of the pen through points [[x, y, width?], ...], thick and thin like a real nib. */
export function line(g, pts, width = 1.6, wet = 1) {
  const P = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < 10; k++) { const t = k / 10, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); P.push([f(0), f(1), (b[2] ?? 1) * (1 - t) + (c[2] ?? 1) * t]); } } P.push([...pts.at(-1).slice(0, 2), pts.at(-1)[2] ?? 1]);
  g.save(); g.strokeStyle = `rgb(255,${Math.round(255 * wet)},0)`; g.lineCap = 'round'; for (let i = 1; i < P.length; i++) { g.lineWidth = Math.max(.3, width * P[i][2]); g.beginPath(); g.moveTo(P[i - 1][0], P[i - 1][1]); g.lineTo(P[i][0], P[i][1]); g.stroke(); } g.restore();
}
/** Handwriting nobody could read: loops, humps and tails, for pages that are only there to be turned past. */
export function scrawl(g, x, y, w, size, seed, width = 1.3, wet = 1) {
  const r = seeded(seed * 31 + 7), u = (a, b) => a + r() * (b - a), end = x + w; let guard = 0;
  while (x < end && guard++ < 60) {
    const n = 2 + Math.floor(r() * 7), P = []; let X = x;
    for (let i = 0; i < n; i++) { const k = r(), s = size * u(.8, 1.12); if (k < .5) { P.push([X, y], [X + s * .12, y - s * .42], [X + s * .26, y - s * .4], [X + s * .34, y]); X += s * .38; } else if (k < .72) { P.push([X, y], [X + s * .22, y - s], [X + s * .1, y - s * 1.05], [X + s * .2, y]); X += s * .3; } else if (k < .86) { P.push([X + s * .3, y - s * .4], [X, y - s * .2], [X + s * .2, y], [X + s * .36, y - s * .3]); X += s * .4; } else { P.push([X, y - s * .3], [X + s * .26, y], [X + s * .1, y + s * .5], [X - s * .02, y + s * .3], [X + s * .32, y]); X += s * .38; } }
    if (X > end + size) break; line(g, P.map(p => [...p, u(.7, 1.15)]), width, wet * u(.7, 1)); x = X + size * u(.32, .62);
  }
}
