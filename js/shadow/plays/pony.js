// The foot of the lane. Express has stopped, because this is where he stops.
import { damp } from '../../util.js';
import { puff, snow } from '../props.js';
import { toStage } from '../acts.js';
import { cut } from '../cut.js';

const K = .72, HILL = cut('128,2! 150,-10 178,-40 210,-86 240,-132 262,-156! 262,2!|222,-120! 222,-150! 230,-164! 246,-164! 254,-150! 254,-120!|249,-162! 249,-172! 253,-172! 253,-158!', { holes: '234,-146! 241,-146! 241,-136! 234,-136!' });
export default function (P) {
  P.prop({ draw(g, look) { g.fillStyle = look.ink; g.fill(HILL.p); g.save(); g.globalCompositeOperation = 'destination-out'; g.fill(HILL.holes); g.restore(); } }, 1); P.prop(snow(34, { d: 1 }), 1);
  const cart = P.puppet('cart', { x: -330, size: K }, {}, 0), pony = P.puppet('pony', { x: -330 + 176 * K, size: K, nk: 6, hd: 4 }, {}, 0), dot = P.puppet('dot', { size: K, '@skirtF': 'sit', '@skirtB': 'sit', fF: [46, 34, 0], fB: [40, 34, 0], F: [58, 50, 0], B: [62, 46, 0] }, {}, 0), poof = P.prop(puff(26, { g: 260, life: 1.2, size: 1.2 }), 0);
  P.all.splice(P.all.indexOf(dot), 1); P.all.splice(P.all.indexOf(cart), 0, dot); let on = true, slack = 0, reins = true, jerk = 0;
  // the cart follows the pony, the wheel turns with the road, the girl rides on the box
  cart.extra.push(v => { v.x = pony.val('x', cart.t) - 176 * K; v.wheel = v.x / (33 * K) * 57.3; v.torso = v.body = Math.sin(v.x * .11) * .8 + jerk; }); P.each((t, dt) => { jerk = damp(jerk, 0, 5, dt); });
  dot.extra.push(v => { if (!on) return; const x = pony.val('x', dot.t) - 176 * K; v.x = x + 8 * K; v.y = -14 * K + Math.abs(Math.sin(x * .11)) * -1.6; });
  P.prop({ draw(g, look) { if (!reins) return; const [x, y] = dot.point('flapF', 2, -52), [a, b] = pony.point('headp', 98, -92); g.strokeStyle = look.ink; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + a) / 2, Math.max(y, b) + 22 * slack - 2, a, b); g.stroke(); } }, 0);
  const scenes = [T => {
    const X = 58, go = 2.1; pony.key(T, .3, { walk: 1 }).key(T, go, { x: X }, u => u < .8 ? u * 1.12 : 1 - (1 - u) ** 2 * 2.6).key(T + go - .22, .25, { walk: 0 }); slack = .6;
    // stops dead; she does not
    const a = T + go; P.on(a, () => { jerk = 4; }); dot.seq(a - .06, [0, .16, { body: 26, head: 18 }, 'o'], [.2, .5, { body: -4, head: -4 }, 'b']); pony.seq(a, [.1, .5, { nk: 10, hd: 10 }], [.8, .5, { lid: .8 }]);
    // tugs
    const b = a + .95; P.on(b, () => { slack = 0; }); for (let i = 0; i < 3; i++) dot.seq(b + i * .42, [0, .16, { F: [30, 74, 0], B: [34, 70, 0], body: -16, head: -10 }, 'b'], [.2, .16, { F: [64, 40, 0], B: [68, 36, 0], body: 0 }]); pony.seq(b, [.05, .14, { nk: 3 }], [.2, .2, { nk: 10 }], [.47, .14, { nk: 3 }], [.62, .2, { nk: 10 }], [1.2, .2, { ear: -28 }], [1.5, .2, { ear: 0 }]);
    // pleads
    const c = b + 1.5; P.on(c, () => { slack = 1; }); dot.seq(c, [0, .3, { F: [104, 30, 0], B: [112, 24, 0], body: 6, head: -10, talk: 1 }, 'b'], [.45, .25, { F: [60, 70, 0], B: [66, 66, 0] }], [.75, .3, { F: [112, 22, 0], B: [120, 18, 0], body: 10 }, 'b'], [1.2, .1, { talk: 0 }]); pony.seq(c + .4, [0, .5, { lid: 1 }], [.9, .4, { lid: .7 }]);
    // gets down, goes round behind him, pushes
    const d = c + 1.55, rump = -68 * K + X; P.on(d + .1, () => { on = false; reins = false; P.all.splice(P.all.indexOf(dot), 1); P.all.push(dot); dot.halo = 1.5; }); const x0 = X - 168 * K; dot.key(d + .1, .001, { x: x0, y: -10 }, 'h').seq(d + .1, [0, .001, { '@skirtF': 'stand', '@skirtB': 'stand' }], [.02, .16, { y: -30, x: x0 + 12, F: [130, 10, 0], B: [120, 10, 0], fF: [12, 10, 0], fB: [-10, 12, 0], head: 0, body: 4 }, 'o'], [.18, .2, { y: 3, x: x0 + 34 }, 'g'], [.38, .1, { hy: 12, body: 12 }, 'o'], [.5, .25, { hy: 0, body: 4, F: [40, 30, 0], B: [44, 30, 0] }]); P.on(d + .48, () => { if (!P.rush) poof.go(P.t, x0 + 34, 0, 0, -40, 40, 10); });
    const e = d + .8, at = rump - 44 * K; dot.key(e, .3, { walk: 1 }).key(e, .55, { x: at }, 'l').key(e + .5, .2, { walk: 0 }); const push = x => toStage(rump + x, -88 * K + 3, 78); dot.seq(e + .45, [0, .25, { F: push(1), B: push(3), body: 24, head: 10, fB: [-40, 0, -12], fF: [-10, 0, 0], hx: 4 }], [.35, .14, { shake: .8 }]);
    for (let i = 0; i < 3; i++) { const f = e + .95 + i * .42; dot.seq(f, [0, .2, { fB: [-62, 0, -30], body: 34 + i * 4, hx: 7, hy: 6 + i * 5 }, 'o'], [.22, .14, { fB: [-36, 3, 0], fF: [-8 - i * 6, 0, 0] }]); P.on(f + .1, () => { if (!P.rush) poof.go(P.t, at - 34, 0, -70, -40, 30, 5); }); } pony.seq(e + .9, [0, .3, { hx: 2.5 }], [1.2, .3, { hx: 0 }], [.3, .4, { lid: .95 }]);
    // and over she goes
    const f = e + 2.25; dot.seq(f, [0, .1, { shake: 0, fF: [-46, 2, -30], fB: [-60, 8, -40] }, 'o'], [.05, .32, { rot: 82, y: -11, x: at - 58, F: [150, 10, 0], B: [142, 16, 0], hx: 0, hy: 0, body: 0, head: -20, breathe: .2 }, 'i'], [.34, .12, { fF: [-20, 20, -60], fB: [-34, 30, -80] }, 'o'], [.5, .3, { fF: [2, 0, -70], fB: [-10, 4, -70] }]); P.fx(f + .36, 'thud'); P.on(f + .36, () => { if (!P.rush) poof.go(P.t, at - 10, -2, 0, -120, 110, 26); });
    // he turns his head. He considers her. He considers the hill
    const h = f + 1; pony.seq(h, [0, .4, { nk: -16, hd: -8 }], [.3, .5, { look: -1 }, 'q'], [.75, .4, { nk: -4, hd: 10, lid: .3 }], [1.5, .22, { lid: 1 }], [1.8, .35, { lid: .35 }], [2.4, .4, { nk: -18, hd: -14 }], [2.5, .5, { look: 1 }, 'q'], [2.95, .5, { nk: -20, hd: -22, lid: .1, ear: 12 }]); dot.seq(h + .9, [0, .4, { head: -44 }], [.6, .5, { F: [96, 60, 0], B: [90, 70, 0] }], [.1, .3, { shake: 0 }]);
    for (let i = 0; i < 30; i++) pony.seq(h + 5 + i * 5, [0, .2, { lid: 1 }], [.4, .3, { lid: .4 }], [1.5, .3, { ear: -24 }], [1.9, .3, { ear: 12 }]);
  }];
  return { scenes, len: [13.6] };
}
