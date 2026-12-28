// Lamplight from other people's doors. A door opens behind a card: light falls across the table with somebody's shadow in it. And once, shadows of people who are standing behind you.
import { el, clamp, damp, smooth, seeded } from '../../util.js';
const CM = .82; // canvas pixels to a centimetre of puppet; the canvas is small on purpose, stretching it softens the edges
/** The cut-paper cast of the wall shadows, if it loads. Without it the doors open on light alone. */
const troupe = Promise.all([import('../../shadow/puppet.js'), import('../../shadow/people.js')]).then(([p, c]) => ({ Puppet: p.Puppet, cast: c })).catch(() => null);
// how each of them stands in the doorway
const STAND = { baker: { size: 1, jaw: 14, F: [150, 60, 0] }, teacher: {}, posy: { size: 1 }, colonel: {}, ada: { sing: 1, F: [70, 40, 0], B: [60, 50, 0] }, ivy: {}, vane: {} };

export function makeDoors(ctx, table) {
  const { root, L, cam } = table, open = new Map(); let people = null, heads = null, clock = 0; troupe.then(t => { people = t; });
  const figure = (who, v) => { try { const p = new people.Puppet(people.cast[who]({}), v); p.update(0, 0); return p; } catch { return null; } };
  /** A leaf of light behind a card. wide: how far the door opens, 0..1. */
  function door(card, who, wide = 1) {
    let d = open.get(card.id); if (d) { d.to = wide; return d; }
    const c = el('canvas.g2door', { width: 150, height: 176 }); root.append(c); d = { card, c, g: c.getContext('2d'), a: 0, to: wide, who, man: null, t: 0, wide }; if (people && who && wide > .3) d.man = figure(who, { x: 0, y: 0, face: card.i % 4 > 1 ? -1 : 1, ...STAND[who] }); open.set(card.id, d); return d;
  }
  function paint(d, dt) {
    const { g, c, a } = d, W = c.width, H = c.height, foot = H - 14, w0 = 39, w1 = 58, x0 = W / 2 - w0, k = smooth(0, 1, a); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); if (a < .01) return;
    // the leaf swings from its hinge on the left, so the light widens from a slit
    const r0 = x0 + 2 * w0 * k, l1 = W / 2 - w1, r1 = l1 + 2 * w1 * k, f = g.createLinearGradient(0, foot, 0, 4), hot = .82 + .05 * Math.sin(clock * 11) * Math.sin(clock * 3.1); f.addColorStop(0, `rgba(255,216,150,${hot})`); f.addColorStop(.55, `rgba(255,196,118,${hot * .72})`); f.addColorStop(1, 'rgba(255,176,90,0)');
    for (const [q, m] of [[0, 1], [3, .45], [6, .2]]) { g.globalAlpha = m; g.fillStyle = f; g.beginPath(); g.moveTo(x0 - q, foot + q * .5); g.lineTo(r0 + q, foot + q * .5); g.lineTo(r1 + q, 2); g.lineTo(l1 - q, 2); g.fill(); } g.globalAlpha = 1;
    if (d.man) { d.t += dt; d.man.update(d.t, dt); g.globalCompositeOperation = 'destination-out'; g.save(); g.translate(x0 + w0 * k * 1.02, foot - 2); const s = d.who === 'posy' ? 1.02 : CM; g.scale(s * Math.min(1, .35 + k), s); d.man.draw(g, { ink: 'rgba(0,0,0,.93)', gap: 0, line: 0 }); g.restore(); }
  }
  function place(d) { const { card, c } = d, w = L.cw * 2.05, h = w * c.height / c.width; c.style.width = w + 'px'; c.style.height = h + 'px'; c.style.transform = `translate(${card.x + cam.x - w / 2}px,${card.y + cam.y - L.ch * .40 - h * (1 - 14 / 176)}px)`; }
  // ---- the people behind you
  function crowd(on) {
    if (!heads) { const c = el('canvas.g2heads', { width: 240, height: 130 }); root.append(c); heads = { c, g: c.getContext('2d'), up: 0, to: 0, t: 0, men: people ? [['posy', 36, 62, 1, 1.12], ['baker', 88, 62, 1, 1], ['colonel', 150, 66, -1, 1], ['ada', 206, 64, -1, 1]].map(([w, x, y, face, size], i) => ({ p: figure(w, { x: 0, y: 0, face, size, shake: 1, seed: i + 2 }), x, y, lag: i * .13 })).filter(m => m.p) : [] }; }
    heads.to = on ? 1 : 0;
  }
  function crowdFrame(dt) {
    if (!heads) return; const h = heads; h.up = damp(h.up, h.to, h.to ? 3.4 : 9, dt); h.t += dt; if (h.up < .004 && !h.to) { h.c.remove(); heads = null; return; }
    const { g, c } = h; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    for (const m of h.men) { const u = smooth(0, 1, h.up * 1.5 - m.lag * 1.6), tall = 1.05; m.p.update(h.t, dt); g.save(); g.translate(m.x, c.height + 6 + (1 - u) * 90 + 150 * tall - m.y - 26); g.scale(tall, tall); m.p.draw(g, { ink: '#000', gap: 0, line: 0 }); g.restore(); }
  }
  return {
    door, crowd, shut(card) { const d = open.get(card.id); if (d) d.to = 0; }, shutAll() { for (const d of open.values()) d.to = 0; },
    /** Mouth going while they speak. */
    talk(card, on) { const m = open.get(card.id)?.man; if (m) m.key(m.t, .1, { talk: on ? 1 : 0, sing: 0, jaw: 0 }); },
    frame(dt) { clock += dt; for (const [k, d] of open) { d.a = damp(d.a, d.to, d.to > d.a ? 5 : 9, dt); if (d.a < .008 && !d.to) { d.c.remove(); open.delete(k); continue; } paint(d, dt); place(d); } crowdFrame(dt); },
    get busy() { return open.size || heads; }
  };
}
