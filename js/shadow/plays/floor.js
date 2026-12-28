// Upstairs, with the light coming up through the boards. An arm and a stick knock three times; two people underneath know exactly what it means.
import { damp } from '../../util.js';
import { puff } from '../props.js';
import { limb, cut, D } from '../cut.js';
import { twoBone } from '../puppet.js';

const LINE = t => ({ talk: t }), Y = -100; // Y: the boards between them
const SLEEVE = new Path2D(limb(0, 0, 74, 48, 38, 3)), FORE = new Path2D(limb(0, 0, 58, 37, 25, 1, true)), FRILL = cut('-16,50! 16,50! 19,64! 12.6,68 6.3,64! 0,68 -6.3,64! -12.6,68 -19,64!', { holes: '-12,61! -10.6,59 -9,61! -10.6,63|-1.6,61! 0,59 1.6,61! 0,63|9,61! 10.6,59 12,61! 10.6,63' }), MAT = cut('112,-104! 112,-138 118,-150! 126,-146 140,-152 156,-147 172,-153 190,-148 210,-154 262,-150! 262,-104!', { lines: '~118,-128 136,-124 154,-129 174,-124 196,-129 220,-124 262,-128' }), FIST = cut('-9,-6! 8,-8! 14,0 17,9 12,20 1,24 -10,21 -15,11 -13,1', { lines: '~15,6 3,8|~16,13 3,14' }), STICK = cut('-2.8,10! 2.8,10! 3.2,64! 4.6,70! -4.6,70! -3.2,64!|-3,12! -3,-10 -10,-19 -20,-17 -24,-6! -30,-7.4! -27,-23 -12,-29 3,-20 4,12!').p;
export default function (P) {
  P.prop({ draw(g, look) { g.fillStyle = look.ink; for (let i = 0; i < 9; i++) g.fillRect(-262 + i * 60, Y - 3, 57.6, 6); for (let i = 0; i < 6; i++) g.fillRect(-235 + i * 90, Y + 2, 9, 9); } }, 0);
  // the arm is big and soft: it is nearest the lamp
  let lift = 1; const knocks = [], arm = P.prop({
    draw(g, look) {
      const S = [128, -186 - lift * 16], H = [6 + lift * 10, Y - 73 - lift * 44], [a, b] = twoBone(H[0] - S[0], H[1] - S[1], 74, 66, 1), slit = () => { if (look.light) g.fillStyle = g.strokeStyle = look.light; else g.globalCompositeOperation = 'destination-out'; };
      g.save(); g.fillStyle = look.ink; g.fill(MAT.p); g.save(); slit(); g.lineWidth = 1.6; g.stroke(MAT.lines); g.restore(); g.translate(...S); g.rotate(-a * D); g.fill(SLEEVE); g.translate(0, 74); g.rotate(-b * D); g.fill(FORE); g.fill(FRILL.p); g.save(); slit(); g.fill(FRILL.holes, 'evenodd'); g.restore(); g.fillStyle = look.ink; g.translate(0, 66); g.rotate((a + b) * D + lift * .1); g.fill(STICK); g.save(); slit(); g.lineWidth = 2.6; g.stroke(FIST.p); g.restore(); g.fill(FIST.p); slit(); g.lineWidth = 1.2; g.stroke(FIST.lines); g.restore();
    }
  }, 3), dust = P.prop(puff(9, { g: 130, life: 1.5, size: .8 }), 0);
  const dot = P.puppet('dot', { x: -40, size: .57, head: 10 }, {}, 0), posy = P.puppet('posy', { x: 26, size: .57, face: -1 }, {}, 0); void arm;
  P.each((t, dt) => { let l = .55 + Math.sin(t * .9) * .05; for (const k of knocks) { const u = t - k; if (u > -.5 && u < -.24) l = .55 + .45 * (1 + u / .5) * 1.6; else if (u >= -.24 && u < 0) l = Math.min(1, 1 - (1 + u / .24) ** 3); else if (u >= 0 && u < .16) l = Math.sin(u / .16 * Math.PI) * .12; } lift = l < .5 ? l : damp(lift, l, 16, dt); });
  const knock = t => { knocks.push(t); P.fx(t, 'knock', { vol: .7 }); P.on(t, () => { if (P.rush) return; dust.go(P.t, -36, Y + 5, 0, 8, 18, 7); dust.go(P.t, 20, Y + 5, 0, 8, 14, 4); dot.key(P.t, .05, { shrug: 3, hy: 2 }, 'o').key(P.t + .06, .25, { shrug: 0, hy: 0 }); posy.key(P.t, .05, { hy: 1.5 }, 'o').key(P.t + .06, .2, { hy: 0 }); }); };
  const scenes = [
    T => { knock(T + .6); knock(T + 1.15); knock(T + 1.7); dot.key(T + .75, .2, { head: -6 }).key(T + 1.25, .25, { head: -30, body: -3 }); posy.key(T + 1.35, .22, { head: -34, body: -4 }, 'b'); },
    T => { posy.seq(T, [0, .05, LINE(1)], [.95, .05, LINE(0)], [0, .3, { F: [150, 14, 0], '@handF': 'point', head: -26 }, 'b'], [1.2, .4, { F: [6, 16, 0], '@handF': 'rest' }], [.4, .25, { head: -8 }], [.8, .3, { head: -32 }]); },
    T => { dot.seq(T, [0, .05, LINE(.8)], [.45, .05, LINE(0)], [.05, .3, { head: 12, shrug: 4 }], [.6, .5, { shrug: 0, head: 22, body: 4 }], [.1, .35, { F: [30, 60, 0], B: [34, 58, 0] }], [.7, .4, { F: [4, 10, 0], B: [2, 12, 0] }]); },
    T => { posy.seq(T, [0, .05, LINE(1)], [.75, .05, LINE(0)], [0, .3, { head: -20, F: [96, 20, 0], B: [90, 26, 0], '@handF': 'open', '@handB': 'open' }, 'b'], [.9, .4, { F: [6, 16, 0], B: [-6, 18, 0], '@handF': 'rest', '@handB': 'rest', head: -14 }]); },
    T => { // she knows what it means. She turns her back on the ceiling, and the ceiling knocks again
      dot.seq(T, [0, .05, LINE(1)], [1.2, .1, LINE(0)], [0, .3, { head: 26, body: 7 }, 'b'], [.9, .16, { hface: -1 }, 'q'], [1.05, .32, { face: -1 }, 'q'], [1.21, .001, { hface: 1 }, 'h'], [1.4, .4, { head: 14, body: 2, F: [12, 92, 0], B: [24, 82, 0] }]); posy.seq(T + 1.2, [0, .4, { head: -4, F: [-42, 104, 0], B: [-40, 100, 0] }]);
      for (let i = 0; i < 20; i++) { const k = T + 3 + i * 7.5; knock(k); knock(k + .55); knock(k + 1.1); posy.seq(k + .8, [0, .25, { head: -34 }], [1.6, .4, { head: -4 }]); dot.seq(k + 1.2, [0, .3, { shrug: 5, head: 24 }], [.7, .6, { shrug: 0, head: 14 }]); }
    }];
  return { scenes, len: [2.3, 1.4, 1.1, 1.3, 4.4], auto: .3 };
}
