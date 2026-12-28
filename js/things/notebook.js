// The inspector's pocket book: black cover, elastic band, one page left in. Turn it: a torn stub, then a blank page that is not quite smooth.
import { stage, sheet, ground, spring, finger, canvas, write, penned, lay, picsOf, faces, texture, paperMat, HAND, X } from '../paper1.js';
import { el, clamp, damp, ease, lerp, seeded, smooth } from '../util.js';
const W = 400, H = 560, LINE = 42, TOP = 70, Z = 9, BAND = 300;                       // a page, the pitch of its feint lines, the first line, height of the block of paper, where the elastic band sits

/** Times in a column on the left of the red margin, the rest beside them. Returns the layer of ink. */
function entries(date, lines, seed, dark) {
  const c = canvas(W, H), o = { hand: 'crisp', size: 45, lh: LINE }; let y = TOP + LINE * 1.5; if (date) { const r = write(c.g, date, 116, TOP - 8, { ...o, seed: seed + 50 }); const g = c.g, w = r.words[0], e = r.words.at(-1); g.strokeStyle = HAND.crisp.ink; g.globalAlpha = .7; g.lineWidth = 1.3; g.beginPath(); g.moveTo(114, TOP + 1.5); g.lineTo(e.x + e.w + 6, TOP + .2); g.stroke(); g.globalAlpha = 1; }
  y = TOP + LINE; for (const [i, s] of lines.entries()) { const [, t, rest] = /^(\S*\d\S*)?\s*([^]*)$/.exec(s), k = { ...o, seed: seed + i * 7, dark: dark?.[i] }; y += LINE * (i ? 0 : 1) - 5 * (i ? 0 : 1); if (t) write(c.g, t, 98, y, { ...k, align: 'right' }); y = write(c.g, rest, 116, y, { ...k, w: W - 116 - 14 }).y; }
  return c;
}
/** The relief of a page that somebody pressed on through the page above. */
function dented(nor, ink) {
  const w = 600, h = 840, a = el('canvas'), b = el('canvas'); a.width = b.width = w; a.height = b.height = h; const ga = a.getContext('2d', { willReadFrequently: true }), gb = b.getContext('2d', { willReadFrequently: true }); ga.drawImage(nor, 0, 0, w, h); gb.drawImage(ink, 0, 0, w, h);
  const N = ga.getImageData(0, 0, w, h), I = gb.getImageData(0, 0, w, h).data; let q = new Float32Array(w * h); for (let i = 0; i < q.length; i++) q[i] = I[i * 4 + 3] / 255; for (let k = 0; k < 8; k++) { const r = new Float32Array(w * h), j = k < 4 ? 1 : 3; for (let y = j; y < h - j; y++) for (let x = j; x < w - j; x++) { const i = y * w + x; r[i] = (q[i] * 2 + (q[i - j] + q[i + j]) * 1.5 + q[i - w] + q[i + w]) / 7; } q = r; }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, far = 96 * clamp(.28 + .5 * Math.sin(x * .031 + Math.sin(y * .013) * 2.2) + .45 * Math.sin(y * .043 + x * .006)); N.data[i * 4] = clamp(N.data[i * 4] + (q[i + 1] - q[i - 1]) * far, 0, 255); N.data[i * 4 + 1] = clamp(N.data[i * 4 + 1] - (q[i + w] - q[i - w]) * far, 0, 255); }
  ga.putImageData(N, 0, 0); return a;
}
export default function notebook(ctx) {
  const T = ctx.T.notebook, P = T.paper, m = ctx.mem; let pics, leaf, blank, stub, cover, band, open = m.open ? 1 : 0, going = open, side = m.turned ? 1 : 0, edge = side ? -W : W, want = edge, skew = 0, held = false, sweep = -1, snapAt = 40;
  const s = stage(ctx, { w: 424, h: 590, max: 1.35, reach: 620, frame: a => a > 1.15 ? { w: 850, h: 590, x: going > .5 ? 0 : 200 } : { w: 424, h: 590, x: 199 } }); ctx.plain(() => m.turned ? [T.turn] : [P.date, ...P.lines]);
  // ---- what is written
  const papers = () => { const [page] = pics, front = canvas(W, H), back = canvas(W, H), ink = entries(P.date, P.lines.map(ctx.tr), 11, [.93, .82, .86, .95]); penned(ink); front.g.drawImage(page, 0, 0, W, H); lay(front, ink); back.g.save(); back.g.translate(W, 0); back.g.scale(-1, 1); back.g.drawImage(page, 0, 0, W, H); back.g.restore(); lay(back, ink, 'multiply', .10); return [front, back]; };
  const lost = () => entries(null, ctx.T.rub.paper.lines.map(ctx.tr), 71);
  const scrap = ink => { const c = canvas(64, H), g = c.g, R = seeded(9); g.save(); g.beginPath(); g.moveTo(0, 2); g.lineTo(30, 2); let x = 34; for (let y = 2; y < H - 2; y += 3) { x = clamp(x + (R() - .5) * 7 + (30 + 12 * Math.sin(y / 61) + 8 * Math.sin(y / 17) - x) * .16, 14, 58); g.lineTo(x, y); } g.lineTo(x, H - 2); g.lineTo(0, H - 2); g.closePath(); g.save(); g.shadowColor = '#fffaf0'; g.fillStyle = '#fbf4e4'; g.lineWidth = 3.4; g.strokeStyle = '#fbf4e4'; g.stroke(); g.restore(); g.clip(); g.drawImage(pics[0], 0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.drawImage(ink, 0, 0, W, H); g.restore(); return c; };
  // ---- shapes
  const gutter = u => -9 * Math.exp(-u / 13), base = x => x > 0 ? Z : lerp(Z, 4, clamp(-x / 30));
  /** The leaf: flat up to u0, round a bend of radius R through angle a, then straight. X is where its free edge must be. */
  const bend = E => { const q = clamp((W - E) / (2 * W)), R = 7 + 74 * Math.sin(Math.PI * Math.min(1, q * 1.02)) ** .8; let a = Math.min(Math.PI, .55 + 3.1 * q), u = (E - R * Math.sin(a) - (W - R * a) * Math.cos(a)) / (1 - Math.cos(a)); if (u < 0) { u = 0; let lo = 0, hi = Math.PI; for (let i = 0; i < 18; i++) { a = (lo + hi) / 2; R * Math.sin(a) + (W - R * a) * Math.cos(a) > E ? lo = a : hi = a; } } return [Math.min(u, W), R, a]; };
  const turning = (x, y, p) => { const u = x + W / 2, q = (W - edge) / (2 * W), E = clamp(edge + skew * (y / H) * W * .55 * Math.sin(Math.PI * q), -W, W), [u0, R, a] = bend(E), d = u - u0; let px, pz; if (d <= 0) { px = u; pz = 0; } else if (d < R * a) { px = u0 + R * Math.sin(d / R); pz = R * (1 - Math.cos(d / R)); } else { px = u0 + R * Math.sin(a) + (d - R * a) * Math.cos(a); pz = R * (1 - Math.cos(a)) + (d - R * a) * Math.sin(a); } p.x = px; p.y = y; p.z = Math.max(0, pz) + base(px) + gutter(Math.abs(px)) * (E > -W * .9 && u < 60 ? 1 : .6) + .6 + 1.5 * Math.sin(u / 90) * Math.sin(y / 170 + 1) * (1 - q) + (1 - q) * 5 * open * clamp((u - 300) / 100) ** 2 * clamp((-y - 120) / 160); };
  const ragged = (x, y, p) => { const u = x + 32, up = smooth(.12, .55, (W - edge) / (2 * W)); p.x = x - u * u * .0012 * up; p.z = Z - .5 + gutter(u) + up * (.6 + (u / 44) ** 2 * (9 + 5 * Math.sin(y / 70))); };
  const lid = (x, y, p) => { const u = x + 206, a = Math.PI * ease(open); p.x = Math.cos(a) * u - 2; p.y = y; p.z = Math.sin(a) * u + lerp(Z + 6, 0, open) - (open > .98 ? 0 : 0); };
  /** The elastic band has perished: it breaks at the finger and its two halves jump off and curl up on the wood. */
  const strap = half => (x, y, p) => { const t = (y + 60) / 120, len = half > 0 ? 300 - snapAt : 300 + snapAt, far = Math.abs(half > 0 ? 1 - t : t), y0 = half > 0 ? 300 - far * len : -300 + far * len, k = ease(clamp(going / .4)), r = 20 + far * 13, w = half * (1.2 + far * len / 34), cx = half > 0 ? 432 : 376, cy = half > 0 ? 322 : -330, zz = Math.abs(y0) > 287 ? 3 : Z + 11; p.x = lerp(BAND + x + Math.sin(y0 / 90) * 1.5, cx + Math.cos(w) * (r + x), k); p.y = lerp(y0, cy + Math.sin(w) * (r + x) * .8, k); p.z = lerp(zz, 2, k) + Math.sin(Math.PI * k) * 60 * (.4 + far); };
  // ---- building
  const build = async () => {
    pics = await picsOf('page.webp', 'page_n.webp', 'oak.webp', 'oak_n.webp', 'leather_n.webp'); await faces('20px Estonia'); if (ctx.dead) return; const [page, pn, oak, oakn, lea] = pics, N = texture(pn, { data: true }), L = texture(lea, { data: true, repeat: [1.6, 2.2] });
    ground(s, { map: oak, nor: oakn, tile: 900, z: -9, tint: '#a08f86' });
    const hide = (w, h) => { const c = canvas(w, h, 1), g = c.g; g.fillStyle = '#1b1b1f'; g.beginPath(); g.roundRect(0, 0, w, h, 14); g.fill(); g.globalCompositeOperation = 'source-atop'; const R = seeded(3); for (let i = 0; i < 260; i++) { const e = R() * 4 | 0, t = R(), x = e === 0 ? 1 : e === 1 ? w - 1 : t * w, y = e === 2 ? 1 : e === 3 ? h - 1 : t * h; g.fillStyle = `rgba(150,138,120,${R() * .16})`; g.beginPath(); g.arc(x, y, 1 + R() * 3.4, 0, 7); g.fill(); } return c; }, black = o => paperMat(texture(hide(412, 580)), L, { rough: .52, relief: .8, ...o });
    const back = sheet(s, { w: 412, h: 580, nx: 1, ny: 1, front: black(), order: 0 }); back.position.set(202, 0, -4);
    const spare = canvas(W, H, 1); spare.g.drawImage(page, 0, 0, W, H); spare.g.globalCompositeOperation = 'source-atop'; spare.g.fillStyle = 'rgba(80,55,30,.16)'; spare.g.fillRect(0, 0, W, H); const st = texture(spare); for (let i = 0; i < 4; i++) { const o = sheet(s, { w: W, h: H, nx: 1, ny: 1, front: paperMat(st, N), order: 1 + i * .1 }); o.position.set(W / 2 + 4 - i * 1.1, -4 + i * 1.1, i * 2); }
    const inside = canvas(412, 580, 1); inside.g.drawImage(hide(412, 580), 0, 0); inside.g.save(); inside.g.beginPath(); inside.g.roundRect(7, 9, 412, 562, 8); inside.g.clip(); inside.g.drawImage(page, 60, 60, 640, 120, 0, 0, 412, 580); inside.g.fillStyle = 'rgba(96,72,40,.30)'; inside.g.fillRect(0, 0, 412, 580); inside.g.restore();
    const ink = lost(), [f, b] = papers();
    blank = sheet(s, { w: W, h: H, nx: 24, ny: 8, front: paperMat(texture(page), texture(dented(pn, ink), { data: true }), { rough: .8 }), order: 2 }); blank.position.x = W / 2; blank.shape((x, y, p) => { const u = x + W / 2; p.z = Z - 1 + gutter(u) + 1.6 * Math.sin(u / 80 + 2) * Math.sin(y / 150); });
    stub = sheet(s, { w: 64, h: H, nx: 12, ny: 30, front: paperMat(texture(scrap(ink)), null), back: paperMat(texture(scrap(ink)), null), order: 3 }); stub.position.x = 32; stub.shape(ragged);
    leaf = sheet(s, { w: W, h: H, nx: 48, ny: 14, front: paperMat(texture(f), N), back: paperMat(texture(b), N), order: 4 }); leaf.shape(turning);
    cover = sheet(s, { w: 412, h: 580, nx: 6, ny: 1, front: black(), back: paperMat(texture(inside), null, { rough: .9 }), order: side || m.open ? .5 : 6 }); cover.shape(lid);
    const c = canvas(12, 120, 4), R = seeded(6), g = c.g; g.fillStyle = '#a87440'; g.fillRect(0, 0, 12, 120); const lg = g.createLinearGradient(0, 0, 12, 0); lg.addColorStop(0, 'rgba(50,25,10,.6)'); lg.addColorStop(.25, 'rgba(255,220,170,.25)'); lg.addColorStop(.7, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(50,25,10,.6)'); g.fillStyle = lg; g.fillRect(0, 0, 12, 120); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${R() < .6 ? '60,32,14' : '235,196,146'},${.08 + R() * .34})`; g.lineWidth = .2 + R() * .35; const y = R() * 120, x = R() * 12, l = .6 + R() ** 2 * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (R() - .5) * 1.6); g.stroke(); } going = m.open ? 1 : 0;
    const ct = texture(c, { repeat: [1, 2] }), rub = () => paperMat(ct, null, { rough: .62 }); band = [1, -1].map(q => { const o = sheet(s, { w: 11, h: 120, nx: 1, ny: 40, front: rub(), back: rub(), order: 7 }); o.half = strap(q); o.shape(o.half); return o; });
    s.dirty = 1; if (m.turned) rake(); if (!m.open) ctx.after(3000, () => undo());
  };
  const undo = (y = 40) => { if (m.open || !leaf) return; snapAt = clamp(y, -200, 200); m.open = 1; ctx.keep(); ctx.A.fx('snap', { vol: .5 }); ctx.after(420, () => ctx.A.fx('page')); };
  const rake = () => { s.want.set(-.86, .30, .42).normalize(); s.key.intensity = 3.5; s.sky.intensity = .95; s.dirty = 1; }, noon = () => { s.want.set(-.52, .62, .72).normalize(); s.key.intensity = 3; s.sky.intensity = 1.25; };
  const turn = to => { if (side === to) { want = to ? -W : W; return; } side = to; want = to ? -W : W; ctx.A.fx('page'); if (to) { if (!m.turned) { m.turned = 1; ctx.solve(); } ctx.after(650, () => { ctx.say(T.turn); rake(); sweep = 0; }); } else { ctx.say(null); noon(); sweep = -1; } };
  s.tick = dt => {
    if (!leaf) return 0; let mv = 0; if (m.open && going < 1) { going = Math.min(1, going + dt / .9); band.forEach(o => o.shape(o.half)); mv = 1; } if (m.open && going > .5 && open < 1) { if (!open) s.fit(); open = Math.min(1, open + dt / 1.05); cover.shape(lid); if (open > .55) { cover.front.renderOrder = .5; cover.back.renderOrder = .6; } mv = 1; }
    const n = damp(edge, want, held ? 22 : 5.2, dt); if (Math.abs(n - edge) > .05) { edge = n; leaf.shape(turning); stub.shape(ragged); mv = 1; } if (!held && skew) { skew = damp(skew, 0, 3, dt); }
    if (sweep >= 0 && sweep < 1) { sweep = Math.min(1, sweep + dt / 4.5); const a = Math.PI * (1.02 - .55 * Math.sin(sweep * Math.PI)); s.want.set(Math.cos(a) * .9, .30, .40).normalize(); mv = 1; } return mv;
  };
  finger(ctx, s, {
    down(p) { if (!leaf) return false; if (!m.open) { undo(p.y); return false; } if (p.x < -W - 30 || p.x > W + 40 || Math.abs(p.y) > H / 2 + 20) return false; held = false; },
    move(p, d) { if (Math.abs(d.x) < 5 && !held) return; if (side ? d.x < 0 && !held : d.x > 0 && !held) { if (side) s.want.set(clamp(p.x / W * 2 - 1, -1, 1) * .9, .3, .4).normalize(); return; } if (!held) { held = true; sweep = 2; ctx.A.fx('paper', { vol: .4 }); } skew = clamp(-d.from.y / (H / 2), -1, 1); want = clamp((side ? -W : W) + d.x * 1.9, -W, W); },
    up(d, tap) { const was = held; held = false; if (tap) { if (side && d.from.x > 60) { sweep = 0; return; } turn(side ? 0 : 1); skew = d.from.y < 0 ? .5 : -.5; return; } if (was) turn(side ? (d.x > 70 ? 0 : 1) : (d.x < -70 ? 1 : 0)); }
  });
  build().catch(e => console.error(e));
  return { relang() { if (!leaf) return; const [f, b] = papers(), ink = lost(); const set = (o, t) => { o.material.map.dispose(); o.material.map = t; }; set(leaf.front, texture(f)); set(leaf.back, texture(b)); set(stub.front, texture(scrap(ink))); blank.front.material.normalMap.dispose(); blank.front.material.normalMap = texture(dented(pics[1], ink), { data: true }); s.dirty = 1; }, close: () => s.end() };
}
