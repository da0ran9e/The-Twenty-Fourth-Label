// A till receipt off the floor. It is printed on one side; turn it over and somebody very upright has written on the other.
import { el, clamp } from '../util.js';
import { prepare, sheetOf, over, shadowOf, bend, grab, spring, ink, pen, line, HAND } from '../paper2.js';
export const quiet = true;                                                          // T.receipt.look is said when the back comes up, not before
const W = 260, H = 430, M = 60, VIOLET = ['#8a74ad', '#40305f'], RED = ['#c98a86', '#9c4a45'];

/** The toy shop's sign: a humming top between two stars. */
function top(g, x, y) {
  g.save(); g.translate(x, y); g.save(); g.rotate(.2); g.lineWidth = 1.3; const p = (d, f) => { const q = new Path2D(d); f ? g.fill(q) : g.stroke(q); };
  p('M-3 -30h6M0 -30V-19'); p('M-4 -19h8l1.5 4h-11Z', 1); p('M-5.5 -15C-22 -12 -30 -4 -30 1C-30 8 -12 16 -2.5 25H2.5C12 16 30 8 30 1C30 -4 22 -12 5.5 -15Z'); p('M-2.5 25L0 31L2.5 25Z', 1); p('M-29.6 -1.5Q0 7 29.6 -1.5L29.4 4Q0 13 -29.4 4Z', 1); g.lineWidth = .8; for (let i = -3; i < 4; i++) p(`M${i * 2} -14.6Q${i * 6.4} -9 ${i * 7.6} ${1.8 - Math.abs(i) * .7}`); for (let i = -4; i < 5; i++) p(`M${i * 5} ${9.4 - i * i * .25}L${i * 2.6} ${17 - Math.abs(i) * 1.1}`);
  g.restore(); line(g, [[-22, 27, .4], [-15, 33, 1], [-2, 35, 1.2], [9, 32, .4]], 1.2); line(g, [[-12, 38, .3], [0, 40, 1], [12, 36, .3]], 1);
  for (const k of [-1, 1]) { const s = new Path2D(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 2.6 : 6.4; s[i ? 'lineTo' : 'moveTo'](k * 52 + Math.cos(a) * r, Math.sin(a) * r + 2); } g.fill(s); } g.restore();
}
/** A round rubber stamp, banged down in a hurry. */
const stamp = g => { g.save(); g.translate(176, 344); g.rotate(-.34); g.lineWidth = 2.6; for (const [r, w] of [[36, 2.6], [31, 1]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } g.lineWidth = 2.2; for (const y of [-8, 8]) { g.beginPath(); g.moveTo(-28, y); g.lineTo(28, y); g.stroke(); } for (let i = -2; i < 3; i++) { g.beginPath(); g.arc(i * 10, 0, 2.6, 0, 7); g.fill(); } g.restore(); };

export default async function receipt(ctx) {
  const P = await prepare(['till', 'tillb'], [HAND.till, HAND.colonel]), t = ctx.T.receipt; if (ctx.dead) return {};
  const front = sheetOf(W, H), rear = sheetOf(W, H), dots = (g, y) => { g.font = `16px "${HAND.till}"`; for (let i = 0; i < 17; i++) g.fillText('-', 46 + i * 11.4, y + (i % 3) * .5); };
  const write = () => {
    const print = ink(W, H, g => { dots(g, 134); const r = pen(g, ctx.tr(t.paper.front), { font: HAND.till, size: 20.5, x: 48, y: 170, w: 196, lead: 1.42, each: .022, tilt: .004, bob: .02, swell: 0, dip: 23, faint: .3, seed: 9 }); dots(g, r.y + 36); }, { kind: 'till', color: VIOLET, seed: 12 });
    const sign = ink(W, H, g => top(g, W / 2 + 14, 62), { kind: 'print', color: ['#6d5f86', '#3b2d5a'], seed: 6 }), mark = ink(W, H, stamp, { kind: 'till', color: RED, seed: 31, dry: .85, bold: .02 });
    const hand = ink(W, H, g => { pen(g, ctx.tr(t.paper.back), { font: HAND.colonel, size: 32, x: 24, y: 118, w: W - 44, lead: 1.42, skew: -.5, tilt: .006, bob: .014, swell: .015, dip: 8, seed: 3 }); }, { seed: 8, color: ['#33407a', '#141a36'] });
    let g = front.g; g.clearRect(0, 0, W, H); g.drawImage(P.till, 0, 0, W, H); over(g, mark, 0, 0, W, H, 'multiply', .62); over(g, sign); over(g, print);
    g = rear.g; g.clearRect(0, 0, W, H); g.drawImage(P.tillb, 0, 0, W, H); g.save(); g.translate(W, 0); g.scale(-1, 1); for (const c of [sign, print]) over(g, c, 0, 0, W, H, 'multiply', .07); g.restore(); over(g, hand);
  };
  write();
  const root = el('div.p2'), live = sheetOf(W + 2 * M, H + 2 * M, 'live'), shade = shadowOf(front, 12); live.style.left = live.style.top = -M + 'px'; root.append(shade, live); ctx.box.append(root); ctx.fit(root, W, H, 1.42);
  const turn = spring(-.5, 46, 8.5), curl = spring(.5, 70, 6); let base = 0, held = false, side = 0, rest = false;
  const draw = () => {
    const a = turn.x, c = curl.x, ca = Math.cos(a), sa = Math.sin(a), R = W / 2 / Math.max(.02, Math.abs(c)) * Math.sign(c || 1), g = live.g; g.clearRect(0, 0, W + 2 * M, H + 2 * M);
    bend(g, { front, back: rear, w: W, h: H, n: 64, cx: W / 2 + M, cy: H / 2 + M, eye: 1000, curve: u => { const f = (u * 2 - 1) * c, x = R * Math.sin(f), z = R * (Math.cos(f) - 1) + R * (1 - Math.cos(c)) * .5; return [x * ca - z * sa, x * sa + z * ca]; } });
    const open = Math.abs(ca); shade.style.transform = `translate(${W / 2 * (1 - Math.max(.12, open)) + 9}px,${15 + (1 - open) * 10}px) scaleX(${Math.max(.12, open)})`;
  };
  const settle = to => { base = to; turn.to = to * Math.PI; const s = ((to % 2) + 2) % 2; if (s !== side) { side = s; ctx.A.fx('paper'); if (s) { ctx.mem.turned = 1; ctx.keep(); ctx.say(t.look); } else ctx.say(null); } };
  ctx.every(dt => { turn.step(dt); curl.step(dt); const s = turn.still && curl.still; if (!s || !rest) draw(); rest = s; });
  curl.to = .13; turn.to = 0; ctx.A.fx('paper');
  if (!ctx.mem.turned) { ctx.after(1500, () => { if (!side && !held) turn.v = 3.6; }); ctx.after(5200, () => { if (!side && !held) turn.v = -4; }); }   // it lifts an edge, as if there were a draught
  grab(ctx, live, { start: () => { held = true; curl.to = .24; }, move: p => { turn.to = base * Math.PI - clamp(p.dx / (W * .92), -1.1, 1.1) * Math.PI; }, end: p => { held = false; curl.to = .13; const go = -p.dx / (W * .92) - p.vx / 1500; settle(base + (go > .3 ? 1 : go < -.3 ? -1 : 0)); }, tap: p => { held = false; curl.to = .13; curl.v += 3; settle(base + (p.x > W / 2 + M ? 1 : -1)); } });
  ctx.plain(() => side ? [t.paper.back] : [t.paper.front]);
  return { relang() { write(); rest = false; } };
}
