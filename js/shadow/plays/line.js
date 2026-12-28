// The Plums' kitchen, half past three. Two sisters, one line down the middle, and a coat that means well.
import { walk } from '../play.js';
import { thing, parcel, steam } from '../props.js';
import { cut } from '../cut.js';
import { toFace } from '../acts.js';

const POT = cut('-19,0! -21,-20! -25,-20! -25,-23! 25,-23! 25,-20! 21,-20! 19,0!|-3,-26! 3,-26! 3,-29! -3,-29!|-20,-23! -14,-26! 14,-26! 20,-23!'), SPOON = cut('-1.2,-8! 1.2,-8! 1.2,20! 4.4,23 4.8,29 0,33 -4.8,29 -4.4,23 -1.2,20!'), TOP = cut('-34,0! 34,0! 34,5! 30,5! 30,78! 26,78! 26,5! -26,5! -26,78! -30,78! -30,5! -34,5!');
export default function (P) {
  // two tables, two pots, two lots of potatoes, back to back like their owners
  P.prop(thing(TOP, { x: -172, y: -78 }), 1); P.prop(thing(TOP, { x: 172, y: -78 }), 1); P.prop(thing(POT, { x: -168, y: -78 }), 1); P.prop(thing(POT, { x: 170, y: -78 }), 1); P.prop(steam(-168, -106, { amount: .8, rise: 120, seed: 3 }), 2); P.prop(steam(170, -106, { amount: .8, rise: 120, seed: 6 }), 2);
  const dot = P.puppet('dot', { x: 330, face: -1, head: -6, size: .84, y: -9 }, {}, 0), ada = P.puppet('ada', { x: -72, face: -1, F: [52, 40, 0], '@handF': 'grip', body: 3 }, {}, 0), ivy = P.puppet('ivy', { x: 70, face: 1, F: [38, 56, 0], B: [30, 66, 0], cosyUp: 5, head: 6, body: 4 }, {}, 0); ada.halo = ivy.halo = 1.3;
  const s = ada.rig.arm.F.at; ada.add({ id: 'spoon', up: 'handF', at: [s[0] + 1, s[1] + 52], z: 21.6, group: 'armF', turn: 6, shape: { ...SPOON, p: moved(SPOON.p, s[0] + 1, s[1] + 52) } });
  const box = P.prop(thing(parcel(15, 10, 1), { off: true })); let held = false; P.each(() => { if (held) { const [x, y] = dot.point('flapF', 4, -56); box.x = x - 8; box.y = y - 3; } });
  const stir = (T, n) => { for (let i = 0; i < n; i++) ada.key(T + i * .5, .5, { F: [i % 2 ? 44 : 60, i % 2 ? 52 : 34, 0] }, 'q'); }, talk = (p, T, d) => p.key(T, .05, { talk: 1 }).key(T + d, .08, { talk: 0 });
  // the cosy rides on the head: cosyUp lifts it, in head units
  ivy.extra.push((v, t, p) => { const c = p.parts.find(q => q.id === 'cosy'); c.lift = v.cosyUp; });
  const scenes = [
    T => { stir(T, 5); ivy.key(T + .4, .5, { head: -4 }).key(T + 1.2, .4, { head: 8 }); },
    T => { // "Tell her they're done." To nobody, over the shoulder
      ada.seq(T, [0, .16, { hface: -1 }, 'q'], [.05, .3, { head: -8, body: -3, F: [96, 30, 0] }, 'b']); talk(ada, T + .05, .9); ada.seq(T + 1.05, [0, .16, { hface: 1 }, 'q'], [.05, .3, { head: 2, F: [52, 40, 0], body: 3 }]); ivy.key(T + .3, .3, { head: -10, shrug: 3 }, 'q');
    },
    T => { // "Tell her I've got a nose." Which is pointed out
      ivy.seq(T, [0, .16, { hface: -1 }, 'q'], [.05, .3, { head: -24, neck: 3, F: toFace(78, 34, 186), '@handF': 'point', shrug: 1 }, 'b']); talk(ivy, T + .05, 1); ivy.seq(T + 1.25, [0, .16, { hface: 1 }, 'q'], [.05, .35, { head: 4, neck: 0, F: [30, 70, 0], '@handF': 'rest' }]); ada.key(T + .5, .3, { head: -10 }).key(T + 1.2, .3, { head: 4 });
    },
    T => { // singing, on one side only
      ada.seq(T, [0, .4, { head: -26, neck: 3, body: -9, sing: 1, B: [70, 40, 0], '@handB': 'open' }, 'b']); for (let i = 0; i < 12; i++) ada.key(T + .4 + i * .42, .42, { F: [i % 2 ? 112 : 148, i % 2 ? 30 : 12, 0], body: i % 2 ? -5 : -11 }, 'q');
      ivy.seq(T + .35, [0, .3, { shrug: 6, head: 14, body: 9 }, 'b'], [.25, .35, { F: toFace(8, -40, 150), B: toFace(-6, -38, 150) }], [.7, .4, { cosyUp: -34, head: 22 }, 'b'], [1.1, .3, { cosyUp: -40 }]);
      // in comes the coat, along the line itself, talking with its sleeves
      dot.key(T, .001, { x: 236 }); P.on(T + .5, () => { held = true; box.off = false; }); const a = walk(dot, T + .5, 2, 142, 0); dot.key(T + .5, .3, { F: [56, 60, 0], B: [30, 40, 0] }); dot.seq(a, [-.1, .25, { head: -10, body: 4, F: [44, 84, 0], B: [40, 90, 0] }, 'b'], [0, .05, { talk: 1 }], [.35, .24, { B: [116, 30, 0], body: -4 }, 'b'], [.66, .22, { B: [44, 100, 0], body: 5 }, 'b'], [.92, .18, { hface: -1 }, 'q'], [.92, .28, { B: [-64, 6, 0], body: -2 }, 'b'], [1.4, .18, { hface: 1 }, 'q'], [1.4, .3, { B: [120, 26, 0], F: [58, 66, 0], head: -14 }, 'b'], [1.75, .1, { talk: 0 }]);
      // and then no singing
      ada.seq(a + 1.6, [0, .12, { sing: 0, jaw: 14, F: [118, 24, 0], body: -3 }, 'o'], [.05, .3, { head: -6, neck: 1 }], [.5, .5, { jaw: 6, F: [60, 30, 0], B: [10, 40, 0] }]); dot.key(a + 1.9, .4, { B: [22, 110, 0], F: [34, 96, 0], shrug: 4, head: -4 });
    },
    T => { // "...Ivy? Is it?" She turns round, slowly, and one foot goes over the line
      ada.seq(T, [0, .3, { hface: -1, jaw: 2 }, 'q'], [.35, .7, { face: 1 }, 'io'], [.7, .001, { hface: 1 }, 'h'], [.4, .7, { F: [14, 40, 0], B: [16, 44, 0], head: -6, body: 0, '@handB': 'rest' }]); talk(ada, T + .85, .8);
      const a = walk(ada, T + 1.15, -36, 46, 0); ada.seq(a - .1, [0, .3, { fF: [36, 10, 28], body: -5, B: [-14, 40, 0], F: [70, 30, 0] }, 'o'], [.36, .2, { fF: [45, 2, 10] }], [.6, .2, { fF: [34, 9, 24], head: -12, body: -8 }, 'o'], [.95, .45, { fF: [48, 0, 0], hx: 4, body: 1, head: -6 }, 'io'], [1.1, .7, { F: [52, 34, 0] }]);
      dot.seq(T + .7, [0, .8, { x: 20, y: -16, size: .8, body: -5 }]); P.on(T + .6, () => { held = false; box.off = true; });
    },
    T => { // one ear comes out
      ivy.seq(T, [0, .35, { cosyUp: 8, head: -2, shrug: 2, body: 0 }, 'b'], [.25, .18, { hface: -1 }, 'q'], [.35, .3, { head: 6 }], [1.2, .5, { F: [10, 40, 0], B: [30, 100, 0] }], [1.5, .4, { head: -4, cosyUp: 14 }]); talk(ivy, T + .2, .6); dot.seq(T + .7, [0, .3, { head: 4 }], [.1, .2, { hface: -1 }, 'q'], [.9, .2, { hface: 1 }, 'q'], [1, .5, { F: [26, 108, 0], B: [30, 100, 0], shrug: 6, head: 8 }]);
      for (let i = 0; i < 30; i++) dot.seq(T + 3.4 + i * 3.1, [0, .2, { hface: -1 }, 'q'], [1.5, .2, { hface: 1 }, 'q']);
    }];
  return { scenes, len: [2, 1.6, 1.6, 4.6, 3, 2.6], auto: .3 };
}
const moved = (p, x, y) => { const q = new Path2D(); q.addPath(p, { a: 1, b: 0, c: 0, d: 1, e: x, f: y }); return q; };
