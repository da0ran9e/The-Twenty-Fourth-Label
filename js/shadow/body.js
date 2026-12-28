// Things every body needs: hands, feet and the usual set of joints.
import { cut, limb, curve } from './cut.js';

// Hands hang from the wrist at (0, 0): fingers down, thumb ahead. Sizes in centimetres for a grown-up.
const HAND = {
  rest: ['-3,-1.5! 3,-1.5! 3.7,3 5.9,6.6 6.3,10.2 5,11 4,8.6! 4.5,12 4.1,16.6 2.6,19.2 .6,18.7 -1.7,16.4 -3.3,11.4 -3.8,5', { lines: '~1,12 1.9,17.4|~-1,11.4 -.6,15.8' }],
  flat: ['-3,-1.5! 3,-1.5! 3.8,3.4 6.4,6.6 7.2,9.2 5.8,10 4.3,8.4! 4.3,12.4 3.7,18 1.9,20.9 -.4,20.6 -2.6,17.4 -3.9,11 -3.8,5'],
  point: ['-3,-1.5! 3,-1.5! 4,3 5.6,6 5.4,8.8 3.9,9.8! 3.7,14 3.3,20.4 2.1,21.8 .9,20.4 .7,12.2! -.9,13.4 -3.4,12 -4.6,8 -4,3', { lines: '~.6,12 .8,8.4|~-1.6,12.4 -1.4,9' }],
  open: ['-3,-1.5! 3,-1.5! 4,2.6 7.8,4.4 10.6,6.6 9.8,8.6 5.6,7.8! 6.6,12.4 8.6,17.6 7.2,19 5.6,17.8 3,11.4! 3.2,15 3.4,20.8 1.9,21.8 .6,20.6 .2,11.8! -1.2,18.6 -2.7,19.8 -4,18.4 -2.6,11! -5.4,15 -6.9,15.4 -7.4,13.8 -4.8,8 -4.1,3.6'],
  grip: ['-3,-1.5! 3,-1.5! 4.4,2.4 6.2,4.6 6,7.6 4.8,10.4 1,11 -3,10.2 -4.8,7 -4.2,2.4', { lines: '~5.6,5.4 1.4,5.8|~5.4,8 1.2,8.2' }],
  pinch: ['-3,-1.5! 3,-1.5! 4.4,3 6.1,7.6 5.9,12 4.9,14.6! 3.4,14.8 1.4,12.4 -.4,11.6! -.8,15 -2.2,16.4 -3.4,14.6 -4.1,9.6 -3.9,4', { holes: '4.4,8.6 4.7,11.6 3.4,12 2.2,10.2 3,8.4' }],
  none: ['0,0 .1,0 .1,.1']
};
/** Every hand, k times the size. only: names to keep. */
export const hands = (k = 1, more = {}) => Object.fromEntries(Object.entries({ ...HAND, ...more }).map(([n, [s, o]]) => [n, cut(s, { ...o, k })]));
// Feet hang from the ankle at (0, 0); the sole is at y = 8.
const FOOT = {
  shoe: '-4.2,-3! 4.2,-3! 5.2,.6 10,3 16.6,4.6 19.4,6.6 19,8! 7,8! 5.8,6.6! .2,6.8! -.4,8! -6,8! -6.4,3.6 -5,0',
  boot: '-5.6,-10! 5.6,-10! 5.6,-1 9,1.4 14.6,1.6 18.4,4.2 18.4,8! -7,8! -7.2,3.6 -5.8,-1',
  slip: '-4,-3! 4,-3! 6,1.4 13,3.6 17.4,5.6 17.4,8! -6,8! -6,3',
  bare: '-3.4,-3! 3.2,-3! 4.4,1.4 9.8,4 13.6,4.6 15.6,5.8 15,8! 4,7.4 -4.4,8! -5.4,5 -3.6,1'
};
export const foot = (kind, k = 1) => cut(FOOT[kind], { k });
/** The usual parts of a person. m: measures; see people.js for examples. Order from the back: far arm, far leg, back of coat, near leg, front of coat, body, head, near arm. */
export function person(m) {
  const { hip, torso, skirtB, skirtF, head, arm, leg, extra = [] } = m, parts = [{ id: 'torso', at: hip, z: 0, shape: torso }];
  const A = arm && { a: arm.a, b: arm.b, F: { at: arm.F || arm.at }, B: { at: arm.B || arm.at } };
  if (arm) for (const s of ['F', 'B']) { const [x, y] = A[s].at, z = s === 'F' ? 20 : -30, g = s === 'F' ? 'armF' : undefined, W = arm.w; parts.push({ id: 'arm' + s, up: 'torso', at: [x, y], sh: 1, z, group: g, shape: arm.upper ? cut(arm.upper, { x, y }) : cutPath(limb(x, y, arm.a, W[0], W[1], arm.bulge || 0)) }, { id: 'fore' + s, up: 'arm' + s, at: [x, y + arm.a], z: z + 1, group: g, shape: arm.fore ? cut(arm.fore, { x, y: y + arm.a }) : cutPath(limb(x, y + arm.a, arm.b - 1, W[1], W[2], 0, true)) }, { id: 'hand' + s, up: 'fore' + s, at: [x, y + arm.a + arm.b], z: z + (arm.handUnder ? -.5 : 2), group: g, first: 'rest', shapes: moved(arm.hands || hands(arm.hand || 1), x, y + arm.a + arm.b) }); }
  const J = leg && { a: leg.a, b: leg.b, ankle: leg.ankle ?? 8, free: leg.free, F: [leg.x ?? 1, hip[1]], B: [-(leg.x ?? 1), hip[1]] };
  if (leg) for (const s of ['F', 'B']) { const [x, y] = J[s], z = s === 'F' ? -5 : -20, W = leg.w; parts.push({ id: 'leg' + s, at: [x, y], hip: 1, z, shape: leg.thigh ? cut(leg.thigh, { x, y }) : cutPath(limb(x, y, leg.a, W[0], W[1], leg.bulge || 0)) }, { id: 'shin' + s, up: 'leg' + s, at: [x, y + leg.a], z: z + .1, shape: leg['shin' + s] ? cut(leg['shin' + s], { x, y: y + leg.a }) : leg.shin ? cut(leg.shin, { x, y: y + leg.a }) : cutPath(limb(x, y + leg.a, leg.b, W[1], W[2], leg.calf || 0)) }, { id: 'foot' + s, up: 'shin' + s, at: [x, y + leg.a + leg.b], z: z + .2, shape: placed(leg['foot' + s] || leg.foot || foot('shoe'), x, y + leg.a + leg.b) }); }
  for (const [id, s, z, sit] of [['skirtB', skirtB, -10, m.sitB], ['skirtF', skirtF, 2, m.sitF]]) if (s) parts.push({ id, up: 'torso', at: m.waist || hip, z, loose: m.hem, ...(sit ? { first: 'stand', shapes: { stand: s, sit } } : { shape: s }) });
  if (head) { const { at, k } = head, o = { k, x: at[0], y: at[1] }; parts.push({ id: 'head', up: 'torso', at, sh: 1, z: 10, shape: cut(head.d, { ...o, holes: head.holes, lines: head.lines }) }); if (head.jaw) { const j = head.jawAt || [-8, -26]; parts.push({ id: 'jaw', up: 'head', at: [at[0] + j[0] * k, at[1] + j[1] * k], z: 9, shape: cut(head.jaw, o) }); } }
  return { k: m.k, hip, parts: [...parts, ...extra], arm: A, leg: J, skirt: m.follow ?? .8, stride: m.stride, lift: m.lift, lean: m.lean, swing: m.swing, pivot: m.pivot, rest: m.rest, head: head && { at: head.at, k: head.k } };
}
const shift = (p, x, y) => { if (!p) return null; const q = new Path2D(); q.addPath(p, new DOMMatrix([1, 0, 0, 1, x, y])); return q; };
export const placed = (s, x, y) => s && { ...s, p: shift(s.p, x, y), holes: shift(s.holes, x, y), lines: shift(s.lines, x, y) };
const moved = (all, x, y) => Object.fromEntries(Object.entries(all).map(([n, s]) => [n, placed(s, x, y)]));
export const cutPath = d => ({ p: new Path2D(d), holes: null, lines: null });
/** A piece fixed to the head, drawn on the same 100-unit grid as the head. */
export const onHead = (m, id, src, { at, z = 11, ...o } = {}, more = {}) => { const { at: h, k } = m; return { id, up: 'head', at: at ? [h[0] + at[0] * k, h[1] + at[1] * k] : h, z, shape: cut(src, { ...o, k, x: h[0], y: h[1] }), ...more }; };
export { curve };
