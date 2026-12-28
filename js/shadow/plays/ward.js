// The Colonel's shed, after dark. He inspects his ranks. Nobody is to know.
import { damp } from '../../util.js';
import { walk } from '../play.js';
import { thing, bed, doll, lantern } from '../props.js';
import { salute, toPart, toStage } from '../acts.js';
import { cut } from '../cut.js';

// long bench, shelf above
const BENCH = cut('-262,-56! 262,-56! 262,-51! 212,-51! 212,0! 206,0! 206,-51! -206,-51! -206,0! -212,0! -212,-51! -262,-51!|-262,-196! 262,-196! 262,-192! -262,-192!'), CHART = cut('0,0! 13,0! 13,17! 0,17!', { lines: '~2,12! 5,6! 7,10! 11,3!' }), ARM = cut('-1.3,0! 1.3,0! 1.6,8 1,10 -1,10 -1.6,8');
export default function (P) {
  P.prop(thing(BENCH), 1); const beds = [];
  for (let i = 0; i < 9; i++) { const x = -224 + i * 56, b = P.prop(thing(bed(i), { x, y: -56, sy: 1 + (i * 7 % 4) * .05 }), 1); beds.push(b); P.prop(thing(CHART, { x: x + 14, y: -80 }), 1); } for (let i = 0; i < 10; i++) P.prop(thing(bed(i + 2), { x: -240 + i * 53, y: -196, size: .82 }), 1);
  const lamp = P.prop(thing(lantern(), { size: 1.15, halo: .8 })), col = P.puppet('colonel', { x: 190, face: -1, F: [62, 56, 0], '@handF': 'grip', B: [-30, 66, 20] }, {}, 0); let swing = 0, where = 'hand';
  P.each((t, dt) => { swing = damp(swing, 0, 1.5, dt) + (col.v.walk || 0) * dt * 14 * Math.sin(t * 7); if (where === 'hand') { const [x, y] = col.point('handF', 1, -83); lamp.x = x; lamp.y = y; } lamp.rot = swing * 6 + Math.sin(t * 1.3) * 1.5; });
  // the one with one leg sits on the edge of her bed, waiting to be noticed
  const she = P.prop({ x: 0, y: -80, rot: 0, d: 0, arm: 0, mode: 'sit', off: false, draw(g, look) { g.save(); g.translate(this.x, this.y); g.rotate(this.rot * Math.PI / 180); g.scale(this.k || 1, this.k || 1); if (this.halo) { g.globalCompositeOperation = 'destination-out'; g.lineWidth = 2.4; g.stroke(DOLL.p); g.globalCompositeOperation = 'source-over'; } g.fillStyle = look.ink; g.fill(DOLL.p); g.save(); g.translate(-4.4, -14.6); g.rotate((60 + this.arm * 118) * Math.PI / 180); g.fill(ARM.p); g.restore(); g.restore(); } }), DOLL = doll(); const bx = beds[4].x; she.x = bx - 2; she.y = -65; she.k = 1.2;
  const carry = side => { const [x, y] = col.point('hand' + side, side === 'F' ? 1 : 4, -72); she.x = x + (she.mode === 'back' ? 9 : 0); she.y = y + (she.mode === 'back' ? -2 : 14); };
  P.each((t, dt) => { if (she.mode === 'up') { carry('F'); she.rot = damp(she.rot, she.want || 0, 7, dt); } if (she.mode === 'back') { carry('B'); she.rot = damp(she.rot, 122 + Math.sin(t * 2.2) * 7, 9, dt); } she.arm = damp(she.arm, she.up ? 1 : 0, 16, dt); });
  const scenes = [T => {
    let a = walk(col, T, 116, 74); col.seq(a, [-.1, .35, { head: 22, body: 7, hx: -2 }], [.6, .3, { head: -4, body: -3 }]);
    a = walk(col, a + .85, 66, 80); // stops: a blanket has slipped
    col.seq(a, [-.1, .3, { head: 30, body: 10 }, 'b'], [.35, .2, { neck: 1.5 }], [.6, .5, { B: toStage(20, -74, 60), body: 22, head: 22, hx: -5, hy: 4, '@handB': 'pinch' }], [1.15, .4, { B: toStage(4, -82, 80) }], [1.65, .14, { B: toStage(8, -78, 80), '@handB': 'flat' }, 'i'], [1.79, .16, { B: toStage(4, -90, 80) }, 'o'], [1.95, .14, { B: toStage(8, -78, 80) }, 'i']);
    const b = a + 2.25; P.on(a + 1.15, () => { beds[5].lift = 1; }); // and now a proper salute, which is returned
    col.seq(b, [0, .3, { body: -4, head: -4, hx: 0, hy: 0, B: [-10, 20, 0] }, 'b'], [.3, .16, { B: salute, '@handB': 'flat', neck: 1 }, 'o'], [.3, .1, { hy: 2 }], [.42, .1, { hy: 0 }], [.95, .24, { B: [6, 14, 0], neck: 0 }]);
    const c = b + 1.2; col.seq(c, [0, .35, { body: 14, head: 22, F: toStage(34, -84, 70) }], [.55, .3, { F: toStage(24, -78, 74) }], [.95, .5, { body: -3, head: 4, F: [66, 66, 10] }]); P.on(c + .35, () => { where = 'bench'; lamp.x = 40; lamp.y = -56 - 32; }); P.on(c + .9, () => { she.mode = 'up'; she.want = 0; she.halo = 1; });
    P.on(c + 1.7, () => { she.up = 1; }); P.on(c + 2.3, () => { she.up = 0; }); col.seq(c + 1.5, [0, .3, { head: 12 }], [.9, .3, { head: -2, neck: 1 }]);
    // somebody knocks
    const k = c + 3; P.fx(k, 'knock'); P.fx(k + .22, 'knock'); col.seq(k, [.06, .08, { neck: 3, head: -14, shrug: 4, body: -7 }, 'o'], [.5, .16, { hface: -1 }, 'q'], [.5, .26, { F: [-14, 60, 20] }, 'q'], [.95, .16, { hface: 1 }, 'q'], [.75, .2, { B: toPart(col, 'torso', -14, -96, 30), shrug: 0, neck: 0, body: -4 }, 'q'], [1.0, .3, { F: [4, 10, 0], '@handF': 'rest', head: -34 }]); P.on(k + .74, () => { she.mode = 'back'; she.halo = 0; });
    const w = k + 1.5; for (let i = 0; i < 40; i++) col.seq(w + i * 2.6, [0, .3, { fF: [5, 6, -34], fB: [-4, 6, -34], hy: -6 }, 'q'], [.5, .24, { fF: [5, 0, 0], fB: [-4, 0, 0], hy: 0 }, 'i'], [1.2, .4, { head: i % 2 ? -34 : -26 }]);
  }];
  return { scenes, len: [13.4] };
}
