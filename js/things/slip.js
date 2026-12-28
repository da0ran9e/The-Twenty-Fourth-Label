// A shop's order slip, folded once and hidden under tissue paper for so long that it would rather stay folded.
import { el, clamp } from '../util.js';
import { prepare, sheetOf, over, shadowOf, bend, chain, grab, spring, ink, pen, line, HAND } from '../paper2.js';
const W = 338, H = 422, M = 56, FOLD = .52, RUST = ['#b98a78', '#7c4336'], BLUE = ['#9fb0b8', '#6d8791'], PITCH = 41;

/** Two printer's leaves (ivy, as it happens) either side of a lozenge. */
function leaves(g, x, y) {
  g.save(); g.translate(x, y); g.lineWidth = 1.5; for (const k of [-1, 1]) { g.save(); g.scale(k, 1); g.fill(new Path2D('M13 0C15 -13 32 -15 34 -4C44 -10 53 -1 47 7C43 13 32 12 26 8C20 13 12 10 13 0Z')); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 1.1; g.stroke(new Path2D('M15 1C24 0 36 1 46 3M24 0C27 -5 30 -7 33 -8M26 1C28 5 32 8 36 9')); g.globalCompositeOperation = 'source-over'; g.restore(); g.save(); g.scale(k, 1); line(g, [[46, 3, .6], [60, 6, 1], [76, 0, 1.2], [90, -5, 1], [98, 1, .7], [92, 5, .6], [88, 1, .4]], 1.4); g.restore(); }
  g.fill(new Path2D('M0 -8L6 0L0 8L-6 0Z')); g.restore();
}
export default async function slip(ctx) {
  const P = await prepare(['slip'], [HAND.clerk]), L = ctx.T.slip.paper.lines; if (ctx.dead) return {};
  const front = sheetOf(W, H), rear = sheetOf(W, H), y0 = 168;
  const form = ink(W, H, g => { g.lineWidth = 2; g.strokeRect(17, 74, W - 34, H - 92); g.lineWidth = .9; g.strokeRect(21, 78, W - 42, H - 100); leaves(g, W / 2, 48); g.beginPath(); g.moveTo(21, 118); g.lineTo(W - 21, 118); g.stroke(); for (let i = 0; i < 5; i++) { g.save(); g.translate(W / 2 + (i - 2) * 26, 98); g.rotate(Math.PI / 4); g.fillRect(-2.6, -2.6, 5.2, 5.2); g.restore(); } }, { kind: 'print', color: RUST, seed: 3 });
  const rules = ink(W, H, g => { g.lineWidth = .95; for (let y = y0 + 6; y < H - 26; y += PITCH) { g.beginPath(); g.moveTo(22, y); g.lineTo(W - 22, y); g.stroke(); } }, { kind: 'print', color: BLUE, seed: 5, bold: 0 });
  const write = () => {
    let mark; const o = { font: HAND.clerk, size: 34, lead: PITCH / 34, x: 34, w: W - 60, tilt: .012, bob: .03, dip: 7 };
    const clerk = ink(W, H, g => { const a = pen(g, ctx.tr(L[0]), { ...o, y: y0, seed: 4 }); mark = pen(g, ctx.tr(L[1]), { ...o, y: a.y + PITCH, seed: 6 }).marks[0]; }, { seed: 14, color: ['#3f4f78', '#19203a'] });
    // the customer has her own pen, and her own feelings
    const her = ink(W, H, g => { if (!mark) return; const { x, y, w } = mark; line(g, [[x - 6, y + 12, .7], [x + w * .5, y + 9, 1.4], [x + w + 9, y + 7, .8]], 2.3); line(g, [[x + w + 6, y + 14, .6], [x + w * .4, y + 16, 1.5], [x - 3, y + 19, .9]], 2.5); line(g, [[x + 2, y + 24, .8], [x + w * .6, y + 21, 1.7], [x + w + 13, y + 17, 1.1]], 2.9); g.beginPath(); g.ellipse(x + w + 15, y + 17, 3.6, 2.8, .3, 0, 7); g.fill(); }, { seed: 41, color: ['#4d2c3c', '#1f0f18'], press: .2, warp: .5, bold: .16 });
    let g = front.g; g.clearRect(0, 0, W, H); g.drawImage(P.slip, 0, 0, W, H); over(g, rules, 0, 0, W, H, 'multiply', .8); over(g, form, 0, 0, W, H, 'multiply', .92); over(g, clerk); over(g, her);
    g = rear.g; g.clearRect(0, 0, W, H); g.save(); g.translate(0, H); g.scale(1, -1); g.drawImage(P.slip, 0, 0, W, H); g.translate(W, H); g.scale(-1, -1); for (const c of [form, clerk]) over(g, c, 0, 0, W, H, 'multiply', .07); over(g, her, 0, 0, W, H, 'multiply', .16); g.restore();
  };
  write();
  const root = el('div.p2'), live = sheetOf(W + 2 * M, H + 2 * M, 'live'), shade = shadowOf(front, 12); live.style.left = live.style.top = -M + 'px'; root.append(shade, live); ctx.box.append(root); ctx.fit(root, W, H, 1.4);
  const flap = spring(2.98, 34, 5.2); let rest = false, creased = true;
  const draw = () => {                                                              // two stiff halves and a soft crease between them
    const g = live.g, a = flap.x, top = -.035 - a * .035; g.clearRect(0, 0, W + 2 * M, H + 2 * M);
    bend(g, { front, back: rear, w: W, h: H, n: 84, cx: W / 2 + M, cy: M + 2, along: 'y', eye: 1150, deep: .74, curve: chain(H, u => { const k = clamp((u - FOLD) / .022 + .5); return top * (1 - k) + a * k - .05 * Math.max(0, u - FOLD) * (1 - Math.min(1, a)); }, 84) });
    const f = clamp(Math.cos(Math.min(a, 1.57))); shade.style.transformOrigin = '50% 0'; shade.style.transform = `translate(8px,14px) scaleY(${FOLD + (1 - FOLD) * f})`;
  };
  ctx.every(dt => { flap.step(dt); if (flap.x < -.1) { flap.x = -.1; flap.v *= -.4; } if (flap.x > 3.02) { flap.x = 3.02; flap.v = 0; } if (creased && flap.x < 1.3) { creased = false; ctx.A.fx('unfold'); } else if (!creased && flap.x > 2.2) creased = true; const s = flap.still; if (!s || !rest) draw(); rest = s; });
  ctx.after(650, () => { flap.to = .2; });
  let from = 0; grab(ctx, live, { start: () => { from = flap.to; }, move: p => { flap.to = clamp(from - p.dy / 105, -.04, 2.9); }, end: p => { flap.to = flap.to > 1.7 && p.vy < 200 ? 2.7 : .17; }, tap: p => { if (flap.to > 1) flap.to = .2; else { flap.v += p.y > M + H * FOLD ? 6 : 3; ctx.A.fx('paper'); } } });
  ctx.plain(() => L);
  return { relang() { write(); rest = false; } };
}
