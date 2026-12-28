// Top House, three o'clock, any December before this one. A table for two, and biscuits.
import { damp } from '../../util.js';
import { walk } from '../play.js';
import { thing, table, chair, cup, saucer, teapot, plate, biscuit, puff, snow, steam } from '../props.js';
import { toStage, toFace } from '../acts.js';
import { cut } from '../cut.js';

const DOOR = cut('150,0! 150,-216! 158,-216! 158,0!|262,0! 262,-216! 270,-216! 270,0!|146,-216! 274,-216! 274,-226! 146,-226!'), DRIFT = { cap: '-13,0! -11,-5 -4,-8 5,-7 12,-3 14,0!', coat: '-15,2! -13,-4 -5,-7 5,-6 13,-1 16,4! 6,2 -5,1' };
export default function (P) {
  const H = 74; P.prop(thing(DOOR), 1); P.prop(snow(16, { d: 1 }), 1).draw = (d => function (g, l) { g.save(); g.beginPath(); g.rect(158, -216, 104, 216); g.clip(); d.call(this, g, l); g.restore(); })(P.all[P.all.length - 1].draw);
  const vane = P.puppet('vane', { x: -78, hy: 15, '@skirtF': 'sit', '@skirtB': 'sit', fF: [36, 13, -14], fB: [31, 13, -10], F: [14, 70, 0], B: [18, 66, 0] }, {}, 0), amos = P.puppet('amos', { x: 262, face: -1, F: [10, 20, 0], B: [4, 24, 0], body: 6 }, { plaster: false, cap: true }, 0);
  P.prop(thing(chair(56, 66), { x: -82 })); P.prop(thing(chair(46, 60), { x: 80, face: -1 })); P.prop(thing(table(88, H), { x: 0 }));
  P.prop(thing(teapot(), { x: -22, y: -H, size: .92 })); const c1 = P.prop(thing(cup(), { x: -34, y: -H - 1.4, face: -1, size: .9 })), c2 = P.prop(thing(cup(), { x: 31, y: -H - 1.4, size: .9 })); for (const c of [c1, c2]) P.prop(thing(saucer(), { x: c.x, y: -H, size: .9 })); const dish = P.prop(thing(plate(), { x: 4, y: -H })), pile = []; P.prop(steam(8, -H - 22, { amount: .22, rise: 46, size: .34, n: 6 }), 2);
  for (let i = 0; i < 10; i++) pile.push(P.prop(thing(biscuit(), { x: 4 + Math.sin(i * 2.4) * 1.4, y: -H - 2.2 - i * 2.75 }))); const crumbs = P.prop(puff(5, { size: .7, life: .7, floor: -H }));
  // the snow he has brought with him
  const white = [['cap', 'head', 11, -139 - 28.6, 1], ['coat', 'torso', -6, -141, 1], ['coat', 'armF', 3, -136, .62]].map(([k, part, x, y, s]) => P.prop({ d: 0, dy: 0, vy: 0, on: true, draw(g, look) { if (this.gone) return; const m = amos.W[part]; g.save(); if (this.on) g.transform(...m); else { g.translate(this.x, this.y); g.scale(-1, 1); } if (this.on) g.translate(x, y); g.scale(s, s); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 1.6; g.stroke(SNOW[k]); g.globalCompositeOperation = 'source-over'; g.fillStyle = look.ink; g.fill(SNOW[k]); g.restore(); }, drop() { [this.x, this.y] = amos.point(part, x, y); this.on = false; }, update(t, dt) { if (!this.on && !this.gone) { this.vy += 900 * dt; this.y += this.vy * dt; if (this.y > 0) { this.gone = true; crumbs.go(t, this.x, -2, 0, -50, 60, 8); } } } }));
  let bite = null, last = null; P.each((t, dt) => { if (bite) { const [x, y] = amos.point('handF', 5, -128 + 29 + 25 + 17); bite.x = x; bite.y = y; bite.rot = damp(bite.rot, 70, 9, dt); } if (last) { const [x, y] = vane.point('handF', 1, -106 + 40 + 13); last.x = x; last.y = y; last.rot = damp(last.rot, -70, 9, dt); } });
  const scenes = [T => {
    // waiting, very well
    vane.seq(T + .3, [0, .4, { head: -4, neck: 1 }], [.5, .55, { F: toStage(14, -H - 13, 74), body: 7, '@handF': 'pinch' }, 'io'], [1.15, .16, { F: toStage(17, -H - 12, 74) }], [1.35, .16, { F: toStage(13, -H - 13, 74) }], [1.62, .5, { F: [14, 70, 0], body: -1, '@handF': 'rest' }]); P.each(t => { const u = t - T - 1.4; if (u > 0 && u < .4) c2.x = 31 + Math.sin(u * 22) * 1.6; });
    // the knock
    const k = T + 2.75; P.fx(k, 'knock'); P.fx(k + .25, 'knock'); vane.seq(k, [.05, .1, { neck: 3, head: -6, body: -3 }, 'o'], [.4, .3, { B: toFace(-20, -112, 200), '@handB': 'flat' }], [.8, .12, { B: toFace(-14, -122, 200) }], [.95, .12, { B: toFace(-20, -112, 200) }], [1.2, .4, { B: [18, 66, 0], neck: 0, head: -2, '@handB': 'rest' }]);
    const a = walk(amos, k + .7, 94, 96); amos.key(a - .4, .4, { head: -4 }); vane.key(a - .3, .4, { head: -10 });
    // down he sits; down comes the snow
    amos.seq(a, [.05, .55, { hy: 35, hx: -6, body: 10, fF: [30, 0, 0], fB: [20, 0, 0], x: 86 }, 'g'], [.6, .12, { hy: 31 }, 'o'], [.72, .2, { hy: 35, body: 2 }], [.62, .06, { shrug: 4 }], [.7, .2, { shrug: 0 }]); P.on(a + .66, () => white.forEach(w => w.drop())); P.fx(a + .6, 'thud', { vol: .3 });
    // nine, and she counts every one
    let b = a + 1.15; for (let i = 0; i < 9; i++) { const d = .54 - i * .02, y = -H - 2.2 - (9 - i) * 2.75; amos.seq(b, [0, d * .3, { F: toStage(24, y - 2, 92), '@handF': 'pinch', body: 6 + i % 2 * 2 }, 'q'], [d * .34, d * .36, { F: toFace(62, -12, 236), jaw: 17, head: -8 }, 'q'], [d * .72, .05, { jaw: 0 }], [d * .82, .05, { jaw: 7 }], [d * .92, .05, { jaw: 1, head: -2 }]); vane.seq(b + d * .7, [0, .08, { head: 6 }, 'o'], [.1, .16, { head: -8 }]); P.on(b + d * .31, () => { bite = pile[9 - i]; }); P.on(b + d * .74, () => { if (bite) { bite.off = true; if (!P.rush) crumbs.go(P.t, bite.x - 2, bite.y, -10, -10, 26, 4); } bite = null; }); P.fx(b + d * .74, 'snap', { vol: .18 }); b += d; }
    // the tenth
    amos.seq(b, [0, .3, { F: [20, 60, 0], head: 0, body: 0 }]); vane.seq(b + .15, [0, .4, { F: toStage(-14, -H - 5, 84), body: 10, '@handF': 'flat' }]); P.on(b + .5, () => { P.each((t, dt) => { if (!last) { dish.x = damp(dish.x, 17, 7, dt); pile[0].x = dish.x; } }); }); vane.key(b + .5, .35, { F: toStage(0, -H - 5, 84) });
    amos.seq(b + .85, [0, .2, { F: [62, 96, 30], '@handF': 'open', body: -8, head: -10 }, 'b'], [.3, .12, { head: -10, hface: 1 }], [.5, .12, { head: -4 }], [.62, .12, { head: -14 }], [1, .3, { F: [20, 60, 0] }], [.95, .35, { B: [18, 104, 30], '@handB': 'flat' }], [1.35, .12, { B: [26, 96, 30] }], [1.47, .1, { B: [18, 106, 30] }], [1.62, .12, { B: [26, 96, 30] }], [1.74, .1, { B: [18, 106, 30] }]);
    // so she has to have it herself
    const c = b + 2.5; vane.seq(c, [0, .3, { F: toStage(4, -H - 6, 84), '@handF': 'pinch' }], [.42, .55, { F: toFace(60, 4, 222), body: -2, head: 2 }], [1, .12, { jaw: 9 }], [1.14, .08, { jaw: 0 }], [1.4, .1, { jaw: 5 }], [1.52, .1, { jaw: 0 }], [1.7, .1, { jaw: 5 }], [1.82, .1, { jaw: 0 }], [2.1, .5, { head: -8, neck: 1 }]); P.on(c + .34, () => { last = pile[0]; }); P.on(c + 1.12, () => { last.shape = HALF; if (!P.rush) crumbs.go(P.t, last.x, last.y, 0, -8, 18, 3); });
    amos.seq(c + .8, [0, .5, { body: 8, head: 4 }], [.9, .6, { body: -2, head: -4 }]); for (let i = 0; i < 40; i++) vane.seq(c + 3 + i * 2.8, [0, .1, { jaw: 5 }], [.12, .1, { jaw: 0 }], [.4, .1, { jaw: 4 }], [.52, .1, { jaw: 0 }], [1.2, .4, { fF: [38, 15, -20] }, 'q'], [1.7, .4, { fF: [35, 12, -10] }, 'q']);
  }];
  return { scenes, len: [15.4] };
}
const SNOW = Object.fromEntries(Object.entries(DRIFT).map(([k, s]) => [k, cut(s).p])), HALF = cut('-6,0! -6.4,-1.4 -6,-2.6! 0,-2.6! -1,-1.6! .6,-.8! 0,0!');
