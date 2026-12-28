// The page in Mr Crisp's notebook that is not smooth. Drag the side of a pencil lead over it, lightly, and what he wrote on the page above comes up white.
// Too slow or too often, and it all goes to shiny black: then that corner has to be rubbed out and done again.
import { el, clamp, damp, lerp, rand, TAU } from '../util.js';
import { over, pics, sized, sprite } from './games1-kit.js';
import { faces } from '../paper1.js';
import { graphite, lostPage } from './rub-graphite.js';
const DEG = Math.PI / 180, TIP = [18.6, 15.6]; let kept = null;                                // what has been shaded stays if the page is put down and taken up again

export default function rub(ctx) {
  const { A } = ctx, P = ctx.T.rub.paper.lines, root = el('div.g1.g1rub'), book = el('div.g1book'), bits = el('canvas'), bg = bits.getContext('2d'), ink = el('canvas'); ctx.box.append(root); bits.width = 600; bits.height = 840; bits.style.cssText = 'width:400px;height:560px'; ink.width = 180; ink.height = 1120; ink.style.cssText = 'width:90px;height:560px';
  let G = null, k = 1, x0 = 0, y0 = 0, mask = null, hand = 'pencil', down = null, there = false, pts = [], last = null, v = 600, hover = null, idle = 9, quiet = 0, way = [0, 0], crumbs = [], owed = 0, stir = false, clock = 0, done = 0, auto = null, off = null, touchy = false;
  const tools = { pencil: { x: 300, y: 500, a: 48 * DEG, up: 1 }, rubber: { x: 340, y: 600, a: -.2, up: 0 } }, other = () => hand === 'pencil' ? 'rubber' : 'pencil';
  function layout() {
    const a = ctx.area(), foot = ctx.root.querySelector('.foot').offsetHeight, tall = a.W < a.H * .95, bottom = a.H - foot; let strip;
    if (tall) { k = Math.min((a.W - 14) / 400, 1.5); x0 = Math.max(5, (a.W - 400 * k) / 2 - 3); y0 = 58; strip = (Math.max((bottom + y0 + 560 * k) / 2, y0 + 470 * k) - y0) / k; strip = Math.min(strip, (bottom - y0) / k - 26); } else { k = clamp((bottom - 44) / 462, .5, 1.5); y0 = 46; x0 = a.W / 2 - 200 * k - Math.min(40, a.W * .03); }
    book.style.transform = `translate(${x0}px,${y0}px) scale(${k})`; const { pencil: p, rubber: r } = tools;
    if (tall) { p.rest = { x: 36, y: strip - 6, a: 5 * DEG }; p.ready = { x: 306, y: Math.min(498, strip - 80), a: 40 * DEG }; r.rest = { x: 344, y: strip + 2, a: -.22 }; r.ready = { x: 330, y: Math.min(500, strip - 70), a: .1 }; } else { p.rest = { x: 452, y: 210, a: 57 * DEG }; p.ready = { x: 424, y: 300, a: 40 * DEG }; r.rest = { x: 484, y: 116, a: -.25 }; r.ready = { x: 452, y: 250, a: .15 }; }
    if (idle > 5) for (const n in tools) Object.assign(tools[n], n === hand ? tools[n].ready : tools[n].rest);
  }
  function pose(t, i) { const w = i ? [44, 31] : TIP, s = 1 + .05 * t.up; t.el.style.transform = `translate(${t.x - w[0] - 2 * t.up}px,${t.y - w[1] - 7 * t.up}px) rotate(${t.a}rad) scale(${s})`; t.sh.style.transform = `translate(${t.x - w[0] - (i ? 11 : 6.5) + 2 + 7 * t.up}px,${t.y - w[1] - (i ? 11 : 6.5) + 3 + 11 * t.up}px) rotate(${t.a}rad)`; t.sh.style.opacity = 1 - .45 * t.up; }
  const goto = (t, to, up, q, dt) => { t.x = damp(t.x, to.x, q, dt); t.y = damp(t.y, to.y, q, dt); if (to.a != null) t.a = damp(t.a, to.a, q * .8, dt); t.up = damp(t.up, up, 14, dt); };
  const place = (e, t = e.timeStamp) => { const b = root.getBoundingClientRect(), far = e.pointerType === 'touch' ? hand === 'pencil' ? [-12, -45] : [0, -36] : [0, 0]; return { x: (e.clientX - b.left + far[0] - x0) / k, y: (e.clientY - b.top + far[1] - y0) / k, t }; };
  const hits = (e, n) => { const b = root.getBoundingClientRect(), t = tools[n], x = (e.clientX - b.left - x0) / k - t.x, y = (e.clientY - b.top - y0) / k - t.y, u = x * Math.cos(t.a) + y * Math.sin(t.a), w = y * Math.cos(t.a) - x * Math.sin(t.a), m = 12 / k; return n === 'pencil' ? u > -18 - m && u < 240 + m && Math.abs(w) < 14 + m : Math.abs(u) < 36 + m && Math.abs(w) < 25 + m; };
  ctx.on(root, 'pointerdown', e => {
    if (!G || down !== null || auto) return; touchy = e.pointerType === 'touch'; if (hits(e, other())) { hand = other(); A.fx('tap', { vol: .3 }); if (hand === 'pencil') for (const c of crumbs) { c.off = 1; c.vx = rand(500, 1100); c.vy = rand(-260, 120); stir = true; } hover = touchy ? null : place(e); idle = touchy ? .6 : 0; return; }
    down = e.pointerId; there = false; pts = [place(e)]; last = null; v = 600; try { root.setPointerCapture(down); } catch { /* a made-up event */ }
  });
  ctx.on(root, 'pointermove', e => { if (!G) return; if (e.pointerId !== down) { if (e.pointerType !== 'touch' && down === null) { hover = place(e); idle = 0; root.classList.toggle('pick', hits(e, other())); } return; } const all = e.getCoalescedEvents?.() || []; for (const c of all.length ? all : [e]) pts.push(place(c)); });
  const up = e => { if (e.pointerId !== down) return; down = null; hover = e.pointerType === 'touch' ? null : place(e); idle = 0; }; ctx.on(root, 'pointerup', up); ctx.on(root, 'pointercancel', up); ctx.on(root, 'pointerleave', () => { hover = null; });
  /** One short piece of a stroke, from where the hand was to where it is. */
  function go(p, amount) {
    const t = tools[hand], dx = p.x - last.x, dy = p.y - last.y, d = Math.hypot(dx, dy); if (d < .5) return; v = lerp(v, d / clamp((p.t - last.t) / 1000, .002, .2), .4); way = [lerp(way[0], dx / d, clamp(d / 14)), lerp(way[1], dy / d, clamp(d / 14))];
    if (hand === 'pencil') { G.stroke(last.x, last.y, p.x, p.y, t.a, amount || .42 + 4.2 / (1 + (v / 60) ** 1.5), .85 + .4 / (1 + (v / 90) ** 2)); } else { G.wipe(last.x, last.y, p.x, p.y); if ((owed += d) > 34 && p.x > 0 && p.x < 400 && p.y > 0 && p.y < 560) { owed = rand(18); if (crumbs.length > 44) crumbs.shift(); const a = rand(TAU); crumbs.push({ x: p.x + Math.cos(a) * 24, y: p.y + Math.sin(a) * 17, vx: dx / d * 60 + rand(-50, 50), vy: dy / d * 60 + rand(-50, 50), a: rand(TAU), l: rand(1.2, 3.6), c: rand(84, 138) | 0 }); stir = true; } }
    for (const c of crumbs) if (Math.abs(c.x - p.x) < 20 && Math.abs(c.y - p.y) < 14) { c.vx += dx * 5; c.vy += dy * 5; stir = true; } t.x = p.x; t.y = p.y; last = p;
  }
  function litter(dt) { stir = false; bg.clearRect(0, 0, 600, 840); bg.lineCap = 'round'; for (const c of crumbs) { c.x += c.vx * dt; c.y += c.vy * dt; const q = Math.exp(-(c.off ? .8 : 9) * dt); c.vx *= q; c.vy *= q; if (Math.hypot(c.vx, c.vy) > 2) { stir = true; c.a += c.vx * dt * .06; } const x = c.x * 1.5, y = c.y * 1.5, u = Math.cos(c.a) * c.l, w = Math.sin(c.a) * c.l; for (const [o, col, lw] of [[1.6, 'rgba(40,34,28,.26)', 3], [0, `rgb(${c.c},${c.c - 3},${c.c - 7})`, 2.9]]) { bg.strokeStyle = col; bg.lineWidth = lw; bg.beginPath(); bg.moveTo(x - u + o, y - w + o); bg.quadraticCurveTo(x + w * .4 + o, y - u * .4 + o, x + u + o, y + w + o); bg.stroke(); } } crumbs = crumbs.filter(c => !c.off || c.x < 420); }
  /** Shades the whole page in one go, back and forth, as a patient hand would. */
  function* patient() { let s = 1; for (let y = 108; y < 470; y += 11) { const n = 14; for (let i = 0; i <= n; i++) yield { x: lerp(s > 0 ? 58 : 394, s > 0 ? 394 : 58, i / n) + rand(-2, 2), y: y + 11 * i / n + rand(-1.5, 1.5), t: 0 }; s = -s; } }
  ctx.every((dt, t) => {
    if (!G) return; const a = tools[hand], b = tools[other()]; goto(b, b.rest, 0, 9, dt);
    if (auto) { goto(a, a, 0, 20, dt); a.a = damp(a.a, 66 * DEG, 8, dt); for (let i = 0; i < 6; i++) { const n = auto.next(); if (n.done) { auto = null; idle = 0; break; } if (last) go(n.value, 2); else { last = n.value; a.x = last.x; a.y = last.y; } } }
    else if (down !== null) {
      if (!there && pts.length) { const p = pts.at(-1); goto(a, { x: p.x, y: p.y }, 0, 34, dt); if (Math.hypot(a.x - p.x, a.y - p.y) < 7) { there = true; last = { x: a.x, y: a.y, t: p.t - 16 }; } } else { for (const p of pts) go(p); pts = []; a.up = damp(a.up, 0, 30, dt); }
      if (hand === 'pencil') { let f = Math.atan2(way[1], way[0]) / DEG + 90; f = ((f % 180) + 180) % 180; if (f > 130) f = 24; a.a = damp(a.a, clamp(f, 24, 74) * DEG, 5, dt); } else a.a = damp(a.a, way[0] * .16, 8, dt);
      if ((quiet -= dt) < 0 && there && v > 60 && Math.hypot(...way) > .1) { quiet = hand === 'pencil' ? .17 : .24; A.fx(hand === 'pencil' ? 'pencil' : 'rubout', { vol: clamp(.12 + v / 2600, .12, .45), pitch: rand(.92, 1.08) }); } v = damp(v, 90, pts.length ? 0 : 2, dt);
    } else { idle += dt; if (hover) { a.x = damp(a.x, hover.x, 40, dt); a.y = damp(a.y, hover.y, 40, dt); a.a = damp(a.a, (hand === 'pencil' ? 46 : 5) * DEG, 6, dt); a.up = damp(a.up, .6, 14, dt); } else goto(a, idle > .55 ? a.ready : a, .45, 6, dt); }
    G.flush(); pose(tools.pencil, 0); pose(tools.rubber, 1); if (stir) litter(dt);
    if ((clock += dt) > .2 && !done) { clock = 0; if (G.read().every(r => r > .84)) { done = 1; over(ctx); ctx.after(1400, () => { ctx.solve(true); ctx.plain(() => P); }); } }
  });
  /** Words: pressed into the page, and in ink where the torn strip still has the beginnings of them. */
  function words() { const l = P.map(ctx.tr); G.press(l); const g = ink.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 180, 1120); g.drawImage(lostPage(l).c, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, -12.48, -82, 192.4, 1283.8); }
  Promise.all([pics('counter', 'book', 'stub', 'stubm', 'pencil', 'rubber', 'sh_pencil', 'sh_rubber'), faces('20px Estonia')]).then(([p]) => {
    if (ctx.dead) return; mask = p[3]; G = graphite(); if (kept?.mem === ctx.mem) { G.M.set(kept.M); G.B.set(kept.B); } const b = sprite(p[1], '', 881.9, 641.9), s = sprite(p[2], '', 96.19, 641.9); b.style.transform = 'translate(-441px,-41px)'; s.style.transform = 'translate(-6.24px,-41px)';
    Object.assign(tools.pencil, { el: sprite(p[4], 'g1tool', 260, 31.2), sh: sprite(p[6], 'g1tool', 273, 44.2) }); Object.assign(tools.rubber, { el: sprite(p[5], 'g1tool', 88, 62), sh: sprite(p[7], 'g1tool', 110, 84.3) }); tools.pencil.el.style.transformOrigin = '18.6px 15.6px'; tools.pencil.sh.style.transformOrigin = '25.1px 22.1px'; tools.rubber.el.style.transformOrigin = '44px 31px'; tools.rubber.sh.style.transformOrigin = '55px 42px';
    words(); book.append(b, G.cv, s, ink, bits, tools.rubber.sh, tools.rubber.el, tools.pencil.sh, tools.pencil.el); root.append(sprite(p[0], 'g1bg'), book); if (ctx.mem.solved) { done = 1; ctx.plain(() => P); if (!kept || kept.mem !== ctx.mem) { tools.pencil.a = 66 * DEG; for (const n of patient()) { if (last) go(n, 2); else last = n; } G.flush(); } }
    off = sized(ctx, layout); pose(tools.pencil, 0); pose(tools.rubber, 1); root.classList.add('on'); ctx.root.dataset.ready = 1; if (!done) ctx.offerSkip(() => { if (done || auto) return; hand = 'pencil'; down = null; last = null; if (G.B.some(b => b > 5)) { G.M.fill(0); G.B.fill(0); G.all(); } auto = patient(); A.fx('pencil', { vol: .3 }); }, 80000);
  }).catch(e => console.error(e));
  ctx.peek = () => ({ read: G.read().map(r => +r.toFixed(2)), hand, done, k, x0, y0, tools: Object.fromEntries(Object.entries(tools).map(([n, t]) => [n, { x: t.x, y: t.y, up: t.up }])) });
  return { relang() { if (G) words(); }, close() { off?.(); if (G) kept = { mem: ctx.mem, M: G.M, B: G.B }; } };
}
