// Pictures for the string: the papers as sprites with a soft shadow, a wooden peg, and the cotton itself.
import { el, seeded } from '../../util.js';
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** The picture of one paper in this language. The photograph is the real one if it is there, otherwise a stand-in. */
export const picture = (id, lang) => id === 'photo' ? load('img/photo/small.jpg').catch(() => load('img/pegs/photo.webp')) : load(`img/pegs/${id}_${lang}.webp`);
const WIDE = { photo: 1.24, pocket: 1.3, socks: 1.12 };
/** How large a paper hangs when a place on the string is `gap` wide: [w, h]. */
export const size = (id, img, gap, room) => { const w = Math.min(gap * .95 * (WIDE[id] || 1), room * img.width / img.height * (WIDE[id] ? .8 : 1)); return [w, w * img.height / img.width]; };
/** The paper with its shadow, ready to be drawn at this size. */
export function sprite(img, w, h, q) {
  const m = 18, c = el('canvas'); c.width = Math.ceil((w + m * 2) * q); c.height = Math.ceil((h + m * 2) * q); const g = c.getContext('2d'); g.scale(q, q); g.imageSmoothingQuality = 'high'; g.save(); g.shadowColor = 'rgba(6,5,10,.62)'; g.shadowBlur = 11 * q; g.shadowOffsetX = 4 * q; g.shadowOffsetY = 8 * q; g.drawImage(img, m, m, w, h); g.restore();
  g.save(); g.globalCompositeOperation = 'source-atop'; const l = g.createLinearGradient(m, m, m + w, m + h); l.addColorStop(0, 'rgba(255,244,214,.10)'); l.addColorStop(.55, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(20,12,24,.20)'); g.fillStyle = l; g.fillRect(m, m, w, h); g.restore(); c.m = m; c.w = w; c.h = h; return c;
}
/** A clothes peg, seen from the front: two legs of beech, a wire spring, worn grey at the mouth. n: which one, for its grain. */
export function peg(n, q) {
  const W = 15, H = 38, c = el('canvas'), r = seeded(n * 31 + 5); c.width = (W + 12) * q; c.height = (H + 14) * q; const g = c.getContext('2d'); g.scale(q, q); g.translate(6, 5); const tone = 36 + r() * 8, body = new Path2D('M3.2,0 L11.8,0 Q13,0 13,1.4 L12.6,13 L13.4,20 L11.6,37 Q11.4,38 10.2,38 L4.8,38 Q3.6,38 3.4,37 L1.6,20 L2.4,13 L2,1.4 Q2,0 3.2,0 Z');
  g.save(); g.shadowColor = 'rgba(5,4,8,.6)'; g.shadowBlur = 5 * q; g.shadowOffsetX = 2 * q; g.shadowOffsetY = 3 * q; const l = g.createLinearGradient(1, 0, 14, 0); l.addColorStop(0, `hsl(${tone},44%,72%)`); l.addColorStop(.38, `hsl(${tone},42%,64%)`); l.addColorStop(.5, `hsl(${tone - 4},36%,40%)`); l.addColorStop(.56, `hsl(${tone},42%,66%)`); l.addColorStop(1, `hsl(${tone - 3},38%,47%)`); g.fillStyle = l; g.fill(body); g.restore();
  g.save(); g.clip(body); g.lineWidth = .5; for (let i = 0; i < 9; i++) { const x = 2 + r() * 11; g.strokeStyle = `rgba(92,58,26,${.12 + r() * .22})`; g.beginPath(); g.moveTo(x, -1); g.bezierCurveTo(x + r() * 1.6 - .8, 12, x + r() * 2 - 1, 25, x + r() * 1.6 - .8, 39); g.stroke(); } const w = g.createLinearGradient(0, 22, 0, 38); w.addColorStop(0, 'rgba(70,60,52,0)'); w.addColorStop(1, 'rgba(70,60,52,.42)'); g.fillStyle = w; g.fillRect(0, 0, 16, 40); g.strokeStyle = 'rgba(50,28,12,.75)'; g.lineWidth = .9; g.beginPath(); g.moveTo(7.5, -1); g.lineTo(7.5, 39); g.stroke(); g.restore();
  g.lineCap = 'round'; for (const [y, col, lw] of [[16.6, 'rgba(20,14,10,.6)', 2.2], [16, '#8b8d92', 1.5], [15.6, '#d9dce2', .6]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(.8, y + 1.2); g.quadraticCurveTo(7.5, y - 2.4, 14.2, y + 1.2); g.stroke(); g.beginPath(); g.moveTo(1.4, y + 4); g.quadraticCurveTo(7.5, y + 6.4, 13.6, y + 4); g.stroke(); } c.w = W + 12; c.h = H + 14; return c;
}
/** One length of cotton. thin: the part that goes behind, from the end of one row to the start of the next. */
export function cotton(g, p, thin) {
  g.lineCap = g.lineJoin = 'round'; const s = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(p); }; g.save(); if (thin) g.globalAlpha = .5; g.save(); g.translate(3, 6); s('rgba(5,4,8,.38)', 3.4); g.restore(); s('#5d4629', 3.3); s('#d6c49a', 2.2); g.lineCap = 'butt'; g.setLineDash([1.5, 2.4]); s('rgba(104,78,44,.72)', 2.3); g.setLineDash([]); g.restore();
}
/** A small nail with a round head. */
export function nail(g, x, y, r = 4.6) { g.save(); g.fillStyle = 'rgba(4,3,8,.5)'; g.beginPath(); g.ellipse(x + 3, y + 4.6, r * 1.1, r, 0, 0, 7); g.fill(); const l = g.createRadialGradient(x - r * .4, y - r * .5, .4, x, y, r * 1.2); l.addColorStop(0, '#e9ecf2'); l.addColorStop(.4, '#8d9098'); l.addColorStop(1, '#34343c'); g.fillStyle = l; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore(); }
