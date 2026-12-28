// Everybody else in Upper Thimble. villager(n) cuts the n-th neighbour: always the same face for the same number, no two alike.
import { seeded } from '../util.js';
import { cut, curve, dot, spline } from './cut.js';
import { person, foot, hands, onHead } from './body.js';
import { shut } from './acts.js';

/** A face in profile from a handful of numbers. long: nose; drop: where it points; bulb: how round; chin, jowl, brow, lip. */
export function face({ long = 14, drop = 0, bulb = 3, chin = 2, jowl = 0, brow = 2, lip = 2, fore = 0, hump = 0 } = {}) {
  const x = 39 + long, y = -42 + drop, d = `-16,18! -19,-6 -34,-26 -42,-50 -37,-80 -18,-97 6,-99 ${25 + fore * .6},-89 ${33 + fore},-73 ${35 + brow},-64 34,-58 ${37 + long * .3 + hump},${-52 + drop * .3} ${x - 2},${y - 3 - bulb * .5} ${x + bulb * .7},${y + 1} ${x - 2},${y + 5 + bulb * .5} ${39 + long * .2},${-33.6 + Math.max(0, drop * .3)}! ${38.4 + lip * .4},-29 ${40 + lip},-25.6! 28,-22! 0,-16! 12,0 15,18!`;
  return { d, jaw: `28,-22! ${39 + lip},-21.6 ${39 + lip * .8},-17 ${35 + chin * .3},-14! ${38 + chin},-8 ${35 + chin},${jowl * .3} ${25 + jowl * .4},${2 + jowl} ${8 + jowl * .5},${jowl * 1.2} -4,-10 -10,-28!` };
}
const ring = (n, r0, a0, a1, r) => { const P = []; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - 1); P.push([Math.cos(a) * r0 - 3, Math.sin(a) * r0 * 1.04 - 54, r]); } return P; };
/** Hats and hair on the 100-unit head grid. */
export const HATS = {
  flat: '-45,-68! -50,-84 -38,-102 -8,-108 24,-101 45,-85! 60,-75 57,-69! 36,-72 0,-74 -30,-68', bobble: '-46,-60! -49,-80 -38,-104 -10,-116! -18,-126 -8,-140 8,-138 14,-124 6,-116! 26,-108 39,-82 39,-62! 0,-56',
  scarf: '-6,12! -30,8 -62,-2! -51,-36 -50,-74 -30,-101 4,-107 30,-97 38,-80 35,-66! 30,-56 27,-30 24,-6! 36,-2 40,6! 28,5! 32,14! 18,8!', trilby: '-60,-64! -42,-76 -38,-78! -36,-100 -22,-116 -4,-109! 14,-117 31,-102 35,-80! 48,-77 64,-62! 40,-68 0,-71 -40,-66',
  beret: '-42,-70! -62,-80 -64,-94 -40,-107 -2,-111! -4,-119! 2,-119! 3,-111! 34,-101 43,-84 38,-70! 0,-67', deer: '-66,-56! -48,-74 -42,-97 -20,-112 -8,-113! -18,-124 -6,-125 -2,-115! 6,-126 16,-122 6,-113! 34,-97 42,-76 64,-58! 40,-64 0,-68 -40,-62',
  souwester: '-84,-34! -58,-64 -42,-91 -20,-108 10,-108 32,-91 40,-74 58,-65! 36,-62 0,-64 -40,-54', cloche: '-46,-42! -53,-70 -42,-98 -12,-112 18,-106 37,-86 43,-64 52,-55! 30,-54 0,-49 -26,-44',
  police: '-46,-60! -44,-70! -41,-98 -26,-122 -4,-132! -5,-140! 3,-140! 2,-132! 24,-122 37,-98 40,-72! 58,-60! 20,-63 0,-62', vicar: '-80,-72! -44,-79 -31,-80! -29,-97 -16,-105 16,-105 28,-97 30,-80! 46,-79 82,-70! 44,-67 0,-69 -40,-67',
  loaf: '-40,-66! -52,-90 -40,-112 -20,-120! -26,-134 -10,-142 6,-134 2,-120! 28,-112 42,-92 38,-68! 0,-62', bun: '-32,-68! -46,-58 -62,-66 -64,-82 -50,-92 -34,-86! -20,-101 6,-104 28,-93 36,-76! 0,-80',
  none: null, curls: null, bald: '-30,-18! -46,-16! -42,-28! -56,-30! -46,-40! -58,-48! -46,-54! -52,-66! -38,-62! -36,-40',
  // paper hats
  crown: '-40,-70! -48,-106! -30,-91! -20,-114! -6,-95! 6,-116! 18,-95! 33,-110! 35,-92! 48,-102! 38,-68! 0,-63', boat: '-60,-66! -36,-84! -4,-124! 30,-86! 56,-68! 30,-68 0,-64 -34,-64', cone: '-34,-72! -10,-150! -14,-158! -4,-154! 4,-160! -2,-150! 32,-76! 0,-68', bishop: '-36,-68! -44,-98 -20,-132! 0,-120! 18,-134! 40,-100 36,-70! 0,-64'
};
export const PAPER = ['crown', 'boat', 'cone', 'bishop'];
const curls = [...ring(11, 45, 2.5, 6.1, 11.5), ...ring(7, 30, 2.8, 5.9, 14)];
/** Stretch a point list sideways and up. */
const fit = (src, w, h = 1) => src.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${(x * w).toFixed(1)},${(y * h).toFixed(1)}`);
const BODY = {
  coat: ['-7,-160! -14,-152 -17,-134 -15,-112 -15,-92 -18,-66 -21,-40! -6,-38 8,-38 20,-40! 17,-66 15,-92 14,-112 16,-134 13,-150 9,-157!', '~10,-154 12,-130 10,-100 13,-40'],
  jacket: ['-7,-160! -13,-152 -16,-134 -14,-112 -13,-96 -16,-76! 0,-74 15,-76! 14,-96 14,-112 17,-132 14,-148 9,-157!', '~10,-154 12,-130 11,-100 12,-77'],
  dress: ['-6,-158! -13,-150 -15,-134 -12,-112 -11,-104 -17,-80 -23,-50 -25,-32! -10,-30 8,-30 23,-32! 21,-52 15,-80 10,-104 13,-116 16,-132 11,-148 7,-156!', '~9,-152 12,-130 8,-106 13,-70 14,-33'],
  apron: ['-6,-158! -14,-150 -17,-132 -15,-112 -14,-102! -26,-106 -28,-98 -17,-96! -20,-90 -21,-60 -22,-34! 0,-32 21,-34! 21,-60 18,-92 15,-104 20,-122 16,-142 8,-156!', '~11,-150 9,-126 14,-104 15,-60 14,-42! 21,-43!']
};
const HANDS = {}, FEET = {}; const share = (o, k, f) => o[k] ||= f();
/** o: hat, wear, tall, wide, child, face override any of what the number would have chosen. */
export function villager(n, o = {}) {
  const r = seeded(n * 7919 + 13), R = (a, b) => a + r() * (b - a), one = a => a[Math.floor(r() * a.length)];
  const child = o.child ?? r() < .16, woman = r() < .5, body = o.wear || one(woman ? ['dress', 'coat', 'apron', 'dress'] : ['coat', 'jacket', 'jacket', 'coat']), wide = (o.wide ?? R(.82, 1.5)) * (child ? .78 : 1), h = (o.tall ?? R(.86, 1.08)) * (child ? R(.52, .68) : 1);
  const hat = o.hat ?? one(child ? ['bobble', 'none', 'beret', 'curls'] : woman ? ['scarf', 'loaf', 'bun', 'cloche', 'curls', 'bobble', 'scarf', 'beret'] : ['flat', 'flat', 'trilby', 'deer', 'souwester', 'bald', 'none', 'bobble', 'flat']);
  const F = { long: child ? R(5, 10) : R(6, 27), drop: R(-6, 12), bulb: R(0, 7), chin: child ? 0 : R(-5, 9), jowl: child ? 1 : Math.max(0, R(-8, 13) * wide), brow: child ? 0 : R(0, 5), lip: R(0, 4), fore: R(-3, 3), hump: r() < .25 ? 5 : 0, ...o.face }, f = face(F);
  const k = child ? .24 : R(.235, .265), at = [1 + R(0, 3), -156 * h], w = wide, B = BODY[body], sh = [-1, -144 * h], leg = 90 * h, thin = child ? .75 : 1, hk = child ? .7 : .96;
  const key = hk.toFixed(2), fk = child ? .7 : R(.9, 1.1), head = { at, k, jawAt: [-4, -30], d: f.d, jaw: f.jaw }, extra = [];
  if (hat === 'curls') extra.push({ id: 'hat', up: 'head', at, z: 11, shape: { p: new Path2D(curls.map(([x, y, q]) => dot(at[0] + x * k, at[1] + y * k, q * k)).join('')) } }); else if (HATS[hat]) extra.push(onHead(head, 'hat', HATS[hat], { z: 12 }));
  if (!child && !woman && r() < .42) extra.push(onHead(head, 'tash', r() < .5 ? '30,-33! 44,-31 52,-25 50,-18! 42,-22 34,-22!' : '20,-24! 38,-30 45,-24 40,-18 44,-8 40,8 26,14 8,6 4,-10!', { z: 9.5 }));
  if (!child && r() < .16) extra.push(onHead(head, 'pipe', '36,-24! 58,-20! 60,-32! 72,-31! 70,-14 62,-12 36,-20!', { z: 8 }));
  if (r() < .3) extra.push({ id: 'muff', up: 'torso', at: [2, -150 * h], z: 11, shape: cut(fit('-9,-156 -10,-148 -2,-143 10,-144 15,-150 12,-156 0,-153', w * .9, h)) });
  const rig = person({
    hip: [0, -leg], torso: cut(fit(B[0], w, h), { lines: fit(B[1], w, h) }), head, stride: 74 * h, lift: 8 * h,
    arm: { a: 30 * h, b: 26 * h, at: sh, B: [3, sh[1]], w: [13 * thin * (.7 + w * .3), 11 * thin, 9 * thin], hands: share(HANDS, key, () => hands(hk)) },
    leg: { a: leg * .5 - 3, b: leg * .5 - 4, ankle: 8 * fk, x: 4 * w, w: [13 * thin, 11 * thin, 8 * thin], foot: share(FEET, (woman ? 's' : 'b') + fk.toFixed(1), () => foot(woman ? 'shoe' : 'boot', fk)) },
    rest: { F: [3, 14, 0], B: [-2, 16, 0], fF: [6, 0, 0], fB: [-6, 0, 0] }, extra
  });
  rig.info = { n, hat, body, child, woman, tall: h, wide: w }; return rig;
}
/** Just standing: hands folded, arms crossed, chin in hand, a parcel under one arm. */
export const stand = n => { const r = seeded(n * 17 + 3), a = r(), b = { head: -6 + r() * 12, body: -4 + r() * 9, hx: -2 + r() * 4, fF: [4 + r() * 8, 0, 0], fB: [-3 - r() * 8, 0, 0] }; return { ...b, ...(a < .2 ? { F: [20, 64, 10], B: [16, 70, 10] } : a < .38 ? { F: [30, 112, 0], B: [34, 104, 0] } : a < .52 ? { F: [30, 134, 30], B: [26, 88, 0] } : a < .66 ? { F: [-38, 98, 10], B: [4, 14, 0] } : a < .8 ? { F: [-22, 58, 20], B: [-26, 62, 20] } : { F: [4 + r() * 10, 16 + r() * 40, 0], B: [r() * 10, 20, 0] }) }; };
/** Ways to hold it in, chosen by number so that a crowd never does the same thing twice. */
export const hush = n => { const r = seeded(n * 31 + 5), a = r(); return { F: a < .75 ? shut(r() * 3, 0) : [10, 20, 0], '@handF': 'flat', B: a > .4 ? shut(r() * 3, 3) : [0, 14, 0], '@handB': 'flat', shrug: 2 + r() * 3, head: 2 + r() * 10, body: -3 + r() * 9, hy: r() * 4 }; };
export const laugh = n => { const r = seeded(n * 53 + 9), a = r(), up = [150 + r() * 34, 20 + r() * 30, 0]; return { jaw: 20 + r() * 12, head: -14 - r() * 22, neck: 2, body: -10 + r() * 16, F: a < .55 ? up : a < .8 ? [36, 92, 10] : [92, 30, 0], '@handF': a < .55 ? 'open' : a < .8 ? 'flat' : 'point', B: a < .35 ? [160 + r() * 20, 26, 0] : [30, 88, 10], '@handB': a < .35 ? 'open' : 'flat', shrug: 2 }; };
