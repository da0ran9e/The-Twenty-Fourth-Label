// The visitors' book of Top House. One caller a year, always the same one; then three; then everybody.
import { el, clamp, seeded } from '../util.js';
import { prepare, sheetOf, over, shadowOf, tween, ink, pen, line, HAND } from '../paper2.js';
import { scrawl } from '../paper2-ink.js';
import { book } from '../paper2-book.js';
export const quiet = true;                                                          // T.visitors.look and .turn are said at the pages they belong to
const W = 360, H = 540, IN = 8, PW = W - IN, PH = H - 2 * IN, TOP = 60, ROW = 90, LEAD = 37, VANE = ['#5d5478', '#231c3a'], AMOS = ['#5a585f', '#26252c'], DOT = 'Oooh Baby', STRIP = [230, -32, 95, 310];
const rule = (g, x, y, X, Y, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); };

/** Printed on every page: the house on its hill, and a dotted line for each caller. */
const form = () => ink(W, H, g => {
  const x = PW / 2 + 4, y = 46; line(g, [[x - 62, y + 3, .2], [x - 34, y - 2, .8], [x - 12, y - 10, 1.1], [x + 12, y - 10, 1.1], [x + 34, y - 2, .8], [x + 62, y + 3, .2]], 1.5); g.fillRect(x - 7, y - 21, 15, 11); g.beginPath(); g.moveTo(x - 10, y - 20); g.lineTo(x + .5, y - 29); g.lineTo(x + 11, y - 20); g.fill(); g.fillRect(x + 4, y - 31, 3, 7); g.clearRect(x - 3.5, y - 18, 3, 3.4); g.clearRect(x + 2.5, y - 18, 3, 3.4); line(g, [[x + 6, y - 33, .5], [x + 10, y - 36, .9], [x + 7, y - 39, .8], [x + 13, y - 42, .3]], 1.3);
  for (const k of [-1, 1]) { rule(g, x + k * 72, y - 8, x + k * 146, y - 8, .9); g.save(); g.translate(x + k * 68, y - 8); g.rotate(.785); g.fillRect(-2, -2, 4, 4); g.restore(); } g.setLineDash([1, 3.4]); for (let i = 1; i < 6; i++) rule(g, 20, TOP + i * ROW, PW - 16, TOP + i * ROW, 1);
}, { kind: 'print', color: ['#c9ab86', '#8f6a48'], seed: 5 });

/** Somebody's name, written as people do write their names. */
const CAPS = [[[[0, -.2, .5], [.35, -.85, 1], [.5, -.7, .8], [.2, -.1, 1.1], [.05, 0, .9], [.2, .02, .9], [.6, -.1, .6]]], [[[.15, -.8, .6], [.05, .1, 1.2]], [[-.1, -.6, .4], [.3, -.95, 1], [.65, -.65, 1], [.15, -.35, .6], [.5, .05, .9], [.72, -.02, .5]]], [[[.6, -.75, .5], [.4, -.95, 1], [.15, -.7, 1], [.5, -.3, 1.1], [.3, .05, 1], [-.1, -.1, .6]]], [[[0, .05, .5], [.15, -.8, 1], [.3, -.1, 1], [.5, -.8, .9], [.62, 0, 1.1], [.78, -.08, .5]]], [[[.5, -.8, .5], [.1, -.6, 1], [.05, -.1, 1.1], [.4, 0, 1], [.6, -.5, .9], [.3, -.85, .8], [.8, -.9, .4]]], [[[-.1, -.8, .5], [.75, -.92, 1.1]], [[.35, -.85, .8], [.2, .1, 1.2], [0, -.05, .5]]]];
const sign = (g, [x, y, w, size, turn], r, wide) => {
  g.save(); g.translate(x, y); g.rotate(turn); g.transform(1, 0, (r() - .75) * .62, 1, 0, 0); const cap = (X, S) => { for (const s of CAPS[Math.floor(r() * 6)]) line(g, s.map(([a, b, k]) => [X + a * S, b * S, k]), wide * 1.15); }, S = size * 1.15, two = r() < .55, a = w * (two ? .3 : .72);
  cap(0, S); scrawl(g, S * .72, 0, a, size, Math.floor(r() * 9999), wide); if (two) { const X = S * .8 + a + 5; cap(X, S * .92); scrawl(g, X + S * .7, 0, w * .42, size, Math.floor(r() * 9999), wide); }
  const f = r(), e = w * 1.05; if (f < .3) line(g, [[e, -2, .4], [w * .5, 6, 1], [2, 5, .8], [w * .4, 9, .9], [e * .9, 5, .3]], wide); else if (f < .5) line(g, [[4, 6, .4], [w * .5, 4, 1.1], [e, 7, .3]], wide); g.restore();
};
/** One of them drew what he plays instead. */
const drum = (g, x, y) => { g.save(); g.translate(x, y); g.rotate(-.1); g.lineWidth = 1.4; for (const k of [0, 19]) { g.beginPath(); g.ellipse(0, k, 18, 5.6, 0, k ? 0 : 0, k ? Math.PI : 7); g.stroke(); } rule(g, -18, 0, -18, 19, 1.4); rule(g, 18, 0, 18, 19, 1.4); for (let i = 0; i < 4; i++) { const X = -17 + i * 9; line(g, [[X, 3 + Math.sin(i + .4) * 2, .7], [X + 4.5, 22.5, 1], [X + 9, 3 + Math.sin(i + 1) * 2, .7]], 1.1); } for (const k of [-1, 1]) { line(g, [[k * 26, -17, .7], [k * 4, -3, 1.1]], 1.7); g.beginPath(); g.arc(k * 3.4, -2.6, 2.2, 0, 7); g.fill(); } g.restore(); };

export default async function visitors(ctx) {
  const P = await prepare(['guest', 'cover', 'marble', 'strip'], [HAND.vane, HAND.amos, DOT, '600 EB Garamond']), t = ctx.T.visitors, made = []; if (ctx.dead) return {};
  const printed = form(), gutter = (g, left) => { const s = g.createLinearGradient(left ? W : 0, 0, left ? W - 60 : 60, 0); s.addColorStop(0, 'rgba(24,12,8,.6)'); s.addColorStop(.25, 'rgba(24,12,8,.22)'); s.addColorStop(1, 'rgba(24,12,8,0)'); g.fillStyle = s; g.fillRect(left ? IN : 0, IN, PW, PH); };
  const flip = (g, on, f) => { g.save(); if (on) { g.translate(W, 0); g.scale(-1, 1); } f(); g.restore(); };
  /** A page is made the first time it is seen, and written again when the language changes. */
  const page = (left, paint, stock = 'guest') => () => { const c = sheetOf(W, H); c.write = () => { c.g.clearRect(0, 0, W, H); if (stock) flip(c.g, left, () => c.g.drawImage(P[stock], 0, IN, PW, PH)); paint?.(c.g, left ? IN : 0); }; c.write(); made.push(c); return c; };
  const leather = (g, left) => flip(g, left, () => g.drawImage(P.cover, 0, 0, W, H));
  const front = page(0, g => { leather(g); const s = ctx.tr(t.name), x = W / 2 + 6, y = H * .275; g.textAlign = 'center'; let z = 31; do g.font = `600 ${z--}px "EB Garamond"`; while (g.measureText(s).width > 216); for (const [d, c] of [[-1.1, 'rgba(12,5,3,.8)'], [1.1, 'rgba(255,220,170,.2)']]) { g.fillStyle = c; g.fillText(s, x, y + d); } const k = g.createLinearGradient(70, y - 26, 300, y + 10); ['#94702e', '#ecd08a', '#a98038', '#f3dea0', '#8d6828', '#dbb970'].forEach((c, i) => k.addColorStop(i / 5, c)); g.fillStyle = k; g.fillText(s, x, y); }, null);
  const inside = page(1, g => { leather(g, 1); flip(g, 1, () => g.drawImage(P.marble, 0, IN, PW, PH)); gutter(g, 1); }, null), flyleaf = page(0, g => gutter(g, 0), 'marble');
  const twice = (g, c, a = 1) => { over(g, c, 0, 0, W, H, 'multiply', a); over(g, c, 0, 0, W, H, 'multiply', a * .45); }, V = (g, s, o) => pen(g, s, { font: HAND.vane, size: 39, lead: LEAD / (o.size || 39), space: 1.35, tilt: .012, bob: .04, swell: .03, each: .03, dip: 9, faint: .6, ...o });
  /** One entry: her date, the caller's own signature, her remark. Returns where the next line would go. */
  const entry = (s, name, y, x0, seed, sig) => { const i = s.indexOf(name); if (i < 0) return g => V(g, s, { x: x0 + 34, y: y + 38, w: PW - 66, seed }).y; return g => { const d = V(g, s.slice(0, i).trim(), { x: x0 + 24, y: y + 38, w: 130, seed }); sig.push([name, Math.max(x0 + 132, d.x + 16), y + 37, seed]); const rest = s.slice(i + name.length).trim(); g.save(); g.font = `39px "${HAND.vane}"`; const size = sig.once ? Math.min(39, 39 * (PW - 100) / (g.measureText(rest).width * 1.08)) : 39; g.restore(); return V(g, rest, { x: x0 + (size < 39 ? 44 : 58), y: y + 38 + LEAD, w: PW - (size < 39 ? 60 : 84), size, seed: seed + 50 }).y; }; };
  const many = (order, seed, fade) => (g, x0) => { over(g, printed, x0, 0, W, H); const sig = []; sig.once = true; twice(g, ink(W, H, g => order.forEach((n, i) => entry(ctx.tr(t.paper.many[n]), 'A. Quill.', TOP + i * ROW, x0, seed + i, sig)(g)), { color: VANE, seed, wave: 2 }), fade); over(g, ink(W, H, g => sig.forEach(([s, x, y, n]) => { const r = pen(g, s, { font: HAND.amos, size: 25, x, y, w: 200, seed: n, skew: -.03 }); line(g, [[x + 6, y + 8, .3], [x + 50, y + 6, 1], [r.x + 4, y + 9, .4]], 1.5); }), { color: AMOS, seed: seed + 3 }), 0, 0, W, H, 'multiply', fade); };
  const then = (g, x0) => { over(g, printed, x0, 0, W, H); const sig = []; twice(g, ink(W, H, g => { let y = TOP; t.paper.then.forEach((p, i) => { const end = entry(ctx.tr(p), 'D. Marlow.', y, x0, 80 + i * 7, sig)(g); y += ROW * Math.ceil((end - y + 6) / ROW); }); }, { color: VANE, seed: 71, wave: 2 })); over(g, ink(W, H, g => sig.forEach(([s, x, y, n]) => pen(g, s, { font: DOT, size: 31, x, y, w: 200, seed: n, skew: .08, each: .03 })), { color: ['#4f5a86', '#1d2750'], seed: 77 })); };
  // the page that everybody signed, one ink after another while the first pages are being read
  const all = sheetOf(W, H), r = seeded(82), spots = [], INKS = [{ color: ['#4a5690', '#161d42'] }, { color: ['#54504c', '#1b1917'] }, { color: ['#8a5f42', '#552d17'] }, { kind: 'pencil', color: ['#67666b', '#2f2f35'] }, { color: ['#75609c', '#3a2868'] }];
  all.g.drawImage(P.guest, 0, IN, PW, PH); for (let j = 0; j < 17; j++) for (let i = 0; i < 4; i++) if (j !== 11 || i !== 2) spots.push([18 + i * 82 + r() * 12 + j % 2 * 8, 40 + j * 28.8 + r() * 7, 44 + r() * 32, 11 + r() ** 2 * 15, (r() - .5) * .16 + (r() < .14 ? (r() - .5) * .8 : 0)]); for (let i = 0; i < 6; i++) spots.push([13 + r() * 3, 500 - i * 82, 54, 12, -Math.PI / 2 + (r() - .5) * .1], [PW - 10 - r() * 3, 34 + i * 82, 54, 12, Math.PI / 2 + (r() - .5) * .1]); spots.forEach(s => s.push(Math.floor(r() * 5)));
  const todo = INKS.map((o, n) => () => over(all.g, ink(W, H, g => { const q = seeded(200 + n); spots.forEach(s => s[5] === n && sign(g, s, q, 1.2 + q() * .7)); if (n === 2) drum(g, 212, 348); }, { ...o, seed: 60 + n }))); INKS.forEach((o, n) => ctx.after(900 + n * 320, () => todo.shift()?.())); const crowd = () => { while (todo.length) todo.shift()(); return all; };

  let said = null; const speak = () => { const s = b.i === 2 || b.i === 3 ? t.look : b.i === 5 ? t.turn : null; if (s !== said) ctx.say(said = s); };
  const b = book(ctx, {
    pw: W, ph: H, inset: IN, closed: true, thick: [5, 6], max: 1.3, lift: 36, on: (what, i, d) => { if (what === 'open') { open(b.i > 0); place(b.i); speak(); } else { if (!i && d < 0) open(false); if (i === 2) place(3); else if (i === 3) strip.hidden = true; } },
    leaves: [{ front, back: inside }, { front: flyleaf, back: page(1) }, { front: page(0, many([0, 1, 0, 2, 1], 11, .78)), back: page(1, many([1, 0, 1, 0, 2], 23, .84)) }, { front: page(0, many([0, 2, 1, 0, 1], 35, .9)), back: page(1, many([1, 0, 2, 1, 0], 47, .95)) }, { front: page(0, then), back: page(1) }, { front: crowd, back: page(1) }]
  });
  const boards = [1, 0].map(left => { const c = sheetOf(W, H); leather(c.g, left); const s = shadowOf(c, 14), x = left ? -W : 0; c.style.left = x + 'px'; s.style.left = x - 35 + 'px'; s.style.top = '-17px'; b.under.append(s); return [c, s]; }); b.under.append(boards[0][0], boards[1][0]); const open = on => boards[0].forEach(n => { n.hidden = !on; }); open(false);

  // ---- the strip of card somebody used for a bookmark
  const [SX, SY, SW, SH] = STRIP, strip = el('div'), card = sheetOf(SW, SH), dark = shadowOf(card, 5); card.g.drawImage(P.strip, 0, 0, SW, SH); strip.append(dark, card); strip.style.cssText = `position:absolute;left:0;top:0;width:${SW}px;height:${SH}px`; let taken = !!ctx.mem.recipe, at = [];
  const put = (x, y, a, up = 0) => { at = [x, y, a]; strip.style.transform = `translate(${x}px,${y}px) rotate(${a}rad) scale(${1 + up * .1})`; dark.style.transform = `translate(${1 + up * 7}px,${3 + up * 16}px)`; };
  const place = i => { strip.hidden = taken; if (taken) return; (i === 3 ? b.items : b.under).append(strip); i > 3 ? put(-SX - SW, SY, .02) : put(SX, SY, -.02); }; place(0);
  b.tapped = (x, y) => {
    if (taken || strip.hidden || b.busy || x < at[0] - 8 || x > at[0] + SW + 8 || y > (b.i === 3 ? SY + SH : 4)) return false; taken = true; ctx.A.fx('paper'); ctx.after(170, () => ctx.A.fx('crack')); ctx.mem.recipe = 1; ctx.keep(); const [X, Y, a] = at, under = b.i !== 3;
    tween(ctx, under ? 520 : 260, k => put(X, Y - (under ? 200 : 7) * k, a + .03 * k, under ? 0 : k * .5)).then(() => { ctx.solve('recipe'); return tween(ctx, 1000, k => { put(X - 60 * k, Y - (under ? 200 : 7) - 30 * k, a - .16 * k, .5 + 2.2 * k); strip.style.opacity = clamp(2.2 - 2.4 * k); }); }).then(() => { strip.hidden = true; }); return true;
  };
  ctx.plain(() => b.i === 2 || b.i === 3 ? t.paper.many : b.i === 4 ? t.paper.then : []);
  return { relang() { made.forEach(c => c.write()); b.dirty(); }, close() { b.stop(); } };
}
