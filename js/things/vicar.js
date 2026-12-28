// The vicar's letter. Pull it up out of its envelope; it opens by itself, being used to it.
import { el, clamp } from '../util.js';
import { prepare, sheetOf, over, shadowOf, bend, chain, grab, spring, tween, out, ink, pen, line, HAND } from '../paper2.js';
const W = 350, H = 516, EW = 380, EH = 280, TOP = 125, M = 70, PRINT = ['#5c5f72', '#2b2e44'], N = 96;

/** A small steel engraving: church, yew trees, a wall. */
function church(g, x, y) {
  g.save(); g.translate(x, y); g.lineWidth = 1; const p = (d, f) => { const q = new Path2D(d); f ? g.fill(q) : g.stroke(q); };
  p('M-24 18V-14H-8V18M-24 -14L-16 -42L-8 -14M-16 -42V-49M-18.6 -46.4H-13.4M-26 -14H-6M-24 -4H-8'); p('M-8 -4L-2 -13H30L38 0V18H-8M-8 0H38M-2 -13L4 0'); p('M-18.6 -7.5v-3a2.6 2.6 0 0 1 5.2 0v3ZM-18.4 18v-7a2.6 2.6 0 0 1 5 0v7Z', 1); for (const i of [2, 13, 24]) p(`M${i} 13v-5.4a2.4 2.4 0 0 1 4.8 0V13Z`, 1);
  g.lineWidth = .55; for (let i = 0; i < 12; i++) p(`M${2 + i * 2.8} -11.6L${7 + i * 2.8} -1`); for (let i = 0; i < 8; i++) p(`M-12.6 ${-12 + i * 3.8}H-8.6`); for (let i = 0; i < 6; i++) p(`M-14.8 ${-37 + i * 4}L${-12.6 + i * 1.1} ${-37 + i * 4}`);
  for (const [cx, cy, r] of [[-37, 4, 9], [50, 3, 10.5], [-49, 9, 6]]) { for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26) * r; g.beginPath(); g.arc(cx + Math.cos(a) * q * .8, cy + Math.sin(a) * q * 1.2, 1.7, a, a + 4); g.stroke(); } p(`M${cx} ${cy + r}V18`); } g.lineWidth = 1; line(g, [[-72, 19, .3], [-40, 18, 1], [0, 18.6, 1.2], [44, 18, 1], [76, 19, .3]], 1.5); g.restore();
}
export default async function vicar(ctx) {
  const P = await prepare(['letter', 'env', 'envin'], [HAND.vicar]), t = ctx.T.vicar.paper; if (ctx.dead) return {};
  const front = sheetOf(W, H), rear = sheetOf(W, H);
  const write = () => {
    const head = ink(W, H, g => { church(g, W / 2, 62); const s = ctx.tr(t.head).toLocaleUpperCase(ctx.lang()); pen(g, s, { font: 'EB Garamond', weight: 600, size: 14, x: 0, y: 103, w: W, align: 'center', track: 1.9, tilt: 0, bob: 0, swell: 0, dip: 99, faint: 0 }); }, { kind: 'print', color: PRINT, seed: 2, warp: .1 });
    const body = ink(W, H, g => { const o = { font: HAND.vicar, size: 31, lead: 1.24, w: W - 58, tilt: .01, bob: .022, swell: .02, dip: 13 }; pen(g, ctx.tr(t.lines[0]), { ...o, x: 28, y: 163, seed: 2 }); const r = pen(g, ctx.tr(t.lines[1]), { ...o, x: 28, y: 211, seed: 5 }); const e = pen(g, ctx.tr(t.lines[2]), { ...o, x: 28, y: r.y + 45, seed: 8 }), y = Math.min(H - 34, e.y + 40); line(g, [[W - 138, y - 2, .4], [W - 122, y - 19, .9], [W - 112, y - 20, .8], [W - 118, y - 4, 1.2], [W - 124, y + 7, .8], [W - 112, y - 3, .5], [W - 103, y - 8, .9], [W - 101, y + 1, 1.1], [W - 92, y - 7, .6], [W - 89, y + 1, 1.1], [W - 79, y - 4, .6], [W - 62, y - 1, .9], [W - 34, y - 5, .3]], 1.5); line(g, [[W - 126, y + 13, .3], [W - 88, y + 9, 1], [W - 48, y + 11, .3]], 1.2); }, { seed: 18, color: ['#3c4670', '#171c36'] });
    let g = front.g; g.clearRect(0, 0, W, H); g.drawImage(P.letter, 0, 0, W, H); over(g, head); over(g, body); g = rear.g; g.clearRect(0, 0, W, H); g.save(); g.translate(0, H); g.scale(1, -1); g.drawImage(P.letter, 0, 0, W, H); g.translate(W, H); g.scale(-1, -1); over(g, body, 0, 0, W, H, 'multiply', .075); g.restore();
  };
  write();
  // ---- the envelope: inside, letter, pocket, in that order
  const root = el('div.p2'), pic = (i, h) => { const c = sheetOf(EW, h); c.g.drawImage(i, 0, 0, EW, h); return c; }, inside = pic(P.envin, EH + TOP), pocket = pic(P.env, EH), live = sheetOf(W + 2 * M, H + 2 * M, 'live'), env = el('div'), front2 = el('div'), sh = shadowOf(inside, 12);
  const sheetShade = shadowOf(front, 12), Y0 = 172; env.append(sh, inside); front2.append(pocket); for (const e of [env, front2]) e.style.cssText = 'position:absolute;left:0;will-change:transform'; env.style.top = Y0 - TOP + 'px'; front2.style.top = Y0 + 'px'; sh.style.transform = 'translate(8px,16px)'; live.style.left = (EW - W) / 2 - M + 'px'; live.style.top = '0px'; sheetShade.style.opacity = 0;
  root.append(env, sheetShade, live, front2); ctx.box.append(root); ctx.fit(root, EW, Y0 + EH + 22, 1.35);
  const A = spring(3.06, 30, 6.4), B = spring(3.08, 30, 6.4), rise = spring(0, 210, 26); let free = false, rest = false, mid = 0, size = 1;   // mid: where the middle panel's centre is, in root pixels
  const third = H / 3, inY = Y0 - 30 + third / 2, readY = (Y0 + EH + 22) / 2;
  const draw = () => {
    const g = live.g, a = A.x, b = B.x; g.clearRect(0, 0, W + 2 * M, H + 2 * M);
    bend(g, { front, back: rear, w: W, h: H, n: N, cx: W / 2 + M, cy: H / 2 + M, along: 'y', eye: 1300, deep: .7, over: u => (u < 1 / 3 ? 5 : u > 2 / 3 ? 2.5 : 0) * clamp((a + b - 3)), curve: chain(H, u => { const j = clamp((u - 1 / 3) / .02 + .5), k = clamp((u - 2 / 3) / .02 + .5); return -a * (1 - j) + b * k; }, N, .5) });
    live.style.transform = `translateY(${mid - H / 2 - M}px) scale(${size})`; const up = Math.max(0, Math.cos(Math.min(a, 1.57))), dn = Math.max(0, Math.cos(Math.min(b, 1.57))), h = third * (1 + up + dn); sheetShade.style.transform = `translate(${(EW - W) / 2 + 9}px,${mid - third / 2 - third * up + 15}px) scaleY(${h / H * Math.min(1, size)})`; sheetShade.style.transformOrigin = `50% ${100 * 32 / (H + 64)}%`;
  };
  ctx.every(dt => { A.step(dt); B.step(dt); rise.step(dt); if (!free) mid = inY + rise.x; const s = A.still && B.still && rise.still; if (!s || !rest) draw(); rest = s; });
  const release = async () => {
    if (free) return; free = true; ctx.A.fx('paper'); const from = mid, a = ctx.area(), most = Math.min(1.055, a.h * .985 / (H * Math.min(a.w / EW, a.h / (Y0 + EH + 22), 1.35))); ctx.mem.read = 1; ctx.keep(); sheetShade.style.opacity = '';
    tween(ctx, 620, k => { mid = from + (readY - from) * k; size = 1 + (most - 1) * k; rest = false; for (const e of [env, front2]) { e.style.transform = `translateY(${k * 420}px) rotate(${k * 7}deg)`; e.style.opacity = 1 - k; } live.style.zIndex = k > .1 ? 3 : ''; }, out).then(() => { env.remove(); front2.remove(); });
    ctx.after(330, () => { A.to = .055; ctx.A.fx('unfold'); }); ctx.after(640, () => { B.to = .075; });
  };
  let at = 0, last = 0; const slide = { start: () => { at = rise.to; }, move: p => { if (free) return; rise.to = clamp(at + p.dy, -250, 6); if (Math.abs(rise.to - last) > 46) { last = rise.to; ctx.A.fx('paper', { vol: .5 }); } if (rise.to < -168) release(); }, end: p => { if (!free && (p.vy < -500 || rise.to < -120)) { rise.to = -190; release(); } }, tap: () => { if (!free) { rise.to = -190; ctx.A.fx('paper'); ctx.after(260, release); } else { A.v += 2.4; B.v += 3.2; ctx.A.fx('paper'); } } };
  grab(ctx, live, slide); grab(ctx, front2, slide); grab(ctx, env, slide);
  if (ctx.mem.read) { rise.x = rise.to = -40; }
  ctx.after(1300, () => { if (!free && rise.to === 0) rise.v = -260; }); ctx.after(3600, () => { if (!free && rise.to === 0) rise.v = -320; });
  ctx.plain(() => free ? [t.head, ...t.lines] : []);
  return { relang() { write(); rest = false; } };
}
