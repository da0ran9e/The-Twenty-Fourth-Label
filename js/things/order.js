// The carbon copy: three notes to an outfitter on paper so thin that it flutters when you breathe near it.
import { el, clamp } from '../util.js';
import { prepare, sheetOf, over, shadowOf, bend, chain, grab, spring, ink, pen, line, HAND } from '../paper2.js';
const W = 350, H = 545, M = 46, AMOS = HAND.amos, BLUE = ['#6260ad', '#2d2a78'];

/** Printer's ornament: a postman's cap over open scissors. */
function ornament(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 1.3; const p = (d, fill) => { const q = new Path2D(d); fill ? g.fill(q) : g.stroke(q); };
  p('M-29 0C-37 -15 -25 -29 0 -30C25 -29 37 -15 29 0'); p('M-28 -1Q0 6 28 -1'); p('M-26.5 7Q0 14 26.5 7'); p('M-28 -1L-26.5 7M28 -1L26.5 7'); p('M-26.5 7.5Q0 14.5 26.5 7.5Q24 20 0 21.5Q-24 20 -26.5 7.5Z', 1);
  p('M0 -12L2 -7L7 -7L3 -4L4.6 1L0 -2L-4.6 1L-3 -4L-7 -7L-2 -7Z', 1); g.lineWidth = .7; for (let i = 0; i < 9; i++) p(`M${-31 + i * 1.6} ${-6 - i * 2}Q${-27 + i * 2} ${-9 - i * 1.7} ${-22 + i * 2.2} ${-7 - i * 1.9}`); for (let i = 0; i < 11; i++) p(`M${14 + i * 1.4} ${-24 + i * 2}L${10 + i * 1.7} ${-15 + i * 1.5}`); for (let i = -6; i < 7; i++) p(`M${i * 4} ${2.6 - i * i * .05 + 1}l0 5`);
  g.lineWidth = 1.2; for (const k of [-1, 1]) { g.save(); g.translate(0, 45); g.scale(k, 1); p('M-1.5 3L-42 -24Q-44 -26 -41 -26.5L4 -2.5Z', 1); p('M1 1L10 8'); g.lineWidth = 2.6; g.beginPath(); g.ellipse(18, 14, 10, 6.4, .55, 0, 7); g.stroke(); g.lineWidth = 1.2; g.restore(); } g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 45, 1.7, 0, 7); g.fill(); g.restore();
}
const scroll = (g, x, y, k) => { line(g, [[x, y, .4], [x + 16 * k, y - 5, 1], [x + 40 * k, y + 1, 1.5], [x + 66 * k, y + 5, 1], [x + 92 * k, y, .6], [x + 98 * k, y - 6, .8], [x + 91 * k, y - 8, .9], [x + 88 * k, y - 3, .5]], 1.3); line(g, [[x + 22 * k, y + 3, .3], [x + 42 * k, y + 8, 1], [x + 62 * k, y + 10, .3]], 1.1); };

export default async function order(ctx) {
  const P = await prepare(['order'], [AMOS]), L = ctx.T.order.paper.lines, face = sheetOf(W, H); if (ctx.dead) return {};
  const heading = ink(W, H, g => { ornament(g, W / 2, 48, .86); scroll(g, W / 2 + 46, 58, 1); scroll(g, W / 2 - 46, 58, -1); g.lineWidth = 1.7; g.strokeRect(17, 112, W - 34, .01); g.lineWidth = .7; g.strokeRect(17, 115.5, W - 34, .01); g.setLineDash([.2, 3.4]); g.lineWidth = 1; for (const y of [262, 372]) { g.beginPath(); g.moveTo(20, y); g.lineTo(W - 20, y); g.stroke(); } }, { kind: 'print', color: ['#3f5a4c', '#20382d'], seed: 4 });
  const note = (i, o, extra = {}) => ink(W, H, g => { const r = pen(g, ctx.tr(L[i]), { font: AMOS, x: 26, w: W - 48, seed: 5 + i, ...o }); extra.mark?.(g, r); }, { kind: 'carbon', color: BLUE, seed: 20 + i, ...extra });
  const write = () => {
    const g = face.g; g.clearRect(0, 0, W, H); g.drawImage(P.order, 0, 0, W, H); over(g, heading);
    over(g, note(0, { y: 158, size: 26, lead: 1.32, tilt: .01 }), 0, 0, W, H, 'multiply', .9);
    over(g, note(1, { y: 312, size: 32, lead: 1.2, tilt: .03, climb: .025 }, { bold: .27, mark: (g, r) => line(g, [[26, r.y + 13, .7], [26 + (r.x - 26) * .5, r.y + 8, 1.3], [r.x, r.y + 5, .6]], 2) }));
    over(g, note(2, { y: 424, size: 30, lead: 1.24, tilt: .035, climb: .035, bob: .06 }, { bold: .34, press: .22, mark: (g, r) => { for (const k of [0, 6]) line(g, [[r.x - 96, r.y + 11 + k, .8], [r.x - 40, r.y + 8 + k, 1.5], [r.x + 4 - k * 2, r.y + 4 + k, .7]], 2.2); } }));
  };
  write();
  // ---- the sheet hangs from your fingers and shivers
  const root = el('div.p2'), live = sheetOf(W + 2 * M, H + 2 * M, 'live'), shade = shadowOf(face, 13), sway = spring(0, 60, 3.4), pull = spring(0, 90, 9); live.style.left = live.style.top = -M + 'px'; root.append(shade, live); ctx.box.append(root); ctx.fit(root, W, H, 1.25);
  let t = 0, idle = false; const draw = () => { const g = live.g, a = sway.x, b = pull.x; g.clearRect(0, 0, W + 2 * M, H + 2 * M); bend(g, { front: face, w: W, h: H, n: 72, cx: W / 2 + M, cy: M, along: 'y', curve: chain(H, u => .05 * Math.cos(u * 5 + .6) + a * .3 * Math.sin(u * 6.3 - t * 7) * (.25 + u) + b * .42 * (u - .35), 72) }); shade.style.transform = `translate(${9 + b * 6}px,${16 + Math.abs(a) * 8}px)`; };
  ctx.every(dt => { t += dt; sway.step(dt); pull.step(dt); const still = sway.still && pull.still; if (!still || !idle) draw(); idle = still; });
  let last = 0; const puff = v => { sway.v += clamp(v, -9, 9); const n = performance.now(); if (n - last > 260) { last = n; ctx.A.fx('rustle'); } };
  grab(ctx, live, { start: p => { pull.to = (p.y - M) / H - .5; puff(2.4); }, move: p => { pull.to = clamp(((p.y - M) / H - .5) + p.dy / 260, -1.2, 1.2); puff(p.vy / 420 + p.vx / 700); }, end: () => { pull.to = 0; puff(3); }, tap: () => { pull.to = 0; puff(5); } });
  sway.v = 5; ctx.plain(() => L);
  return { relang() { write(); idle = false; puff(3); } };
}
