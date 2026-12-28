// Shared bench for the papers found away from the counter: loading, handwriting, bending sheets, dragging. Used by js/things/{stairs,order,socks,slip,vicar,admissions,receipt,spike,visitors,linelog}.js
import { el, clamp, lerp, ease } from './util.js';
import { ink, pen, line, cloud } from './paper2-ink.js';
export { ink, pen, line, cloud };

/** Canvas pixels per design pixel. */
export const Q = 2;
/** Whose writing is whose. Amos is the same man as on the backs of the cards. */
export const HAND = { amos: 'Mansalva', ivy: 'Square Peg', clerk: 'Hurricane', vicar: 'Bonheur Royale', colonel: 'Vujahday Script', capitals: 'Patrick Hand', vane: 'Lavishly Yours', signal: 'Moon Dance', knife: 'Amatic SC', till: 'IBM Plex Mono' };
const IMG = new URL('../img/paper2/', import.meta.url).href, CSS = new URL('../css/paper2.css', import.meta.url).href, pics = {};
let sheet = null;
/** Loads the stylesheet (once), the pictures named and the fonts named; resolves to { name: picture }. */
export async function prepare(names = [], fonts = []) {
  sheet ||= new Promise(ok => { const l = el('link', { rel: 'stylesheet', href: CSS }); l.onload = l.onerror = ok; document.head.append(l); });
  const load = n => pics[n] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode?.() ?? Promise.resolve()).then(() => ok(i), () => ok(i)); i.onerror = () => { delete pics[n]; no(new Error('picture ' + n)); }; i.src = IMG + (n.includes('.') ? n : n + '.webp'); });
  // The Vietnamese letters live in a file of their own, so ask for a few of each.
  const font = f => document.fonts.load(/^\d/.test(f) ? f.replace(/^(\d+) /, '$1 24px ') : `24px "${f}"`, 'Agạảđơưễỹ').catch(() => 0);
  const got = await Promise.all([...names.map(load), sheet, ...fonts.map(font)]); return Object.fromEntries(names.map((n, i) => [n, got[i]]));
}
/** A canvas of design size w x h, drawn at Q pixels to one. g.w and g.h are the design size. */
export function sheetOf(w, h, cls = '') {
  const c = el('canvas' + (cls ? '.' + cls : ''), { width: Math.round(w * Q), height: Math.round(h * Q) }); c.style.width = w + 'px'; c.style.height = h + 'px'; const g = c.getContext('2d'); g.scale(Q, Q); g.imageSmoothingQuality = 'high'; g.w = w; g.h = h; c.g = g; return c;
}
/** Lay one picture or canvas over g like ink on paper. */
export const over = (g, c, x = 0, y = 0, w = c.width / Q, h = c.height / Q, mode = 'multiply', a = 1) => { g.save(); g.globalCompositeOperation = mode; g.globalAlpha = a; g.drawImage(c, x, y, w, h); g.restore(); };
/** The soft shadow a sheet throws on whatever is behind it: a small blurred copy of its outline, stretched to size. */
export function shadowOf(c, spread = 10, tone = '6,6,12') {
  const w = c.width / Q, h = c.height / Q, m = spread * 2.5, k = Math.min(1, 90 / Math.max(w, h)) , W = Math.ceil((w + 2 * m) * k), H = Math.ceil((h + 2 * m) * k), s = el('canvas.p2shade', { width: W, height: H }), g = s.getContext('2d'); g.drawImage(c, m * k, m * k, w * k, h * k);
  const im = g.getImageData(0, 0, W, H), d = im.data, r = Math.max(1, Math.round(spread * k)); let a = new Float32Array(W * H), b = new Float32Array(W * H); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
  for (let pass = 0; pass < 6; pass++) { const dx = pass % 2, n = 2 * r + 1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0; for (let q = -r; q <= r; q++) { const X = dx ? x : x + q, Y = dx ? y + q : y; if (X >= 0 && Y >= 0 && X < W && Y < H) t += a[Y * W + X]; } b[y * W + x] = t / n; } [a, b] = [b, a]; }
  const [cr, cg, cb] = tone.split(',').map(Number); for (let i = 0; i < a.length; i++) { d[i * 4] = cr; d[i * 4 + 1] = cg; d[i * 4 + 2] = cb; d[i * 4 + 3] = a[i]; } g.putImageData(im, 0, 0); s.style.cssText = `left:${-m}px;top:${-m}px;width:${w + 2 * m}px;height:${h + 2 * m}px`; return s;
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Runs fn(0..1) over ms, resolves when done. */
export const tween = (ctx, ms, fn, curve = ease) => new Promise(ok => {
  if (window.__fast) { fn(1); return ok(); } if (calm()) ms = Math.min(ms, 160);
  let t = 0; const stop = ctx.every(dt => { t = Math.min(1, t + dt * 1000 / ms); fn(curve(t)); if (t >= 1) { stop(); ok(); } });
});
export const out = t => 1 - (1 - t) ** 3, back = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
/** A value that follows .to like something on a spring; call .step(dt), read .x. */
export const spring = (x = 0, stiff = 120, drag = 14) => ({ x, v: 0, to: x, step(dt) { const n = Math.ceil(dt / .012) || 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += (stiff * (this.to - this.x) - drag * this.v) * h; this.x += this.v * h; } return this.x; }, get still() { return Math.abs(this.v) < .002 && Math.abs(this.to - this.x) < .0008; } });
/** Pointer work on one element. start(e) may return false to leave the finger alone; move gets { dx, dy, x, y, vx, vy }; tap fires if the finger hardly moved. Coordinates are in the element's own (unscaled) pixels. */
export function grab(ctx, node, { start, move, end, tap }) {
  let id = null, a = null; const at = e => { const r = node.getBoundingClientRect(), k = r.width / (node.offsetWidth || r.width) || 1; return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k, sx: e.clientX, sy: e.clientY, k, t: e.timeStamp }; };
  node.style.touchAction = 'none'; node.style.cursor ||= 'pointer';
  ctx.on(node, 'pointerdown', e => { if (id !== null || e.button > 0) return; const p = at(e); if (start && start(p, e) === false) return; id = e.pointerId; a = { ...p, px: p.sx, py: p.sy, pt: p.t, vx: 0, vy: 0, far: 0 }; try { node.setPointerCapture(id); } catch { /* a made-up event in a test */ } e.preventDefault(); e.stopPropagation(); });
  ctx.on(node, 'pointermove', e => { if (e.pointerId !== id) return; const dt = Math.max(4, e.timeStamp - a.pt), dx = (e.clientX - a.sx) / a.k, dy = (e.clientY - a.sy) / a.k; a.vx = lerp(a.vx, (e.clientX - a.px) / a.k / dt * 1000, .5); a.vy = lerp(a.vy, (e.clientY - a.py) / a.k / dt * 1000, .5); a.px = e.clientX; a.py = e.clientY; a.pt = e.timeStamp; a.far = Math.max(a.far, Math.hypot(e.clientX - a.sx, e.clientY - a.sy)); if (a.far > 6) move?.({ dx, dy, x: a.x + dx, y: a.y + dy, vx: a.vx, vy: a.vy }, e); });
  const up = e => { if (e.pointerId !== id) return; id = null; const dx = (e.clientX - a.sx) / a.k, dy = (e.clientY - a.sy) / a.k, p = { dx, dy, x: a.x + dx, y: a.y + dy, vx: a.vx, vy: a.vy, far: a.far }; if (a.far <= 6 && e.type === 'pointerup' && tap) tap(p, e); else end?.(p, e); };
  ctx.on(node, 'pointerup', up); ctx.on(node, 'pointercancel', up);
}
/** Runs f now and whenever the free area changes: turning the phone, the narration growing. */
export function onArea(ctx, f) { let was = ''; const go = () => { const a = ctx.area(), k = [a.w, a.h, a.W, a.H].map(Math.round).join(); if (k !== was && !ctx.dead) { was = k; f(a); } }, ro = new ResizeObserver(go); ro.observe(ctx.root); const foot = ctx.root.querySelector('.foot'); if (foot) ro.observe(foot); go(); return () => ro.disconnect(); }

/** Draws a sheet bent in one direction, as thin slices in perspective with the light from the upper left.
 *  curve(u) gives [across, towards the viewer] for u 0..1 along the bend; along 'x': the sheet bends left to right (a page being turned), 'y': top to bottom (a letter unfolding).
 *  (cx, cy) is where across = 0 and the middle of the other side land on g. back: what is on the other face, as seen from behind. over(u): what lies on top when layers touch. */
export function bend(g, { front, back, w, h, curve, n = 80, cx = 0, cy = 0, eye = 1500, along = 'x', lamp = along === 'x' ? -.42 : -.5, deep = .62, flat = 1, over = null }) {
  const X = along === 'x', L = X ? w : h, M = X ? h : w, P = []; for (let i = 0; i <= n; i++) P.push(curve(i / n)); const S = [], ln = Math.hypot(lamp, .86);
  for (let i = 0; i < n; i++) { const [a, z] = P[i], [b, y] = P[i + 1], dx = b - a, dz = y - z, len = Math.hypot(dx, dz) || 1, s0 = eye / (eye - z), s1 = eye / (eye - y); S.push({ i, z: z + y + (over ? over((i + .5) / n) : 0), p: a * s0, q: b * s1, s: (s0 + s1) / 2, nx: -dz / len, nz: dx / len }); }
  S.sort((a, b) => a.z - b.z || a.i - b.i); const f0 = .86 / ln, done = new Uint8Array(n + 2);
  for (const s of S) {
    const face = s.q > s.p, img = face ? front : back || front, e = .6; let p = s.p, q = s.q; if (!img) continue; if (!face) [p, q] = [q, p];
    const nx = face ? s.nx : -s.nx, nz = Math.abs(s.nz), l = clamp((nx * lamp + nz * .86) / ln, 0, 1) / f0, u = face ? s.i / n : 1 - (s.i + 1) / n, side = M * s.s, iw = img.width, ih = img.height;
    if (done[s.i + (face ? 0 : 2)]) p -= e; if (done[s.i + (face ? 2 : 0)]) q += e; done[s.i + 1] = 1; if (q - p < .02) continue;      // lap over the neighbours already drawn, so no seam shows
    if (X) g.drawImage(img, u * iw, 0, iw / n, ih, cx + p, cy - side / 2, q - p, side); else g.drawImage(img, 0, u * ih, iw, ih / n, cx - side / 2, cy + p, side, q - p);
    const d = (l - 1) * deep * flat; if (Math.abs(d) > .006) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = d < 0 ? `rgba(24,16,20,${Math.min(.86, -d)})` : `rgba(255,250,236,${Math.min(.6, d * .8)})`; if (X) g.fillRect(cx + p, cy - side / 2 - 1, q - p, side + 2); else g.fillRect(cx - side / 2 - 1, cy + p, side + 2, q - p); g.restore(); }
  }
  return P;
}
/** Turns a list of [length, angle] pieces (angle in radians away from flat) into a curve for bend(): joints for folded letters, small steps for smooth curls. */
export function chain(total, angle, n = 80, from = 0) { const P = [[0, 0]]; let x = 0, z = 0; for (let i = 0; i < n; i++) { const a = angle((i + .5) / n); x += Math.cos(a) * total / n; z += Math.sin(a) * total / n; P.push([x, z]); } const k = clamp(from) * n, i = Math.floor(k), o = P[Math.min(n, i)]; return u => { const p = P[Math.round(u * n)]; return [p[0] - o[0], p[1] - o[1]]; }; }
