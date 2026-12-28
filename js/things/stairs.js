// Four steps of a steep old stair, and somebody has had a penknife to every one of them.
import { el, clamp, seeded } from '../util.js';
import { prepare, sheetOf, tween, onArea, grab, pen, HAND, Q } from '../paper2.js';
const R = 176, D = 152, EYE = 860, N = 4;                                            // height and depth of a step; how far away the eye is

/** Cuts lines of text into a board: a picture of the grooves only, lit from above, with the splinters the knife left. */
function carve(w, h, rows, size, seed) {
  const c = sheetOf(w, h), g = c.g, r = seeded(seed), top = 34, step = (h - top - 14) / rows.length; g.fillStyle = g.strokeStyle = '#fff';
  rows.forEach((s, i) => pen(g, s, { font: HAND.knife, weight: 700, size, x: 0, y: top + step * (i + .5) + size * .33, w, align: 'center', each: .035, tilt: .016, bob: .035, swell: .05, track: 1.2, dip: 99, faint: 0, seed: seed + i }));
  const x0 = 0, W = c.width, H = c.height, im = g.getImageData(0, 0, W, H), d = im.data, at = (x, y) => d[(y * W + x) * 4 + 3];
  g.fillStyle = '#fff'; for (let n = 0, k = 0; n < 60000 && k < 210; n++) { const x = 4 + Math.floor(r() * (W - 8)), y = 4 + Math.floor(r() * (H - 8)); if (at(x, y) < 150 || at(x, y - 3) > 60 && at(x, y + 3) > 60 && at(x - 3, y) > 60 && at(x + 3, y) > 60) continue; k++; const L = 2 + r() * r() * 9, s = r() < .5 ? -1 : 1; g.globalAlpha = .35 + r() * .55; g.beginPath(); g.moveTo(x / Q, y / Q - .5); g.lineTo(x / Q + s * L, y / Q + (r() - .5) * .8); g.lineTo(x / Q, y / Q + .5); g.fill(); } g.globalAlpha = 1;
  const src = g.getImageData(0, 0, W, H).data; let a = new Float32Array(W * H), b = new Float32Array(W * H); for (let i = 0; i < a.length; i++) a[i] = src[i * 4 + 3] / 255;
  const soft = n => { for (let p = 0; p < 2; p++) { const s = p ? W : 1; for (let i = n * s; i < a.length - n * s; i++) { let t = 0; for (let q = -n; q <= n; q++) t += a[i + q * s]; b[i] = t / (2 * n + 1); } [a, b] = [b, a]; } }; soft(1); soft(2);
  for (let i = 0; i < a.length; i++) { const v = a[i], up = i >= 3 * W ? a[i - 3 * W] : 0, dn = i < a.length - 3 * W ? a[i + 3 * W] : 0, gy = dn - up + ((a[i + 2] || 0) - (a[i - 2] || 0)) * .35, dark = v * .74 + gy * .95, light = -gy * 1.25 - v * .30, o = i * 4; if (light > .02 && light > dark - .25) { d[o] = 255; d[o + 1] = 219; d[o + 2] = 168; d[o + 3] = Math.min(1, light) * 175; } else { d[o] = 20; d[o + 1] = 9; d[o + 2] = 3; d[o + 3] = clamp(dark) * 238; } }
  g.putImageData(im, 0, 0); return c;
}
/** One line, or two of about the same length, and the size at which they fit. */
const MEASURE = document.createElement('canvas').getContext('2d');
const split = (s, w, two) => { MEASURE.font = `700 100px "${HAND.knife}"`; const m = t => MEASURE.measureText(t).width + t.length * 3, k = s.split(' '); let best = [s]; if (two) { let low = 1e9; for (let i = 1; i < k.length; i++) { const p = [k.slice(0, i).join(' '), k.slice(i).join(' ')], x = Math.max(...p.map(m)); if (x < low) { low = x; best = p; } } } return [best, Math.min(two ? 62 : 78, w / Math.max(...best.map(m)) * 100)]; };

export default async function stairs(ctx) {
  const P = await prepare(['riser', 'tread'], ['700 ' + HAND.knife]), lines = ctx.T.stairs.paper.lines; if (ctx.dead) return {};
  const root = el('div.p2stairs'), flight = el('div.p2flight'), lamp = el('div.p2lamp'), glow = el('div.p2glow'); root.append(flight, lamp, glow); ctx.box.append(root);
  let step = 0, c = 0, busy = false, W = 0, k = 1, two = true, risers = [], parts = [];
  /** Paint riser i: bare wood, and the knife's work if there is a line for it. */
  const paint = i => { const n = risers[i], g = n.g, s = two ? .5 : 1, w = 1200 * s, h = 352 * s * (R / (352 * s)); g.clearRect(0, 0, W, R); g.save(); if (i & 1) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(P.riser, (W - Math.max(w, W)) / 2 + (two ? (i * 37 % 80) - 40 : 0), 0, Math.max(w, W), h); g.restore(); if (!lines[i]) return; const room = Math.min(W - 60, two ? 352 : 860), [rows, size] = split(ctx.tr(lines[i]), room, two); g.drawImage(carve(W, R, rows, size, 40 + i * 9), 0, 0, W, R); };
  const all = () => { paint(step); for (let i = -1; i < N; i++) if (i !== step) ctx.after(60 + Math.abs(i - step) * 160, () => risers[i] && paint(i)); };
  const build = () => {
    flight.replaceChildren(); parts = []; risers = [];
    const add = (node, z, t) => { const f = el('div.p2fog'); const box = el('div.p2plane'); box.append(node, f); box.style.cssText = t; flight.append(box); parts.push([f, z]); };
    for (let i = -1; i < N; i++) { const s = sheetOf(W, R); risers[i] = s; add(s, i, `left:${-W / 2}px;top:${-R / 2}px;width:${W}px;height:${R}px;transform:translate3d(0,${-i * R}px,${-i * D}px)`); }
    for (let i = -2; i < N; i++) { const deep = i === N - 1 ? D * 5 : D, s = sheetOf(W, deep), z = two ? .5 : 1, w = Math.max(1200 * z, W); s.g.save(); if (i & 1) { s.g.translate(W, 0); s.g.scale(-1, 1); } for (let y = deep; y > 0; y -= D) s.g.drawImage(P.tread, 0, y === deep ? 0 : 60, 1200, y === deep ? 300 : 240, (W - w) / 2, y - D, w, D); s.g.restore(); add(s, i + .5, `left:${-W / 2}px;top:0;width:${W}px;height:${deep}px;transform-origin:50% 0;transform:translate3d(0,${-i * R - R / 2}px,${-i * D - deep}px) rotateX(90deg)`); }
    for (const d of [-1, 1]) { const n = el('div.p2wall'); n.style.cssText = `left:0;top:${-R * 8}px;width:${D * 9}px;height:${R * 11}px;transform-origin:0 0;transform:translate3d(${d * W / 2}px,0,${D * 1.6}px) rotateY(90deg)`; flight.append(n); }
    all(); look();
  };
  const look = (sway = 0) => { flight.style.transform = `scale(${k}) translate3d(${sway * 9}px,${c * R - Math.abs(sway) * 7}px,${c * D}px) rotateZ(${sway * .5}deg)`; for (const [f, z] of parts) f.style.opacity = clamp((z - c) * .27 + (z - c > .2 ? .06 : 0), 0, .93); };
  const stop = onArea(ctx, a => { two = a.W < 700; k = two ? Math.min(1.5, a.W / 390) : Math.max(1, Math.min(a.W / 1100, a.H / 640)); const w = Math.ceil(a.W / k + 70), y = two ? .55 : .60; root.style.perspective = EYE * k + 'px'; root.style.perspectiveOrigin = `50% ${a.H * (y - .30)}px`; flight.style.top = a.H * y + 'px'; if (w !== W) { W = w; build(); } else look(); });
  const climb = async () => {
    if (busy) return; busy = true; ctx.A.fx('creak'); ctx.after(330, () => ctx.A.fx('step')); const from = c, side = step % 2 ? 1 : -1, last = step === N - 1; if (last) glow.style.opacity = 1;
    await tween(ctx, last ? 1150 : 820, v => { c = from + v; look(Math.sin(v * Math.PI) * side); }, t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)); c = ++step; look(); busy = false; if (last) { ctx.solve('top'); ctx.close(); }
  };
  grab(ctx, root, { end: p => { if (Math.abs(p.dy) > 24) climb(); }, tap: climb });
  ctx.plain(() => lines.slice(0, step + 1)); return { relang() { all(); }, close() { stop?.(); } };
}
