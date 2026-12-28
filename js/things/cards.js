// A soft old pack laid out for patience. Tap a card to turn it over: some have a note on the back in Amos's big blunt pencil. Cards can also be pushed about.
// cardFace(id, w) and cardBack(id, w) give the same cards as plain page elements, for the parcels puzzle.
import { X, stage, sheet, ground, spring, finger, canvas, picsOf, faces, texture, paperMat, write, pencilled, lay } from '../paper1.js';
import { el, clamp } from '../util.js';
import { T } from '../text.js';
const ORDER = 'QC QS KS QD 6H 3D 10C 2H JK AC KH 7S 9D 4C 9H 5S JC KD'.split(' '), CW = 104, CH = 145.6, BW = 250, BH = 350;   // ORDER: where each card is in cards.webp, 6 across, 3 down
const ready = () => Promise.all([picsOf('back.webp'), faces('28px Mansalva')]).then(([[im]]) => im), noteOf = id => T.cards.list.find(([k]) => k === id)?.[1];

/** The back of a card, worn pale where the fingers go, with whatever is pencilled on it. */
function paintBack(c, im, id) {
  const n = ORDER.indexOf(id), note = noteOf(id), g = c.g; g.save(); g.scale(c.W / BW, c.H / BH); if (n % 2) { g.translate(BW, BH); g.rotate(Math.PI); } g.drawImage(im, 0, 0, BW, BH); g.restore(); if (!note) return c;
  const k = c.W / BW, long = Math.max(...note.map(t => t.length)), z = long > 78 ? 26 : long > 48 ? 28.5 : 32, lh = z * 1.14, test = canvas(8, 8, 1), at = o => ({ hand: 'amos', size: z * k, w: 206 * k, lh: lh * k, seed: 40 + n, blunt: 1, heavy: 1, ...o }), { lines } = write(test.g, note, 0, 0, at()), p = canvas(c.W, c.H, c.q), rows = lines.length ?? lines;
  write(p.g, note, 24 * k, (BH / 2 - (rows - 1) * lh / 2 + z * .30) * k, at()); pencilled(p, .5); lay(c, p, 'multiply', 1); lay(c, p, 'multiply', .2); return c;
}
/** One card, face up, w pixels wide. */
export function cardFace(id, w) {
  const i = Math.max(0, ORDER.indexOf(id)), c = el('div.p1-card'); c.style.cssText = `width:${w}px;height:${w * 1.4}px;background:url(img/paper1/cards.webp) ${i % 6 * 20}% ${Math.floor(i / 6) * 50}% / 600% 300% no-repeat`; return c;
}
/** The same card from behind, with its note in the language of the moment. */
export function cardBack(id, w) {
  const c = canvas(w, w * 1.4, 2); c.classList.add('p1-card'); c.style.cssText = `width:${w}px;height:${w * 1.4}px`; ready().then(im => paintBack(c, im, id)).catch(() => {}); return c;
}

// which card lies on which: [on top, half hidden below it, how far that one sticks out]
const PILES = [['QC', 'KD', -5, 25], ['3D', '4C', 7, 26], ['KS', 'AC', -9, 23], ['2H', '9D', 5, 25], ['JK', '5S', -6, 24], ['QD', 'JC', 8, 25], ['6H', '7S', -4, 27], ['10C', '9H', 6, 24], ['QS', 'KH', -7, 25]];
const TILT = [-3, 2.2, -1.4, 3.4, -4.2, 1.6, 2.6, -2.4, 3.8], NUDGE = [4, -5, 3, -3, 6, -4, -2, 5, -3];
export default function cards(ctx) {
  let wide = false; const s = stage(ctx, { max: 1.5, reach: 520, frame: a => (wide = a > 1.15) ? { w: 780, h: 366, y: 6 } : { w: 366, h: 566, y: 10 } }), all = []; let up = null, held = null, M, N, back, veil;
  ctx.plain(() => T.cards.list.map(([, n]) => ctx.tr(n)));
  const home = i => wide ? { x: i < 5 ? (i - 2) * 146 : (i - 6.5) * 146, y: i < 5 ? 82 : -98 } : { x: (i % 3 - 1) * 121, y: 184 - Math.floor(i / 3) * 184 };
  const layout = () => all.forEach(c => { if (c.moved) return; const h = home(c.pile); c.x = h.x + NUDGE[c.pile] + c.dx; c.y = h.y + NUDGE[(c.pile + 4) % 9] + c.dy; place(c); });
  const flex = (c, b) => c.g.shape((x, y, p) => { const u = x / CW * 2, v = y / CH * 2; p.z = b * u * u * 9 + (1.5 * u * u * v * v + .7 * Math.sin(u * 2 + c.i) * v) * (1 - Math.abs(b)); });
  const ease = q => q * q * (3 - 2 * q);
  function place(c) {
    const q = clamp(c.q.x, 0, 1.06), e = ease(Math.min(1, q)), G = c.g, big = up && c === up || c.q.x > .002; G.position.set(c.x * (1 - e), c.y * (1 - e) + s.shift.y * e, 1 + c.z * .7 + c.lift * 16 + e * 130 + Math.sin(e * Math.PI) * 90); G.rotation.set(0, Math.PI * e, c.a * (1 - e) - .022 * e); const k = 1 + (fill() - 1) * e; G.scale.set(k, k, 1 + e * 1.6); if (Math.abs(c.bend - (c.b = Math.sin(e * Math.PI) * .9 + e * .16)) > .004) { flex(c, c.b); c.bend = c.b; }
    G.front.renderOrder = big ? 90 : 1 + c.z; G.back.renderOrder = big ? 91 : 1.2 + c.z; G.back.visible = big; veil.material.opacity = Math.max(up || c.q.x > .002 ? ease(clamp(Math.max(...all.map(o => o.q.x)), 0, 1)) * .52 : 0, 0); s.dirty = 1;
  }
  const fill = () => Math.min(286 / s.k, s.w * .80, s.h * .97 / 1.4) / CW;
  const top = c => { all.filter(o => o.z > c.z).forEach(o => { o.z--; }); c.z = all.length - 1; all.forEach(place); };
  const paint = c => { c.g.back.material.map?.dispose(); const flip = canvas(BW, BH), g = flip.g, b = paintBack(canvas(BW, BH), back, c.id); g.translate(BW, 0); g.scale(-1, 1); g.drawImage(b, 0, 0, BW, BH); c.g.back.material.map = texture(flip); c.g.back.material.needsUpdate = true; };
  const drop = () => { if (!up) return; up.q.to = 0; up = null; ctx.A.fx('page', { vol: .45 }); }, raise = c => { drop(); up = c; paint(c); top(c); c.q.to = 1; ctx.A.fx('paper', { vol: .7 }); };
  const hit = p => [...all].sort((a, b) => b.z - a.z).find(c => { const dx = p.x - c.x, dy = p.y - c.y, u = dx * Math.cos(c.a) + dy * Math.sin(c.a), v = dy * Math.cos(c.a) - dx * Math.sin(c.a); return Math.abs(u) < CW / 2 && Math.abs(v) < CH / 2; });
  const build = async () => {
    const [im, nor, oak, oakn, bk] = await picsOf('cards.webp', 'cards_n.webp', 'oak.webp', 'oak_n.webp', 'back.webp'); await faces('28px Mansalva'); if (ctx.dead) return; back = bk; M = texture(im); N = texture(nor, { data: true });
    ground(s, { map: oak, nor: oakn, tile: 900, z: -1, tint: '#a08f86', x: -120, y: 60 }); veil = new X.Mesh(new X.PlaneGeometry(3000, 2600), new X.MeshBasicMaterial({ color: '#0a0604', transparent: true, opacity: 0, depthWrite: false })); veil.position.z = 60; veil.renderOrder = 60; s.scene.add(veil);
    const one = (id, pile, dx, dy, a) => { const i = ORDER.indexOf(id), part = t => { const c = t.clone(); c.repeat.set(1 / 6, 1 / 3); c.offset.set(i % 6 / 6, 1 - (Math.floor(i / 6) + 1) / 3); c.needsUpdate = true; return c; }, g = sheet(s, { w: CW, h: CH, nx: 12, ny: 10, front: paperMat(part(M), part(N), { relief: 2.4 }), back: paperMat(texture(canvas(4, 4)), null) }), c = { id, i, pile, dx, dy, a: a * Math.PI / 180, z: all.length, g, q: spring(0, 46, 12.5), lift: 0, bend: 9 }; all.push(c); flex(c, 0); };
    PILES.forEach(([, u, dx, dy], i) => one(u, i, dx, dy, -TILT[i] * .8 + dx * .25)); PILES.forEach(([t], i) => one(t, i, 0, 0, TILT[i])); layout(); all.forEach(place);
  };
  let was; s.tick = dt => { if (!M) return 0; if (was !== wide) { was = wide; all.forEach(c => { c.moved = 0; }); layout(); } let mv = 0; for (const c of all) { const l = c === held?.c && held.far ? 1 : 0; if (c.q.step(dt) || Math.abs(c.lift - l) > .01) { c.lift += (l - c.lift) * Math.min(1, dt * 14); place(c); mv = 1; } } return mv; };
  finger(ctx, s, {
    down(p) { if (!M) return false; const c = up ? null : hit(p); held = { c, p, x: c?.x, y: c?.y, far: false }; },
    move(p, d) { const c = held?.c; if (!c) return; if (!held.far && Math.hypot(d.x, d.y) * s.k > 9) { held.far = true; top(c); ctx.A.fx('paper', { vol: .3 }); } if (held.far) { c.x = clamp(held.x + d.x, -s.w / 2, s.w / 2); c.y = clamp(held.y + d.y, -s.h / 2, s.h / 2); c.moved = 1; place(c); } },
    up(d, tap) { const c = held?.c, far = held?.far; held = null; if (up) { const f = fill() * CW / 2, o = Math.abs(d.from.x) > f && hit(d.from); drop(); if (o) raise(o); } else if (c && !far && tap !== null) raise(c); else if (far) ctx.A.fx('page', { vol: .3 }); s.dirty = 1; },
  });
  build().catch(e => console.error(e));
  return { relang() { if (up) { paint(up); s.dirty = 1; } }, close: () => { s.end(); M?.dispose(); N?.dispose(); } };
}
