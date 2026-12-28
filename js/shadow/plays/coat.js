// The post office, 24 December, late afternoon. A packed room is asked to say out loud who bought what.
import { damp } from '../../util.js';
import { turn, walk } from '../play.js';
import { Extra } from '../extra.js';
import { stand } from '../crowd.js';
import { toPart, toFace } from '../acts.js';

const LINE = t => ({ talk: t });
export default function coat(P) {
  // the crowd, in two rows: soft big heads by the lamp, smaller sharp ones at the back
  const crowd = [], row = [[-238, 2], [-206, 14], [-178, 5], [-150, 10], [-122, 31], [-58, 25], [40, 13], [120, 19], [150, 33], [178, 46], [206, 27], [238, 35]];
  row.forEach(([x, n], i) => crowd.push(P.prop(new Extra(n, { x, size: .93 + i % 3 * .035, face: x < 30 ? 1 : -1, y: -7 }, { stand: stand(n) }, 1.4), 1)));
  [[-258, 9], [256, 22], [-190, 48], [186, 40]].forEach(([x, n], i) => crowd.push(P.prop(new Extra(n, { x, size: 1.26, face: x < 0 ? 1 : -1, y: i > 1 ? 30 : 12, child: false }, { stand: stand(n) }, .9), 2)));
  let watch = 0, away = 0; P.each((t, dt) => crowd.forEach((e, i) => { const want = away ? [-24, 16, -30, 20, 6][i % 5] : 0; e.tilt = damp(e.tilt, want, 5, dt); const dir = away ? (i % 2 ? 1 : -1) : watch === null ? 1 : Math.sign(watch - e.x) * e.face || 1; e.look = damp(e.look, dir, 9 + i % 4 * 3, dt); }));
  const colonel = P.puppet('colonel', { x: 170, face: -1, size: .97, y: -5 }, {}, 1), posy = P.puppet('posy', { x: -12, y: 0, head: -4 }, {}, 0), dot = P.puppet('dot', { x: -14, head: 20, body: 4, F: [2, 6, 0], B: [4, 8, 0] }, {}, 0);
  const amos = P.puppet('amos', { x: -104, body: 6, head: -4, F: [34, 30, 0], '@handF': 'grip', '@stick': 'crook', B: [-4, 20, 0], fF: [16, 0, 0], fB: [-10, 0, 0] }, {}, 0), baker = P.puppet('baker', { x: 78, face: -1, head: 4, y: -6, size: .98 }, {}, 1);
  posy.halo = 1.2; const scenes = [
    T => { // nobody moves. Dot looks up at Amos
      dot.key(T + .7, .5, { head: 2 }).seq(T + .9, [0, .3, { hface: -1 }, 'q'], [.35, .4, { head: -6 }]); amos.key(T + .5, .5, { head: -10, body: 2 }).key(T + 1.2, .4, { head: 2 }); baker.key(T + .8, .5, { head: -6 }).key(T + 1.5, .4, { head: 6 });
    },
    T => { // "Out loud?"
      watch = 78; baker.seq(T, [0, .12, { body: 7, hy: 4 }, 'q'], [.1, .26, { body: -6, hy: -1, head: -12, F: [64, 88, 30], B: [58, 96, 30], '@handF': 'open', '@handB': 'open', shrug: 4 }, 'b'], [.05, .05, LINE(1)], [.85, .15, LINE(0)], [1.1, .4, { shrug: 1, F: [40, 96, 20], B: [36, 100, 20], body: 0, head: 0 }]);
      dot.key(T + .15, .3, { hface: 1, head: -4 }, 'q'); amos.key(T + .2, .3, { head: -6 }); posy.key(T, .1, { head: 0 });
    },
    T => { // "Just the once." One finger.
      watch = -104; amos.seq(T, [0, .35, { body: 13, head: -10, hx: 3 }, 'b'], [.12, .4, { B: [66, 92, 0], '@handB': 'point' }, 'b'], [0, .05, LINE(1)], [1, .1, LINE(0)], [.75, .16, { head: 0 }], [.95, .25, { head: -10 }], [1.5, .5, { B: [10, 40, 0], '@handB': 'rest', body: 8 }]);
      dot.key(T + .1, .24, { hface: -1 }, 'q'); baker.key(T + .3, .4, { F: [10, 60, 0], B: [6, 66, 0], '@handF': 'rest', '@handB': 'rest', shrug: 0 });
    },
    T => { // "You first, then." And then a silence with everybody in it
      watch = 78; baker.seq(T, [0, .14, { body: -5 }], [.12, .2, { body: 9, hx: 4, F: [82, 12, 0], '@handF': 'point' }, 'b'], [0, .05, LINE(1)], [1, .1, LINE(0)], [1.3, .4, { body: -3, hx: 0, F: [22, 104, 0], B: [26, 108, 0], '@handF': 'rest' }]); amos.key(T + .3, .3, { head: -18, body: 2 }).key(T + 1.2, .5, { head: -34 });
      dot.key(T + .15, .24, { hface: 1 }, 'q').key(T + 1.3, .6, { head: 22 }); P.on(T + 1.25, () => { away = 1; });
    },
    T => { // the moustache steps forward and bows its head
      colonel.key(T + .1, .3, { neck: 1.5, head: -8 }, 'q'); P.on(T + .3, () => { away = 0; watch = 80; }); const a = walk(colonel, T + .12, 92, 118); P.on(T + .45, () => { colonel.d = 0; });
      colonel.seq(a, [-.06, .16, { hy: 2.5, size: 1, y: 0 }], [.1, .2, { hy: 0, F: [0, 8, 0], B: [4, 8, 0], body: -4, head: -6 }, 'b'], [.32, .5, { head: 26, body: 5, neck: 0 }], [.3, .05, LINE(.7)], [1.35, .1, LINE(0)]); P.fx(a + .12, 'step');
      dot.key(T + .5, .4, { head: 0 }).key(a + .4, .5, { head: 8 }); baker.key(a, .3, { head: 8 }); amos.key(a - .2, .5, { head: -4, body: 9 });
    },
    T => { // the small one comes out from behind the coat and looks up
      posy.seq(T, [0, .22, { body: 12, x: 18 }, 'o'], [.16, .3, { head: -34, body: 2 }, 'b'], [.12, .05, LINE(1)], [.72, .08, LINE(0)]); colonel.key(T + .25, .3, { head: 34 }).key(T + 1.15, .3, { head: 38, body: 8 });
      const a = walk(posy, T + 1.05, 52, 60); posy.seq(a, [-.1, .34, { F: toPart(colonel, 'handF', 1, -88, 150), head: -40, hy: -1 }, 'b']); colonel.seq(a, [-.1, .4, { F: [14, 14, 0] }], [.5, .5, { head: 30 }], [.9, .3, { head: 40 }], [1.3, .4, { head: 32 }]);
      dot.seq(a, [.2, .6, { F: [38, 122, 0], head: 14, shrug: 2 }]); P.on(T + .2, () => { watch = 50; }); baker.key(a + .3, .6, { head: 16, F: [30, 120, 0], B: [26, 118, 0] });
      yawns(a + 3.2);
    }];
  /** Waiting: a yawn goes round the room. */
  const yawns = T => { for (let i = 0; i < 4; i++) { const t = T + i * 11; baker.seq(t, [0, .7, { head: -26, neck: 3, jaw: 30, body: -7, F: toFace(66, -40, 206), '@handF': 'flat', shrug: 3 }, 'io'], [1.7, .35, { jaw: 0, head: 6, body: 2, shrug: 0, neck: 0 }], [2.1, .5, { F: [30, 120, 0], '@handF': 'rest', body: -3, head: 14 }]); amos.seq(t + 1.9, [0, .6, { jaw: 24, head: -30, neck: 2 }], [1.3, .4, { jaw: 0, head: 2, neck: 0 }]); colonel.seq(t + 3.4, [0, .5, { jaw: 14, head: 8 }], [.55, .12, { jaw: 0, head: 34, neck: 1 }], [1, .5, { neck: 0 }]); } };
  return { scenes, len: [2.2, 1.5, 1.7, 2.4, 2.6, 3.4], auto: .5 };
}
