// A book whose pages can be taken by the edge and turned. Used by the admissions book, the visitors' book and the line log.
import { el, clamp, seeded } from './util.js';
import { Q, sheetOf, shadowOf, bend, chain, grab, spring, onArea } from './paper2.js';
const M = 46;                                                                       // room round the pages for a leaf in the air

/** The cut edges of all the pages underneath, seen beside the top one. dir 1: on the right, -1: on the left. */
export function edges(h, n, dir, seed = 5, tint = ['#e6dcc2', '#b9ab8b']) {
  const w = Math.max(4, n), c = sheetOf(w + 2, h), g = c.g, r = seeded(seed); for (let i = n; i >= 0; i--) { const x = dir > 0 ? i : w - i, y = 1.5 + i * .16 + r() * 1.6; g.fillStyle = r() < .42 ? tint[1] : tint[0]; g.globalAlpha = .82 + r() * .18; g.fillRect(dir > 0 ? 0 : x, y, dir > 0 ? x + 1 : w + 2 - x, h - y * 2 + r()); }
  g.globalAlpha = 1; const s = g.createLinearGradient(0, 0, w + 2, 0); s.addColorStop(dir > 0 ? 0 : 1, 'rgba(30,20,12,.42)'); s.addColorStop(dir > 0 ? .5 : .5, 'rgba(30,20,12,.1)'); s.addColorStop(dir > 0 ? 1 : 0, 'rgba(30,20,12,.34)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = s; g.fillRect(0, 0, w + 2, h); g.globalCompositeOperation = 'source-over'; return c;
}
/** The boards of a big office book: cloth, a leather back and corners, and the shadow it throws on the desk. */
export function covers(cloth, pw, ph, { leather = '#4a2a1e', tint } = {}) {
  const w = 2 * pw + 44, h = ph + 24, c = sheetOf(w, h), g = c.g; g.save(); g.scale(.5, .5); g.fillStyle = g.createPattern(cloth, 'repeat'); g.fillRect(0, 0, w * 2, h * 2); g.restore(); if (tint) { g.globalCompositeOperation = 'color'; g.fillStyle = tint; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
  g.fillStyle = leather; for (const [x, y, a, b] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + a * 62, y); g.lineTo(x, y + b * 62); g.fill(); } g.fillRect(w / 2 - 30, 0, 60, h);
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(255,240,215,.16)'); s.addColorStop(.03, 'rgba(0,0,0,0)'); s.addColorStop(.97, 'rgba(0,0,0,.1)'); s.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  c.shade = shadowOf(c, 14); c.shade.style.left = -w / 2 - 35 + 'px'; c.shade.style.top = (ph - h) / 2 - 17 + 'px'; return c;
}
/** pw, ph: page size. leaves: [{ front, back }] of canvases (or functions that make one the first time it is needed). board: canvas of the cover, two pages wide plus its margins. thick: how many pages lie [left, right].
 *  on('lift', leaf, dir) and on('open', i, dir) tell what happens; free(i, dir) may forbid a turn. inset: how far the boards stand out beyond the pages. closed: leaf 0 is the cover, and a shut book lies in the middle.
 *  Returns { root, i, turn(dir), dirty(), under and items (layers below and above the lying pages), stop }. */
export function book(ctx, { pw, ph, leaves, at = 0, board, thick = [12, 12], on, free, hint = true, max = 1.4, lift = 16, inset = 0, closed }) {
  const root = el('div.p2.p2book'), left = sheetOf(pw, ph), right = sheetOf(pw, ph), items = el('div.p2items'), under = el('div.p2items'), fly = el('canvas.live'), veil = el('div.p2veil'), n = leaves.length; let i = at, alone = false, area = null, t = spring(0, 60, 13), dir = 0, held = false, cur = null, rest = true, L = -pw - M, R = pw + M;
  const stackL = el('div'), stackR = el('div'), get = (k, side) => { const l = leaves[k]; if (!l) return null; if (typeof l[side] === 'function') l[side] = l[side](); return l[side] || null; };
  left.style.left = -pw + 'px'; if (board) { board.style.left = -board.width / Q / 2 + 'px'; board.style.top = (ph - board.height / Q) / 2 + 'px'; root.append(...(board.shade ? [board.shade] : []), board); } root.append(under, stackL, stackR, left, right, items, fly, veil); ctx.box.append(root); fly.style.pointerEvents = 'none';
  const stacks = () => { const k = n > 1 ? i / n : .5, a = Math.round(thick[0] * (.75 + .5 * k)), b = Math.round(thick[1] * (1.25 - .5 * k)); const h = ph - 3 - 2 * inset; stackL.hidden = closed && i < 2; stackL.replaceChildren(edges(h, a, -1, 4)); stackR.replaceChildren(edges(h, b, 1, 6)); stackL.firstChild.style.cssText += `;left:${inset - pw - a + 1}px;top:${inset + 3}px`; stackR.firstChild.style.cssText += `;left:${pw - inset - 2}px;top:${inset + 3}px`; };
  const slide = () => { if (!closed) return; const v = cur ? (cur.k ? 1 : clamp(t.x)) : i ? 1 : 0; root.style.translate = alone || v === 1 ? 'none' : `${-pw / 2 * (1 - v) * root._k}px 0`; };
  const put = (c, img) => { const g = c.g; g.clearRect(0, 0, pw, ph); if (img) g.drawImage(img, 0, 0, pw, ph); c.hidden = !img; };
  const lay = (r = i, l = i - 1) => { put(right, get(r, 'front')); if (alone && typeof leaves[l]?.back === 'function') { put(left, right); left.g.save(); left.g.clearRect(0, 0, pw, ph); left.g.translate(pw, 0); left.g.scale(-1, 1); left.g.drawImage(right, 0, 0, pw, ph); left.g.restore(); } else put(left, get(l, 'back')); };   // on a phone only a sliver of the left page shows, so it is not written before it is needed
  const fit = a => {
    area = a; const was = alone; alone = a.W / a.H < 1.02; if (was !== alone && !cur) lay(); const ex = thick[1] + 6, w = alone ? pw + ex + 8 : 2 * pw + thick[0] + thick[1] + 24, k = Math.min(max, a.w / w, a.h / (ph + lift)), W = w * k; const x = alone ? a.x + (a.w - W) / 2 + 8 * k : a.x + (a.w - W) / 2 + (pw + thick[0] + 12) * k, y = a.y + (a.h - (ph + lift) * k) / 2 + lift * k;
    root.style.cssText = `width:0;height:0;transform-origin:0 0;transform:translate(${x}px,${y}px) scale(${k})`; root._k = k; if (!fly._w || was !== alone) { L = alone ? -Math.min(pw, x / k + 24) : -pw - M; R = pw + M; fly._w = R - L; fly.width = fly._w * Q; fly.height = (ph + 2 * M) * Q; fly.style.cssText += `;left:${L}px;top:${-M}px;width:${fly._w}px;height:${ph + 2 * M}px`; fly.g = fly.getContext('2d'); fly.g.scale(Q, Q); fly.g.imageSmoothingQuality = 'high'; } veil.style.cssText = `left:${alone ? L : -pw - 20}px;top:${-lift - 8}px;width:${alone ? pw - L + ex : 2 * pw + 40}px;height:${ph + lift + 16}px`; rest = false; slide();
  };
  /** The leaf in the air, k 0 (flat on the right) .. 1 (flat on the left). */
  const draw = () => {
    const g = fly.g, k = clamp(t.x); g.clearRect(0, 0, fly._w, ph + 2 * M); slide(); if (!cur) return; const s = Math.sin(k * Math.PI), a = k * Math.PI, curl = dir * s * (held ? 1.15 : .75), cv = chain(pw, u => clamp(a + curl * (u - .42) * 1.7, 0, Math.PI), 72), tip = cv(1)[0];
    if (s > .02) { const reach = Math.max(24, tip + 60 * s), sh = g.createLinearGradient(-L, 0, -L + reach, 0); sh.addColorStop(0, `rgba(20,12,10,${.5 * s})`); sh.addColorStop(.75, `rgba(20,12,10,${.28 * s})`); sh.addColorStop(1, 'rgba(20,12,10,0)'); g.fillStyle = sh; g.fillRect(-L, M, Math.min(pw, reach), ph); if (!alone || L < -40) { const w2 = Math.min(pw, Math.max(20, -tip + 50 * s)), sl = g.createLinearGradient(-L, 0, -L - w2, 0); sl.addColorStop(0, `rgba(20,12,10,${.34 * s})`); sl.addColorStop(1, 'rgba(20,12,10,0)'); g.fillStyle = sl; g.fillRect(-L - w2, M, w2, ph); } }
    g.save(); g.globalCompositeOperation = 'source-over'; const own = fly._leaf ||= sheetOf(1, 1); if (own._w !== fly._w) { own.width = fly.width; own.height = fly.height; own.g = own.getContext('2d'); own.g.scale(Q, Q); own._w = fly._w; } own.g.clearRect(0, 0, fly._w, ph + 2 * M); bend(own.g, { front: cur.front, back: cur.back, w: pw, h: ph, n: 72, cx: -L, cy: ph / 2 + M, eye: 1700, curve: cv, deep: .7 }); g.drawImage(own, 0, 0, fly._w, ph + 2 * M); g.restore();
  };
  const api = {
    root, veil, items, under, get i() { return i; }, get alone() { return alone; }, get busy() { return !!cur; }, get k() { return root._k; },
    /** Begin turning: 1 forward, -1 back. */
    start(d) { if (cur || d > 0 && i >= n - 1 || d < 0 && i <= 0 || free && free(i, d) === false) return false; dir = d; const k = d > 0 ? i : i - 1; cur = { k, front: get(k, 'front'), back: get(k, 'back') }; t.x = d > 0 ? 0 : 1; t.v = 0; t.to = t.x; lay(k + 1, k - 1); on?.('lift', k, d); draw(); return true; },
    async turn(d) { if (!api.start(d)) return; held = false; t.to = d > 0 ? 1.004 : -.004; ctx.A.fx('page'); },
    /** Call after the page pictures have changed (another language). */
    dirty() { if (cur) return; lay(); rest = false; }, lay
  };
  const done = () => { const ok = dir > 0 ? t.x > .5 : t.x < .5; if (ok) i += dir; cur = null; fly.g.clearRect(0, 0, fly._w, ph + 2 * M); lay(); stacks(); slide(); on?.('open', i, ok ? dir : 0); };
  ctx.every(dt => { if (!cur) { if (!rest) { fly.g?.clearRect(0, 0, fly._w, ph + 2 * M); rest = true; } return; } t.step(dt); draw(); if (!held && Math.abs(t.to - t.x) < .012 && Math.abs(t.v) < .5) done(); });
  let x0 = 0; grab(ctx, veil, {
    start: (p, e) => { x0 = (e.clientX - root.getBoundingClientRect().left) / root._k; if (api.tapped?.(x0, (e.clientY - root.getBoundingClientRect().top) / root._k, true)) return false; },
    move: p => { if (!cur) { if (!api.start(p.dx < 0 ? 1 : -1)) return; held = true; ctx.A.fx('paper'); } if (!held) return; const far = alone ? pw * 1.05 : pw * 1.7; t.to = clamp((dir > 0 ? 0 : 1) - p.dx / far, 0, 1); },
    end: p => { if (!cur || !held) return; held = false; const go = dir > 0 ? t.to > .33 || p.vx < -350 : t.to < .67 || p.vx > 350; t.to = go === (dir > 0) ? 1.004 : -.004; ctx.A.fx('page'); },
    tap: () => { if (cur) return; api.turn(alone ? (x0 < pw * .28 ? -1 : 1) : x0 > 0 ? 1 : -1); }
  });
  stacks(); const stop = onArea(ctx, fit); lay(); api.stop = stop;
  // the top page lifts its corner once or twice, as pages do
  if (hint) ctx.after(1500, () => { if (!cur && i === at && api.start(1)) { held = true; t.to = .11; ctx.after(420, () => { if (held && t.to === .11) { held = false; t.to = -.004; } }); } });
  return api;
}
