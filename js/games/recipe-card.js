// The grandmother's recipe card: two halves of one picture. Her lines are laid out so that each of them crosses the tear at the same place, whatever the language.
import { el, clamp, seeded } from '../util.js';
import { pics, sprite } from './games1-kit.js';
export const CARD = { w: 372, h: 244, row: 47 };                                            // units; four lines, 47 apart
const Q = 3.5, BASE = [55, 102, 149, 196], HALF = { L: { x: 0, w: 224.857 }, R: { x: 174.857, w: 197.143 } }, ROOM = { L: 180, R: 153 }, EDGE = { L: 192.5, R: 206.5 };
const font = z => `${z}px Comforter`;
export const load = sides => Promise.all([pics(...[...sides].flatMap(s => ['card' + s, 'sh' + s])), document.fonts.load(font(30), 'Aaửđ').catch(() => 0)]).then(([p]) => Object.fromEntries([...sides].map((s, i) => [s, { img: p[i * 2], sh: p[i * 2 + 1] }])));
/** One size of writing for the whole card, so that both halves are plainly the same hand. */
function size(g, lines) { g.font = font(30); let k = 1; for (const s of ['L', 'R']) for (const l of lines) k = Math.min(k, ROOM[s] / g.measureText(l[s === 'L' ? 0 : 1]).width); return 30 * clamp(k, .82, 1); }
/** Writes this half's words; lines are [left, right] in the language of the moment. */
function hand(g, lines, side) {
  const z = size(g, lines), sp = z * .02; g.font = font(z); g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  lines.forEach((l, i) => {
    const R = seeded(40 + i), n = () => R() * 2 - 1, text = l[side === 'L' ? 0 : 1], w = g.measureText(text).width, sq = Math.min(1, ROOM[side] / w); g.save(); g.translate(199, BASE[i]); g.rotate(n() * .006); g.translate(EDGE[side] - 199 - (side === 'L' ? w * sq : 0), 0); g.scale(sq, 1);
    let x = 0; if (side === 'R') R(); for (const word of text.match(/\S+\s*/g)) { g.globalAlpha = .84 + R() * .12; g.fillStyle = g.strokeStyle = '#2b3154'; const y = n() * .7; g.fillText(word, x, y); g.lineWidth = .16 + R() * .22; g.strokeText(word, x, y); x += g.measureText(word).width + sp; } g.restore();
  });
}
/** Half a card as an element in units: its shadow (.sh), and a canvas (.card). half.write(pairs, tr) writes it again. */
export function half(side, { img, sh }) {
  const H = HALF[side], c = el('canvas.g1card'), g = c.getContext('2d'), box = el('div.g1half'), s = sprite(sh, 'g1sh', H.w + 32, CARD.h + 32); c.width = Math.round(H.w * Q); c.height = CARD.h * Q; c.style.cssText = `width:${H.w}px;height:${CARD.h}px`; box.style.cssText = `left:${H.x}px;width:${H.w}px;height:${CARD.h}px`; box.append(s, c);
  return Object.assign(box, { sh: s, card: c, x0: H.x, w: H.w, write(lines, tr) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); g.setTransform(Q, 0, 0, Q, -H.x * Q, 0); g.globalCompositeOperation = 'multiply'; hand(g, lines.map(l => l.map(tr)), side); } });
}
/** One half looked at alone: it lies a little crooked, and tips under the finger. */
export function alone(ctx, side, words) {
  let h = null, tx = 0, ty = 0, x = 0, y = 0; const hold = el('div.g1alone'), lines = ctx.T.recipe.lines, title = () => { ctx.root.querySelector('.name').textContent = ctx.tr(words.name); }; title(); ctx.say(words.look); ctx.plain(() => lines.map(l => l[side === 'L' ? 0 : 1]));
  load(side).then(p => { if (ctx.dead) return; h = half(side, p[side]); h.style.left = 0; h.write(lines, ctx.tr); hold.append(h); ctx.box.append(hold); ctx.fit(hold, h.w + 14, CARD.h + 14, 1.75); requestAnimationFrame(() => hold.classList.add('on')); ctx.root.dataset.ready = 1; }).catch(e => console.error(e));
  ctx.on(ctx.box, 'pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }); ctx.on(ctx.box, 'pointerleave', () => { tx = ty = 0; });
  ctx.every(dt => { if (!h) return; const nx = x + (tx - x) * Math.min(1, dt * 6), ny = y + (ty - y) * Math.min(1, dt * 6); if (Math.abs(nx - x) + Math.abs(ny - y) < 1e-4 && h.style.transform) return; x = nx; y = ny; h.style.transform = `perspective(900px) rotateY(${x * 11}deg) rotateX(${-y * 11}deg) rotate(${side === 'L' ? -2.2 : 2.6}deg)`; h.sh.style.transform = `translate(${4 - x * 14}px,${6 - y * 14}px)`; });
  return { relang() { title(); h?.write(lines, ctx.tr); }, close() {} };
}
