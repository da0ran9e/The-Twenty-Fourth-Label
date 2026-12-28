// Paper hats for a party, and the silliest one in the county: Mr. Crisp's, with a bird on a spring.
import { cut } from '../cut.js';
import { onHead } from '../body.js';
import { HATS } from '../crowd.js';

/** Put a paper hat on anybody. tint: a name in look.tint (film only). */
export function paperHat(p, kind = 'crown', tint = 'paper', drop = 0) { const h = p.rig.head, q = onHead(h, 'paper', HATS[kind], { z: 13, at: [0, -70] }); q.shape = cut(HATS[kind], { k: h.k * 1.04, x: h.at[0], y: h.at[1] + drop }); q.tint = tint; q.first = 'on'; p.parts = p.parts.filter(a => a.id !== 'paper'); return p.add(q); }
const crown = '-41,-68! -50,-112! -31,-92! -22,-122! -6,-97! 6,-126! 18,-97! 34,-118! 36,-93! 52,-108! 39,-66! 20,-61 -20,-62';
const robin = '-15,1! -9,-3 -3,-9 5,-11 11,-9 13,-6! 18,-4.6! 13,-2.6 11,3 4,8 -4,7 -10,3! -21,5! -22,1!', wing = '-2,-4! -8,-15 -17,-20! -15,-12! -18,-10! -13,-6! -14,-3! -6,1';
/** The hat Mr. Crisp has forgotten he is wearing. The bird keeps nodding after he has stopped. */
export function birdHat(p) {
  const h = p.rig.head, k = h.k, top = [h.at[0] - 2 * k, h.at[1] - 98 * k], L = 15, hat = cut(crown, { k: k * 1.05, x: h.at[0], y: h.at[1] }), bird = cut(robin, { k: .62, holes: '6.4,-7.4 8,-7.4 8,-5.8 6.4,-5.8' }), flap = cut(wing, { k: .62 }); let s = null;
  p.parts = p.parts.filter(a => a.id !== 'paper' && a.id !== 'bird'); p.add({ id: 'paper', up: 'head', at: top, z: 13, shape: hat, tint: 'crown' });
  return p.add({
    id: 'bird', up: 'head', at: top, z: 13.5,
    tick(q, dt) { // a weight on a spring, in stage space
      const base = q.point('head', ...top), rest = q.point('head', top[0] - 1, top[1] - L), m = q.v.size; if (!s || Math.hypot(rest[0] - s.r[0], rest[1] - s.r[1]) > 60 * m) s = { x: rest[0], y: rest[1], vx: 0, vy: 0, r: rest }; let n = Math.max(1, Math.ceil(Math.min(dt, .1) / .008)); const e = Math.min(dt, .1) / n;
      while (dt && n--) { const X = rest[0], Y = rest[1]; s.vx += ((X - s.x) * 150 - s.vx * 1.9) * e; s.vy += ((Y - s.y) * 210 - s.vy * 2.4) * e; s.x += s.vx * e; s.y += s.vy * e; }
      s.r = rest; const lim = 13 * m, dx = s.x - rest[0], dy = s.y - rest[1], d = Math.hypot(dx, dy); if (d > lim) { s.x = rest[0] + dx / d * lim; s.y = rest[1] + dy / d * lim; } s.base = base; this.s = s;
    },
    draw(g, look, q) {
      if (!s?.base) return; const M = q.W.bird, det = M[0] * M[3] - M[1] * M[2] || 1e-6, loc = (x, y) => { x -= M[4]; y -= M[5]; return [(x * M[3] - y * M[2]) / det, (y * M[0] - x * M[1]) / det]; }, a = top, b = loc(s.x, s.y), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      g.strokeStyle = look.tint?.spring || look.ink || '#000'; g.lineWidth = .75; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1] + 1); const T = 5; for (let i = 0; i <= T * 14; i++) { const u = i / (T * 14), c = Math.sin(u * T * Math.PI * 2) * 2.2 * Math.min(1, u * 6, (1 - u) * 6 + .2), f = Math.cos(u * T * Math.PI * 2) * .9; g.lineTo(a[0] + dx * u + nx * c + dx / l * f, a[1] + dy * u + ny * c + dy / l * f); } g.stroke();
      g.save(); g.translate(b[0], b[1]); g.rotate(Math.atan2(dx, -dy) * .8); g.fillStyle = look.tint?.bird || look.ink || '#000'; g.fill(bird.p); if (look.light) { g.fillStyle = look.light; g.fill(bird.holes); } g.fillStyle = look.tint?.wing || look.tint?.bird || look.ink || '#000'; g.rotate(Math.max(-.5, Math.min(.5, s.vy * .004))); g.fill(flap.p); g.restore();
    }
  });
}
