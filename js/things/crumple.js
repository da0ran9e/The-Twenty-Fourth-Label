// A ball of paper from behind the radiator. Rub it and it opens, fold by fold, then goes on being creased. Dot's list of who sounds like what.
// The ball is the real sheet, folded 71 times: each fold turns whatever sticks out past a plane back inside. Opening it undoes the folds from the last to the first.
import { stage, sheet, ground, spring, finger, canvas, picsOf, faces, texture, paperMat, write, pencilled, lay } from '../paper1.js';
import { clamp } from '../util.js';
const W = 340, H = 460, NX = 66, NY = 90, N = 71;
const rn = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
/** The folds, the same sum as folds() in build/paper1tex.py. [normal x, y, z, distance, how much of a crease stays, direction the paper swings through x, y, z] */
const FOLDS = Array.from({ length: N }, (_, i) => {
  const first = i < 7, a = first ? i * 2.4 + rn(i, 1) * .5 : i * 2.39996 + rn(i, 1), z = first ? -(.30 + .45 * rn(i, 2)) : 1 - 2 * rn(i, 3), R = first ? [190, 170, 150, 135, 120, 108, 98][i] : i < 23 ? 92 - (i - 7) * 2 : 58 - (i - 23) * .23, q = Math.sqrt(1 - z * z), x = q * Math.cos(a), y = q * Math.sin(a);
  return [x, y, z, R, (rn(i, 4) > .5 ? 1 : -1) * (.5 + .5 * rn(i, 5)) * (first ? .6 : 1), -z * x / q, -z * y / q, q];
});
/** How the opened sheet stays rumpled: a height for every point of the mesh, the slow part taken out. */
function rumple() {
  const n = NX + 1, m = NY + 1, h = new Float32Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { let x = (i / NX - .5) * W, y = (.5 - j / NY) * H, z = 0, s = 0; for (const f of FOLDS) { const d = x * f[0] + y * f[1] + z * f[2] - f[3]; if (d > 0) { s += d * f[4]; x -= 2 * d * f[0]; y -= 2 * d * f[1]; z -= 2 * d * f[2]; } } h[j * n + i] = s; }
  let low = h.slice(); const pass = (a, sx, sy) => { const o = new Float32Array(a.length), r = 5; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { let t = 0; for (let k = -r; k <= r; k++) t += a[clamp(j + k * sy, 0, m - 1) * n + clamp(i + k * sx, 0, n - 1)]; o[j * n + i] = t / (2 * r + 1); } return o; }; for (let k = 0; k < 2; k++) low = pass(pass(low, 1, 0), 0, 1);
  let q = 0; for (let i = 0; i < h.length; i++) { h[i] -= low[i]; q += h[i] * h[i]; } q = Math.sqrt(q / h.length); return h.map(v => clamp(v / q, -2.4, 2.4));
}
/** Dot, in a hurry, with a pencil. The word she says again and again gets bigger every time. */
function painted(base, P, tr) {
  const c = canvas(W, H), k = canvas(W, H), g = k.g; c.g.drawImage(base, 0, 0, W, H);
  const test = canvas(4, 4, 1).g, flow = (g, z) => { let y = 50; P.lines.forEach((pair, i) => {
    const s = tr(pair), m = /(\p{Lu}{2,})(?: \1)+$/u.exec(s), turn = -.030 - (i * 7 % 5) * .006, x = 42 + (i * 5 % 4) * 3; g.save(); g.translate(x, y); g.rotate(turn); const r = write(g, m ? s.slice(0, m.index).trim() : s, 0, 0, { hand: 'dot', size: z, w: 278, lh: z * 1.16, seed: 70 + i, heavy: 1, ragged: 1 }), last = r.words.at(-1), base = last ? last.y : 0;
    if (m) { const n = m[0].split(' ').length, wide = q => { let t = 0, b = q; for (let j = 0; j < n; j++) { t += write(test, m[1], 0, 0, { hand: 'dot', size: b, seed: 90 + j, heavy: 1 }).words[0].w + z * .42; b *= 1.36; } return t; }; let u = 2, big = z * 1.3; big *= Math.min(1, (W - x - 14) / wide(big)); for (let j = 0; j < n; j++) { const v = base + z * 1.36 + j * 4; let ww = 0; for (let d = 0; d < 1 + j; d++) ww = write(g, m[1], u + d * .8, v - d * .6, { hand: 'dot', size: big, seed: 90 + j + d, heavy: 1 }).words[0].w; u += ww + z * .42; big *= 1.36; } y += base + z * 2.75; } else y += base + z * 1.62; g.restore(); }); return y; };
  let z = 34; while (z > 20 && flow(test, z) > H + 8) z -= 1; for (const [ox, oy] of [[0, 0], [.75, .2], [.3, -.4]]) { g.save(); g.translate(ox, oy); flow(g, z); g.restore(); } pencilled(k, .35); lay(c, k, 'multiply', 1); c.g.save(); c.g.translate(.55, .3); lay(c, k, 'multiply', .8); c.g.restore(); return c;
}
export default function crumple(ctx) {
  const P = ctx.T.crumple.paper, m = ctx.mem; let g, base, work = m.flat ? 1 : 0, press = m.flat ? .34 : 1, loud = 0; const s = stage(ctx, { w: 200, h: 200, max: 1.9, reach: 420, sun: [-.62, .52, .58] }), T = spring(m.flat ? 0 : N, 26, 8.5), rest = rumple(), soft = new Float32Array(rest.length).fill(press); ctx.plain(() => P.lines);
  const stageOf = k => Math.round(k < .22 ? N - (N - 23) * k / .22 : k < .5 ? 23 - 16 * (k - .22) / .28 : 7 * Math.max(0, 1 - (k - .5) / .36));
  const fit = () => { const t = T.to, a = t > 23 ? 190 : t > 7 ? 190 + (23 - t) * 11 : 0; if (a) s.size(a, a); else s.size(302 + (7 - t) * 8, 350 + (7 - t) * 19); };
  function bend() {
    const t = Math.max(0, T.x), n = Math.min(N, Math.ceil(t)), open = clamp(1 - t / 9, 0, 1), F = FOLDS; let low = 1e9, i = 0, sx = 0, sy = 0; const last = n - 1, th = Math.PI * clamp(t - last, 0, 1), C = Math.cos(th) - 1, S = Math.sin(th);
    g.shape((x, y, p) => { let z = 0; for (let k = 0; k < n; k++) { const f = F[k], d = x * f[0] + y * f[1] + z * f[2] - f[3]; if (d <= 0) continue; const a = k === last ? C * d : -2 * d, b = k === last ? S * d : 0; x += a * f[0] + b * f[5]; y += a * f[1] + b * f[6]; z += a * f[2] + b * f[7]; } z += rest[i] * 4.6 * soft[i] * open; i++; p.x = x; p.y = y; p.z = z; sx += x; sy += y; if (z < low) low = z; });
    g.position.set(-sx / i * (1 - open), -sy / i * (1 - open), -low + .6); g.rotation.z = .5 * clamp(t / 30, 0, 1) - .015; const k = .55 * (1 - open) + open * (.16 + .74 * press * press); g.front.material.normalScale.set(k, k); g.back.material.normalScale.set(-k, k); s.dirty = 1;
  }
  const build = async () => {
    const [im, nor, oak, oakn] = await picsOf('crumple.webp', 'crumple_n.webp', 'oak.webp', 'oak_n.webp'); await faces('30px "Oooh Baby"'); if (ctx.dead) return; base = im; const R = texture(nor, { data: true });
    ground(s, { map: oak, nor: oakn, tile: 900, z: -1, tint: '#a08f86', x: 90, y: -140 }); const b = canvas(W, H, 1); b.g.translate(W, 0); b.g.scale(-1, 1); b.g.drawImage(im, 0, 0, W, H); g = sheet(s, { w: W, h: H, nx: NX, ny: NY, front: paperMat(texture(painted(im, P, ctx.tr)), R), back: paperMat(texture(b), R) }); g.back.castShadow = false; fit(); bend();
  };
  const done = () => { if (m.flat) return; m.flat = true; ctx.keep(); ctx.solve(); };
  s.tick = dt => { if (!g) return 0; const mv = T.step(dt); if (mv) { if (T.x < 0) { T.x = 0; T.v = 0; } bend(); } return mv; };
  finger(ctx, s, {
    down() { if (!g) return false; ctx.A.fx('crumple', { vol: .35 }); if (T.to > 0) { T.v += 14; s.dirty = 1; } },
    move(p, d, e) {
      const q = finger.last || p, len = Math.min(60, Math.hypot(p.x - q.x, p.y - q.y) * s.k); finger.last = { x: p.x, y: p.y }; if (len < .5) return; loud += len; if (loud > 150) { loud = 0; ctx.A.fx(work < .5 ? 'crumple' : 'paper', { vol: .45 }); }
      if (T.to > 0) { work += len / 1500; const to = stageOf(work); if (to < T.to) { T.to = to; fit(); } return; }
      // open: the heel of the hand presses the creases down where it passes
      let sum = 0; const n = NX + 1; for (let i = 0; i < soft.length; i++) { const x = (i % n / NX - .5) * W - p.x, y = (.5 - Math.floor(i / n) / NY) * H - p.y; soft[i] = Math.max(.22, soft[i] - Math.exp(-(x * x + y * y) / 3600) * len / 130); sum += soft[i]; } press = sum / soft.length; bend(); if (press < .74) done();
    },
    up() { finger.last = null; if (T.to === 0 && press < .86) done(); },
  });
  build().catch(e => console.error(e));
  return { relang() { if (!g) return; g.front.material.map.dispose(); g.front.material.map = texture(painted(base, P, ctx.tr)); s.dirty = 1; }, close: () => s.end() };
}
