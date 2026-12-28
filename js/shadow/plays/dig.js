// The cutting, dawn on Christmas Day. Thirty-one people, one drum, and a man who looks at his watch.
import { ease, clamp } from '../../util.js';
import { Puppet } from '../puppet.js';
import { villager, PAPER } from '../crowd.js';
import { shovel, puff, steam } from '../props.js';
import * as P_CAST from '../people.js';
import { toFace } from '../acts.js';
import { cut } from '../cut.js';

export const BEAT = .62; // one stroke of the drum; a shovelful takes two
const SPADE = shovel();
/** Swing a shovel in time: u 0 to 1 is one shovelful: in, lift, throw over the shoulder, back. top: the upper hand; spade: which way the blade points, 90 straight down. */
export function digPose(v, u) {
  const dip = u < .3 ? ease(u / .3) : u < .62 ? 1 - ease((u - .3) / .32) : 0, fling = u > .44 && u < .86 ? Math.sin((u - .44) / .42 * Math.PI) : 0;
  v.body = 12 + dip * 26 - fling * 24; v.hy = 3 + dip * 9; v.hx = dip * 6 - fling * 6; v.head = -4 - dip * 10 + fling * 4; v.fF = [22, 0, 0]; v.fB = [-16, 0, 0]; v.blade = 34 + dip * 20 - fling * 98; v.top = [13 + dip * 10 - fling * 7, -92 + dip * 9 - fling * 8];
}
const hand = d => q => { const r = (q.v.blade ?? 40) * Math.PI / 180, [x, y] = q.v.top || [16, -88]; return { x: x + Math.cos(r) * d, y: y + Math.sin(r) * d, h: 0 }; };
/** A digger with a shovel. off: how far behind the drum. calm 1: stands still and leans on it. */
export function digger(rig, v = {}, off = 0, period = BEAT * 2) {
  const p = new Puppet(rig, { ...v, '@handF': 'grip', '@handB': 'grip', F: hand(29), B: hand(0) }); p.lag = 0; p.digs = true; p.was = 1; p.extra.push((w, t) => { p.u = (((t - off) / period) % 1 + 1) % 1; if (p.digs) digPose(w, p.u); const c = p.calm || 0; if (c) { for (const k of ['body', 'hy', 'hx', 'head']) w[k] *= 1 - c; w.blade += (80 - w.blade) * c; w.top = [w.top[0] + (22 - w.top[0]) * c, w.top[1] + (-104 - w.top[1]) * c]; } });
  return p.add({ id: 'spade', at: [0, 0], z: 14, draw(g, look, q) { const w = hand(0)(q); g.save(); g.translate(w.x, w.y); g.rotate((q.v.blade - 90) * Math.PI / 180); g.fillStyle = look.ink; g.fill(SPADE.p); if (q.digs && q.u > .28 && q.u < .62) { g.beginPath(); g.ellipse(2, 86, 13, 10, 0, 0, 7); g.fillStyle = look.snow || look.ink; g.fill(); } g.restore(); } });
}
export default function (P) {
  // a wall of snow at the right, getting lower; an engine breathing behind it
  let bank = 1; P.prop({ draw(g, look) { g.fillStyle = look.ink; g.beginPath(); g.moveTo(262, 2); g.lineTo(150, 2); g.bezierCurveTo(168, -20 * bank, 160, -60 * bank, 186, -84 * bank); g.bezierCurveTo(200, -120 * bank, 232, -118 * bank, 262, -140 * bank); g.fill(); } }, 1); P.prop(steam(210, -110, { amount: .9, rise: 130, n: 12, size: 1.5, drift: -60 }), 2);
  const clods = P.prop(puff(8, { g: 520, life: 1, size: 1.6 }), 1), crew = [[-232, 2, 1], [-186, 14, 1], [-138, 5, 1], [-94, 46, 1], [96, 26, 1], [134, 33, 1]].map(([x, n, d], i) => { const p = P_CAST.paperHat(digger(villager(n, { hat: 'none' }), { x, size: .92, y: -7, seed: n }, i % 2 * .06), PAPER[i % 4]); p.d = d; P.all.push(p); return p; });
  const near = [['colonel', 118, 'boat'], ['baker', -176, null]].map(([who, x, hat]) => { const p = digger(P_CAST[who](), { x }, .03); if (hat) P_CAST.paperHat(p, hat); p.d = 0; P.all.push(p); return p; }); crew.push(...near);
  const posy = P_CAST.paperHat(P.puppet('posy', { x: -46 }, { drum: true }, 0), 'crown'), man = P.puppet('crisp', { x: 34, face: -1, B: [8, 20, 0], F: [10, 20, 0], '@hat': null }, {}, 0); P_CAST.birdHat(man); man.add({ id: 'watch', up: 'handF', at: [-1, -76], z: 22.4, group: 'armF', shape: cut('-4,-5 0,-7 4,-5 5.6,0 4,5 0,6.6 -4,5 -5.6,0', { x: 4, y: -76 }) });
  posy.extra.push((v, t) => { const u = (t / BEAT) % 1, side = Math.floor(t / BEAT) % 2, h = Math.max(0, Math.sin(Math.min(1, u * 1.15) * Math.PI)) ** .7; v.hy = 1.6 * (1 - clamp(u * 5)); v.head = 4 + h * -5; posy.up = side ? [h, .25] : [.25, h]; }); for (const [c, i] of [['F', 0], ['B', 1]]) posy.key(-9, .001, { [c]: q => [28 + (q.up?.[i] || 0) * 46, 52, 8] }, 'h'); posy.lag = 0;
  let n = -1; P.each((t, dt) => { const k = Math.floor(t / BEAT); if (k !== n) { n = k; P.fx(t, 'boom', { vol: k % 2 ? .22 : .35 }); posy.key(t, .03, { shrug: 1.4 }).key(t + .04, .2, { shrug: 0 }); } bank += (.55 - bank) * dt * .06; crew.forEach(p => { if (p.digs && p.was < .56 && p.u >= .56) { const s = p.v.face < 0 ? 1 : -1; clods.go(t, p.v.x + s * 6, -176 * (p.v.size || 1), s * 110, -110, 34, 6); } p.was = p.u; }); });
  const scenes = [T => {
    // it is ten past five; it is still ten past five
    man.seq(T + .6, [0, .5, { F: [44, 108, 0], '@handF': 'grip', head: 24 }], [1.3, .12, { F: [44, 114, 0] }], [1.45, .12, { F: [44, 106, 0] }], [1.6, .12, { F: [44, 114, 0] }], [2, .5, { F: toFace(6, 10, 150), head: -10, body: -4 }], [3.2, .4, { F: [40, 104, 0], head: 26, body: 0 }], [4.2, .3, { head: 0 }], [4.4, .2, { hface: -1 }, 'q'], [5.3, .2, { hface: 1 }, 'q'], [5.4, .4, { F: [6, 12, 0], head: -8, neck: 2 }]);
    // he looks at the drum. The drum looks at him
    posy.key(T + 5.6, .3, { hface: 1 }); man.seq(T + 6.2, [0, .3, { head: 16, neck: 0 }], [.8, .3, { body: 8 }], [.9, .001, { '@watch': null }]);
    P.on(T + 7.6, () => { const d = digger(P_CAST.crisp(), { x: 34, face: 1, '@hat': null }, .31); P_CAST.birdHat(d); d.d = 0; for (let i = 0; i < 40; i++) d.update(P.t - .4 + i * .01, .01); P.all.splice(P.all.indexOf(man), 1, d); crew.push(d); d.was = 1; }); man.seq(T + 7.3, [0, .16, { hface: -1 }, 'q'], [.12, .18, { face: .2, hy: 6 }, 'q']);
  }];
  return { scenes, len: [11.5] };
}
