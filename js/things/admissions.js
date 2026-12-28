// The Colonel's admissions book: a big army ledger, numbers in parade order, and one tuft of wool pinned beside patient 212.
import { el } from '../util.js';
import { prepare, sheetOf, over, spring, ink, pen, line, HAND } from '../paper2.js';
import { scrawl } from '../paper2-ink.js';
import { book, covers } from '../paper2-book.js';
const W = 360, H = 588, PITCH = 31, TOP = 99, INK = ['#3a477c', '#141a36'], COL = 74, END = W - 26;

/** Printed lines: feint blue across, red down, a staff and snake at the head. */
const form = (left, title, lang) => ink(W, H, g => {
  g.lineWidth = .8; for (let y = TOP; y < H - 14; y += PITCH) { g.beginPath(); g.moveTo(left ? 6 : 12, y); g.lineTo(left ? W - 12 : W - 6, y); g.stroke(); }
}, { kind: 'print', color: ['#a9bccb', '#7f9bb0'], seed: 3, bold: 0 });
const red = () => ink(W, H, g => { g.lineWidth = 1; for (const x of [COL - 12, COL - 9, END]) { g.beginPath(); g.moveTo(x, 62); g.lineTo(x, H - 10); g.stroke(); } g.lineWidth = 1.8; g.beginPath(); g.moveTo(12, 64); g.lineTo(W - 10, 64); g.stroke(); g.lineWidth = .8; g.beginPath(); g.moveTo(12, 68); g.lineTo(W - 10, 68); g.stroke(); }, { kind: 'print', color: ['#d08d80', '#a8483c'], seed: 4, bold: .02 });
const head = (g, title) => { const r = pen(g, title, { font: 'EB Garamond', weight: 600, size: 15, x: 0, y: 46, w: W, align: 'center', track: 2.2, tilt: 0, bob: 0, swell: 0, dip: 99, faint: 0 }); for (const k of [-1, 1]) { const x = W / 2 + k * 138; line(g, [[x, 24, 1.3], [x, 56, .8]], 2); line(g, [[x + 4, 52, .3], [x - 5, 48, .8], [x + 6, 42, 1], [x - 6, 35, 1.1], [x + 5, 29, 1], [x - 1, 25, .9], [x - 6, 27, .5]], 1.8); g.beginPath(); g.arc(x, 22, 2.6, 0, 7); g.fill(); } return r; };

/** Little working drawings in the margin. */
const SKETCH = {
  eye: (g, x, y) => { line(g, [[x - 17, y, .4], [x - 8, y - 8, 1], [x + 4, y - 8, 1], [x + 16, y + 1, .4]], 1.3); line(g, [[x - 17, y, .3], [x - 5, y + 7, 1], [x + 8, y + 6, .8], [x + 16, y + 1, .3]], 1.2); g.lineWidth = 1.1; g.beginPath(); g.arc(x, y - 1, 6, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y - 1, 2.6, 0, 7); g.fill(); for (let i = -2; i < 3; i++) line(g, [[x + i * 6, y - 8 + Math.abs(i) * 1.6, 1], [x + i * 8, y - 14 + Math.abs(i) * 2, .3]], 1.1); },
  arm: (g, x, y) => { g.lineWidth = 1.2; g.beginPath(); g.arc(x - 20, y - 5, 5, 0, 7); g.stroke(); line(g, [[x - 15, y - 9, .6], [x - 2, y - 9, 1], [x + 10, y - 3, .8], [x + 20, y - 3, .5]], 1.2); line(g, [[x - 16, y - 1, .6], [x - 3, y - 1, 1], [x + 9, y + 4, .8], [x + 19, y + 3, .5]], 1.2); for (const [a, b] of [[27, -5], [29, -1], [28, 3]]) line(g, [[x + 19, y + b * .4, .8], [x + a, y + b, .5]], 1.3); line(g, [[x - 24, y + 11, .5], [x - 34, y + 7, .5], [x - 30, y - 8, .4]], 1); },
  leg: (g, x, y) => { line(g, [[x - 6, y - 17, .7], [x - 5, y - 4, 1], [x - 7, y + 8, .9]], 1.2); line(g, [[x + 4, y - 17, .7], [x + 4, y - 4, 1], [x + 2, y + 7, .9]], 1.2); line(g, [[x - 7, y - 17, .5], [x - 1, y - 20, .8], [x + 5, y - 17, .5]], 1.2); line(g, [[x - 8, y + 8, .8], [x + 3, y + 7, 1], [x + 15, y + 12, 1.2], [x + 14, y + 16, 1], [x - 8, y + 16, 1], [x - 8, y + 8, .8]], 1.3); line(g, [[x - 5, y + 11, .5], [x + 3, y + 10, .8]], 1); }
};
const row = (g, n, y, lines, seed, sketch) => { pen(g, String(n), { font: HAND.capitals, size: 25, x: 16, y: y - 5, w: 50, seed: n, each: .02 }); for (let i = 0; i < lines; i++) scrawl(g, COL, y - 5 + i * PITCH, (i === lines - 1 ? 130 : END - COL - 40) - (sketch ? 58 : 0), 19, seed + i, 1.35); if (sketch) SKETCH[sketch](g, END - 38, y + 8); };

export default async function admissions(ctx) {
  const P = await prepare(['ledger', 'cloth'], [HAND.colonel, HAND.capitals, '600 EB Garamond']), rows = ctx.T.admissions.paper.rows; if (ctx.dead) return {};
  const blank = left => { const c = sheetOf(W, H), g = c.g; g.save(); if (left) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(P.ledger, 0, 0, W, H); g.restore(); over(g, lines[left ? 1 : 0], 0, 0, W, H, 'multiply', .85); over(g, reds, 0, 0, W, H, 'multiply', .8); return c; };
  const lines = [form(0), form(1)], reds = red();
  /** A page of patients long since discharged. */
  const old = (first, plan, left) => () => { const c = blank(left); over(c.g, ink(W, H, g => { let y = TOP + PITCH; plan.forEach(([n, s], i) => { row(g, first + i, y, n, first * 7 + i, s); y += PITCH * (n + 1); }); }, { color: INK, seed: first })); return c; };
  const caps = s => s.toLocaleUpperCase(ctx.lang()), split = s => { const m = s.match(/^(.+?\.)\s+(?=\p{Lu})(.*)$/su); return m ? [m[1], m[2]] : [s, '']; };
  const last = sheetOf(W, H), plainBack = blank(1), write = () => {
    const g = last.g; g.clearRect(0, 0, W, H); g.drawImage(blank(0), 0, 0, W, H); over(g, ink(W, H, g => head(g, caps(ctx.tr(ctx.T.admissions.name))), { kind: 'print', color: ['#5b5a55', '#35332f'], seed: 9 }));
    let y = TOP + PITCH; const w = END - COL - 4, C = { font: HAND.capitals, size: 20.5, lead: PITCH / 20.5, x: COL, w, each: .018, tilt: .004, bob: .012, swell: .01, dip: 9 }, F = { font: HAND.colonel, size: 27, lead: PITCH / 27, x: COL, w, skew: -.5, tilt: .005, bob: .012, swell: .012, dip: 9 };
    over(g, ink(W, H, g => { rows.forEach(([n, ...text], i) => { pen(g, n, { font: HAND.capitals, size: 25, x: 16, y: y - 5, w: 50, seed: 3 + i, each: .02 }); text.forEach((p, j) => { let s = ctx.tr(p); if (!j) { const [a, b] = split(s); y = pen(g, caps(a), { ...C, y: y - 6, seed: 5 + i }).y + 6 + PITCH; s = b; } if (s) y = pen(g, s, { ...F, y: y - 6, seed: 11 + i * 3 + j, w: j ? w - 26 : w }).y + 6 + PITCH; last.note = y; }); y += PITCH * .0 + (i ? 0 : PITCH); }); }, { color: INK, seed: 21 }));
  };
  write();
  const board = covers(P.cloth, W, H);
  const b = book(ctx, {
    pw: W, ph: H, board, thick: [17, 9], at: 2, max: 1.25, lift: 10, on: what => { if (what === 'open') tuft.hidden = b.i !== 3; if (what === 'lift') tuft.hidden = true; },
    leaves: [{ front: old(191, [[2], [3, 'leg'], [2], [2]]), back: old(195, [[3], [2, 'eye'], [2], [2]], 1) }, { front: old(199, [[2, 'arm'], [2], [3], [2]]), back: old(203, [[2], [3], [2, 'leg'], [2]], 1) }, { front: old(207, [[3, 'eye'], [2], [2, 'arm'], [2]]), back: blankBack }, { front: () => last, back: () => plainBack }, { front: () => blank(0), back: () => plainBack }]
  });
  function blankBack() { return plainBack; }
  // ---- a sample of the sock, for the file
  const tuft = el('div.p2tuft', { hidden: true }), wool = sheetOf(64, 54); tuft.append(wool); b.items.append(tuft); wool.style.position = 'static'; const nod = spring(0, 190, 7);
  const place = () => { tuft.style.left = END - 38 + 'px'; tuft.style.top = Math.min(H - 60, (last.note || 480) - PITCH - 12) + 'px'; }; place(); drawWool(wool.g);
  ctx.every(dt => { if (nod.still) return; nod.step(dt); wool.style.transform = `rotate(${nod.x * .5}rad) scale(${1 + nod.x * .1},${1 - nod.x * .16})`; });
  b.tapped = (x, y) => { if (tuft.hidden || b.busy) return false; const X = parseFloat(tuft.style.left), Y = parseFloat(tuft.style.top); if (x < X - 4 || x > X + 64 || y < Y - 4 || y > Y + 56) return false; nod.v += 7; ctx.A.fx('needle'); return true; };
  ctx.plain(() => b.i === 3 ? rows.map(([n, ...t]) => n + '. ' + t.map(ctx.tr).join(' ')) : []);
  return { relang() { write(); place(); b.dirty(); }, close() { b.stop(); } };
}
/** A tuft of red wool under a dressmaker's pin. */
function drawWool(g) {
  const h = s => { const v = Math.sin(s * 127.1) * 43758.5; return v - Math.floor(v); }; g.save(); g.shadowColor = 'rgba(20,10,10,.4)'; g.shadowBlur = 5; g.shadowOffsetX = 3; g.shadowOffsetY = 4; g.fillStyle = 'rgba(122,40,36,.9)'; g.beginPath(); g.ellipse(33, 30, 15, 10.5, -.3, 0, 7); g.fill(); g.restore();
  for (let i = 0; i < 230; i++) { const a = h(i) * 6.28, r = 3 + h(i + .3) * 12, x = 33 + Math.cos(a) * r * 1.15, y = 30 + Math.sin(a) * r * .75, d = a + 1.2 + h(i + .7) * 2, L = 5 + h(i + .9) * 11, k = (h(i + .5) - .5) * 14, l = 26 + h(i + .2) * 34 - (y - 24) * .6; g.strokeStyle = `hsla(${4 + h(i + .1) * 8},${46 + h(i) * 16}%,${l}%,${.4 + h(i + .4) * .5})`; g.lineWidth = .5 + h(i + .6) * .7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(d) * L * .5 - Math.sin(d) * k * .4, y + Math.sin(d) * L * .5 + Math.cos(d) * k * .4, x + Math.cos(d) * L, y + Math.sin(d) * L); g.stroke(); }
  g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(30,20,20,.3)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(9, 47); g.lineTo(55, 15); g.stroke(); const s = g.createLinearGradient(20, 26, 23, 30); s.addColorStop(0, '#f4f3ee'); s.addColorStop(1, '#77787c'); g.strokeStyle = '#c9c9c4'; g.lineWidth = 1.3; for (const [a, b] of [[0, .3], [.66, 1]]) { g.beginPath(); g.moveTo(6 + 47 * a, 43 - 32 * a); g.lineTo(6 + 47 * b, 43 - 32 * b); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = .45; g.beginPath(); g.moveTo(37, 21.6); g.lineTo(52, 11.4); g.stroke(); const p = g.createRadialGradient(52, 9.6, .3, 53.4, 11, 4); p.addColorStop(0, '#fff'); p.addColorStop(.4, '#d8d7d0'); p.addColorStop(1, '#83827c'); g.fillStyle = p; g.beginPath(); g.arc(53.4, 11, 3.1, 0, 7); g.fill(); g.restore();
}
