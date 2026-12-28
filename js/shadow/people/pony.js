// Express, the post pony: barrel, curtain of mane, four short legs, and eyelids that weigh a pound each. And his cart.
import { clamp } from '../../util.js';
import { cut, curve, dot, dots, spline } from '../cut.js';
import { twoBone } from '../puppet.js';
import { cutPath, placed } from '../body.js';

const LEG = { FN: [33, -54, .25, 0], HN: [-46, -56, 0, 0], FF: [38, -54, .75, 1], HF: [-40, -56, .5, 1] }; // hip x, y, moment in the stride, far side
const thighF = '-10,-6 0,-13 10,-8 9.4,5 6,16 5.4,27 0,31 -5.4,27 -6,14', thighH = '-15,-10 0,-20 14,-12 12,5 6.6,17 5.6,27 0,31 -6.6,27 -9.4,14', shank = '-5.4,0 0,-5 5.4,0 4.6,8 4.2,16 4.6,20 0,23 -4.8,20 -4.6,14 -4.8,8', hoof = '-4.8,-5! 4.6,-5! 8.6,-.4 11.4,5.4! 8.4,4.6! 10.4,8! -9.6,8! -8,4! -13,5! -8,-1.6';
export function pony() {
  const at = [0, -74], parts = [{ id: 'torso', at, z: 0, shape: cut('46,-84 40,-100 27,-107 12,-104 -8,-99.6 -28,-102 -46,-107 -60,-101 -67,-88 -65,-72 -58,-58 -46,-46 -26,-38 0,-35 24,-39 40,-49 51,-64', {}) }];
  for (const [k, [x, y, , far]] of Object.entries(LEG)) { const z = far ? -20 : 3, h = k[0] === 'H'; parts.push({ id: 'up' + k, at: [x, y], hip: 1, z, shape: cut(h ? thighH : thighF, { x, y }) }, { id: 'lo' + k, up: 'up' + k, at: [x, y + 27], z: z + .1, shape: cut(shank, { x, y: y + 27 }) }, { id: 'ho' + k, up: 'lo' + k, at: [x, y + 47], z: z + .2, shape: cut(hoof, { x, y: y + 47 }) }); }
  const px = 62, py = -126, H = (s, o = {}) => cut(s, { x: px, y: py, ...o });
  parts.push(
    { id: 'neck', up: 'torso', at: [30, -88], z: 4, shape: cut('14,-104! 30,-120 48,-134 62,-139 72,-134 76,-122 70,-108 58,-90 52,-72 44,-60! 20,-74') },
    { id: 'headp', up: 'neck', at: [px, py], z: 8, rim: v => v.look < .7 ? 2 : 0, shape: H('-9,2 -8,-10 2,-15.6 14,-14 26,-5 37,8 48,20 55,29 56.6,36 52,40.6 45,41! 42,38! 30,32 19,28 8,24 -3,17') },
    { id: 'jaw', up: 'headp', at: [px + 14, py + 14], z: 7.9, shape: H('18,24! 30,31 42,38! 45,41! 47,44.6 42,47.4 36,44.6 26,38 14,31 8,24') },
    { id: 'eye', up: 'headp', at: [px + 21, py + 6], z: 9, draw(g, look, p) { eye(g, look, px + 21.4, py + 5.6, clamp(p.v.lid)); } },
    { id: 'lash', up: 'headp', at: [px + 24, py - 1], z: 8.1, shape: H('22,-3! 27,-1.4! 31.6,-4.4! 29,.4! 35,-.4! 30.4,3! 33.6,5.4! 27,4.6!') },
    { id: 'ear', up: 'headp', at: [px + 1, py - 12], z: 7.8, shape: H('-5,-10! -5.6,-20 -1,-30! 4,-21 5.6,-11!') }, { id: 'earB', up: 'headp', at: [px + 6, py - 12], z: 3.9, shape: H('2,-10! 3,-20 8,-28.6! 11.6,-19 11,-9!') },
    { id: 'lockA', up: 'headp', at: [px + 3, py - 14], z: 10, turn: 0, shape: H('-7,-14 1,-20 11,-17 19,-7 27,4! 21,2! 28,15! 20,10! 23,23! 14.6,13! 13,22! 8,9! 2,13! 0,-2!'), loose: { tip: [9, 18], stiff: 7, damp: 3, g: 500, max: 50 } },
    ...[[54, -136, 48], [42, -129, 58], [30, -118, 56], [19, -108, 44]].map(([x, y, L], i) => ({ id: 'mane' + i, up: 'neck', at: [x, y], z: 6.6 - i * .1, turn: 6, group: 'mane', shape: cut(`-9,1! -2,-6 8,-4 11,6 9,${L * .5}! 12,${L * .8}! 5,${L * .64}! 4.6,${L}! -1,${L * .7}! -5,${L * .94}! -6,${L * .55}! -12,${L * .66}! -10,${L * .3}`, { x, y }), loose: { tip: [0, L], stiff: 4, damp: 2.6, g: 700, max: 60, kick: 0 } })),
    { id: 'tail', up: 'torso', at: [-63, -95], z: -1, turn: 8, shape: cut('6,-6! -4,-7 -12,2 -15,20 -13,40! -4,40! 2,18 6,4', { x: -63, y: -95 }), loose: { tip: [-8, 38], stiff: 2.4, damp: 2, g: 600, max: 80 } },
    { id: 'tail2', up: 'tail', at: [-71, -60], z: -1.1, shape: cut('-8,-6! 6,-6! 7,12 5,26! 1,22! 0,40! -5,28! -10,37! -10,20! -15,24! -12,6', { x: -71, y: -60 }), loose: { tip: [0, 34], stiff: 1.2, damp: 1.8, g: 700, max: 90 } },
    // harness: collar, girth and the little brass plate
    { id: 'tack', up: 'torso', at: [30, -80], z: 5, shape: { p: null, lines: new Path2D(curve('~34,-106! 41,-88 46,-66!|~29,-107! 35,-88 40,-62!|~3,-102! 0,-70 3,-36!|~8,-102! 5,-70 8,-36!|~5,-80! 36,-82!|~5,-76! 37,-78!|~-62,-84! -30,-82 2,-80!')), holes: null } }
  );
  return { hip: at, parts, rest: { nk: 0, hd: 0, look: 1, ear: 0, lid: .5, stride: 78 } };
}
/** Half-shut at the best of times: lid 0 open, 1 closed. */
function eye(g, look, x, y, lid) {
  if (look.eyes === false) return; const { light, ink = '#000' } = look, almond = () => { g.beginPath(); g.moveTo(-6.4, .6); g.quadraticCurveTo(0, -6.2, 6.8, 1); g.quadraticCurveTo(0, 5.6, -6.4, .6); }; g.save(); g.translate(x, y); g.rotate(.5); g.scale(1.5, 1.5);
  if (light) g.fillStyle = g.strokeStyle = light; else g.globalCompositeOperation = 'destination-out'; const edge = -4 + 7.4 * lid;
  if (lid < .93) { g.save(); almond(); g.clip(); g.beginPath(); g.moveTo(-9, edge); g.quadraticCurveTo(0, edge - 1.6 + lid * 2.4, 9, edge); g.lineTo(9, 9); g.lineTo(-9, 9); g.fill(); g.globalCompositeOperation = 'source-over'; g.fillStyle = ink; g.beginPath(); g.arc(1.6, .5, 2.9, 0, 7); g.fill(); g.restore(); }
  else { g.lineWidth = .7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-6, 1); g.quadraticCurveTo(0, 5.4, 6.4, 1.4); g.stroke(); } g.restore();
}
/** Goes in puppet.extra: four feet that stay where they are put, a nod with every step. Channels: nk (neck), hd (head), walk, and fFN fHN fFF fHF = [ahead, up] for a single foot. */
export function trot(v, t, p) {
  const S = v.stride, st = .66, base = v.x * Math.sign(v.face || 1) / (S * v.size), w = v.walk;
  for (const [k, [x, y, o]] of Object.entries(LEG)) {
    const ph = ((base + o) % 1 + 1) % 1, s = v['f' + k] || [0, 0]; let fx, up = 0; if (ph < st) fx = S * st * (.5 - ph / st); else { const u = (ph - st) / (1 - st), e = u * u * (3 - 2 * u); fx = S * st * (e - .5); up = Math.sin(Math.PI * u) * 9; }
    const u = ph < st ? 0 : (ph - st) / (1 - st), tip = (s[2] || 0) + w * (u ? -46 * (1 - u) ** 1.6 + 14 * u * u : -34 * Math.max(0, ph / st - .8)), q = tip * Math.PI / 180, [a, b] = twoBone(fx * w + s[0] - v.hx - Math.sin(q) * 8 * .5, -up * w - s[1] - y - v.hy - Math.cos(q) * 8, 27, 20.6, k[0] === 'H' ? 1 : -1); v['up' + k] = -a; v['lo' + k] = -b; v['ho' + k] = a + b - tip;
  }
  const two = Math.cos((base * 2 + .1) * Math.PI * 2) * w; v.hy += two * .8; v.earB = v.ear; v.neck = v.nk + two * 3 + Math.sin(t * .7) * .8; v.headp = v.hd + two * 2 + Math.sin(t * 1.1) * .8; p.nod = two;
}
/** The cart. Its wheel turns exactly as far as it rolls. load: how many parcels. */
export function cart({ load = 6 } = {}) {
  const spokes = []; const n = 10; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, m = .07, P = (r, q) => ({ x: Math.cos(q) * r, y: Math.sin(q) * r, c: true }); spokes.push(spline([P(9, a + m * 2.6), P(27, a + m), { ...P(28, (a + b) / 2), c: false }, P(27, b - m), P(9, b - m * 2.6)])); }
  const wheel = { p: new Path2D(dot(0, 0, 33) + spokes.join('') + dot(0, 0, 3)), eo: true };
  const L = [[-52, -78, 30, 22], [-24, -78, 24, 16], [-46, -100, 22, 16], [-22, -94, 20, 14], [-70, -78, 16, 26], [-60, -104, 12, 12]].slice(0, load), str = [], box = L.map(([x, y, w, h], i) => { const t = (i % 2 ? .04 : -.05), c = Math.cos(t), s = Math.sin(t), q = (a, b) => `${(x + a * c - b * s).toFixed(1)},${(y + a * s + b * c).toFixed(1)}!`; str.push(`~${q(w * .42, -h)} ${q(w * .42, 0)}|~${q(0, -h * .55)} ${q(w, -h * .55)}`); return `${q(0, -h)} ${q(w, -h)} ${q(w, 0)} ${q(0, 0)}`; });
  return { hip: [0, -33], parts: [
    { id: 'torso', at: [0, -33], z: 0, shape: cut('-80,-78! 6,-78! 12,-88! 34,-90! 35,-85! 20,-83! 22,-58! 44,-50! 44,-45! 16,-52! -78,-52! -84,-70!', { lines: '~-78,-65! 14,-65!' }) },
    { id: 'shaft', up: 'torso', at: [20, -58], z: -1, shape: cut('10,-60! 60,-72 130,-79! 131,-75! 60,-67 12,-54!') }, ...(load ? [{ id: 'load', up: 'torso', at: [-20, -78], z: -2, shape: cut(box.join('|'), { lines: str.join('|') }) }] : []),
    { id: 'wheel', at: [-24, -33], z: 4, shape: placed(wheel, -24, -33) }, { id: 'lampc', up: 'torso', at: [36, -88], z: 1, shape: cut('-1,0! 1,0! 1,4! 4,6! 4.6,16! -4.6,16! -4,6! -1,4!', { x: 38, y: -86, holes: '-3,7.4! 3,7.4! 3.4,14.4! -3.4,14.4!' }), loose: { tip: [0, 14], stiff: 1, damp: 1, g: 900, max: 50 } }
  ], rest: { breathe: 0 } };
}
