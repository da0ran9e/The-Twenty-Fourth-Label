// Mrs. Vane, 80: a chess queen, very small, very upright, in the lace of forty years ago.
import { cut, dots } from '../cut.js';
import { person, onHead, foot, hands } from '../body.js';

const head = {
  at: [1, -117], k: .215, jawAt: [-4, -30],
  d: '-10,16! -11,-10 -25,-28 -33,-48 -34,-66! -45,-78 -41,-100 -19,-114 12,-113 33,-99 37,-83 31,-73! 33,-66 34,-60 42,-54 50,-45 51,-38.6 45,-36 38.4,-36! 37,-31 39.8,-27.4! 28,-24.4! 2,-20! 8,-4 9,16!',
  jaw: '28,-24.4! 39,-23.4 37,-18.6 32.6,-16.8! 37.6,-10.6 34.6,-3 23,-2 6,-10 -8,-28!'
};
const topknot = '-20,-108! -27,-122 -16,-134 2,-135 14,-125 12,-108!';
export function vane() {
  const hip = [0, -76], lace = [];
  for (let i = 0; i < 9; i++) { const a = i / 8; lace.push([-7.6 + a * 15.6, -112.6 + Math.sin(a * Math.PI) * 3.2, .8]); } for (let i = 0; i < 8; i++) { const a = (i + .5) / 8; lace.push([-8.6 + a * 17.6, -109.6 + Math.sin(a * Math.PI) * 4.4, .8]); }
  let edge = '-6,-122! -4,-120.4 -2,-122! 0,-120.4 2,-122! 4,-120.4 6,-122! 6.4,-117! 9.6,-112!'; for (let i = 0; i <= 10; i++) { const a = 1 - i / 10, x = -10.6 + a * 21.6, y = -107.4 + Math.sin(a * Math.PI) * 6; edge += ` ${x.toFixed(1)},${y.toFixed(1)}!`; if (i < 10) { const b = a - .05; edge += ` ${(-11 + b * 22.4).toFixed(1)},${(-105 + Math.sin(b * Math.PI) * 6.6).toFixed(1)}`; } } edge += ' -8,-112! -5.6,-117!';
  const collar = cut(edge); collar.holes = new Path2D(dots(lace));
  return person({
    hip, waist: [0, -86], stride: 30, lift: 3, follow: .35, hang: .5, swing: .4,
    torso: cut('-5,-118! -9.6,-111 -11.6,-100 -9.6,-88 -10,-78! 9,-78! 8.6,-88 11.6,-99 11,-108 6,-118!', { lines: '~6,-104 5,-90' }),
    skirtB: cut('-4,-96! -9,-89! -14,-72 -21,-44 -29,-16 -42,0! 2,0! 6,-96!', { lines: '~-6,-84 -10,-50 -18,-4' }), skirtF: cut('-6,-96! 4,-96! 8.2,-89! 12,-70 17,-38 21,0! -4,0!', { lines: '~4,-84 8,-46 10,-4' }), sitB: cut('-4,-96! 6,-96! 10,-64! -12,-64! -14,-76 -9,-90!'), sitF: cut('-6,-96! 5,-96! 9,-88 22,-86 34,-83 39,-74 40,-56 42,-34! 36,-32.6! 31,-34! 25,-32.6! 18,-34! 17,-52 12,-62 -12,-63!', { lines: '~14,-80 27,-74 30,-36' }), hem: { tip: [0, 60], stiff: 12, damp: 5, g: 300, max: 10 },
    head, arm: { a: 21, b: 19, at: [-1, -106], B: [2, -106], w: [9.4, 7, 5.4], hands: hands(.72) },
    leg: { a: 34, b: 34, ankle: 8, x: 2, free: 1, w: [9, 7, 5], foot: foot('slip', .8) },
    rest: { F: [10, 74, 0], B: [6, 80, 0], fF: [5, 0, 0], fB: [-5, 0, 0], body: -1 },
    extra: [onHead(head, 'bun', topknot, { z: 9, lines: '~-22,-118 0,-122 14,-116' }), { id: 'collar', up: 'torso', at: [0, -112], z: 11, shape: collar }, ...['F', 'B'].map(s => { const x = s === 'F' ? -1 : 2, y = -106 + 40; return { id: 'frill' + s, up: 'fore' + s, at: [x, y], z: s === 'F' ? 22.5 : -27.5, group: s === 'F' ? 'armF' : undefined, shape: cut('-2.8,-5! 2.8,-5! 4.6,1.6! 3.4,3 2.2,1.8! 1.2,3.4 0,2! -1.2,3.4 -2.2,1.8! -3.4,3 -4.6,1.6!', { x, y }) }; })]
  });
}
