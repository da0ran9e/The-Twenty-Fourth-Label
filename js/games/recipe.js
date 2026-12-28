// Two halves of one recipe, torn apart by hand. The lines are evenly spaced, so the halves can be laid together at the wrong height and still read, wrongly.
// Only at the right height do the torn fibres close and the ring from the cup join up. Nothing here says so in words.
import { el, clamp, damp, lerp, smooth } from '../util.js';
import { over, pics, sized, sprite } from './games1-kit.js';
import { CARD, half, load } from './recipe-card.js';
const ROW = CARD.row, NEAR = 34;                                                             // units: how close to the tear the half settles against it

export default function recipe(ctx) {
  const { A } = ctx, P = ctx.T.recipe.lines, root = el('div.g1.g1recipe'), stage = el('div.g1stage'); ctx.box.append(root);
  let L, R, under, seam, k = 1, x0 = 0, y0 = 0, at = { x: 90, y: 40, a: 5 }, to = { ...at }, lift = 0, join = 0, row = null, held = null, grip = null, home = false, wait = 0, still = 0, lim = null, nudge = 0, pulled = 0, moved = false, vx = 0;
  const rowOf = y => clamp(Math.round(y / ROW), -3, 3), close = () => Math.abs(at.x - 1.5) < NEAR && Math.abs(at.y) < 3.45 * ROW;
  function layout() {
    const a = ctx.area(), tall = a.W < a.H * .95; k = tall ? Math.min(1.75, (a.W - 14) / CARD.w) : Math.min(1.75, a.h / 292, (a.W - 40) / 560); x0 = (a.W - CARD.w * k) / 2 - (tall ? 0 : 30 * k); y0 = a.y + (a.h - CARD.h * k) * (tall ? .36 : .5); stage.style.transform = `translate(${x0}px,${y0}px) scale(${k})`;
    lim = { x0: (20 - x0) / k - 300, x1: (a.W - x0) / k - 235, y0: (a.y - y0) / k - 60, y1: (a.y + a.h - y0) / k - 170 }; if (!moved && !home) at = to = tall ? { x: 8, y: Math.min(lim.y1, 3 * ROW + 96), a: 6 } : { x: Math.min(lim.x1, 128), y: -ROW + 9, a: 4.5 }; at = { ...at }; draw();
  }
  function draw() {
    if (!R) return; const s = 1 + .035 * lift, out = 1 - join; R.style.transform = `translate(${at.x}px,${at.y}px) rotate(${at.a}deg) scale(${s})`; R.sh.style.transform = `translate(${lift * 5}px,${lift * 9}px)`; R.sh.style.opacity = out * lerp(1, .72, lift); under.style.transform = `translate(${at.x}px,${at.y}px) rotate(${at.a}deg)`; seam.style.opacity = join * .62; L.style.transform = `translate(${nudge}px,0)`;
  }
  /** Let go: near the tear it settles against the other half at the nearest line; elsewhere it stays where it is. */
  function settle() {
    if (!close()) { row = null; to = { x: at.x, y: at.y, a: clamp(at.a, -7, 7) || 3 }; A.fx('paper', { vol: .25 }); return; }
    row = rowOf(at.y); to = { x: row ? 3 : 0, y: row * ROW, a: 0 }; if (row) A.fx('paper', { vol: .4 }); else goHome();
  }
  function goHome() { if (home) return; home = true; over(ctx); held = null; row = 0; to = { x: 0, y: 0, a: 0 }; root.classList.remove('drag'); root.classList.add('done'); }
  const point = e => { const b = root.getBoundingClientRect(); return { x: (e.clientX - b.left - x0) / k, y: (e.clientY - b.top - y0) / k }; };
  const on = p => { const x = p.x - at.x, y = p.y - at.y; return x > 186 && x < CARD.w + 14 && y > -14 && y < CARD.h + 14; };
  ctx.on(root, 'pointerdown', e => {
    if (!R || held !== null || home) return; const p = point(e); if (!on(p)) { if (p.x > -10 && p.x < 200 && p.y > -10 && p.y < CARD.h + 10) pulled = 1; return; }
    held = e.pointerId; moved = true; grip = { x: p.x - at.x, y: p.y - at.y }; to = { ...at }; still = 0; try { root.setPointerCapture(held); } catch { /* a made-up event */ } root.classList.add('drag'); A.fx('paper', { vol: .35 });
  });
  ctx.on(root, 'pointermove', e => { if (e.pointerId !== held) { if (held === null && e.pointerType === 'mouse' && R) root.classList.toggle('over', !home && on(point(e))); return; } const p = point(e); to.x = clamp(p.x - grip.x, lim.x0, lim.x1); to.y = clamp(p.y - grip.y, lim.y0, lim.y1); });
  const up = e => { if (e.pointerId !== held) return; held = null; root.classList.remove('drag'); settle(); }; ctx.on(root, 'pointerup', up); ctx.on(root, 'pointercancel', up);
  ctx.every((dt, t) => {
    if (!R) return; let g = to;
    if (held !== null) {                                                                      // near the tear, each line is a faint notch
      const near = smooth(NEAR + 14, 8, Math.abs(to.x - 2)), r = rowOf(to.y), d = Math.abs(to.y - r * ROW) / ROW, pull = near * smooth(.42, .1, d) * .72, a = clamp(vx * .012, -5, 5); g = { x: lerp(to.x, r ? 3 : 0, pull), y: lerp(to.y, r * ROW, pull), a: lerp(a + 2.5, 0, near) }; const n = near > .5 && d < .3 ? r : null; if (n !== row && n !== null) A.fx('tap', { vol: .12, pitch: 1.4 }); row = n;
      still = r === 0 && Math.abs(at.x) < 7 && Math.abs(at.y) < 6 ? still + dt : 0; if (still > .4) goHome();
    }
    const q = held !== null ? 24 : home ? 9 : 12, px = at.x; at = { x: damp(at.x, g.x, q, dt), y: damp(at.y, g.y, q, dt), a: damp(at.a, g.a, 9, dt) }; vx = damp(vx, (at.x - px) / Math.max(dt, .004), 8, dt); lift = damp(lift, held !== null ? 1 : home && Math.hypot(at.x, at.y) > 2 ? .5 : 0, 11, dt); pulled = damp(pulled, 0, 7, dt); nudge = -3 * Math.sin(pulled * Math.PI) * pulled;
    if (home && Math.hypot(at.x, at.y) < .8) { if (!wait) { wait = t; A.fx('paper', { vol: .3 }); A.fx('good', { vol: .5 }); ctx.after(1150, () => ctx.solve(true)); } join = damp(join, 1, 5.5, dt); }
    const key = [at.x, at.y, at.a, lift, join, nudge].map(v => v.toFixed(2)).join(); if (key !== draw.key) { draw.key = key; draw(); }
  });
  ctx.plain(() => { const l = P.map(p => p[0]), r = P.map(p => p[1]); if (row === null || held !== null) return [...l, ...r]; return P.map((_, i) => r[i - row] ? [0, 1].map(j => l[i][j] + ' ' + r[i - row][j]) : l[i]); });
  const write = () => { for (const h of [L, R]) h.write(P, ctx.tr); };
  let stop = null; Promise.all([load('LR'), pics('table', 'cardS')]).then(([c, [table, s]]) => {
    if (ctx.dead) return; L = half('L', c.L); R = half('R', c.R); under = half('R', c.R).sh; under.className = 'g1sh g1under'; under.style.left = R.x0 - 16 + 'px'; seam = sprite(s, 'g1seam', 60, CARD.h); write();
    stage.append(L.sh, under, L, R, seam); root.append(sprite(table, 'g1bg'), stage); if (ctx.mem.solved) { home = moved = true; wait = 1; join = 1; row = 0; at = { x: 0, y: 0, a: 0 }; to = { ...at }; root.classList.add('done'); }
    stop = sized(ctx, layout); root.classList.add('on'); ctx.root.dataset.ready = 1; if (!home) ctx.offerSkip(() => { moved = true; goHome(); A.fx('paper', { vol: .35 }); }, 75000);
  }).catch(e => console.error(e));
  ctx.peek = () => ({ ...at, row, join, k, x0, y0, home });                                   // for the tests
  return { relang() { if (L) write(); }, close() { stop?.(); } };
}
