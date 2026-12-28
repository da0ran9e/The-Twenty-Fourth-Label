// The slip of paper from under the lining. One small sheet, bent as a real one bends: a corner curls in the steam, the sheet slides out, flattens and comes close enough to read.
import { seeded, TAU } from '../../util.js';
export const RATIO = .625; const DW = 512, DH = 320, N = 36, M = 22, BEND = .062, MOST = 2.75, NX = .58, NY = .815;

export async function makePaper(P, ctx) {
  let tools = null; try { tools = await import('../../paper2-ink.js'); } catch { /* the plain fallback below */ }
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = DW * 2; c.height = DH * 4;
  const face = (top, seed) => {
    const r = seeded(seed), e = new Path2D(), at = [], n = 40; for (let i = 0; i < n; i++) { const t = i / n * 4, s = t | 0, f = t - s, j = 5 + r() * 1.6; at.push(s === 0 ? [j + f * (DW - 2 * j), j] : s === 1 ? [DW - j, j + f * (DH - 2 * j)] : s === 2 ? [DW - j - f * (DW - 2 * j), DH - j] : [j, DH - j - f * (DH - 2 * j)]); } at.forEach((p, i) => i ? e.lineTo(...p) : e.moveTo(...p)); e.closePath();
    g.save(); g.setTransform(2, 0, 0, 2, 0, top); g.clip(e); const f = g.createLinearGradient(0, 0, DW, DH); f.addColorStop(0, '#f1e6ca'); f.addColorStop(1, '#e6d6b2'); g.fillStyle = f; g.fillRect(0, 0, DW, DH);
    for (let i = 0; i < 22; i++) { const R = 40 + r() * 110, q = g.createRadialGradient(0, 0, 0, 0, 0, R), a = .02 + r() * .045; q.addColorStop(0, `rgba(116,86,44,${a})`); q.addColorStop(.7, `rgba(116,86,44,${a})`); q.addColorStop(.9, `rgba(104,74,36,${a * 1.12})`); q.addColorStop(1, 'rgba(116,86,44,0)'); g.save(); g.translate(r() * DW, r() * DH); g.rotate(r() * TAU); g.scale(1, .45 + r() * .5); g.fillStyle = q; g.fillRect(-R, -R, 2 * R, 2 * R); g.restore(); } // damp, dried and damp again
    g.lineWidth = .7; for (let i = 0; i < 420; i++) { g.strokeStyle = r() < .5 ? 'rgba(90,64,30,.09)' : 'rgba(255,252,238,.16)'; const x = r() * DW, y = r() * DH, a = r() * TAU, l = 2 + r() * 8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .6) * l * 1.7, y + Math.sin(a + .6) * l * 1.7); g.stroke(); }
    for (let i = 9; i; i--) { g.lineWidth = i * 5; g.strokeStyle = 'rgba(140,92,30,.026)'; g.stroke(e); } g.lineWidth = 1.4; g.strokeStyle = 'rgba(88,58,24,.35)'; g.stroke(e); g.restore();
  };
  const lines = (g, text, size, w) => { g.font = `${size}px Mansalva`; const out = ['']; for (const word of text.split(' ')) { const t = (out.at(-1) + ' ' + word).trim(); if (out.at(-1) && g.measureText(t).width > w) out.push(word); else out[out.length - 1] = t; } return out; };
  const write = () => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); face(0, 5); face(DH * 2, 6); const [one, two] = ctx.T.cap.paper.front.map(ctx.tr); let size = 47, a, b; do { size--; a = lines(g, one, size, 420); b = lines(g, two, size, 400); } while ((a.length + b.length + .5) * size * 1.2 > 206 && size > 26);
    const paint = (q, draw) => { let y = 33 + size * .92; a.forEach((s, i) => { draw(q, s, 46 + i * 5, y, i + 3); y += size * 1.2; }); y += size * .45; b.forEach((s, i) => { draw(q, s, 78 + i * 6, y, i + 11); y += size * 1.2; }); };
    g.save(); g.globalCompositeOperation = 'multiply'; if (tools) { const k = tools.ink(DW, DH, q => paint(q, (q, s, x, y, seed) => tools.pen(q, s, { x, y, w: 900, font: 'Mansalva', size, seed, climb: -.012 })), { kind: 'nib', color: ['#55545f', '#2a2930'], seed: 24 }); g.drawImage(k, 0, 0, DW * 2, DH * 2); } else { g.setTransform(2, 0, 0, 2, 0, 0); g.fillStyle = '#35343a'; paint(g, (q, s, x, y) => { q.font = `${size}px Mansalva`; q.fillText(s, x, y); }); } g.restore();
  };
  const half = document.createElement('canvas'), h = half.getContext('2d'); half.width = DW; half.height = DH * 2; const shrink = () => { h.imageSmoothingQuality = 'high'; h.clearRect(0, 0, DW, DH * 2); h.drawImage(c, 0, 0, DW, DH * 2); }; // for when the slip is far off, or its writing would sparkle
  write(); shrink(); const tex = P.texture(c), far = P.texture(half), pts = [], LIM = .7 * BEND;
  // a point of the sheet: flat up to the fold, then round a small cylinder, then straight on
  const bend = (u, v, o) => { const d = (u - 1) * NX + (v - RATIO) * NY + o.reach; let x = u, y = v + Math.sin(u * 7.3 + 1) * .004 * o.wave, z = 0, a = 0; if (d > 0) { const t = d / BEND; a = Math.min(t, MOST); const rest = Math.max(0, d - MOST * BEND), along = BEND * Math.sin(a) + rest * Math.cos(a); z = BEND * (1 - Math.cos(a)) + rest * Math.sin(a); x = u - NX * (d - along); y = v - NY * (d - along); } return { u, v, d, a, x: x + z * .12, y: y - z * .42 }; };
  /** o: middle x, y, width w, turn r, reach (how far the corner has let go), wave, light [r, g, b]. part: 'under' the lining, 'over' it, or all. */
  const draw = (o, part) => {
    pts.length = 0; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) pts.push(bend(i / N, j / M * RATIO, o)); const cells = [], C = Math.cos(o.r), S = Math.sin(o.r), [lr, lg, lb] = o.light;
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i, d = (pts[k].d + pts[k + N + 2].d) / 2; if (part === 'under' ? d > LIM : part === 'over' ? d <= LIM : false) continue; cells.push([d, k]); } cells.sort((p, q) => p[0] - q[0]); P.from(o.w < 190 ? far : tex);
    const vert = (p, back) => { const X = (p.x - .5) * o.w, Y = (p.y - RATIO / 2) * o.w, wave = 1 + Math.sin(p.u * 9 + p.v * 6 + 2) * Math.sin(p.v * 11 + p.u * 3) * .055 * o.wave, s = Math.min(1, (back ? .46 + .34 * Math.max(0, -Math.cos(p.a + .4)) : p.a ? .66 + .34 * Math.max(0, Math.cos(p.a - .45)) : .95) * wave); return [o.x + X * C - Y * S, o.y + X * S + Y * C, p.u, p.v / RATIO * .5 + (back ? .5 : 0), s * lr, s * lg, s * lb, 1]; };
    const three = (a, b, c) => { const back = (b.x - a.x) * (c.y - a.y) < (b.y - a.y) * (c.x - a.x); P.tri(vert(a, back), vert(b, back), vert(c, back)); }; // whichever side faces us
    for (const [, k] of cells) { const a = pts[k], c = pts[k + N + 2]; three(a, pts[k + 1], c); three(a, c, pts[k + N + 1]); }
  };
  return { draw, write() { write(); shrink(); P.renew(tex, c); P.renew(far, half); } };
}
