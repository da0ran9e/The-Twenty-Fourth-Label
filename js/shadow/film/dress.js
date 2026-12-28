// What the film adds to the puppets of the wall plays: snow on a coat, a notebook, a pair of gloves, a cap.
import { seeded } from '../../util.js';
import { cut, curve, dots } from '../cut.js';
import { onHead } from '../body.js';

/** Snow lying along a line of points [x, y]: clumps of every size, with gaps. thick: centimetres; gap: how much of the line stays bare. */
export function drift(pts, thick, seed, gap = .2) { const r = seeded(seed), out = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / (thick * .5)); for (let j = 0; j < n; j++) { if (r() < gap) continue; const u = (j + r()) / n, q = thick * (.35 + r() * .75); out.push([a[0] + (b[0] - a[0]) * u + (r() - .5) * thick * .6, a[1] + (b[1] - a[1]) * u + (r() - .5) * thick * .6, q]); } } return { p: new Path2D(dots(out)) }; }
/** Snow on Dot's hair, shoulders, sleeves and hem. */
export function snowed(p) {
  const { at, k } = p.rig.head, on = (id, up, z, pts, thick, gap) => p.add({ id, up, at: p.parts.find(q => q.id === up).at, z, shape: drift(pts, thick, id.length * 7 + z, gap), tint: 'snow' }), H = pts => pts.map(([x, y]) => [at[0] + x * k, at[1] + y * k]);
  on('snowH', 'head', 12, H([[-44, -74], [-34, -94], [-12, -106], [14, -106], [36, -98], [52, -80]]), 3.1, .05); on('snowB', 'torso', 5, [[-14, -148], [-20, -138], [-28, -127], [-33, -114], [-36, -98]], 4.2, .06); on('snowF', 'armF', 22.6, [[-10, -120], [-6, -128], [0, -132], [6, -128], [9, -121]], 3.4, .06); on('snowG', 'foreF', 22.7, [[-10, -84], [-9, -72]], 2.2, .3);
  on('snowS', 'skirtB', 6, [[-46, -32], [-28, -26], [-10, -24], [4, -23]], 2.7, .38); on('snowT', 'skirtF', 6.1, [[-4, -23], [18, -24], [41, -30]], 2.7, .38); on('snowV', 'skirtB', 6.2, [[-41, -66], [-44, -48], [-34, -40], [-20, -52], [-8, -44]], 1.9, .82); on('snowW', 'skirtF', 6.3, [[4, -40], [16, -54], [30, -42], [36, -60]], 1.8, .82); on('snowD', 'torso', 6, [[-22, -112], [-8, -100], [6, -116], [20, -96], [24, -110]], 1.6, .78); return p;
}
/** Only the near arm of a puppet: drawn once more, over whatever that arm goes round or lies upon. */
export const nearArm = p => ({ draw(g, look) { const all = p.order, halo = p.halo; p.halo = 0; p.order = all.filter(q => q.group === 'armF' || q.up === 'armF' || q.up === 'foreF' || q.up === 'handF' || q.id === 'armF'); p.draw(g, look); p.order = all; p.halo = halo; } });
/** The postman's cap from the last box: blue, with a small brass badge. */
export const CAP = '-49,-52! -60,-72 -46,-96 -8,-107 36,-99 56,-76 50,-54! 86,-42! 88,-36! 48,-44! 0,-44', BAND = '-49,-55! 0,-50 50,-56! 51,-62! 0,-57 -51,-61!';
export function postCap(p) { const h = p.rig.head; p.add(onHead(h, 'pcap', CAP, { z: 14 }, { tint: 'cap' })); p.add(onHead(h, 'pband', BAND, { z: 14.1 }, { tint: 'gold' })); p.add({ id: 'pbadge', up: 'head', at: h.at, z: 14.2, tint: 'gold', shape: { p: new Path2D(dots([[h.at[0] + 34 * h.k, h.at[1] - 74 * h.k, 1.7]])) } }); wear(p, -9, null); return p; }
export const wear = (p, t, on = 'on') => p.key(t, .001, { '@pcap': on === null ? null : undefined, '@pband': on === null ? null : undefined, '@pbadge': on === null ? null : undefined });
const capP = new Path2D(curve(CAP)), bandP = new Path2D(curve(BAND));
/** The same cap, held in the hands. */
export const looseCap = () => ({ x: 0, y: 0, rot: 0, face: 1, off: true, draw(g) { g.save(); g.translate(this.x, this.y); g.scale(.2 * this.face, .2); g.rotate(this.rot * Math.PI / 180); g.translate(0, 74); g.fillStyle = '#3563a6'; g.fill(capP); g.fillStyle = '#f2c14e'; g.fill(bandP); g.beginPath(); g.arc(34, -76, 8, 0, 7); g.fill(); g.restore(); } });
/** Mr. Crisp's notebook and gloves. Channels: '@book': open shut null; '@glove': on null. */
export function kit(p) {
  p.add({ id: 'book', up: 'handB', at: [2, -80], z: -19, level: 1, tint: 'book', shapes: { open: cut('-12,-9! -1.4,-5! 0,0! -11,-4!|12,-9! 1.4,-5! 0,0! 11,-4!', { x: 4, y: -78, k: 1.15 }), shut: cut('-5,-12! 5,-12! 5,1! -5,1!', { x: 4, y: -76, k: 1.1 }) }, first: 'open' });
  p.add({ id: 'pen', up: 'handF', at: [-1, -80], z: 25, group: 'armF', shapes: { on: cut('-.7,-11! .7,-11! .8,5! 0,8! -.8,5!', { x: 0, y: -78 }) }, first: 'on' });
  return p.add({ id: 'glove', up: 'handB', at: [2, -78], z: -18, shapes: { on: cut('-3,-1! 3,-1! 3.4,8 5.4,13 4,14.6 2,11! 2.2,18 .4,19 -.2,12! -1.4,18 -3.4,17 -2.8,8', { x: 2, y: -76 }) }, first: 'none', loose: { tip: [0, 16], stiff: 2, damp: 2, g: 900, max: 90 } });
}
