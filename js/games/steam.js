// The last puzzle: a cap with paper gummed under its lining, an empty kettle, snow on the sill, a box of matches. There are no instructions. Everything answers to a tap or a drag, in any order, and nothing can be spoiled.
// What works: snow into the open kettle, the lid on, a match to the ring, a wait while it grows dark, the cap in the steam, and then the paper comes away by itself, or nearly.
import { el, clamp, lerp, damp, smooth, rand } from '../util.js';
import { style, pic, font } from './parcels/kit.js';
import { makePainter, SW, SH } from './steam/gl.js';
import { makeScene } from './steam/draw.js';
import { ST } from './steam/pics.js';

const NAMES = { room: 'room', room4: 'room4', kettle: 'st_kettle', lid: 'st_lid', matches: 'st_matches', cap: 'st_cap', lump: 'st_lump', inside: 'st_in', flap: 'st_flap' };
const [MX, MY] = ST.at.mouth, [GX, GY] = ST.at.ring, [SILL, SNOW] = ST.at.sill, mid = n => { const [l, t, r, b] = ST.box[n]; return [(l + r) / 2, (t + b) / 2]; }, LIDON = mid('lid').map((v, i) => v + ST.at.lidon[i]);

export default async function (ctx) {
  const { A, T, mem } = ctx, cv = el('canvas.g2k'), fx = (n, o) => A.fx(n, o); ctx.box.append(cv);
  const [pics] = await Promise.all([Promise.all(Object.values(NAMES).map(n => pic(n + '.webp'))), style(), font('Mansalva')]); if (ctx.dead) return {};
  let P; try { P = makePainter(cv); } catch { ctx.offerSkip(() => ctx.solve(), 0); return {}; } // no WebGL at all: let them by
  ctx.on(cv, 'webglcontextlost', e => e.preventDefault()); ctx.on(cv, 'webglcontextrestored', () => ctx.close()); // a phone took the picture away while one was somewhere else: begin afresh, with the same water in the kettle
  const scene = await makeScene(P, Object.fromEntries(Object.keys(NAMES).map((n, i) => [n, pics[i]])), ctx); if (ctx.dead) return {};

  // ---- what is where, and how things stand
  const HOME = {}, HOLD = [0, 0], at = n => ({ x: HOME[n][0], y: HOME[n][1] }), v = { W: 1, H: 1, k: 1, x0: 0, y0: 0, wide: false, q: 2 };
  const layout = () => {
    const W = v.W = ctx.root.clientWidth || 1, H = v.H = ctx.root.clientHeight || 1, d = Math.min(v.q, window.devicePixelRatio || 1), k = v.k = Math.max(Math.min(W / 340, H / 640), W / 900, H / SH), h = H / k; cv.width = Math.round(W * d); cv.height = Math.round(H * d); v.x0 = SW / 2 - W / 2 / k; v.y0 = Math.min(SH - h, Math.max(0, (h < 540 ? 690 : SH) - h)); v.wide = W / k > 560;
    const move = { lid: v.wide ? [-22, 0] : [-1, -8], matches: v.wide ? [66, 6] : [-41, -4], cap: v.wide ? [-252, -8] : [0, -20] }; for (const n in move) HOME[n] = mid(n).map((c, i) => c + move[n][i]);
    HOLD[0] = v.wide ? 758 : 564; HOLD[1] = v.wide ? Math.max(312, v.y0 + 150) : Math.max(208, v.y0 + 190); scene.view(v);
  }; layout();
  const st = { t: 0, water: mem.water || 0, heap: 0, on: false, lit: 0, flame: 0, hiss: 0, heat: 0, steam: 0, night: .06, lampT: 0, lamp: 0, mist: 0, dry: 0, loose: 0, glint: 0, rattle: 0, clink: 0, stir: 0 };
  const lid = { ...at('lid'), on: !!mem.lid }, box = at('matches'), cap = { ...at('cap'), z: 0, up: false, idle: 0 }, paper = { out: 0, v: 0, free: 0 }, lumps = [], moves = []; if (lid.on) [lid.x, lid.y] = LIDON;
  let match = null, drag = null, auto = false, hurry = 1, idle = 0, over = false; const beat = {};
  const stop = o => { const i = moves.findIndex(m => m.o === o); if (i >= 0) moves.splice(i, 1); }, fly = (o, b, s, arc = 0, done) => { stop(o); moves.push({ o, a: [o.x, o.y], b, t: 0, s, arc, done }); };
  const good = () => { idle = 0; }, every = (name, s, dt, fn) => { if ((beat[name] = (beat[name] ?? s) - dt) < 0) { beat[name] = s * rand(.8, 1.2); fn(); } };

  // ---- snow
  const scoop = (x, y) => { y = clamp(y, SNOW + 6, SILL - 6); scene.dig(x, y); fx('snow', { vol: .5, rate: rand(.9, 1.15) }); const l = { x, y: y - 6, r: rand(-.5, .5), a: 1, s: .5 }; lumps.push(l); good(); return l; };
  const drop = l => { fly(l, [clamp(l.x, v.x0 + 30, v.x0 + v.W / v.k - 30), Math.max(l.y + 30, rand(500, 520))], .34, 0, () => { fx('snow', { vol: .25, rate: 1.3 }); l.gone = true; }); };
  const slide = l => { fx('snow', { vol: .3, rate: 1.2 }); const s = l.x < MX ? -1 : 1; fly(l, [MX + s * 104, MY + 148], .5, 24, () => { l.gone = true; }); };
  const into = l => { lumps.splice(lumps.indexOf(l), 1); if (st.heat > .3) { scene.burst(MX, MY, 7); fx('steam', { vol: .3, dur: .7 }); } st.heap = Math.min(1.4, st.heap + .6); st.water = Math.min(1, st.water + .25); st.heat *= .8; mem.water = st.water; ctx.keep(); fx('snow', { vol: .35, rate: .7 }); ready(); };
  const pour = l => { const shut = lid.on || st.water >= 1 && st.heap > .5; fly(l, [MX + rand(-7, 7), shut ? MY - 26 : MY], .44, 66, () => shut ? slide(l) : into(l)); };

  // ---- lid, match, ring
  const setLid = on => { lid.on = on; mem.lid = on; ctx.keep(); }, putLid = () => fly(lid, LIDON, .36, 44, () => { setLid(true); st.clink = .6; fx('clink', { vol: .5, rate: .8 }); good(); ready(); });
  const freeLid = () => { if (!lid.on) return; setLid(false); fx('clink', { vol: .35, rate: 1.1 }); if (st.heat > .7) { scene.burst(MX, MY, 12); fx('steam', { vol: .35, dur: .9 }); } }, restLid = to => fly(lid, to || HOME.lid, .42, to ? 0 : 52, () => fx('tin', { vol: .3, rate: 1.2 }));
  const strike = () => { if (match) douse(); st.rattle = Math.max(st.rattle, .4); fx('rattle', { vol: .2, rate: 1.2 }); fx('match', { vol: .6 }); match = { x: box.x - 22, y: box.y - 46, life: 1, age: 0, wet: 0 }; if (!st.on) good(); return match; };
  const douse = () => { if (!match) return; stop(match); scene.smoke(match); if (drag?.o === match) drag = null; match = null; };
  const light = () => { if (st.on) return; Object.assign(st, { on: true, lit: 0, hiss: 0, dry: 0 }); fx('gas', { vol: .5 }); good(); ready(); const m = match; ctx.after(420, () => match === m && douse()); };
  const toRing = () => fly(match, [GX + 44, GY + 10], .5, 26), ring = () => { if (st.on) { st.on = false; fx('tap', { vol: .4 }); } else if (match) toRing(); else if (st.hiss <= 0) { st.hiss = 2.1; fx('gas', { vol: .28, dur: 2.1 }); } };
  const ready = () => { if (lid.on && st.on && st.water > .04 && !st.said) { st.said = true; ctx.after(700, () => ctx.say(T.cap.wait)); ctx.after(8200, () => over || ctx.say(null)); } };

  // ---- cap and paper
  const hold = () => { cap.up = true; cap.idle = 0; fly(cap, HOLD, .5, 16); fx('rustle', { vol: .3 }); if (st.steam > .3) good(); }, rest = () => { cap.up = false; fly(cap, HOME.cap, .5, 12, () => fx('thud', { vol: .14, rate: 1.6 })); };
  const release = () => { if (paper.free) return; paper.free = .001; drag = null; fx('paper', { vol: .5, rate: .8 }); fx('reveal', { vol: .3 }); ctx.say(null); ctx.after(500, rest); ctx.after(1500, () => { over = true; ctx.plain(() => T.cap.paper.front); }); ctx.after(4300, () => ctx.solve()); };

  // ---- hands. drag.what: the thing under the finger; drag.o: the thing that follows it
  const place = e => { const r = cv.getBoundingClientRect(); return [v.x0 + (e.clientX - r.left) / v.k, v.y0 + (e.clientY - r.top) / v.k]; }, on = (x, y, o, rx, ry) => ((x - o.x) / rx) ** 2 + ((y - o.y) / ry) ** 2 < 1;
  const hit = (x, y) => {
    if (paper.free) return null; if (match && on(x, y, { x: match.x + 16, y: match.y + 14 }, 46, 50)) return 'match';
    if (cap.up) { const s = scene.S; if (on(x, y, { x: cap.x, y: cap.y + s * .085 }, s * .25, s * .12)) return 'paper'; if (on(x, y, cap, s * .4, s * .42)) return 'cap'; } else if (on(x, y, cap, 88, 72)) return 'cap';
    if (on(x, y, lid, 48, 36)) return 'lid'; if (on(x, y, box, 66, 42)) return 'box'; if (Math.abs(x - GX) < 74 && y > 446 && y < 505) return 'ring'; if (on(x, y, { x: 505, y: 388 }, 108, 92)) return 'kettle'; if (y > SNOW - 22 && y < SILL + 14) return 'snow'; return y < SNOW ? 'glass' : null;
  };
  ctx.on(cv, 'pointerdown', e => { if (drag || auto) return; const [x, y] = place(e); cv.setPointerCapture?.(e.pointerId); drag = { what: hit(x, y), id: e.pointerId, x, y, sx: x, sy: y, px: x, py: y, touch: e.pointerType !== 'mouse' }; });
  ctx.on(cv, 'pointermove', e => { const [x, y] = place(e); if (!drag) { if (e.pointerType === 'mouse') cv.style.cursor = ['glass', null].includes(hit(x, y)) ? 'default' : 'grab'; return; } if (e.pointerId !== drag.id) return; drag.x = x; drag.y = y; if (!drag.moved && Math.hypot(x - drag.sx, y - drag.sy) * v.k > 8) { drag.moved = true; lift(); } if (drag?.what === 'glass') { if (scene.wipe(drag.px, drag.py, x, y, st.mist)) every('squeak', .5, .2, () => fx('scritch', { vol: .08, rate: 1.5 })); drag.px = x; drag.py = y; } });
  const lift = () => { const d = drag, w = d.what, grip = o => { stop(o); d.o = o; d.gx = o.x - d.sx; d.gy = o.y - d.sy; };
    if (w === 'snow') { d.o = scoop(d.sx, d.sy); d.gx = 0; d.gy = d.touch ? -34 : -8; } else if (w === 'lid') { freeLid(); grip(lid); d.gy -= 10; } else if (w === 'box' || w === 'match') { if (w === 'box') strike(); d.what = 'match'; stop(match); d.o = match; d.gx = d.touch ? -34 : -22; d.gy = d.touch ? -52 : -26; } else if (w === 'cap') { grip(cap); cap.up = true; fx('rustle', { vol: .3 }); d.gy -= d.touch ? 20 : 0; } else if (w === 'paper') fx('paper', { vol: .15, rate: 1.4 }); else if (w === 'kettle') tapKettle(); };
  const tapKettle = () => { st.clink = Math.max(st.clink, .5); fx('clink', { vol: st.water > .3 ? .25 : .4, rate: st.water > .3 ? .7 : 1 }); };
  const let_go = e => {
    const d = drag; if (!d || e.pointerId !== d.id) return; drag = null; const w = d.what, o = d.o;
    if (!d.moved) { // a tap: do the plain thing with whatever it is
      if (w === 'snow') pour(scoop(d.x, d.y)); else if (w === 'lid') { if (lid.on) { freeLid(); restLid(); } else putLid(); } else if (w === 'box') strike(); else if (w === 'match') toRing(); else if (w === 'ring') ring(); else if (w === 'kettle') match ? toRing() : tapKettle(); else if (w === 'glass') scene.wipe(d.x, d.y, d.x + 1, d.y, st.mist); else if (w === 'cap') cap.up ? rest() : hold(); else if (w === 'paper') { if (st.loose >= 1) paper.go = true; else { paper.v = .5 + st.loose; fx('paper', { vol: .15, rate: 1.4 }); } } return; }
    if (w === 'snow') Math.abs(o.x - MX) < 62 && o.y > MY - 110 && o.y < MY + 60 ? pour(o) : drop(o);
    else if (w === 'lid') Math.hypot(lid.x - LIDON[0], lid.y - LIDON[1]) < 84 ? putLid() : restLid(lid.y > 492 ? [clamp(lid.x, v.x0 + 48, v.x0 + v.W / v.k - 48), Math.min(lid.y + 10, 640)] : null);
    else if (w === 'match' && match) fly(match, [box.x - 22, box.y - 46], .5, 10); else if (w === 'cap') { if (Math.hypot(cap.x - HOLD[0], cap.y - HOLD[1]) < 150 || cap.y < 400) hold(); else rest(); } else if (w === 'paper' && paper.out > .02) fx('snap', { vol: .12, rate: 1.4 });
  }; ctx.on(cv, 'pointerup', let_go); ctx.on(cv, 'pointercancel', let_go);

  // ---- when nothing sensible has happened for a while, something on the counter stirs
  const nudge = () => { idle = 5; if (st.water < .2) st.glint = 2.6; else if (!st.on) { st.rattle = 1; fx('rattle', { vol: .35 }); } else if (!lid.on) { st.clink = 1; fx('clink', { vol: .3 }); } else if (st.steam > .5) { st.stir = 1; fx('rustle', { vol: .25 }); } };
  const skip = async () => { if (auto || paper.free) return; auto = true; drag = null; hurry = 6; const p = ms => new Promise(r => ctx.after(ms, r)); if (match) douse();
    if (st.water < .5) { if (lid.on) { freeLid(); restLid(); await p(600); } for (let i = 0; i < 3; i++) { pour(scoop(396 - i * 26, 366)); await p(560); } } if (!lid.on) { putLid(); await p(700); } if (!st.on) { strike(); await p(550); if (match) toRing(); await p(900); if (!st.on) light(); }
    while (st.steam < .7 && !ctx.dead) await p(200); if (!cap.up) hold(); while (st.loose < 1 && !ctx.dead) await p(200); await p(700); paper.go = true; };
  ctx.offerSkip(skip, 120000);

  // ---- the world, a moment at a time
  const step = dt => {
    const f = dt * (window.__fast ? 25 : hurry), wet = st.water > .04; st.t += dt;
    for (const m of [...moves]) { m.t = Math.min(1, m.t + dt / m.s * (window.__fast ? 8 : 1)); const q = m.t * m.t * (3 - 2 * m.t); m.o.x = lerp(m.a[0], m.b[0], q); m.o.y = lerp(m.a[1], m.b[1], q) - m.arc * Math.sin(Math.PI * m.t); if (m.t >= 1) { stop(m.o); m.done?.(); } }
    if (drag?.o) { drag.o.x = damp(drag.o.x, drag.x + drag.gx, 24, dt); drag.o.y = damp(drag.o.y, drag.y + drag.gy, 24, dt); }
    for (const l of [...lumps]) { l.s = damp(l.s, 1, 9, dt); if (l.gone && (l.a -= dt / 1.6) <= 0) lumps.splice(lumps.indexOf(l), 1); }
    if (match) { match.age += dt; match.life -= dt / 9; if (Math.hypot(match.x - GX, (match.y - GY) * 1.3) < 64) light(); match.wet = match.y > SNOW + 8 && match.y < SILL - 4 && Math.abs(match.x - GX) > 112 ? match.wet + dt : 0; if (match.life <= 0 || match.wet > .22) { if (match.wet) fx('steam', { vol: .2, dur: .3 }); douse(); } }
    st.flame = damp(st.flame, st.on ? 1 : 0, st.on ? 7 : 8, dt); if (st.on) st.lit += dt; if (st.hiss > 0 && (st.hiss -= dt) <= 0) { fx('thud', { vol: .14, rate: 2.2 }); st.pop = 1; st.rattle = .6; }
    if (st.on && wet) { const top = lid.on ? 1 : .55; st.heat = st.heat < top ? Math.min(top, st.heat + f / (lid.on ? 20 : 30)) : Math.max(top, st.heat - dt / 9); st.dry = 0; if (st.heat > .97 && st.water < .45 && !st.loose) st.water -= dt * .02; } else st.heat = Math.max(0, st.heat - dt / 26);
    if (st.on && !wet) { st.dry += dt; every('dry', .55, dt, () => { fx('tick', { vol: .3, rate: rand(1.1, 1.5) }); st.clink = .25; }); if (st.dry > 6) { st.on = false; fx('thud', { vol: .14, rate: 2.2 }); } }
    st.steam = damp(st.steam, wet ? smooth(.84, 1, st.heat) : 0, 1.6, dt); st.heap = Math.max(0, st.heap - dt * (st.heat > .3 ? .6 : .2));
    if (st.on && wet) { if (st.heat > .1 && st.heat < .7) every('tick', .9 - st.heat * .7, dt, () => fx('tick', { vol: .1 + st.heat * .25, rate: rand(.8, 1.3) })); if (st.heat > .4) every('boil', 2.2, dt, () => fx('boil', { vol: .1 + st.heat * .22, dur: 2.4 })); if (st.heat > .92) every('steam', 2.4, dt, () => fx('steam', { vol: .22, dur: 2.6 })); every('gas', 3, dt, () => fx('gas', { vol: .08, dur: 3.2 })); if (st.heat >= .97 && !st.sang && lid.on) { st.sang = true; good(); fx('whistle', { vol: .3 }); } if (lid.on && st.heat > .8) st.clink = Math.max(st.clink, (st.heat - .8) * 1.3); }
    const dark = st.on && wet ? smooth(0, .88, st.heat) : 0; if (st.night < dark) st.night = Math.min(dark, st.night + f / 11); st.night = Math.min(1, st.night + dt / 700); if (st.night > .5) st.lampT += dt; const q = st.lampT; st.lamp = !q ? 0 : q < .1 ? .5 : q < .3 ? .06 : q < .4 ? .8 : q < .75 ? .14 : Math.min(1, .3 + (q - .75) * .45); st.mist = damp(st.mist, clamp(st.heat * 1.3 - .3), .55 * Math.max(1, hurry * .5), dt);
    cap.z = damp(cap.z, cap.up ? 1 : 0, 9, dt); const inside = st.steam * cap.z * smooth(185, 80, Math.hypot(cap.x - HOLD[0], cap.y - HOLD[1])); scene.inside = inside; if (inside > .25 && !paper.free) { const b = st.loose; st.loose = Math.min(1, b + f / 9 * inside); cap.idle = 0; idle = Math.min(idle, 4); if (b < 1 && st.loose >= 1) { good(); fx('paper', { vol: .22, rate: 1.2 }); } } else if (cap.up && !drag && !auto && !paper.free && (cap.idle += dt) > 3.2) rest();
    if (paper.free) paper.free = Math.min(1, paper.free + dt / 1.25); else { const pull = drag?.what === 'paper' && drag.moved ? Math.max(0, (drag.y - drag.sy) + Math.abs(drag.x - drag.sx) * .4) : 0, far = scene.S * .25; if (paper.go) { paper.out += dt / .8; } else if (pull && st.loose >= 1) paper.out = damp(paper.out, pull / far, 16, dt); else { const want = pull ? (.05 + .1 * st.loose) * (1 - Math.exp(-pull / 46)) : 0; paper.v += ((want - paper.out) * 260 - paper.v * 13) * dt; paper.out += paper.v * dt; } if (paper.out > .82) release(); }
    for (const n of ['glint', 'rattle', 'clink', 'stir', 'pop']) st[n] = Math.max(0, (st[n] || 0) - dt * (n === 'glint' ? 1 : 1.5)); if (!paper.free && !auto && (idle += dt) > 18) nudge();
    scene.draw(dt, { st, lid, box, cap, paper, lumps, match, drag, HOLD });
  };
  if (mem.solved) { Object.assign(st, { water: 1, heat: 1, night: 1, lampT: 9, mist: 1, on: true, lit: 9, loose: 1 }); lid.on = true; [lid.x, lid.y] = LIDON; release(); }
  let slow = 0, seen = 0; ctx.every(dt => { step(dt); if (++seen < 150) slow += dt; else if (seen === 150 && slow / 150 > .03 && v.q > 1.25) { v.q = 1.25; layout(); } }); // a struggling phone gets fewer pixels
  const ro = new ResizeObserver(() => { layout(); if (!lid.on && !drag) Object.assign(lid, at('lid')); Object.assign(box, at('matches')); if (!drag) [cap.x, cap.y] = cap.up ? HOLD : HOME.cap; }); ro.observe(ctx.root); requestAnimationFrame(() => cv.classList.add('lit'));
  cv.steam = { nudge, skip, st, cap, lid, box, paper, HOLD, HOME, get match() { return match; }, px: (x, y) => [(x - v.x0) * v.k, (y - v.y0) * v.k] }; // for trying it out by script
  return { relang() { scene.write(); }, close() { ro.disconnect(); scene.close(); } };
}
