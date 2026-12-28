// The signal-box register. Three rows in pencil, and the stub they were written with, tied on so that nobody walks off with it.
import { el, clamp } from '../util.js';
import { prepare, sheetOf, over, shadowOf, spring, tween, ink, pen, line, HAND } from '../paper2.js';
import { scrawl } from '../paper2-ink.js';
import { book, covers } from '../paper2-book.js';
const W = 360, H = 590, PITCH = 32, TOP = 116, C1 = 102, C2 = W - 48, GREEN = ['#86a392', '#3d5f4b'], LEAD = ['#4a494f', '#1c1c22'];
const rule = (g, x, y, X, Y, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); };

/** Engravings: a semaphore, a clock, an engine and a bell, where other books have words. */
const signal = (g, x, up) => { rule(g, x, 18, x, 60, 2.2); rule(g, x - 8, 60, x + 8, 60, 2.2); line(g, [[x, 7, .2], [x, 18, 1.5]], 3); g.save(); g.translate(x, 24); g.scale(x < W / 2 ? -1 : 1, 1); g.rotate(up ? -.72 : 0); g.fillRect(-5, -3.5, 31, 7); g.clearRect(17, -3.5, 3.4, 7); g.beginPath(); g.arc(-7, 1, 3.6, 0, 7); g.fill(); g.restore(); };
const clock = (g, x, y) => { g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 11, 0, 7); g.stroke(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; rule(g, x + Math.cos(a) * 8, y + Math.sin(a) * 8, x + Math.cos(a) * 9.6, y + Math.sin(a) * 9.6, 1); } rule(g, x, y, x, y - 7.4, 1.4); rule(g, x, y, x + 5, y + 2.6, 1.8); };
const engine = (g, x, y) => { g.fillRect(x - 13, y - 6, 26, 9.5); g.fillRect(x - 21, y - 13, 10, 16.5); g.clearRect(x - 18.6, y - 10, 5, 5); g.fillRect(x + 6, y - 12, 4, 7); g.fillRect(x + 4.6, y - 14, 6.8, 2.6); g.beginPath(); g.arc(x - 2, y - 6, 3.4, 0, 7); g.fill(); for (const [a, r] of [[-16, 4.4], [-5, 4.4], [6, 3.2]]) { g.lineWidth = 1.6; g.beginPath(); g.arc(x + a, y + 10.6 - r, r, 0, 7); g.stroke(); } line(g, [[x + 8, y - 17, .5], [x + 1, y - 22, 1.1], [x - 11, y - 20, 1.3], [x - 25, y - 24, .4]], 2.6); rule(g, x - 34, y + 11.6, x + 26, y + 11.6, 1.1); };
const bell = (g, x, y) => { g.save(); g.translate(x, y); g.fill(new Path2D('M-9 6C-6 3 -6.5 0 -6 -4C-5 -10 5 -10 6 -4C6.5 0 6 3 9 6Z')); for (const [b, r] of [[8.4, 2.3], [-10, 1.9]]) { g.beginPath(); g.arc(0, b, r, 0, 7); g.fill(); } g.restore(); };
const form = left => ink(W, H, g => {
  const a = left ? 7 : 14, z = left ? W - 14 : W - 7; for (let y = TOP + PITCH; y < H - 12; y += PITCH) rule(g, a, y, z, y, .7); for (const x of [C1, C1 + 3, C2, C2 + 3]) rule(g, x, 70, x, H - 10, 1); rule(g, a, 70, z, 70, 1.9); rule(g, a, TOP - 5, z, TOP - 5, 1.9); rule(g, a, TOP - 2, z, TOP - 2, .7);
  signal(g, W / 2 - 134, left); signal(g, W / 2 + 134, !left); clock(g, (a + C1) / 2, 90); g.save(); g.translate((C1 + C2) / 2 + 3, 96); g.scale(.84, .84); engine(g, 0, 0); g.restore(); bell(g, (C2 + z) / 2 + 1, 90);
}, { kind: 'print', color: GREEN, seed: 3 + left, bold: .02 });
const tick = (g, y, k) => line(g, [[C2 + 12, y - 12, .5], [C2 + 18 + k, y - 6, 1.1], [C2 + 32, y - 23 - k, .5]], 1.9);

export default async function linelog(ctx) {
  const P = await prepare(['register', 'cloth', 'pencil'], [HAND.signal, '600 EB Garamond']), rows = ctx.T.linelog.paper.rows; if (ctx.dead) return {};
  const forms = [form(0), form(1)], sheet = left => { const c = sheetOf(W, H), g = c.g; g.save(); if (left) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(P.register, 0, 0, W, H); g.restore(); over(g, forms[left], 0, 0, W, H, 'multiply', .9); return c; };
  /** Other nights, other trains: rows nobody will read again. */
  const old = (seed, left) => () => { const c = sheet(left); over(c.g, ink(W, H, g => { for (let y = TOP + PITCH, n = 0; y < H - 20; n++) { const k = Math.min(1 + (seed * 7 + n * 5) % 3, Math.floor((H - 20 - y) / PITCH) + 1); scrawl(g, 24, y - 6, 52, 16, seed + n, 1.3); for (let j = 0; j < k; j++) scrawl(g, C1 + 13, y - 6 + j * PITCH, j === k - 1 ? 96 : C2 - C1 - 28, 18, seed * 3 + n * 4 + j, 1.3); tick(g, y, n % 3); y += PITCH * (k + (n % 3 === 2)); } }, { kind: 'pencil', color: LEAD, seed })); return c; };
  const page = sheet(0), clean = sheet(0), write = () => {
    const g = page.g; g.clearRect(0, 0, W, H); g.drawImage(clean, 0, 0, W, H);
    over(g, ink(W, H, g => pen(g, ctx.tr(ctx.T.linelog.name).toLocaleUpperCase(ctx.lang()), { font: 'EB Garamond', weight: 600, size: 15, x: 50, y: 45, w: W - 100, align: 'center', track: 2, tilt: 0, bob: 0, swell: 0, dip: 99, faint: 0 }), { kind: 'print', color: GREEN, seed: 9 }));
    const lead = ink(W, H, g => { let y = TOP + PITCH; rows.forEach(([a, b], i) => { const F = { font: HAND.signal, size: 28.5, lead: PITCH / 28.5, tilt: .008, bob: .02, swell: .02, dip: 10, faint: .9 }, s = ctx.tr(a), m = s.match(/^(\S+)\s+(\S+)$/); let end = pen(g, m ? m[1] : s, { ...F, x: 20, y: y - 6, w: C1 - 24, seed: 4 + i }).y; if (m) end = pen(g, m[2], { ...F, x: 26, y: y - 6 + PITCH, w: C1 - 24, seed: 14 + i }).y; end = Math.max(end, pen(g, ctx.tr(b), { ...F, x: C1 + 13, y: y - 6, w: C2 - C1 - 18, seed: 24 + i }).y); tick(g, y, i); y = end + 6 + PITCH * 2; }); }, { kind: 'pencil', color: LEAD, seed: 17 }); over(g, lead); over(g, lead, 0, 0, W, H, 'multiply', .75);
  };
  write();
  const fade = v => { cord.style.opacity = stub.style.opacity = v; }, b = book(ctx, { pw: W, ph: H, board: covers(P.cloth, W, H, { tint: '#4a2320', leather: '#2a2422' }), thick: [13, 13], at: 1, max: 1.25, hint: false, on: w => { if (!busy) fade(w === 'lift' ? 0 : 1); }, leaves: [{ front: old(31, 0), back: old(47, 1) }, { front: () => page, back: () => clean }] });

  // ---- the stub on its string
  const L = 188, T = L * 133 / 600, HOME = [196, 520, -.24], EYE = [346, -4], stub = el('div'), wood = sheetOf(L, T), cord = sheetOf(W + 60, H + 60), roll = spring(0, 60, 5); let pos = [], free = !!ctx.mem.pencil, busy = false, live = false, left = 0;
  wood.g.drawImage(P.pencil, 0, 0, L, T); const dark = shadowOf(wood, 5); stub.append(dark, wood); stub.style.cssText = `position:absolute;left:0;top:0;width:${L}px;height:${T}px;transition:opacity .2s`; cord.style.cssText += ';left:-24px;top:-24px;transition:opacity .2s'; cord.g.translate(24, 24); b.items.append(cord, stub);
  const put = (x, y, a, up = 0) => { pos = [x, y, a]; stub.style.transform = `translate(${x - L / 2}px,${y - T / 2}px) rotate(${a}rad) scale(${1 + up * .08})`; dark.style.transform = `translate(${1 + up * 5}px,${4 + up * 14}px)`; }, knot = () => [pos[0] + Math.cos(pos[2]) * L * .425, pos[1] + Math.sin(pos[2]) * L * .425]; put(...HOME);
  const way = [EYE, [351, 90], [341, 200], [350, 310], [340, 400], [346, 470], [320, 512], knot()], pts = [], len = [0];
  for (let i = 0; i < way.length - 1; i++) for (let k = 0; k < 5; k++) { const p = j => way[clamp(j, 0, way.length - 1)], u = k / 5, f = d => .5 * (2 * p(i)[d] + (p(i + 1)[d] - p(i - 1)[d]) * u + (2 * p(i - 1)[d] - 5 * p(i)[d] + 4 * p(i + 1)[d] - p(i + 2)[d]) * u * u + (3 * p(i)[d] - p(i - 1)[d] - 3 * p(i + 1)[d] + p(i + 2)[d]) * u * u * u); pts.push({ x: f(0), y: f(1), u: f(0), v: f(1) }); }
  pts.push({ x: way[7][0], y: way[7][1], u: way[7][0], v: way[7][1] }); for (let i = 1; i < pts.length; i++) len[i] = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); const N = pts.length - 1;
  /** One sixtieth of a second of string: it lies where it was put, but it cannot stretch. */
  const step = () => {
    for (let i = 1; i <= N; i++) { const p = pts[i], vx = (p.x - p.u) * .9, vy = (p.y - p.v) * .9; p.u = p.x; p.v = p.y; p.x += vx; p.y += vy; if (free && i < N) { p.x += ((pts[i - 1].x + pts[i + 1].x) / 2 - p.x) * .1; p.y += ((pts[i - 1].y + pts[i + 1].y) / 2 - p.y) * .1; } } if (!free) [pts[N].x, pts[N].y] = knot();
    for (let n = 0; n < 24; n++) for (let i = 1; i <= N; i++) { const a = pts[i - 1], c = pts[i], dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - len[i]) / d; if (f <= 0) continue; const A = i === 1 ? 0 : !free && i === N ? 1 : .5, C = !free && i === N ? 0 : 1 - A; a.x += dx * f * A; a.y += dy * f * A; c.x -= dx * f * C; c.y -= dy * f * C; }
  };
  const whip = () => pts.forEach((p, i) => { const k = i / N, dx = EYE[0] - p.x, dy = EYE[1] - p.y, d = Math.hypot(dx, dy) || 1; p.u = p.x - (dx / d * 40 + Math.sin(i * .8) * 9) * k; p.v = p.y - dy / d * 40 * k; });
  const draw = () => {
    const g = cord.g, path = (x, y) => { g.beginPath(); g.moveTo(pts[0].x + x, pts[0].y + y); for (let i = 1; i < N; i++) g.quadraticCurveTo(pts[i].x + x, pts[i].y + y, (pts[i].x + pts[i + 1].x) / 2 + x, (pts[i].y + pts[i + 1].y) / 2 + y); g.lineTo(pts[N].x + x, pts[N].y + y); }, stroke = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    g.clearRect(-24, -24, W + 60, H + 60); g.lineCap = g.lineJoin = 'round'; path(2.5, 4.5); stroke('rgba(20,12,8,.32)', 3.6); path(0, 0); stroke('#6b5232', 3.3); stroke('#cfbb90', 2.3); g.lineCap = 'butt'; g.setLineDash([1.5, 2.5]); stroke('rgba(112,84,48,.75)', 2.4); g.setLineDash([]);
    if (free) { const a = pts[N], c = pts[N - 1], d = Math.atan2(a.y - c.y, a.x - c.x); for (const k of [-.7, -.15, .5]) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(a.x + Math.cos(d + k) * 8, a.y + Math.sin(d + k) * 8); stroke('#cfbb90', 1); } }
    const [x, y] = EYE, r = g.createLinearGradient(x - 6, y - 6, x + 6, y + 6); r.addColorStop(0, '#f2dc9c'); r.addColorStop(.5, '#a97f35'); r.addColorStop(1, '#5d4015'); g.fillStyle = 'rgba(10,6,4,.8)'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.beginPath(); g.arc(x, y, 5.4, 0, 7); stroke(r, 2.6);
  };
  if (free) { stub.hidden = true; whip(); for (let i = 0; i < 90; i++) step(); } draw();
  ctx.every(dt => { if (!busy && !roll.still) { roll.step(dt); put(HOME[0] + roll.x * 6, HOME[1] + roll.x * 5, HOME[2] + roll.x * .05); live = true; } if (!live) return; left = Math.min(left + dt, .05); while (left > 0) { step(); left -= 1 / 60; } draw(); if (!busy && roll.still) live = false; });
  const take = async () => {
    busy = live = true; ctx.A.fx('string'); const [x, y, a] = pos; await tween(ctx, 430, k => put(x - 48 * k, y + 54 * k, a - .04 * k, k));
    free = true; whip(); ctx.A.fx('snap'); ctx.mem.pencil = 1; ctx.keep(); ctx.solve('pencil'); stub.style.transition = 'none';
    await tween(ctx, 1000, k => { put(x - 48 - 26 * k, y + 54 - 96 * Math.sin(k * 2.2), a - .04 + .55 * k, 1 + 3.2 * k); stub.style.opacity = clamp(2.2 - 2.4 * k); }); stub.hidden = true; ctx.after(1200, () => { busy = false; });
  };
  b.tapped = (x, y) => { if (busy || free || b.busy) return false; const dx = x - pos[0], dy = y - pos[1], c = Math.cos(pos[2]), s = Math.sin(pos[2]); if (Math.abs(dx * c + dy * s) > L / 2 + 12 || Math.abs(dy * c - dx * s) > 30) return false; take(); return true; };
  if (!free) ctx.after(1700, () => { roll.v = 6; });                                 // it rolls a little, as pencils do
  ctx.plain(() => b.i ? rows.map(r => r.map(ctx.tr).join(' ')) : []);
  return { relang() { write(); b.dirty(); }, close() { b.stop(); } };
}
