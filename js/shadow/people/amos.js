// Amos Quill, 68, postman: a question mark with a nose. plaster: the winter he fell off the roof. cap: on duty, the years before.
import { cut, limb } from '../cut.js';
import { person, foot, hands, onHead, cutPath } from '../body.js';

const head = {
  at: [11, -139], k: .26, jawAt: [-4, -30],
  d: '-16,18! -20,-8 -30,-20! -46,-22! -37,-31! -52,-38! -40,-45! -53,-56! -40,-60 -37,-80 -20,-97 4,-100 23,-90 31,-78 33,-73! 40,-77! 39,-71! 46,-70! 41,-65! 36,-62! 38,-58.4 48,-55 61,-45 68,-32 65,-21 54,-17.4 43,-21.6 38,-27! 35,-20 36,-16! 24,-13! 0,-10! 9,2 14,18!',
  jaw: '24,-13! 35,-12.4 35.4,-7.4! 43,-5 48,2 45,10.6 34,14 18,9 2,-4 -10,-22!'
};
const CAP = '-42,-68 -45,-82 -30,-102 0,-112 26,-106 38,-92 36,-80! 50,-76 62,-66! 48,-66 34,-69 0,-70 -30,-64';
export function amos({ plaster = true, cap = false } = {}) {
  const hip = [-3, -86], at = [4, -128];
  const cardigan = cut('3,-146! -9,-139 -18,-122 -20,-102 -16,-86 -17,-70! 15,-68! 19,-86 19,-104 17,-120 18,-133 14,-142!', { lines: '~14,-140 15,-116 12,-92 11,-69|~2,-80! 10,-81!' });
  const coat = cut('3,-147! -9,-140 -18,-122 -20,-102 -17,-86! 16,-86! 18,-104 17,-120 18,-133 14,-143!', { lines: '~13,-140 14,-116 12,-87' });
  const cast = { shin: cut('-8,-4 0,-8 8,-4 9,14 9.6,38! -9.6,38! -9,14', { x: 2, y: -86 + 40 }), foot: cut('-9.6,-6! 9.6,-6! 11,1 18,3.4 21,8! -10.4,8! -10.4,2', { x: 2, y: -86 + 78 }) };
  const rig = person({
    hip, waist: [-1, -96], stride: 56, lift: 5, lean: 2,
    torso: cap ? coat : cardigan, head, hem: { tip: [0, 50], stiff: 12, damp: 4, g: 300, max: 20 },
    ...(cap ? { skirtB: cut('-17,-98 -19,-80 -23,-52! 4,-50! 10,-98!'), skirtF: cut('-8,-98! 17,-98 18,-80 20,-50! -4,-50!') } : {}),
    arm: { a: 29, b: 25, at, B: [7, -128], w: [13.6, 11.6, 10], hands: hands(1.04) },
    leg: { a: 40, b: 38, ankle: 8, x: 2, w: [15.6, 13, 11], foot: foot(cap ? 'boot' : 'slip') },
    rest: { F: [24, 20, 0], B: [-6, 24, 0], fF: [10, 0, 0], fB: [-8, 0, 0], head: 0 },
    extra: cap ? [onHead(head, 'hat', CAP)] : []
  });
  if (plaster) { const P = rig.parts, s = P.find(p => p.id === 'shinF'), f = P.find(p => p.id === 'footF'); s.shape = cast.shin; f.shape = cast.foot; rig.parts.push({ id: 'toes', up: 'footF', at: [2 + 18, -86 + 78 + 5], z: -4.7, shape: cut('17,2! 21.4,.4 24.4,3 23,5! 24.6,6.4 22,8! 17,8!', { x: 2, y: -86 + 78 }) }); }
  // his stick, always upright unless told otherwise
  rig.parts.push({ id: 'stick', up: 'handF', at: [at[0] + 1, at[1] + 29 + 25 + 6], z: 21.5, group: 'armF', first: 'none', level: 1, shapes: { none: null, crook: cut('~0,0', {}) } });
  rig.parts[rig.parts.length - 1].shapes.crook = cut('-1.5,82! -1.2,6 -1,-3 -4,-7.4 -8.4,-6.6 -10,-2! -12.8,-2.6! -11.4,-9 -5,-11.4 1,-8 2,0 1.6,40 1.4,82!', { x: at[0] + 1, y: at[1] + 60 });
  return rig;
}
