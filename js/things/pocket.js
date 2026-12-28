// The label in her pocket: soft as cloth, folded so that the name is hidden. It bends a little, and springs back. It will not unfold.
import { stage, sheet, ground, cord, spring, finger, canvas, write, penned, lay, picsOf, faces, texture, paperMat, noise, crispC } from '../paper1.js';
import { T } from '../text.js';
import { el } from '../util.js';
export { crispC };
const W = 540, H = 360, FOLD = 100;
/** Everything that is on the front of the label, unfolded. */
function paint(base, P, tr) {
  const c = canvas(W, H), ink = canvas(W, H); c.g.drawImage(base, 0, 0, W, H);
  write(ink.g, P.to, 158, 174, { hand: 'crisp', size: 114, seed: 3, dark: .72 });
  const g = ink.g, x = 150, y = 292; write(g, P.from, x, y, { hand: 'crisp', size: 126, seed: 8, dark: .97, heavy: 2.2 });
  penned(ink); lay(c, ink); return c;
}
export default function pocket(ctx) {
  const P = ctx.T.pocket.paper, s = stage(ctx, { w: 552, h: 300, max: 1.5, reach: 420 }); ctx.plain(() => [P.from]);
  const flap = spring(0, 90, 7), lift = spring(0, 110, 8), side = spring(0, 110, 8), press = spring(0, 160, 12); let L = null, ropes = [], base, hold = null, dir = { x: 1, y: 0 }, at = { x: 0, y: 0 };
  const rest = .10, curve = (x, y, p) => { // y runs from +180 (free edge of the flap) to -180
    const d = (H / 2 - FOLD) - y; let Y, Z; const wob = Math.sin(x * .013 + 1.2) * 1.6 + Math.sin(x * .031 + y * .02) * .8;
    if (d >= 0) { Y = -d; Z = 2 + Math.sin(d * .012 + x * .006) * 2.2; } else { const q = -d, A = 10, open = rest + flap.x + (x / W) * .05; let a = 0, yy = 0, zz = 2; const n = 14; for (let i = 0; i < n; i++) { const t = (i + .5) / n * q; a = (Math.PI - open) * Math.min(1, t / A) - Math.max(0, t - A) * .0016 * (1 + flap.x); yy += Math.cos(a) * q / n; zz += Math.sin(a) * q / n; } Y = yy; Z = zz; }
    const u = (x * dir.x + (Y + 130) * dir.y) / 200, k = Math.max(0, u); p.x = x - Math.abs(lift.x) * k * k * 10 * dir.x; p.y = Y + 130 - lift.x * k * k * 10 * dir.y; p.z = Z + wob + lift.x * k * k * 70 + side.x * (x / W) ** 2 * 60 - press.x * 9 * Math.exp(-((x - at.x) ** 2 + (p.y - at.y) ** 2) / 16000);
  };
  const hole = () => { const p = { x: 0, y: 0, z: 0 }; curve(-220, 0, p); return p; };
  const string = () => { const h = hole(); return [
    [[h.x - 2, h.y - 5, h.z - 7], [h.x - 6, h.y + 6, h.z + 6], [h.x - 22, h.y + 34, h.z + 7], [-268, 128, 5], [-262, 196, 3], [-190, 236, 3], [-96, 224, 3], [-22, 258, 3], [20, 330, 3], [-30, 392, 3], [-120, 410, 3]],
    [[h.x + 3, h.y - 6, h.z - 8], [h.x + 5, h.y + 9, h.z + 8], [h.x - 6, h.y + 40, h.z + 9], [-240, 140, 8], [-214, 200, 6], [-226, 262, 4], [-186, 318, 4], [-84, 330, 9], [10, 300, 9], [96, 330, 3], [150, 396, 3]]]; };
  const draw = () => { if (!base) return; const c = paint(base, P, ctx.tr); if (!L) return c; L.front.material.map.dispose(); L.front.material.map = texture(c); s.dirty = 1; };
  const build = async () => {
    const [im, nor, wool, wooln] = await picsOf('label.webp', 'label_n.webp', 'wool.webp', 'wool_n.webp'); await faces('20px Estonia'); if (ctx.dead) return; base = im; const N = texture(nor, { data: true }), bg = canvas(W, H, 2); bg.g.drawImage(im, 0, 0, W, H);
    ground(s, { map: wool, nor: wooln, tile: 330, relief: 1.1, z: -5 });
    L = sheet(s, { w: W, h: H, nx: 40, ny: 72, front: paperMat(texture(draw()), N), back: paperMat(texture(bg), N, { relief: 1 }) }); L.shape(curve); ropes = string().map(p => cord(s, p)); s.dirty = 1;
  };
  s.tick = dt => { if (!L) return 0; const m = [flap, lift, side, press].map(q => q.step(dt)).some(Boolean); if (m) { L.shape(curve); string().forEach((p, i) => ropes[i].set(p)); } return m; };
  finger(ctx, s, {
    down(p) { if (!L || Math.abs(p.x) > 300 || Math.abs(p.y) > 170) return false; at = p; hold = p.y > 20 ? 'flap' : 'edge'; press.to = 1; const n = Math.hypot(p.x, p.y) || 1; dir = { x: p.x / n, y: p.y / n }; ctx.A.fx('paper', { vol: .5 }); },
    move(p, d) { if (hold === 'flap') { flap.to = Math.tanh(Math.max(0, d.y) / 130) * .34 + Math.tanh(Math.min(0, d.y) / 200) * .05; press.to = .2; } else { const out = d.x * dir.x + d.y * dir.y; lift.to = Math.tanh(-out / 150) * .55 + Math.tanh(Math.hypot(d.x, d.y) / 260) * .35; } },
    up(d, tap) { flap.to = lift.to = side.to = press.to = 0; if (tap && hold === 'flap') flap.v += 2.2; else if (tap) lift.v += 3; ctx.A.fx('paper', { vol: .35 }); hold = null; }
  });
  build().catch(e => console.error(e));
  return { relang: draw, close: () => s.end() };
}
/** The front of the label, unfolded at last, as a page element of 540 x 360 with its string: for the film and the ending. It is drawn once its pictures have come; relang() writes it again. */
export function labelFront(ctx = {}) {
  const P = (ctx.T || T).pocket.paper, MX = 110, MY = 70, box = el('div.p1-label'), c = canvas(W + MX * 2, H + MY * 2, 2), g = c.g; box.append(c); Object.assign(box.style, { position: 'relative', width: W + 'px', height: H + 'px' }); Object.assign(c.style, { position: 'absolute', left: -MX + 'px', top: -MY + 'px', width: c.W + 'px', height: c.H + 'px', maxWidth: 'none', pointerEvents: 'none' });
  // a cotton string through the hole: one end behind the paper, one in front
  const thread = (pts, r = 3) => { const q = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b, d, e] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]]; for (let k = 0; k < 24; k++) { const t = k / 24, f = j => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t); q.push([f(0), f(1)]); } }
    const line = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }; g.save(); g.lineCap = g.lineJoin = 'round'; g.shadowColor = 'rgba(20,10,0,.55)'; g.shadowBlur = 7; g.shadowOffsetX = 5; g.shadowOffsetY = 8; line(r * 2, '#c9b58c'); g.shadowColor = 'transparent'; line(r * 1.1, '#e6d8b6'); g.strokeStyle = 'rgba(84,58,28,.42)'; g.lineWidth = 1.1; let far = 0; for (let i = 1; i < q.length; i++) { const dx = q[i][0] - q[i - 1][0], dy = q[i][1] - q[i - 1][1], l = Math.hypot(dx, dy) || 1; far += l; if (far < 4.6) continue; far = 0; const nx = -dy / l * r, ny = dx / l * r, tx = dx / l * 2.6, ty = dy / l * 2.6; g.beginPath(); g.moveTo(q[i][0] - nx - tx, q[i][1] - ny - ty); g.quadraticCurveTo(q[i][0], q[i][1], q[i][0] + nx + tx, q[i][1] + ny + ty); g.stroke(); } g.restore(); };
  const draw = async () => {
    const [im, nor] = await picsOf('label.webp', 'label_n.webp'); await faces('20px Estonia'); const p = paint(im, P);
    try { // light from the upper left, as on the table, so that the creases show
      const n = canvas(W, H); n.g.drawImage(nor, 0, 0, W, H); const w = p.width, h = p.height, a = p.g.getImageData(0, 0, w, h), b = n.g.getImageData(0, 0, w, h).data, d = a.data; for (let i = 0; i < d.length; i += 4) { const x = b[i] / 127.5 - 1, y = b[i + 1] / 127.5 - 1, z = b[i + 2] / 127.5 - 1, f = Math.pow(.34 + .66 * Math.max(0, (-.52 * x + .62 * y + .72 * z) / .72), .4545); d[i] *= f; d[i + 1] *= f; d[i + 2] *= f; } p.g.putImageData(a, 0, 0);
    } catch { /* a page that may not read its own pictures gets it flat */ }
    g.clearRect(0, 0, c.W, c.H); g.save(); g.translate(MX, MY); thread([[52, 186], [30, 160], [-6, 128], [-40, 96], [-58, 44], [-30, -6], [18, -34], [58, -58]]); g.save(); g.shadowColor = 'rgba(10,5,0,.5)'; g.shadowBlur = 26; g.shadowOffsetX = 10; g.shadowOffsetY = 18; g.drawImage(p, 0, 0, W, H); g.restore(); thread([[50, 180], [38, 190], [14, 196], [-22, 182], [-56, 176], [-84, 206], [-78, 250], [-44, 282], [-52, 330], [-92, 352]]); g.restore();
  };
  box.w = W; box.h = H; box.relang = () => draw().catch(() => {}); box.relang(); return box;
}
