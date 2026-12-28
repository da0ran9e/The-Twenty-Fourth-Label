// Mr. Crisp, 45, inspector: an exclamation mark in a very good overcoat.
import { cut, dots } from '../cut.js';
import { person, foot } from '../body.js';

const head = {
  at: [2, -161], k: .235, jawAt: [-4, -32],
  d: '-15,16! -15,-10 -29,-32 -38,-56 -33,-82 -14,-98 10,-100 26,-90 31,-75 34.4,-68! 32.4,-62 42,-51.4 57,-39.6 59,-35.6 53,-32.8 39.4,-33! 37.8,-28 40.4,-24.4! 28,-22! 0,-18! 10,-6 13.4,2 12,16!',
  jaw: '28,-22! 39.6,-21 39,-16.6 33.8,-14.4! 38,-8 35,-1.6 25,1 10,-3 -4,-14 -10,-28!'
};
/** bowler: his own. paper: from the party, with a bird. */
const HAT = {
  bowler: '-56,-73! -45,-78 -36,-79.6! -37,-96 -27,-113 -2,-119 22,-113 32,-97 31.4,-80.4! 43,-79 57,-74.6! 46,-69 31,-71.6 0,-73 -34,-72.6 -47,-68.6'
};
export function crisp() {
  const hip = [0, -92];
  const rig = person({
    hip, waist: [0, -108], stride: 82, lift: 8, swing: .55, follow: .62,
    torso: cut('-8.6,-163.6! -10,-156 -15,-147 -16,-132 -12.6,-114 -13,-98 -14,-88! 14,-88! 13,-100 11.6,-113 14.6,-130 14.4,-142 10.4,-150 12.4,-153.6! 7,-157.4! 5,-159.6! -2,-159', { lines: '~8,-157 6.4,-147 9.8,-147.4! 11.4,-137 9.4,-112 10.6,-89' }),
    skirtB: cut('-6,-116! -12,-111! -14.6,-92 -18.6,-66 -21.6,-43.4! -8,-41.6 4,-42! 8,-116!'),
    skirtF: cut('-8,-116! 6,-116! 11.4,-111! 14.4,-92 17.4,-66 19.4,-42.6! 6,-41.4 -4,-42!', { lines: '~9.8,-88 11.6,-64 13,-43' }),
    hem: { tip: [0, 66], stiff: 14, damp: 4, g: 300, max: 22, kick: 9 },
    head, arm: { a: 30, b: 26, at: [-1, -146], B: [2, -146], w: [13, 10.6, 9.4], hand: .9, bulge: .3 },
    leg: { a: 42, b: 42, ankle: 8, x: 2.4, w: [13, 10, 7.6], foot: foot('shoe'), calf: -.4 },
    rest: { F: [2, 8, 0], B: [0, 12, 0], fF: [7, 0, 0], fB: [-4, 0, 0] },
    extra: [{ id: 'hat', up: 'head', at: [head.at[0], head.at[1] - 76 * head.k], z: 12, first: 'bowler', shapes: { bowler: cut(HAT.bowler, { k: head.k, x: head.at[0], y: head.at[1] }) } }]
  });
  rig.parts.find(p => p.id === 'torso').shape.holes = new Path2D(dots([[7.6, -128, .9], [7, -116, .9], [7.6, -104, .9]]));
  return rig;
}
