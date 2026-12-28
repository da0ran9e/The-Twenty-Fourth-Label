// The sorting room, 23 December, nearly midnight. Frozen parcels, a warm stove, a kettle, and what the girl in the coat believes is a good idea.
import { damp, seeded } from '../../util.js';
import { walk } from '../play.js';
import { thing, stove, kettle, parcel, tag, steam } from '../props.js';
import { toStage } from '../acts.js';
import { wander } from '../cut.js';

/** A label coming off like a leaf in a warm draught: it curls, lets go, floats up a little and comes down in long swings, turning over. o.up: how far it rises. o.land false: it is not seen again. */
export const leaf = (n, x, y, o = {}) => {
  const r = seeded(n * 97 + 3), w = o.w || 15 + r() * 15, up = o.up ?? 20 + r() * 60, rise = .5 + up / 90, fall = o.dur || 1.5 + (up - y) / 105 + r() * .5, ph = r() < .5 ? 0 : Math.PI, spin = r() * 6, L = thing(tag(1.55), { x, y, rot: -24 + r() * 48, ...o.o }), waves = o.waves || 1 + fall * .34; let t0 = null, curl = 0; L.hang = L.rot; L.curl = 0; L.go = t => { t0 = t; };
  L.update = (t, dt) => {
    if (t0 === null) { curl = damp(curl, L.curl, 5, dt); L.rot = L.hang + curl * 55; L.sy = 1 - curl * .4; return; } const e = t - t0, dx = o.drift || 0;
    if (e < rise) { const u = e / rise, q = 1 - (1 - u) ** 2; L.x = x + dx * .3 * q + Math.sin(u * 3) * 5; L.y = y - up * q; L.rot = L.hang + 55 + u * 40 * (ph ? 1 : -1); L.sy = .6 + .4 * Math.cos(u * 5 + spin); return; }
    const u = (e - rise) / fall; if (u >= 1) { if (o.land === false) { L.off = true; return; } L.sy = damp(L.sy, .16, 14, dt); L.rot = damp(L.rot, 0, 10, dt); L.y = 0; return; }
    const s = u * Math.PI * 2 * waves + ph; L.x = x + dx * (.3 + .7 * u) + Math.sin(3) * 5 + (Math.sin(s) - Math.sin(ph)) * w * Math.min(1, u * 4); L.y = (y - up) * (1 - u - Math.sin(s * 2) * .02 * Math.min(1, u * 6)); L.rot = Math.cos(s) * 46; L.sy = .3 + .7 * Math.abs(Math.cos(u * waves * 2.6 + spin));
  }; return L;
};
export default function (P) {
  const sx = 78, K = kettle(), S = P.prop(thing(stove(), { x: sx })), body = P.prop(thing(K.body, { x: sx - 2, y: -81 })), lid = P.prop(thing(K.lid, { x: sx - 2, y: -100 })), handle = P.prop(thing(K.handle, { x: sx - 2, y: -81 }));
  // the wall of parcels, sharp ones here and a softer heap behind
  const left = [[22, 0, 42, 28], [20, -28, 34, 22], [27, -50, 26, 15], [48, -28, 16, 14]], right = [[128, 0, 40, 32], [126, -32, 32, 20], [132, -52, 22, 15], [160, 0, 20, 22]], back = [[-196, 0, 46, 34], [-190, -34, 30, 22], [-160, 0, 26, 24], [196, 0, 44, 40], [204, -40, 30, 20], [232, 0, 24, 26]];
  for (const [x, y, w, h] of back) P.prop(thing(parcel(w, h), { x, y }), 1); const pile = [...left, ...right].map(([x, y, w, h]) => P.prop(thing(parcel(w, h), { x, y, rot: (w % 5 - 2) * .4 })));
  const last = thing(parcel(24, 15, 1), { x: -120, y: -90 });
  // where each label hangs, when it goes (one, three, many) and how far it wanders
  const leaves = [[41, -57, 0, -96, 74], [144, -61, 1, -40, 60], [2, -40, 1, -58, 78], [120, -62, 1, 44, 84], [40, -20, 2, -90, 100], [108, -44, 2, -64, 110], [142, -46, 2, 10, 90], [56, -38, 2, -10, 120], [148, -16, 2, 52, 60], [2, -18, 2, -86, 70], [37, -34, 2, 24, 130], [104, -18, 2, -20, 96], [142, -26, 2, -78, 130], [-175, -58, 2, 60, 80], [-214, -20, 2, 30, 90], [220, -64, 2, -20, 90], [174, -30, 2, 20, 70], [-150, -18, 2, 74, 110], [3, -8, 2, -36, 128]].map(([x, y, g, drift, up], i) => { const L = leaf(i, x, y, { drift, up }); L.group = g; if (Math.abs(x) > 170) L.d = 1; return P.prop(L); });
  const slip = P.prop(leaf(40, 34, -78, { dur: 2.2, waves: .9, drift: -52, up: 34, w: 10, land: false })); slip.hang = 14;
  P.prop(last); const dot = P.puppet('dot', { x: -156, F: [58, 40, 0], B: [62, 36, 0], head: -6 }, {}, 0), st = P.prop(steam(sx + 26, -100, { amount: .25, rise: 130, n: 14, drift: 30, seed: 5 }), 2), st2 = P.prop(steam(sx - 14, -112, { amount: 0, rise: 110, n: 12, drift: -70, seed: 8, size: 1.3 }), 2);
  let boil = 0, want = .2, held = true, asleep = false; P.each((t, dt) => {
    boil = damp(boil, want, .9, dt); st.amount = .2 + boil; st2.amount = Math.max(0, boil - .35) * 1.2; st.speed = .8 + boil; lid.y = -100 - Math.abs(Math.sin(t * 31)) * 2.6 * Math.max(0, boil - .4) * (Math.sin(t * 5) > -.3 ? 1 : 0); lid.rot = Math.sin(t * 27) * 5 * Math.max(0, boil - .4);
    if (held) { const [x, y] = dot.point('flapF', 10, -58), [a, b] = dot.point('flapB', 14, -58); last.x = (x + a) / 2 + 6; last.y = Math.max(y, b) - 3; last.rot = wander(t * 3, 2) * 1.5; } if (asleep) { const z = (t - asleep) % 3.4; dot.v.z = z; }
  });
  const scenes = [T => {
    let a = walk(dot, T, -34, 104);
    // the last parcel goes on top, and is patted
    dot.seq(a - .1, [0, .4, { F: toStage(16, -86, 90), B: toStage(20, -86, 90), body: 9, hy: -2, head: 4 }, 'io']); P.on(a + .28, () => { held = false; last.x = 26; last.y = -65; last.rot = -2; }); P.fx(a + .3, 'thud', { vol: .3 });
    dot.seq(a + .5, [0, .18, { F: toStage(14, -102, 84) }, 'o'], [.2, .1, { F: toStage(18, -86, 84) }, 'i'], [.34, .16, { F: toStage(14, -98, 84) }, 'o'], [.52, .1, { F: toStage(18, -86, 84) }, 'i']);
    // brr
    const b = a + 1.25; dot.seq(b, [0, .3, { F: [22, 118, 0], B: [26, 112, 0], body: 3, shrug: 5, head: 10, x: -44 }, 'io'], [.3, .05, { shake: 1.6 }], [.95, .15, { shake: 0 }]);
    // hands to the heat, first one side, then the other
    const c = b + 1.1; dot.seq(c, [0, .45, { F: [82, 14, 0], B: [94, 12, 0], shrug: 1, body: 8, head: -4, x: -38 }, 'b']); for (let i = 0; i < 4; i++) dot.key(c + .55 + i * .42, .36, { F: [i % 2 ? 78 : 96, 12, 0], B: [i % 2 ? 98 : 80, 14, 0] }, 'q');
    // a yawn the size of the coat
    const d = c + 2.2; dot.seq(d, [0, .6, { head: -24, neck: 3, jaw: 26, body: -7, F: [60, 132, 0], B: [10, 30, 0] }], [.95, .3, { jaw: 0, neck: 0, head: 8, body: 4 }]);
    // five minutes: turn, wrap, slide down
    const e = d + 1.35; dot.seq(e, [0, .16, { hface: -1 }, 'q'], [.14, .36, { face: -1 }, 'q'], [.32, .001, { hface: 1 }, 'h'], [.4, .4, { F: [12, 92, 0], B: [24, 82, 0], shrug: 3, head: 6 }], [.55, .5, { x: -14, body: -5 }], [1, .75, { hy: 71, squash: 1, body: -13, x: -16, fF: [70, 0, 58], fB: [60, 0, 66], head: 8, shrug: 1 }, 'g'], [1.75, .16, { hy: 66 }, 'o'], [1.91, .25, { hy: 71 }]); P.fx(e + 1.72, 'thud', { vol: .25 });
    // nod, wake, nod
    const f = e + 2.1; dot.seq(f, [0, .7, { head: 34 }, 'i'], [.74, .14, { head: -4, shrug: 4 }, 'o'], [1.2, 1, { head: 20, shrug: 0 }], [1.9, .8, { head: 40 }, 'i']); P.on(f + 2.6, () => { asleep = f + 2.6; }); for (let i = 0; i < 40; i++) dot.seq(f + 2.8 + i * 3.4, [0, 1.3, { shrug: 4, head: 34, body: -15 }, 'q'], [1.5, 1.6, { shrug: 0, head: 42, body: -12 }, 'q']);
    P.on(e + .5, () => { want = 1; }); P.on(f + 1, () => { want = 1.6; });
    // one, three, many
    const L = g => leaves.filter(l => l.group === g), g = f - .1, off = (l, t) => { P.on(t - .8, () => { l.curl = 1; }); P.on(t, () => l.go(t)); }; off(L(0)[0], g); L(1).forEach((l, i) => off(l, g + 1.7 + i * .34)); L(2).forEach((l, i) => off(l, g + 3 + i * .12 + (i % 3) * .14));
    // and one more, that nobody sees land
    const z = g + 5; off(slip, z); P.fx(z + .2, 'rustle', { vol: .3 });
  }];
  return { scenes, len: [16.4] };
}
