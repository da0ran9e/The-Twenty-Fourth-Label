// A page as numbers, two to a unit: how high each grain of the paper stands, how deep the pen once pressed through, how much graphite lies there and how hard it has been polished in.
// Graphite stays on the peaks and does not reach the grooves, unless it is pressed so hard or so often that everything fills up and shines.
import { el, clamp, seeded } from '../util.js';
import { canvas, write } from '../paper1.js';
const Q = 2, PW = 400, PH = 560, W = PW * Q, H = PH * Q, N = W * H, LEN = 27, WID = 8.5;          // the page in units; how much of the lead lies on it
const soft = (a, w, h, s) => { const b = new Float32Array(a.length), c = new Float32Array(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w; b[i + x] = (a[i + x] * 2 + a[i + (x + s) % w] + a[i + (x - s + w) % w]) / 4; } for (let y = 0; y < h; y++) { const u = ((y - s + h) % h) * w, d = ((y + s) % h) * w, i = y * w; for (let x = 0; x < w; x++) c[i + x] = (b[i + x] * 2 + b[u + x] + b[d + x]) / 4; } return c; };

/** The page that was torn out, laid out exactly as js/things/notebook.js writes it: times beside the red margin, the rest after it. */
export function lostPage(lines, heavy = 1) {
  const c = canvas(PW, PH, Q), o = { hand: 'crisp', size: 45, lh: 42, heavy }, span = []; let y = 149;
  lines.forEach((s, i) => { const [, t, rest] = /^(\S*\d\S*)?\s*([^]*)$/.exec(s), k = { ...o, seed: 71 + i * 7 }, y0 = y; if (t) write(c.g, t, 98, y, { ...k, align: 'right' }); y = write(c.g, rest, 116, y, { ...k, w: PW - 130 }).y; span.push([y0 - 32, y - 28]); }); return { c, span };
}
export function graphite() {
  const cv = el('canvas'); cv.width = W; cv.height = H; cv.style.cssText = `width:${PW}px;height:${PH}px`; const g = cv.getContext('2d'), M = new Float32Array(N), B = new Float32Array(N), base = new Float32Array(N), rel = new Float32Array(N), emb = new Float32Array(N); let cells = [], box = null;
  { // the tooth of the paper: fine grain, a little clotted, on a sheet that is not quite even
    const S = 512, R = seeded(24), raw = Float32Array.from({ length: S * S }, R), a = soft(raw, S, S, 1), b = soft(soft(a, S, S, 2), S, S, 4), f = soft(raw, S, S, 1).map((v, i) => v - b[i]), cl = soft(soft(soft(raw, S, S, 2), S, S, 4), S, S, 6); let sd = 0, sc = 0, mc = 0; for (const v of f) sd += v * v; sd = Math.sqrt(sd / f.length); for (const v of cl) mc += v; mc /= cl.length; for (const v of cl) sc += (v - mc) ** 2; sc = Math.sqrt(sc / cl.length);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const t = (y & 511) * S + ((x + (y >> 9) * 137) & 511); base[i] = f[t] / sd * .27 + (cl[t] - mc) / sc * .11 + .09 * Math.sin(x * .021 + 2 * Math.sin(y * .013)) + .07 * Math.sin(y * .034 + 1.7 * Math.sin(x * .017)); }
  }
  const streak = (() => { const R = seeded(7), n = 96, a = new Float32Array(n); let v = 1; for (let i = 0; i < n; i++) { v += (R() - .5) * .75 + (1 - v) * .35; const e = Math.min(1, Math.min(i, n - 1 - i) / 26); a[i] = clamp(v, .45, 1.6) * (.06 + 1.2 * e * e * (3 - 2 * e)) * (1.12 - .24 * i / n); } return a; })();
  /** Presses these lines into the paper. */
  function press(lines) {
    const { c, span } = lostPage(lines, 3.4), I = c.g.getImageData(0, 0, W, H).data; let a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = I[i * 4 + 3] / 255; a = soft(a, W, H, 1); const near = soft(a, W, H, 1), wide = soft(soft(near, W, H, 3), W, H, 4); const deep = new Float32Array(N);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const k = .98 + .16 * Math.sin(x * .047 + Math.sin(y * .05) * 2) * Math.sin(y * .061 + 1), d = Math.min(1, near[i] * 1.5) * k; deep[i] = d; rel[i] = -1.85 * d + .55 * Math.max(0, wide[i] - near[i] * .8); }
    for (let i = W + 1; i < N - W - 1; i++) { const x = i % W, y = i / W, p = clamp(.22 + .5 * Math.sin(x * .012 + Math.sin(y * .008) * 2.2) + .4 * Math.sin(y * .019 + x * .004), .1, 1); emb[i] = clamp((rel[i + 1 + W] - rel[i - 1 - W]) * .062 * p, -.07, .09); } cells = [];
    span.forEach(([y0, y1], n) => { for (let y = y0 * Q; y < y1 * Q; y += 26) for (let x = 124; x < W - 26; x += 26) { const core = [], bare = []; for (let j = y; j < y + 26 && j < H; j++) for (let k = x; k < x + 26; k++) { const i = j * W + k; if (deep[i] > .72) core.push(i); else if (wide[i] < .03) bare.push(i); } if (core.length > 22 && bare.length > 30) cells.push({ n, x, y, core: thin(core), bare: thin(bare), ok: false, stale: true }); } }); all();
  }
  const thin = a => a.filter((_, i) => i % Math.ceil(a.length / 40) === 0), dark = i => { const c = clamp((base[i] + rel[i] - .58 + .2 * B[i]) * 1.45 + .5), q = .6 * M[i] * c; return 1 - 1 / (1 + q + .5 * q * q); };
  // ---- drawing what changed
  function shade(x0, y0, x1, y1) {
    x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1)); if (x1 <= x0 || y1 <= y0) return; const I = g.createImageData(x1 - x0, y1 - y0), D = I.data;
    for (let y = y0, p = 0; y < y1; y++) for (let x = x0, i = y * W + x0; x < x1; x++, i++, p += 4) {
      const e = emb[i], m = M[i]; let d = 0, col = 0; if (m > .02) { const b = B[i]; let c = (base[i] + rel[i] - .58 + .2 * b) * 1.45 + .5; if (c > 0) { if (c > 1) c = 1; const q = .6 * m * c; d = 1 - 1 / (1 + q + .5 * q * q); col = 88 - 48 * d; if (b > 5.5) { const v = .5 + .5 * Math.cos((x * .42 + y * .9 - 330 + 26 * Math.sin(x * .013)) / 58), s = Math.min(1, (b - 5.5) / 4) * d; col += s * (84 * v * v * v * clamp(.62 + .5 * base[i] + (b - 9.6) * .17, .1, 1.3) - 19); } d *= .955; } }
      const a = e < 0 ? -e : e, A = 1 - (1 - a) * (1 - d); if (A < .004) continue; const v = (col * d + (e > 0 ? 255 : 34) * a * (1 - d)) / A; D[p] = v; D[p + 1] = v + .5; D[p + 2] = v + 5; D[p + 3] = A * 255;
    }
    g.putImageData(I, x0, y0);
  }
  const all = () => { box = null; shade(0, 0, W, H); cells.forEach(c => { c.stale = true; }); };
  const touch = (x0, y0, x1, y1) => { if (!box) box = [x0, y0, x1, y1]; else { box[0] = Math.min(box[0], x0); box[1] = Math.min(box[1], y0); box[2] = Math.max(box[2], x1); box[3] = Math.max(box[3], y1); } };
  /** The side of the lead goes from a to b (units), lying at angle ang; amount is what one pass leaves behind, polish how much of it is pressed in. */
  function stroke(ax, ay, bx, by, ang, amount, polish = 1) {
    const dx = (bx - ax) * Q, dy = (by - ay) * Q, len = Math.hypot(dx, dy); if (!len) return; const n = Math.ceil(len / 2.5), ca = Math.cos(ang), sa = Math.sin(ang), L = LEN * Q / 2, R = WID * Q / 2, ux = dx / len, uy = dy / len, chord = Math.min(2 * R / Math.max(.05, Math.abs(uy * ca - ux * sa)), 2 * L / Math.max(.05, Math.abs(ux * ca + uy * sa))), k = amount * (len / n) / chord, ex = Math.abs(ca) * L + Math.abs(sa) * R, ey = Math.abs(sa) * L + Math.abs(ca) * R, ks = 95 / (2 * L);
    for (let s = 1; s <= n; s++) {
      const cx = ax * Q + dx * s / n, cy = ay * Q + dy * s / n, x0 = Math.max(1, Math.ceil(cx - ex)), x1 = Math.min(W - 2, cx + ex), y0 = Math.max(1, Math.ceil(cy - ey)), y1 = Math.min(H - 2, cy + ey);
      for (let y = y0; y <= y1; y++) { const oy = y - cy; for (let x = x0, i = y * W + x0; x <= x1; x++, i++) { const ox = x - cx, v = oy * ca - ox * sa; if (v < -R || v > R) continue; const u = ox * ca + oy * sa; if (u < -L || u > L) continue; const f = k * streak[(u + L) * ks | 0] * (1 + .8 * ((base[i + 1] - base[i - 1]) * ux + (base[i + W] - base[i - W]) * uy)); if (f > 0) { const o = B[i], r = o > 7 ? (13.8 - o) / 6.8 : 1; M[i] += f * r; B[i] = o + f * polish * r; } } }
    }
    touch(Math.min(ax, bx) * Q - ex - 1, Math.min(ay, by) * Q - ey - 1, Math.max(ax, bx) * Q + ex + 2, Math.max(ay, by) * Q + ey + 2);
  }
  /** The rubber: takes it off in two or three passes and leaves a little of its own dirt. */
  function wipe(ax, ay, bx, by) {
    const dx = (bx - ax) * Q, dy = (by - ay) * Q, len = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(len / 5)), rx = 25 * Q, ry = 17 * Q, f = 1 - Math.exp(-len / n / 30);
    for (let s = 1; s <= n; s++) { const cx = ax * Q + dx * s / n, cy = ay * Q + dy * s / n, y1 = Math.min(H - 1, cy + ry); for (let y = Math.max(0, Math.ceil(cy - ry)); y <= y1; y++) { const h = rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2)), x1 = Math.min(W - 1, cx + h); for (let x = Math.max(0, Math.ceil(cx - h)), i = y * W + x; x <= x1; x++, i++) { const m = M[i] += (.16 - M[i]) * f; B[i] += ((m < .6 ? 1.2 : 2.4) - B[i]) * f * .85; } } }
    touch(Math.min(ax, bx) * Q - rx - 1, Math.min(ay, by) * Q - ry - 1, Math.max(ax, bx) * Q + rx + 2, Math.max(ay, by) * Q + ry + 2);
  }
  /** Draws what has changed since the last time. */
  function flush() { if (!box) return false; const [x0, y0, x1, y1] = box; for (const c of cells) if (c.x < x1 && c.x + 26 > x0 && c.y < y1 && c.y + 26 > y0) c.stale = true; box = null; shade(x0, y0, x1, y1); return true; }
  /** How much of each line could be read by now, 0..1. */
  function read() { const ok = [0, 0, 0, 0], of = [0, 0, 0, 0]; for (const c of cells) { if (c.stale) { let a = 0, b = 0; for (const i of c.core) a += dark(i); for (const i of c.bare) b += dark(i); a /= c.core.length; b /= c.bare.length; c.ok = b - a > .24 && a < .5; c.stale = false; } of[c.n]++; if (c.ok) ok[c.n]++; } return ok.map((v, i) => of[i] ? v / of[i] : 0); }
  return { cv, M, B, press, stroke, wipe, flush, read, all };
}
