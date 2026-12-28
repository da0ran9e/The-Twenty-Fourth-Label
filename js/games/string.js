// Eleven pegs on a string across the window. Whatever has been found can be hung there, in any order, changed round, taken down again.
// Three neighbours that really followed one another pull the string tight between them, and each sounds its note. Nothing else in the game ever says right or wrong.
import { el, clamp, damp, lerp, ease } from '../util.js';
import * as sound from '../audio.js';
import { U } from '../text2.js';
import { picture, size, sprite, peg, cotton, nail } from './string/draw.js';

/** “In the bleak midwinter, frosty wind made moan”: eleven notes, and how many beats each lasts. */
export const TUNE = sound.TUNE?.length >= 11 ? sound.TUNE : [69, 70, 72, 69, 67, 65, 67, 69, 67, 62, 67], BEATS = [1.5, .5, 1, 1, 2, 2, 1.5, .5, 1, 1, 3];
const N = 11, LIFT = 1.12, sheet = () => { if (!document.querySelector('link[data-end]')) document.head.append(el('link', { rel: 'stylesheet', href: 'css/end.css', 'data-end': 1 })); };

export default async function string(ctx) {
  sheet(); const { A, T, mem, S } = ctx, O = T.string.order, cv = el('canvas.str'), g = cv.getContext('2d'), root = ctx.root, V = ctx.view; root.classList.add('stringy'); ctx.box.append(cv);
  const found = id => id === 'pocket' ? mem.own : id === 'visitors2' ? S.found.includes('visitors') : id === 'rub' ? !!S.seen.rub?.solved : S.found.includes(id), at = id => O.indexOf(id);
  const items = new Map(); let list = (mem.list || []).filter(found), W = 1, H = 1, q = 1, gap = 88, rows = [], slots = [], trayY = 0, held = null, big = null, busy = false, t = 0, dark = 0, spare = false, tight = new Set(), shake = [], pegs = [], hint = 0, quiet = true;
  if (V) V.toDim = .1;

  // ---------------------------------------------------------------- the string and its eleven places
  function layout() {
    const w = root.clientWidth || 1, h = root.clientHeight || 1; q = Math.min(2, devicePixelRatio || 1); if (w !== W || h !== H) { W = w; H = h; cv.width = Math.round(W * q); cv.height = Math.round(H * q); }
    const tall = W < H * .95, low = H - (tall ? 152 : 122), // the same whether or not something is being said
       room = tall ? clamp((low - 134) * .215, 78, 190) : clamp((low - 60) * .34, 96, 260); trayY = low - room * .92 - (tall ? 6 : 10); rows = [];
    if (tall) { const top = 122, // under what is being said
  step = (trayY - top - 6) / 3; for (let r = 0; r < 3; r++) rows.push({ a: [15, top + r * step + (r ? 4 : 0)], b: [W - 15, top + r * step + 10], n: r < 2 ? 4 : 3 }); }
    else { const p = V?.room?.spot.nail && V.at(V.room.spot.nail.pos), h2 = V?.room?.spot.hook && V.at(V.room.spot.hook.pos), ok = p?.[2] && h2?.[2] && p[0] > 12 && h2[0] < W - 12 && h2[0] - p[0] > W * .6; rows.push({ a: ok ? [p[0], clamp(p[1], 74, H * .24)] : [W * .055, H * .15], b: ok ? [h2[0], clamp(h2[1], 74, H * .30)] : [W * .945, H * .19], n: N }); }
    slots = []; for (const [r, R] of rows.entries()) { const cells = tall ? 4 : N, x0 = R.a[0] + (tall ? 4 : 14), x1 = R.b[0] - (tall ? 4 : 14); gap = (x1 - x0) / cells; for (let i = 0; i < R.n; i++) { const x = x0 + (i + .5) * gap; slots.push({ r, x, y0: lerp(R.a[1], R.b[1], (x - R.a[0]) / (R.b[0] - R.a[0])), d: slots.old?.[slots.length]?.d ?? 6, v: 0 }); } }
    for (const it of items.values()) if (it.img) { [it.w, it.h] = size(it.id, it.img, gap, room); it.sp = sprite(it.img, it.w, it.h, q * LIFT); } if (!pegs.length || pegs.q !== q) { pegs = slots.map((_, i) => peg(i, q)); pegs.q = q; } places(!quiet); draw();
  }
  /** What is on each of the eleven pegs. hole: leave this place free (something is being held over it). */
  const pegged = (hole = -1) => { const L = [...list]; if (hole >= 0) L.splice(hole, 0, null); else if (spare) L.splice(at('pocket'), 0, null); while (L.length < N) L.push(null); return L; };
  /** Tells every paper where it belongs. */
  function places(ease = true) {
    const on = pegged(held?.over ?? -1), tray = O.filter(id => items.has(id) && !list.includes(id) && held?.it.id !== id), n = tray.length, step = Math.min(gap * .98, (W - 40 - gap) / Math.max(1, n - 1)); on.forEach((id, k) => { if (!id) return; const it = items.get(id); it.slot = k; it.where = 'line'; it.z = k; it.ts = 1; });
    tray.forEach((id, i) => { const it = items.get(id); it.slot = -1; it.where = 'tray'; it.z = 20 + i; it.tx = W / 2 + (i - (n - 1) / 2) * step; it.ty = trayY + Math.abs(i - (n - 1) / 2) * 1.6 + ((i * 7) % 3) * 3; it.rest = ((i * 37) % 11 - 5) * .013; it.ts = .92; }); if (!ease) for (const it of items.values()) { if (it.where === 'line') { it.x = slots[it.slot].x; it.y = slots[it.slot].y0 + 6; } else { it.x = it.tx; it.y = it.ty; } it.s = it.ts; }
  }
  /** Runs of papers that really came one after another: three or more pull tight. */
  function pull(sing) {
    const now = new Set(); let run = [0]; const end = () => { if (run.length >= 3) run.forEach(k => now.add(list[k])); }; for (let k = 1; k <= list.length; k++) { if (k < list.length && at(list[k]) === at(list[k - 1]) + 1) run.push(k); else { end(); run = [k]; } }
    const ten = O.filter(id => id !== 'pocket'); spare = list.length === 10 && ten.every((id, i) => list[i] === id); if (spare) now.add('visitors2'); const fresh = [...now].some(id => !tight.has(id)); tight = now; if (fresh && sing) { const all = list.filter(id => now.has(id)), from = all.findIndex(id => id === sing) < 0 ? all : all.filter(id => Math.abs(at(id) - at(sing)) < 6); A.fx('string', { vol: .35 }); from.forEach((id, i) => ctx.after(160 + i * 150, () => ring(id, .5))); } return fresh;
  }
  const ring = (id, vol = .7) => { A.note(TUNE[at(id)], { vol }); const it = items.get(id); it.va += (at(id) % 2 ? 1 : -1) * .5; shake[it.slot] = 1; it.glow = 1; };
  const keep = () => { mem.list = list; ctx.keep(); };

  // ---------------------------------------------------------------- after every change
  function changed(id) {
    keep(); const fresh = pull(id); places(); if (list.length && !quiet) { clearTimeout(hint); if (hint !== -1) ctx.say(null); hint = -1; }
    if (list.length === N && tight.size === N) return void finale(); if (spare) { ctx.after(1500, () => spare && !busy && ctx.say(T.string.spare)); ctx.after(16000, () => spare && nudge()); } else if (!fresh && !mem.told && list.length >= 4 && !tight.size) { mem.told = 1; ctx.after(1200, () => ctx.say(U.tight)); ctx.after(9500, () => spare || ctx.say(null)); }
  }
  const nudge = () => { const b = root.querySelector('[data-k=own]'); if (b) { b.classList.remove('nudged'); void b.offsetWidth; b.classList.add('nudged'); A.fx('rustle', { vol: .3 }); ctx.after(14000, () => spare && nudge()); } };
  const own = () => { if (busy || mem.own) return; mem.own = true; ctx.keep(); root.querySelector('[data-k=own]')?.remove(); A.fx('rustle', { vol: .5 }); add('pocket').then(() => { layout(); const it = items.get('pocket'); it.x = W * .5; it.y = H + 30; }); };
  /** Everything hangs in its place: the whole tune, one paper after another. */
  function finale() { busy = true; big = null; spare = false; ctx.say(null); keep(); let ms = 900; O.forEach((id, i) => { ctx.after(ms, () => ring(id, .85)); ms += BEATS[i] * 620; }); ctx.after(ms + 300, () => ctx.solve(true)); ctx.after(ms + 1500, () => ctx.close(true)); }

  // ---------------------------------------------------------------- hands
  const local = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
  const hit = (x, y) => [...items.values()].filter(i => i.sp && Math.abs(x - i.x) < i.w * i.s / 2 + 5 && y > i.y - 16 && y < i.y + i.h * i.s + 8).sort((a, b) => b.z - a.z || Math.abs(x - a.x) - Math.abs(x - b.x))[0];
  /** The place on the string nearest to a held paper, or -1 when it is over the tray. */
  const over = (x, y) => { if (y > trayY - 4) return -1; let best = -1, d0 = 1e9; slots.forEach((s, i) => { const d = Math.abs(s.x - x) + Math.abs(s.y0 + 12 - y) * (rows.length > 1 ? 1.5 : .15); if (d < d0) { d0 = d; best = i; } }); return Math.min(best, list.length); };
  ctx.on(cv, 'pointerdown', e => { if (busy || held || down) return; const [x, y] = local(e); if (big) { A.fx('paper', { vol: .3 }); big = null; ctx.say(spare ? T.string.spare : null); return; } const it = hit(x, y); if (!it) return; try { cv.setPointerCapture(e.pointerId); } catch { /* gone */ } down = { id: e.pointerId, it, x, y, dx: it.x - x, dy: it.y - y, touch: e.pointerType !== 'mouse' }; }); let down = null;
  ctx.on(cv, 'pointermove', e => {
    const [x, y] = local(e); if (!down) { if (e.pointerType === 'mouse') cv.style.cursor = big ? 'zoom-out' : hit(x, y) ? 'grab' : 'default'; return; } if (e.pointerId !== down.id) return;
    if (!held && Math.hypot(x - down.x, y - down.y) > 8) { const it = down.it; held = { it, over: -1 }; const k = list.indexOf(it.id); if (k >= 0) { list.splice(k, 1); A.fx('peg', { vol: .5 }); for (const o of items.values()) if (o.where === 'line') o.va += (Math.random() - .5) * .5; } else A.fx('paper', { vol: .3 }); it.where = 'hand'; it.z = 99; it.ts = LIFT; pull(); places(); cv.style.cursor = 'grabbing'; }
    if (held) { const it = held.it; it.tx = x + (down.touch ? down.dx * .4 : down.dx); it.ty = y + (down.touch ? -it.h * .72 : Math.max(-it.h * .8, down.dy)); it.va += (e.movementX || 0) * -.012; const k = over(it.tx, it.ty); if (k !== held.over) { held.over = k; places(); it.where = 'hand'; } }
  });
  const drop = e => { if (!down || e.pointerId !== down.id) return; const it = down.it, was = held; down = held = null; cv.style.cursor = 'default'; if (!was) { if (e.type === 'pointerup' && it.img) { big = it; A.fx('paper', { vol: .35 }); ctx.say(nameOf(it.id)); } return; } if (was.over >= 0) { list.splice(was.over, 0, it.id); A.fx('peg', { vol: .7 }); it.va += (Math.random() < .5 ? 1 : -1) * 1.1; shake[was.over] = .4; for (const o of items.values()) if (o !== it && o.where === 'line') o.va += (Math.random() - .5) * .7; } else A.fx('paper', { vol: .25 }); changed(it.id); };
  ctx.on(cv, 'pointerup', drop); ctx.on(cv, 'pointercancel', drop);
  const nameOf = id => id === 'pocket' ? T.pocket.name : id === 'visitors2' ? T.visitors.name : T[id].name;
  const words = { stairs: () => T.stairs.paper.lines, socks: () => T.socks.paper.slips, order: () => T.order.paper.lines, linelog: () => T.linelog.paper.rows.map(r => r.map(ctx.tr).join(' ')), notebook: () => [T.notebook.paper.date, ...T.notebook.paper.lines], newspaper: () => [T.newspaper.paper.head, T.newspaper.paper.place, ...T.newspaper.paper.body], visitors: () => T.visitors.paper.then, visitors2: () => [T.visitors.turn], rub: () => T.rub.paper.lines, photo: () => [T.photo.look, T.photo.end], pocket: () => [T.pocket.paper.from] };
  ctx.plain(() => big ? words[big.id]() : [T.string.look, ...list.map(nameOf)]);
  /** Somebody is stuck: hang the next right one, and only that. */
  const help = () => {
    if (busy || held) return; root.querySelector('[data-k=skip]')?.remove(); ctx.offerSkip(help, 50000); big = null; const can = O.filter(id => items.has(id) && (id !== 'pocket' || spare || list.includes('pocket'))); if (spare && !mem.own) return own(); let k = 0; while (k < can.length && list[k] === can[k]) k++; if (k >= can.length) return; const id = can[k], j = list.indexOf(id); if (j >= 0) list.splice(j, 1); list.splice(k, 0, id); A.fx('peg', { vol: .6 }); items.get(id).va += 1; changed(id);
  };

  // ---------------------------------------------------------------- a moment at a time
  ctx.every(dt => {
    t += dt; dark = damp(dark, big ? 1 : 0, 9, dt); const on = pegged(held?.over ?? -1), all = list.length === N && tight.size === N;
    slots.forEach((s, k) => { const id = on[k], to = id && tight.has(id) ? 0 : id ? 9 + (k * 5) % 4 : spare ? 26 : 5; s.v += ((to - s.d) * 90 - s.v * 8) * dt; s.d += s.v * dt; shake[k] = (shake[k] || 0) * Math.exp(-3.2 * dt); });
    for (const it of items.values()) {
      if (!it.sp) continue; it.glow = damp(it.glow || 0, 0, 2.2, dt); const line = it.where === 'line', hand = it.where === 'hand', s = line && slots[it.slot], X = line ? s.x : it.tx, Y = line ? s.y0 + s.d : it.ty, k = hand ? 30 : 11, vx = it.x; it.x = damp(it.x, X, k, dt); it.y = damp(it.y, Y, k, dt); it.s = damp(it.s, it.ts, 12, dt); it.va += clamp((it.x - vx) * -.05, -.4, .4);
      const firm = line && tight.has(it.id), rest = line ? (firm ? 0 : ((it.slot * 29) % 7 - 3) * .008 + Math.sin(t * .9 + it.slot * 1.7) * .012) : hand ? 0 : it.rest; it.va += ((rest - it.a) * (firm ? 60 : line ? 34 : 46) - it.va * (firm ? 5 : line ? 1.7 : 7)) * dt; it.a = clamp(it.a + it.va * dt, -.8, .8); it.big = damp(it.big || 0, big === it ? 1 : 0, 10, dt);
    }
    draw(all);
  });
  function draw(all) {
    g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); if (!slots.length) return; let k = 0; const on = pegged(held?.over ?? -1), P = [];
    rows.forEach((R, r) => { // the string, place by place
      const mine = slots.filter(s => s.r === r), pts = [[...R.a, 0], ...mine.map(s => [s.x, s.y0 + s.d - 1]), [...R.b, 0]], p = new Path2D(); p.moveTo(...pts[0]); if (r) { const b = new Path2D(), a = rows[r - 1].b; b.moveTo(...a); b.quadraticCurveTo(W / 2, (a[1] + R.a[1]) / 2 + 14, ...R.a); cotton(g, b, true); }
      for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = k + i - 1, A0 = i > 1 && on[n - 1], B0 = i < pts.length - 1 && on[n], pair = A0 && B0 ? tight.has(A0) && tight.has(B0) && at(B0) === at(A0) + 1 : all || (!A0 || tight.has(A0)) && (!B0 || tight.has(B0)) && tight.size && (A0 || B0) && !(i > 1 && !A0) && !(i < pts.length - 1 && !B0), sag = pair ? .5 : clamp((x1 - x0) * .11, 3, 22) * (spare && (!A0 && i > 1 || !B0 && i < pts.length - 1) ? 1.6 : 1), v = Math.max(shake[n - 1] || 0, shake[n] || 0) * Math.sin(t * 74 + i) * 3.4; p.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2 + v, x1, y1); }
      cotton(g, p); nail(g, ...R.a, r || rows.length > 1 ? 3.8 : 4.6); nail(g, ...R.b, 3.8); k += mine.length; });
    const order = [...items.values()].filter(i => i.sp).sort((a, b) => a.z - b.z); for (const it of order) if (it !== big && it.big < .02 && it.where !== 'hand') paper(it); slots.forEach((s, i) => { const it = on[i] && items.get(on[i]), c = pegs[i]; g.save(); g.translate(s.x, s.y0 + s.d); g.rotate(it ? it.a * .55 : ((i * 13) % 5 - 2) * .05); if (!(it && it.big > .5)) g.drawImage(c, -c.w / 2 + .5, -17, c.w, c.h); g.restore(); });
    if (held) { paper(held.it); } if (dark > .01) { g.fillStyle = `rgba(6,7,13,${.74 * dark})`; g.fillRect(0, 0, W, H); } for (const it of order) if (it === big || it.big >= .02) paper(it);
  }
  function paper(it) {
    const { sp } = it, B = ease(clamp(it.big)); g.save(); if (B > 0) { const a = ctx.area(), top = 62, h = Math.max(120, a.H - top - Math.max(96, root.querySelector('.foot').offsetHeight + 14)), k = Math.min(a.W * .9 / it.img.width, h / it.img.height, 1.25), w = it.img.width * k, H1 = it.img.height * k, s = lerp(it.w * it.s / w, 1, B); g.translate(lerp(it.x, a.W / 2, B), lerp(it.y - 5, top + (h - H1) / 2, B)); g.rotate(it.a * (1 - B)); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 26 * q; g.shadowOffsetY = 14 * q; g.drawImage(it.img, -w * s / 2, 0, w * s, H1 * s); g.restore(); return; }
    g.translate(it.x, it.y - 5); g.rotate(it.a); g.scale(it.s, it.s); g.drawImage(sp, -sp.w / 2 - sp.m, -sp.m, sp.w + sp.m * 2, sp.h + sp.m * 2); if (it.glow > .03) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = it.glow * .32; g.drawImage(sp, -sp.w / 2 - sp.m, -sp.m, sp.w + sp.m * 2, sp.h + sp.m * 2); } g.restore();
  }

  // ---------------------------------------------------------------- set out what there is
  async function add(id) { const it = items.get(id) || { id, x: W / 2, y: H, a: 0, va: 0, s: .9, ts: .9, z: 0, where: 'tray', rest: 0 }; items.set(id, it); const lang = S.lang; try { const img = await picture(id, lang); if (lang === S.lang) it.img = img; } catch { items.delete(id); list = list.filter(i => i !== id); } return it; }
  const have = O.filter(found); await Promise.all(have.map(add)); if (ctx.dead) return {}; pull(); layout(); quiet = false; const ro = new ResizeObserver(() => ctx.dead || layout()); ro.observe(root); if (V) ctx.after(1500, layout); // the camera has arrived by then
  if (!mem.own) ctx.act(U.own, own, { key: 'own' }); if (!have.length) ctx.after(2600, () => ctx.say(U.empty)); else if (!mem.solved) hint = setTimeout(() => ctx.dead || ctx.say(null), 9000);
  if (mem.solved && list.length === N && tight.size === N) { ctx.after(900, finale); } else if (spare) ctx.after(1500, () => ctx.say(T.string.spare)); ctx.offerSkip(help, 180000);
  ctx.peek = () => ({ list: [...list], tight: [...tight], spare, busy, slots: slots.map(s => [s.x, s.y0 + s.d]), items: [...items.values()].map(i => ({ id: i.id, x: i.x, y: i.y, w: i.w, h: i.h, where: i.where, z: i.z })), trayY });
  return { relang() { Promise.all([...items.keys()].map(add)).then(() => ctx.dead || layout()); }, close() { ro.disconnect(); clearTimeout(hint); } };
}
