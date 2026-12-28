// All the sound. Only the music comes from files (site/audio); noises, 8-bit voices, the plucked string and the weather are
// worked out here, sample by sample, so there is sound even when no file can be fetched. Nothing in here ever throws at the caller.
//   A.start()             on a tap: makes the sound, or wakes it        A.on            is it running
//   A.fx(name, { vol, rate, pitch, pan, dur, n, at })                   an unknown name is silent
//   A.voice(who, char, stressed)   one letter of speech                 A.note(midi, { vol, at, pan })   one plucked string
//   A.music(name | null)  a room or a piece, see TRACK                  A.amb(name | null)   post snow night kitchen station hill
//   A.then(0..1)          from 1998 to 1958, music and air together     A.duck(0..1)         music out of the way (voices and notes do it by themselves)
//   A.past(0..1)          how much of the band of 1958 can still be heard here in 1998, through the wall
//   A.sting(name, { at }) a few notes in the key of the place: found solved hour
//   A.vol({ music, sfx }) 0..1                                          A.soon(name)         fetch a piece before it is needed
//   A.recall(name)        a memory's own music, from the touch on (see memory.js); A.at() then tells the shadows how far it has got; A.forget(secs) lets it go
//   A.cue(i)              where people speak: the music of line i
import { MEMORY, STING } from './memory.js';
import { S } from './state.js';
import { clamp, lerp, rand, pick } from './util.js';

/** “In the bleak midwinter, frosty wind made moan”: eleven notes for eleven pegs. Gustav Holst, 1906. */
export const TUNE = [69, 70, 72, 69, 67, 65, 67, 69, 67, 62, 67];

/** Pieces that go by another name in the game: the way home begins with the coat. */
const PIECE = { title: 'village', coat: 'hook' };
/** L: seconds in one pass. pair: two files of the same length, _a for 1998 and _b for 1958. key: semitones from F to the note it is at home on. both: 1958 will be wanted here, so fetch it at once.
 *  after: another 1998, once the memory of the place has been seen. rounds: passes before the music takes a rest. bar: seconds in a bar, for pieces that follow one another on a bar line.
 *  Every file starts HEAD seconds early, with the end of the loop, and runs on a little past it, so the seam never falls on the padding of the MP3. */
const TRACK = {
  village: { L: 62, pair: 1, key: 0 }, counter: { L: 104, pair: 1, key: 5, both: 1, rounds: 2 }, sorting: { L: 57.6, pair: 1, key: 0 }, upstairs: { L: 54, pair: 1, key: 0 }, plums: { L: 52, pair: 1, key: 2, after: 'plums_c' },
  shed: { L: 49.2, pair: 1, key: -3 }, lane: { L: 72, pair: 1, key: 0 }, tophouse: { L: 57, pair: 1, key: -3 }, station: { L: 45.6, pair: 1, key: -2 },
  hook: { L: 28.8, bar: 3.6, next: 'pocket' }, pocket: { L: 28.8, bar: 3.6, next: 'kettle' }, kettle: { L: 28.8, bar: 3.6, next: 'names' }, names: { L: 28.8, bar: 3.6, next: 'slip' }, slip: { L: 14.4, bar: 3.6, next: 'two' }, two: { L: 28.8, bar: 3.6, next: 'film' }, film: { L: 0 }, credits: { L: 0, key: 5 }
};
/** Noises that are chords: they are played in the key of the place. */
const TUNED = ['reveal', 'fade', 'good'];
/** Seconds from the touch to the beginning of the play on the wall. */
const LEAD = 1.5;
const HEAD = .15, SR = 44100, PI = Math.PI, hz = m => 440 * 2 ** ((m - 69) / 12), N = () => Math.random() * 2 - 1;
const where = f => { try { return new URL('../audio/' + f + '.mp3', import.meta.url).href; } catch { return 'audio/' + f + '.mp3'; } };

// ---------------------------------------------------------------- what noises are made of. All of these add to d, an array of samples.
/** Air, paper, cloth: noise through a filter from t for len seconds. f: Hz or [from, to]; k: bp, lp or hp; a: attack; p: how fast it dies; m: roughness in Hz; md: how deep that goes. */
function hiss(d, t, len, v, f, { q = .8, k = 'bp', a = .003, p = 2, m = 0, md = .8 } = {}) {
  const i0 = Math.floor(t * SR), n = Math.min(Math.floor(len * SR), d.length - i0), [f0, f1] = Array.isArray(f) ? f : [f, f], at = Math.max(1, a * SR), r = 1 / q; let s1 = 0, s2 = 0, g = 0, h = 0, am = 1, to = 1, left = 0;
  for (let i = 0; i < n; i++) {
    if (i % 16 === 0) { g = Math.tan(PI * Math.min(.45, f0 * (f1 / f0) ** (i / n) / SR)); h = 1 / (1 + g * (g + r)); }
    if (m) { if (left-- <= 0) { left = SR / m * rand(.4, 1.6); to = 1 - md * Math.random(); } am += (to - am) * .025; }
    const x = N(), hi = (x - (g + r) * s1 - s2) * h, bp = g * hi + s1, lo = g * bp + s2; s1 = g * hi + bp; s2 = g * bp + lo;
    d[i0 + i] += v * am * (i < at ? i / at : (1 - (i - at) / (n - at)) ** p) * (k === 'bp' ? bp * r : k === 'lp' ? lo : hi);
  }
}
/** Something hard is struck: modes are [Hz, loudness, seconds until it has died to a third]. soft: how long the two touch; longer is duller. */
function ring(d, t, v, modes, soft = .0004, loose = .006) {
  const i0 = Math.floor(t * SR), m = Math.max(1, Math.round(soft * SR));
  for (const [f, a, s] of modes) {
    const w = 2 * PI * f * rand(1 - loose, 1 + loose) / SR; if (w > 2.9) continue; const k = Math.exp(-1 / (s * SR)), c = 2 * Math.cos(w) * k, kk = k * k, n = Math.min(d.length - i0, Math.ceil(s * 7 * SR) + m), A = a * v * Math.sin(w) * PI / 2 / m; let y1 = 0, y2 = 0;
    for (let i = 0; i < n; i++) { const y = c * y1 - kk * y2 + (i < m ? A * Math.sin(PI * (i + .5) / m) : 0); y2 = y1; y1 = y; d[i0 + i] += y; }
  }
}
/** n tiny cracks at random moments, most of them faint: paper, fire, snow, crumbs. e: loudness over the stretch, 0..1. */
function cracks(d, t, len, n, v, [f0, f1], { s = .0025, q = 1.6, e = () => 1 } = {}) { for (let i = 0; i < n; i++) { const u = Math.random(); hiss(d, t + u * len, s * rand(.5, 2), v * Math.random() ** 2.4 * e(u), f0 * (f1 / f0) ** Math.random(), { q, a: .0002 }); } }
/** Anything with a throat. f(u): pitch in Hz, e(u): loudness, m(u): the three formants in Hz, u from 0 to 1. br: breath. */
function throat(d, t, len, v, f, e, m, { br = .2, q = 9, hard = 1 } = {}) {
  const i0 = Math.floor(t * SR), n = Math.min(Math.floor(len * SR), d.length - i0), z = new Float64Array(8), g = [0, 0, 0, 0], h = [0, 0, 0, 0], Q = [q * .7, q, q * 1.2, q], G = [1, .62 * hard, .34 * hard, .12 * hard]; let ph = Math.random(), st = 0, j = 1, am = 0, w = 1, last = 0, soft = 0;
  for (let i = 0; i < n; i++) {
    if (i % 32 === 0) { const u = i / n, F = m(u); am = e(u); st = f(u) * j / SR; for (let b = 0; b < 4; b++) { g[b] = Math.tan(PI * Math.min(.4, (b < 3 ? F[b] : 3900) / SR)); h[b] = 1 / (1 + g[b] * (g[b] + 1 / Q[b])); } }
    ph += st; if (ph >= 1) { ph -= 1; j = 1 + N() * .009; w = 1 + N() * .07; }
    const flow = ph < .4 ? .5 - .5 * Math.cos(PI * ph / .4) : ph < .58 ? Math.cos(PI / 2 * (ph - .4) / .18) : 0; soft += (N() - soft) * .35;      // the cords open slowly and shut fast
    const x = ((flow - last) * w / Math.max(st, .002) * .09 + soft * br * (.25 + flow)); last = flow; let y = 0;
    for (let b = 0; b < 4; b++) { const k = 1 / Q[b], hi = (x - (g[b] + k) * z[b] - z[b + 4]) * h[b], bp = g[b] * hi + z[b], lo = g[b] * bp + z[b + 4]; z[b] = g[b] * hi + bp; z[b + 4] = g[b] * bp + lo; y += bp * G[b] * (b & 1 ? -1 : 1); }
    d[i0 + i] += y * am * v;
  }
}
/** A clean tone whose pitch and loudness move: drops of water, whistles. h: loudness of its harmonics. */
function tone(d, t, len, v, f, e, h = [1]) { const i0 = Math.floor(t * SR), n = Math.min(Math.floor(len * SR), d.length - i0); let ph = 0, F = 0, E = 0; for (let i = 0; i < n; i++) { if (i % 16 === 0) { F = f(i / n) / SR; } E = e(i / n); ph += F; let y = 0; for (let k = 0; k < h.length; k++) if (h[k]) y += h[k] * Math.sin(2 * PI * ph * (k + 1)); d[i0 + i] += y * E * v; } }
const swell = (a, b) => u => Math.min(1, u / a, (1 - u) / b), hump = u => Math.sin(PI * u), glide = (...p) => u => { let i = 1; while (i < p.length - 1 && u > p[i][0]) i++; const [a, x] = p[i - 1], [b, y] = p[i], k = clamp((u - a) / (b - a)); return x + (y - x) * k * k * (3 - 2 * k); };
const mouth = (...p) => { const c = [0, 1, 2].map(b => glide(...p.map(([u, m]) => [u, m[b]]))); return u => [c[0](u), c[1](u), c[2](u)]; }, AH = [760, 1180, 2600], OH = [460, 820, 2500], OO = [330, 720, 2300], EE = [320, 2250, 3000], MM = [240, 1000, 2200];
/** Folds what runs past L back to the start, crossing over, so that a loop has no seam. */
function fold(d, L) { const n = Math.round(L * SR), k = d.length - n, r = new Float32Array(n); for (let i = 0; i < n; i++) { const u = i < k ? i / k : 1; r[i] = i < k ? d[i] * Math.sin(u * PI / 2) + d[n + i] * Math.cos(u * PI / 2) : d[i]; } return r; }

/** A string, plucked: two strands a hair apart, each a loop of samples that loses its edge as it goes round, over a small wooden box. mute 0..1: a finger on it. Returns [left, right]. */
export function strand(midi, { mute = 0, edge = .5, sec = 4 } = {}) {
  const F = hz(midi), n = Math.round(lerp(sec, .5, mute) * SR), out = [];
  const T60 = lerp(9, 5.5, clamp((midi - 48) / 36)) * (1 - .95 * mute), b = clamp(lerp(.17, .20, clamp((midi - 50) / 30)) + mute * .25, 0, .5), knock = new Float32Array(Math.min(n, SR * .5 | 0));
  ring(knock, 0, .10, [[112, 1, .055], [207, .9, .05], [396, .5, .035], [618, .3, .02], [1040, .16, .012]], .0016); hiss(knock, 0, .012, .05, 1900);
  for (const side of [-1, 1]) {
    const f = F * 2 ** (side * .75 / 1200), P = SR / f - b, len = Math.floor(P - .1), fr = P - len, ap = (1 - fr) / (1 + fr), g = 10 ** (-3 / (f * T60)), D = new Float32Array(len), y = new Float32Array(n), cut = 1 - Math.exp(-2 * PI * F * lerp(5, 15, edge) / SR), at = Math.round(len * .19); let e1 = 0, e2 = 0;
    const raw = new Float32Array(len); for (let r = 0; r < 2; r++) for (let i = 0; i < len; i++) { const u = i / len, x = (u < .19 ? u / .19 : (1 - u) / .81) - .5 + N() * .16; e1 += (x - e1) * cut; e2 += (e1 - e2) * cut; raw[i] = e2; }   // the shape of a string pulled aside near one end
    for (let i = 0; i < len; i++) D[i] = raw[i] - raw[(i + len - at) % len] * .25;
    let j = 0, x1 = 0, px = 0, py = 0; for (let i = 0; i < n; i++) { const x = D[j], u = g * ((1 - b) * x + b * x1), w = ap * (u - py) + px; x1 = x; px = u; py = w; D[j] = w; if (++j === len) j = 0; y[i] = x; }
    for (let i = 0; i < knock.length; i++) y[i] += knock[i]; const fade = Math.min(n, 4000); for (let i = 0; i < fade; i++) y[n - 1 - i] *= i / fade; let dc = 0; for (let i = 0; i < n; i++) { dc += (y[i] - dc) * .003; y[i] -= dc; } out.push(y);
  }
  return out;
}

// ---------------------------------------------------------------- the noises. name: [seconds, how loud (dB), how much of the room, how many takes, recipe]
const WOOD = [[158, 1, .034], [226, .8, .03], [317, .8, .026], [431, .5, .021], [588, .55, .017], [842, .4, .013], [1190, .35, .010], [1730, .25, .007], [2600, .15, .004]], BOX = [[238, .5, .024], [411, .4, .016], [655, .25, .011]], CREAKY = [[395, .8, .013], [760, 1, .011], [1290, .7, .008], [2150, .35, .005], [3300, .15, .003]];
/** A board: many tones close together and all of them short, which is what makes it wood and not a note. The same seed is the same board. */
const panel = (seed, n, lo, hi, slope, dec, dp) => { const r = () => (seed = seed * 16807 % 2147483647) / 2147483647; r(); r(); return Array.from({ length: n }, (_, i) => { const f = lo * (hi / lo) ** ((i + r() * .8 - .4) / n); return [f, (lo / f) ** slope * (.5 + .7 * r()) * (r() < .5 ? -1 : 1), dec * (lo / f) ** dp]; }); };
const DOOR = panel(329, 32, 138.55, 2128, .4914, .02887, .5123), FLOOR = panel(117, 24, 95.85, 1055, .408, .0158, .4657), SOLE = FLOOR.map(([f, a, s]) => [f * 1.35, a, s * .8]);
const SKIN = [[1, 1, .10], [1.594, .62, .07], [2.136, .42, .05], [2.296, .3, .045], [2.653, .28, .04], [3.156, .2, .03], [3.5, .15, .022]].map(([r, a, s]) => [206 * r, a, s]), BELL = [[.5, .55, 5.2], [1, .75, 2.6], [1.004, .5, 2.4], [1.19, .8, 2.1], [1.506, .3, 1.3], [2, 1, 1.5], [2.007, .5, 1.4], [2.51, .3, .8], [3.01, .45, .7], [4.05, .35, .45], [5.2, .2, .28], [6.4, .14, .18]];
/** Old wood giving way: it sticks and slips, so many times a second (f), and each slip knocks on the boards. */
const creak = (d, t, len, v, f, modes = CREAKY) => { for (let u = 0; u < 1;) { ring(d, t + u * len, v * Math.sin(PI * u) ** .6 * rand(.5, 1), modes, .0004, .01); u += rand(.86, 1.14) / f(u) / len; } };
/** Water coming to the boil: every bubble is a short rising drop of sound. */
const bubbles = (d, t, len, n, v) => { for (let i = 0; i < n; i++) { const f = 230 * 5 ** Math.random(), s = rand(.018, .05); tone(d, t + Math.random() * (len - .06), s * 2.4, v * Math.random() ** 1.8 * (400 / f) ** .4, u => f * (1 + .35 * u), u => Math.min(1, u * 12) * Math.exp(-u * 4)); } };
const chuff = (d, t, v, len = .17) => { hiss(d, t, len, v, [520, 260], { q: .6, a: .012, p: 2.2 }); hiss(d, t, len * .8, v * .4, [2400, 1100], { q: .5, a: .01, p: 2.6 }); hiss(d, t, len, v * .7, [150, 90], { k: 'lp', a: .015, p: 1.6 }); };
const harp = (d, t, midi, v, o) => { const [a, b] = strand(midi, o), i0 = Math.floor(t * SR); for (let i = 0; i < a.length && i0 + i < d.length; i++) d[i0 + i] += (a[i] * 1.5 + b[i] * .5) * v; };
const ends = (a, b, len) => u => Math.min(1, u * len / a, (1 - u) * len / b);
const NOISE = {
  // paper
  page: [.44, -21, .05, 4, d => { hiss(d, 0, .31, .55, [800, 3600], { q: .55, a: .09, p: 1.3, m: 70, md: .75 }); hiss(d, .04, .22, .2, [4600, 7600], { a: .06, m: 150 }); cracks(d, .03, .3, 10, .5, [1800, 6500]); hiss(d, .27, .06, .7, [620, 380], { q: 1, p: 3 }); hiss(d, .28, .12, .16, 2600, { q: .5 }); }],
  paper: [.26, -24, .04, 5, d => { hiss(d, 0, .19, .4, [1500, 3000], { q: .5, a: .04, p: 1.5, m: 90, md: .85 }); cracks(d, 0, .2, 9, .7, [1500, 7000]); hiss(d, .02, .1, .25, 480, { q: .9, a: .02 }); }],
  unfold: [.62, -20, .05, 3, d => { hiss(d, 0, .2, .4, [900, 2600], { q: .5, a: .08, p: 1, m: 60 }); cracks(d, .02, .2, 16, .9, [900, 5500]); hiss(d, .23, .035, 1, [900, 500], { q: .7, p: 2.5 }); hiss(d, .23, .28, .45, [3400, 1300], { q: .5, a: .01, p: 1.8, m: 80 }); cracks(d, .24, .26, 14, .6, [1200, 6000]); }],
  crumple: [.72, -20, .04, 4, d => { const e = u => Math.sin(PI * u) ** .5 * (.6 + .4 * Math.sin(u * 17)); cracks(d, 0, .66, 120, 1.2, [900, 7500], { e }); cracks(d, 0, .62, 30, 1.3, [320, 1100], { s: .006, e }); hiss(d, 0, .68, .13, [2100, 1500], { q: .4, a: .1, p: 1, m: 40 }); }],
  rustle: [.46, -25, .04, 5, d => { hiss(d, 0, .24, .5, [900, 1900], { q: .5, a: .09, p: 1.4, m: 45, md: .7 }); hiss(d, .17, .26, .36, [2100, 1100], { q: .5, a: .08, p: 1.5, m: 55, md: .7 }); cracks(d, .03, .36, 14, .35, [1800, 5500]); }],
  crack: [.42, -17, .08, 3, d => { for (const [t, v] of [[0, 1], [.045 + rand(.02), .6], [.12 + rand(.03), .4]]) { hiss(d, t, .012, v * 1.2, 2300, { q: .4 }); ring(d, t, v * .6, [[640, .8, .012], [1370, 1, .008], [2480, .6, .005]], .0001, .06); } cracks(d, .01, .34, 24, .7, [1200, 7000]); }],
  // wood, doors, floors
  drawer: [.72, -18, .10, 2, d => { hiss(d, 0, .45, .6, [230, 380], { q: 1.4, a: .07, p: .5, m: 38, md: .9 }); hiss(d, 0, .44, .10, [1500, 2100], { a: .06, p: .6, m: 60 }); for (let i = 0; i < 5; i++) ring(d, .08 + i * .08 + rand(.03), .06, [[2100, 1, .02], [3400, .6, .014]], .0002, .1); ring(d, .44, .9, [[128, 1, .055], [262, .8, .04], [431, .5, .03], [905, .25, .018], [1480, .1, .01]], .0016); }],
  knock: [.3, -14, .16, 4, d => { ring(d, 0, 1, DOOR, .00065, .015); hiss(d, 0, .006, .1, 1950, { q: .4 }); hiss(d, 0, .071, .23, [700, 240], { q: .5, p: 3 }); if (Math.random() < .35) ring(d, rand(.012, .02), .13, DOOR, .0008, .03); }],
  creak: [.8, -22, .12, 5, d => { const a = rand(48, 78), b = a * rand(1.15, 1.7), l = rand(.38, .68), k = rand(.85, 1.2); creak(d, .01, l, .5, u => lerp(a, b, Math.sin(PI * u * rand(.98, 1.02)) ** 2), CREAKY.map(([f, v, s]) => [f * k, v, s])); hiss(d, .02, l, .02, [900, 1400], { a: .1, m: 60 }); }],
  door: [.8, -15, .18, 2, d => { ring(d, 0, .3, [[1480, .5, .012], [2360, .5, .010], [3900, .3, .006]], .0002, .03); hiss(d, 0, .02, .12, 3000); ring(d, .055, 1, [[58, 1, .06], [97, .9, .05], [148, .8, .042], [231, .7, .034], [342, .5, .026], [560, .3, .016], [980, .16, .01]], .003, .03); hiss(d, .05, .2, .9, [700, 160], { k: 'lp', p: 3, a: .004 }); hiss(d, .055, .05, .35, 1300, { q: .4, p: 3 }); for (const [t, v] of [[.12, .3], [.158, .16], [.19, .08]]) { ring(d, t, v, WOOD, .0008, .06); hiss(d, t, .02, v * .5, 1500, { q: .4, p: 3 }); } ring(d, .21, .2, [[1720, 1, .012], [2900, .7, .008], [4300, .4, .005]], .0002, .03); }],
  step: [.38, -21, .10, 5, d => { const g = .109 * rand(.9, 1.1); ring(d, 0, 1, FLOOR, .0017, .03); hiss(d, 0, .06, .75, [600, 200], { q: .5, p: 3 }); hiss(d, .02, g, .12, [2300, 1300], { q: .5, a: .02 }); ring(d, g, .25, SOLE, .001, .03); hiss(d, g, .05, .13, [1200, 500], { q: .5, p: 3 }); if (Math.random() < .3) creak(d, .06, .16, .06, () => 60); }],
  thud: [.42, -17, .08, 3, d => { ring(d, 0, 1.2, [[56, 1, .075], [91, .85, .055], [148, .45, .034], [260, .15, .02]], .006, .04); hiss(d, 0, .09, .5, [420, 160], { k: 'lp', p: 2.4 }); hiss(d, .005, .12, .06, 1500, { q: .4 }); }],
  tap: [.08, -27, .03, 3, d => { ring(d, 0, .8, [[410, .9, .008], [655, .6, .007], [1130, .5, .005], [1980, .35, .003]], .0007, .05); hiss(d, 0, .012, .35, [1700, 800], { q: .5, p: 3 }); }],
  peg: [.16, -22, .06, 3, d => { ring(d, 0, .7, [[1180, .6, .009], [2350, .8, .006], [3900, .4, .004]], .00015, .05); ring(d, .036, 1, [[840, 1, .013], [1610, .9, .009], [2870, .5, .006]], .0002, .05); hiss(d, 0, .035, .08, 3400, { m: 200 }); }],
  stamp: [.36, -15, .08, 2, d => { hiss(d, 0, .03, 1.1, [1500, 500], { q: .4, p: 3 }); ring(d, 0, 1, [[86, 1, .034], [139, .9, .028], [226, .8, .022], [370, .6, .016], [640, .35, .01], [1150, .2, .006]], .0014); ring(d, .055, .18, [[1400, .6, .012], [2300, .5, .01], [3600, .3, .007]], .0002, .05); hiss(d, .12, .06, .10, 1900, { q: .5, a: .02, m: 90 }); }],
  // metal, glass and china
  clink: [.8, -21, .10, 3, d => ring(d, 0, 1, [[1290, .15, .05], [2310, 1, .15], [3480, .6, .11], [5270, .5, .08], [6890, .3, .05], [9100, .15, .035]], .00016, .02)],
  tin: [.62, -18, .08, 3, d => { const M = [[318, .5, .05], [472, .6, .06], [690, .8, .07], [883, .6, .055], [1140, .9, .08], [1490, .7, .06], [1930, .7, .07], [2510, .5, .05], [3240, .4, .04], [4480, .25, .03]]; ring(d, 0, 1, M, .0005, .02); ring(d, .062, .4, M, .0004, .03); ring(d, .105, .2, M, .0004, .03); hiss(d, 0, .05, .12, 3000, { m: 240 }); }],
  saucepan: [1.1, -15, .12, 2, d => { const M = [[388, .7, .14], [655, .9, .18], [1123, 1, .2], [1732, .7, .15], [2488, .5, .11], [3350, .3, .07], [4705, .2, .045]]; ring(d, 0, 1, M, .0004, .01); ring(d, .09, .5, M, .0004, .01); ring(d, .15, .25, M, .0004, .012); }],
  cup: [.5, -21, .08, 3, d => { const M = [[1480, .6, .045], [2690, 1, .06], [4230, .7, .045], [6100, .4, .026]]; ring(d, 0, 1, M, .0002, .015); ring(d, 0, .4, [[905, 1, .03]], .001); ring(d, .046, .45, M, .0002, .02); ring(d, .079, .22, M, .0002, .02); ring(d, .1, .1, M, .0002, .02); }],
  bell: [2.8, -18, .16, 1, d => { ring(d, 0, 1, [[1086, .14, .3], [2178, 1, .62], [2189, .75, .58], [4390, .35, .3], [6020, .45, .24], [6037, .3, .2], [9800, .18, .1]], .00012, .001); hiss(d, 0, .004, .4, 4200); }],
  churchbell: [6.5, -15, .5, 1, d => { ring(d, 0, 1, BELL.map(([r, a, s]) => [349.2 * r, a, s * .8]), .0011, .0012); hiss(d, 0, .03, .2, 1500, { q: .5 }); }],
  tick: [.1, -27, .05, 2, (d, i) => { ring(d, 0, 1, [[i ? 1580 : 1890, .8, .007], [i ? 2700 : 3140, .9, .005], [4650, .4, .003], [430, .25, .012]], .00012, .01); ring(d, .011, .3, [[2300, 1, .004]], .0001); }],
  needle: [.66, -28, .04, 2, d => { ring(d, 0, .9, [[5230, .7, .012], [7460, .4, .008], [2600, .2, .006]], .0001); hiss(d, .1, .36, .5, [1900, 4600], { q: 1.1, a: .16, p: .8, m: 230, md: .9 }); hiss(d, .46, .05, .3, 1100, { q: 1, p: 3 }); }],
  // string
  string: [.5, -23, .10, 4, d => { hiss(d, 0, .15, .32, [800, 2500], { q: 1.1, a: .06, p: .7, m: 170, md: .9 }); harp(d, .13, pick([43, 45, 46]), .55, { mute: .9, edge: .35 }); ring(d, .13, .25, BOX, .001, .05); }],
  pluck: [.8, -19, .16, 3, d => harp(d, 0, pick([53, 55, 57]), 1, { mute: .62, edge: .5 })],
  // pencil, pen and rubber
  pencil: [.38, -27, .03, 5, d => { hiss(d, 0, .32, .5, [2900, 4300], { q: .7, a: .04, p: .8, m: 140, md: .9 }); hiss(d, 0, .32, .3, [560, 470], { q: 1.6, a: .04, p: .8, m: 95, md: .9 }); hiss(d, 0, .004, .5, 1200); }],
  rubout: [.66, -25, .03, 3, d => { for (let i = 0; i < 4; i++) hiss(d, i * .145 + rand(.015), .135, .5, i % 2 ? [1250, 700] : [680, 1200], { q: 1, a: .045, p: 1, m: 60, md: .7 }); }],
  scritch: [.36, -27, .03, 6, d => { let t = 0; for (let i = 0; i < 3; i++) { const l = rand(.06, .12); hiss(d, t, l, rand(.5, .9), i % 2 ? [6200, 3900] : [3700, 6400], { q: 1.4, a: .02, p: .8, m: 320, md: .9 }); hiss(d, t, l, .12, 760, { q: 1.5, m: 120 }); t += l + rand(.005, .03); } }],
  // fire, gas, water
  match: [1.1, -20, .06, 2, d => { hiss(d, 0, .14, .9, [2500, 4700], { q: .7, a: .012, p: .5, m: 230, md: .9 }); hiss(d, .1, .8, .7, [700, 2600], { q: .4, a: .05, p: 2.6, m: 34, md: .5 }); hiss(d, .11, .4, .9, [260, 130], { k: 'lp', a: .04, p: 2 }); cracks(d, .16, .7, 14, .5, [1500, 5000]); }],
  gas: [1.3, -24, .05, 1, (d, i, len, kept) => { if (!kept) { hiss(d, 0, .22, 1.3, [340, 90], { k: 'lp', a: .02, p: 2 }); hiss(d, 0, .12, .5, [1900, 800], { q: .5, a: .01 }); } const e = new Float32Array(d.length); hiss(e, 0, len, .4, 2300, { q: .35, a: .001, p: .001, m: 24, md: .25 }); hiss(e, 0, len, .5, 420, { q: .5, a: .001, p: .001, m: 15, md: .5 }); const w = ends(kept ? .5 : .1, kept ? .5 : .8, len); for (let k = 0; k < d.length; k++) d[k] += e[k] * w(k / d.length); }],
  boil: [2.4, -25, .05, 2, (d, i, len) => { bubbles(d, 0, len, len * 34, .8); const e = new Float32Array(d.length); hiss(e, 0, len, .3, 300, { k: 'lp', a: .001, p: .001, m: 13, md: .7 }); hiss(e, 0, len, .05, 3400, { q: .4, a: .001, p: .001, m: 19 }); const w = ends(.35, .4, len); for (let k = 0; k < d.length; k++) d[k] = (d[k] + e[k]) * w(k / d.length); }],
  steam: [.9, -23, .06, 2, (d, i, len) => { hiss(d, 0, len, .8, [2900, 4600], { q: .35, a: Math.min(.09, len * .2), p: 1.3, m: 50, md: .35 }); hiss(d, 0, len, .25, [1000, 700], { q: .5, a: .05, p: 1.6, m: 30, md: .5 }); }],
  drip: [.4, -24, .3, 3, d => { const f = rand(820, 1150); tone(d, 0, .05, .25, u => f * .8 + 500 * u, u => Math.exp(-u * 5)); tone(d, .012, .12, 1, u => f * (1 + .55 * u), u => Math.min(1, u * 14) * Math.exp(-u * 5)); hiss(d, 0, .004, .15, 5000); }],
  whistle: [2.6, -23, .14, 1, d => { const f = u => 1250 + 950 * Math.min(1, u * 1.9) ** .6 + 10 * Math.sin(u * 150), e = swell(.30, .2); tone(d, 0, 2.5, .6, f, u => e(u) * (.86 + .14 * Math.sin(u * 93)), [1, .30, .12, .05]); tone(d, .1, 2.35, .2, u => f(u) * 1.007, e, [1, .3]); hiss(d, 0, 2.5, .5, [1700, 2500], { q: 5, a: .8, p: .6 }); hiss(d, 0, 2.5, .2, 5200, { q: .5, a: .8, p: .6 }); }],
  loco: [2.9, -17, .5, 1, d => { for (const [t, l, v] of [[0, .3, .8], [.46, 1.6, 1]]) { for (const [m, a] of [[69, 1], [72, .8], [77, .6]]) tone(d, t, l, a * v * .4, u => hz(m) * (.975 + .025 * Math.min(1, u * l * 14) - .012 * Math.max(0, u * l - l + .16) * 6), swell(.05 / l, .16 / l), [1, .42, .2, .09]); hiss(d, t, l, .35 * v, 2300, { q: .6, a: .02, p: .5 }); } }],
  // cloth and snow
  snow: [.46, -20, .03, 6, d => { const e = u => Math.sin(PI * Math.min(1, u * 1.1)) ** .7; cracks(d, 0, .3, 95, 1.1, [380, 3300], { s: .004, q: 1.2, e }); hiss(d, 0, .3, .28, [620, 1500], { q: .7, a: .07, p: 1.2, m: 75, md: .8 }); hiss(d, 0, .09, .45, [210, 110], { k: 'lp', a: .01 }); creak(d, .08, .16, .05, () => 170, [[1250, 1, .006], [2100, .6, .004]]); }],
  hat: [.44, -23, .04, 3, d => { hiss(d, 0, .11, .4, [1300, 3400], { q: .5, a: .05, p: 1, m: 100 }); cracks(d, 0, .16, 14, .8, [1400, 6500]); hiss(d, .16, .1, .8, [520, 240], { q: .8, a: .008, p: 2.4 }); hiss(d, .16, .16, .15, [2800, 1600], { q: .5, m: 90 }); }],
  snap: [.18, -18, .06, 3, d => { hiss(d, 0, .005, 1.4, 2700, { q: .4 }); ring(d, 0, .7, [[720, .5, .009], [1370, .8, .007], [2740, .6, .004]], .0001, .05); cracks(d, .008, .1, 10, .4, [1500, 6000]); }],
  pop: [.16, -20, .06, 2, d => { tone(d, 0, .07, 1, u => 260 + 520 * u, u => Math.min(1, u * 16) * Math.exp(-u * 4.5)); hiss(d, 0, .012, .5, 1500, { q: .5 }); }],
  rattle: [.56, -21, .05, 5, d => { let t = 0; const f = rand(1100, 1900); for (let i = 0; i < 13; i++) { const v = rand(.3, 1) * (1 - t * 1.4); ring(d, t, v, [[f * rand(.75, 1.3), 1, .0045], [f * rand(1.7, 2.4), .7, .003], [f * rand(2.8, 3.6), .4, .002], ...BOX], .0002, .08); hiss(d, t, .012, v * .5, [2600, 1200], { q: .4, p: 3 }); t += rand(.012, .058); } }],
  // things with a throat
  sniff: [.5, -24, .02, 3, d => { for (const [t, l, a] of [[0, .11, .55], [.17, .21, 1]]) { hiss(d, t, l, .7 * a, [1500, 2300], { q: 2.2, a: l * .55, p: .6 }); hiss(d, t, l, .45 * a, [3300, 5200], { q: 1.3, a: l * .6, p: .6 }); hiss(d, t, l, .35 * a, [620, 800], { q: 2, a: l * .5, p: .7 }); hiss(d, t + l - .012, .02, .5 * a, 900, { q: .8, a: .006, p: 2 }); } }],
  yawn: [2.3, -20, .08, 2, d => { const p = rand(.94, 1.06), wob = u => 1 + .012 * Math.sin(u * 61); hiss(d, 0, .62, .5, [700, 1500], { q: .9, a: .4, p: .8 }); throat(d, .45, 1.8, 1, u => glide([0, 150 * p], [.22, 236 * p], [.5, 205 * p], [1, 92 * p])(u) * wob(u), glide([0, 0], [.1, .55], [.3, 1], [.62, .8], [.9, .2], [1, 0]), mouth([0, OH], [.22, [800, 1250, 2600]], [.55, AH], [.8, OH], [.92, OO], [1, MM]), { br: .5, q: 8 }); hiss(d, 1.55, .7, .10, [1200, 600], { q: .8, a: .25, p: 1.2 }); }],
  dog: [.4, -16, .16, 3, d => { const p = 514 * rand(.95, 1.05), l = .18 * rand(.92, 1.08), e = glide([0, 0], [.145, 1], [.5, .8], [1, 0]); throat(d, 0, l, 1, glide([0, p], [.25, p * 1.73], [.55, p * 1.56], [1, p * .58]), u => e(u) * (1 - .5 * (.5 + .5 * Math.sin(u * l * 640))), mouth([0, [442, 1212, 2936]], [.25, [885, 1732, 3262]], [.6, [796, 1559, 3262]], [1, OO]), { br: 2.65, q: 5.3 }); }],
  pony: [1.9, -18, .16, 2, d => { const p = rand(.95, 1.06), sh = u => Math.sin(2 * PI * (11 * u + 1.6 * u * u)); throat(d, 0, 1.15, 1, u => glide([0, 520 * p], [.1, 980 * p], [.3, 1080 * p], [.6, 820 * p], [1, 360 * p])(u) * (1 + .11 * sh(u) * Math.min(1, u * 6)), u => glide([0, 0], [.07, 1], [.6, .8], [1, 0])(u) * (.6 + .4 * sh(u + .02)), mouth([0, [900, 1700, 2900]], [.4, [1150, 2100, 3300]], [1, [600, 1300, 2500]]), { br: .7, q: 5, hard: 1.4 }); let t = 1.22; for (let i = 0; i < 15; i++) { const a = Math.sin(PI * (i + 1) / 16); hiss(d, t, .04, a, [420, 230], { q: .7, a: .005, p: 3 }); hiss(d, t, .036, .35 * a, 1700, { q: .4, a: .004, p: 2 }); t += .034 + i * .0006; } }],
  giggle: [1.15, -21, .07, 6, d => {      // breath, voice, breath, voice, and each time a little less of it
    const [n, r, on, f0, up, fall, V, br, q, hard, h, arc] = pick([[5, .148, .573, 490, 1.255, .728, [576, 1891, 3087], 1.32, 11.9, .76, .37, 1.09], [5, .111, .689, 324, 1.07, .842, [388, 1858, 3179], 1.42, 9.35, 1.23, .63, 1.19], [6, .12, .661, 357, 1.066, .835, [346, 1529, 2988], 1.6, 10.5, .93, .69, .97]]), p = f0 * rand(.95, 1.08); let t = .02;
    for (let i = 0; i < n; i++) { const u = i / (n - 1), f = p * (1 + (up - 1) * Math.sin(PI * Math.min(1, u * 1.4))) * (1 - (1 - fall) * u) * rand(.96, 1.04), v = (.6 + .4 * Math.sin(PI * (u * .8 + .15))) * (1 - .35 * u); hiss(d, t, r * .4, h * v, [V[1] * .8, V[1]], { q: 1.2, a: .015, p: 1.5 }); throat(d, t + r * .12, r * on, v, glide([0, f * .92], [.3, f * 1.06], [1, f * .84]), glide([0, 0], [.2, 1], [.55, .7], [1, 0]), () => V, { br, q, hard }); t += r * rand(.92, 1.08) * (1 + (arc - 1) * u); } }],
  mama: [1.35, -20, .05, 1, d => { for (const [t, l, f] of [[0, .5, 470], [.6, .66, 445]]) throat(d, t, l, 1, u => f * (1 + .06 * Math.sin(PI * u) - .16 * u * u) * (1 + .007 * Math.sin(u * 70)), glide([0, 0], [.06, .35], [.24, .42], [.36, 1], [.75, .85], [1, 0]), mouth([0, MM], [.24, MM], [.38, [950, 1500, 2900]], [.82, [880, 1400, 2700]], [1, OO]), { br: .12, q: 12, hard: 1.3 }); hiss(d, 0, 1.25, .035, 1700, { q: .5, a: .1, p: .8, m: 30 }); ring(d, 0, .06, BOX, .0006); ring(d, 1.27, .04, BOX, .0006); }],
  // big things
  boom: [.62, -16, .12, 4, d => { ring(d, 0, 1, SKIN, .0009, .014); ring(d, 0, .09, [[1180, 1, .05], [1735, .9, .04], [2630, .6, .03]], .0002); hiss(d, .001, .13, .34, 3300, { q: .45, a: .002, p: 3, m: 210, md: .8 }); hiss(d, 0, .22, .07, 4200, { q: .5, p: 3, m: 210 }); hiss(d, 0, .004, .7, 1700); }],
  train: [5.4, -15, .34, 1, d => {      // far off: four puffs to a turn of the wheels, the rods, the rails, and once, faintly, the whistle
    const E = u => Math.min(1, .25 + u * 2.6) * Math.min(1, (1 - u) * 2.2) ** 1.2, e = new Float32Array(d.length), w = render('loco'), o = { a: .032, p: 1 };
    const puffs = [0, 1, 2, 3].map(k => { const p = new Float32Array(.2 * SR); hiss(p, 0, .189, 1, [400 + k * 12, 204], { q: .89, ...o }); hiss(p, 0, .189, .144, [5900, 3500], { q: .4, ...o }); hiss(p, 0, .189, .22, [140, 90], { k: 'lp', ...o }); if (k % 2) ring(p, .02, .4, [[520, 1, .03], [1340, .7, .025], [2650, .5, .02], [3900, .3, .012]], .0006, .03); return p; });
    for (let i = 0, t = .05; t < 5; i++) { const v = E(t / 5.4) * (i % 4 ? .62 : 1), p = puffs[i % 4], i0 = Math.floor(t * SR); for (let j = 0; j < p.length && i0 + j < d.length; j++) d[i0 + j] += p[j] * v; t += .235 * rand(.985, 1.015); }
    hiss(e, 0, 5.4, .28, 1925, { q: .3, a: .2, p: .05, m: 18, md: .5 }); const i0 = Math.floor(.7 * SR); for (let i = 0; i < w.length; i++) e[i0 + i] += w[i]; for (let i = 0; i < d.length; i++) d[i] += e[i] * E(i / d.length); }],
  // the two times running into each other: a breath, and a hand drawn over strings, up into 1958 and down out of it
  reveal: [4, -19, .45, 2, (d, _, len, held, k) => { hiss(d, 0, 1.9, .16, [240, 1500], { q: .6, a: 1, p: 1.5, m: 9, md: .3 }); hiss(d, .1, .8, .32, [210, 90], { k: 'lp', a: .3, p: 1.4 }); [41, 53, 57, 60, 65, 69, 72, 77, 81].forEach((m, i) => harp(d, .25 + i * .085 + rand(.012), m + k, .34 + i * .012, { edge: .28, sec: 3.2 })); [89, 93, 96].forEach((m, i) => ring(d, .95 + i * .13, .05, [[hz(m + k), 1, .7], [hz(m + k) * 2.76, .25, .2]], .0008, .001)); }],
  fade: [3.4, -23, .5, 2, (d, _, len, held, k) => { hiss(d, 0, 2.6, .17, [1100, 190], { q: .6, a: .5, p: 1.6, m: 8, md: .3 }); [77, 72, 69, 65, 60, 57, 53].forEach((m, i) => harp(d, .05 + i * .12 + rand(.015), m + k, .26 - i * .012, { edge: .12, mute: .12, sec: 2.6 })); }],
  good: [1.7, -23, .4, 1, (d, _, len, held, k) => { [[77, 0, .8], [81, .11, .7], [84, .22, .6]].forEach(([m, t, v]) => { ring(d, t, v, [[hz(m + k), 1, .42], [hz(m + k) * 2.756, .3, .13], [hz(m + k) * 5.4, .1, .05]], .0012, .0006); }); }],
  // small things that beg to be touched, and what is heard out of doors
  robin: [1.6, -27, .3, 3, d => { let t = 0; while (t < 1.4) { const f = rand(3000, 5200), g = f * rand(.75, 1.3), l = rand(.04, .13), w = Math.random() < .4 ? rand(90, 170) : 0; tone(d, t, l, rand(.4, 1), u => lerp(f, g, u) * (1 + (w ? .05 * Math.sin(u * w * l * 6.3) : 0)), hump); t += l + rand(.01, .11); } }],
  duck: [.75, -20, .1, 3, d => { for (let i = 0, t = 0; i < 2 + Math.random() * 2; i++) { throat(d, t, .16, 1 - i * .2, glide([0, 235], [.3, 225], [1, 180]), swell(.1, .4), mouth([0, [600, 1500, 2600]], [.35, [900, 1750, 2700]], [1, [650, 1400, 2500]]), { br: .5, q: 12, hard: 1.8 }); t += rand(.2, .24); } }],
  bugle: [2.3, -18, .4, 1, d => { [[60, 0, .28], [67, .3, .28], [72, .6, .28], [76, .9, 1.1]].forEach(([m, t, l]) => tone(d, t, l, .4, u => hz(m) * (.985 + .015 * Math.min(1, u * l * 25) + .003 * Math.sin(u * l * 33)), u => Math.min(1, u * l / .03) * Math.min(1, (1 - u) * l / .08) * (.85 + .15 * u), [.7, 1, .85, .6, .4, .26, .16, .1])); }],
  lever: [.6, -16, .14, 2, d => { creak(d, 0, .22, .3, () => 50, [[310, 1, .02], [720, .7, .015], [1500, .4, .01]]); ring(d, .27, 1, [[210, .8, .06], [512, 1, .07], [1180, .8, .06], [2240, .5, .04], [3600, .3, .025]], .0006); ring(d, .33, .3, [[512, 1, .05], [1180, .8, .04]], .0006); }],
  tear: [.6, -20, .04, 3, d => { hiss(d, 0, .5, .8, [1300, 3900], { q: .5, a: .05, p: .5, m: 210, md: .95 }); cracks(d, 0, .5, 60, .8, [1200, 7000]); }],
  pipe: [.2, -30, .12, 3, d => ring(d, 0, 1, [[1420, .8, .03], [2380, 1, .022], [3650, .5, .015], [610, .3, .02]], .0002, .1)],
  rook: [.62, -30, .7, 4, d => { const p = rand(.9, 1.1), l = rand(.32, .46); throat(d, 0, l, 1, u => (300 - 45 * u) * p * (1 + .10 * N()), swell(.08, .3), mouth([0, [900, 1400, 2500]], [.3, [1150, 1700, 2700]], [1, [850, 1250, 2300]]), { br: 1.1, q: 4, hard: 1.6 }); for (let i = 0; i < d.length; i++) d[i] *= .55 + .45 * Math.sin(2 * PI * 62 * p * i / SR); }],
  owl: [2.7, -31, .8, 2, d => { const f = rand(345, 385); for (const [t, l] of [[0, .5], [1.05, .15], [1.27, .15], [1.5, 1.05]]) { tone(d, t, l, 1, u => f * (.955 + .05 * hump(u)) * (1 + (l > .6 ? .011 * Math.sin(u * l * 46) : 0)), u => hump(u) ** .7 * (l > .6 ? 1 + .25 * Math.sin(u * l * 46) : 1), [1, .16, .10, .03]); hiss(d, t, l, .12, f * 1.1, { q: 3, a: l * .4, p: 1 }); } }],
  shovel: [.7, -28, .25, 3, d => { hiss(d, 0, .24, .6, [900, 2300], { q: .7, a: .1, p: 1, m: 120 }); cracks(d, 0, .24, 40, .7, [500, 3000]); ring(d, .02, .12, [[1900, 1, .05], [3100, .6, .04]], .0003); hiss(d, .46, .14, .5, [380, 180], { k: 'lp', a: .02 }); }],
  jingle: [.9, -29, .3, 3, d => { for (let i = 0; i < 7; i++) { const t = Math.random() * .25; for (let j = 0; j < 3; j++) ring(d, t, rand(.3, 1), [[rand(3900, 7400), 1, .09]], .0001, 0); } }]
};
/** The sample values of one noise, brought to its proper loudness. kept: a sound that is held for len seconds and will be carried on by the next. key: semitones up, for those that are chords. (Runs without a sound card too: tests/audio.js measures it.) */
export function render(name, take = 0, len = 0, key = 0) {
  const [sec, level, , , make] = NOISE[name], d = new Float32Array(Math.round((len || sec) * SR)); make(d, take, len || sec, !!len, key);
  let y = 0, x1 = 0, e = 0, top = 1e-9; const w = Math.round(.03 * SR), z = new Float32Array(d.length); for (let i = 0; i < d.length; i++) { y = .965 * (y + d[i] - x1); x1 = d[i]; z[i] = y * y; e += z[i] - (i >= w ? z[i - w] : 0); if (e > top) top = e; }   // the loudest 30 ms, deep notes counted less, as the ear does
  const g = 10 ** (level / 20) / Math.sqrt(top / w), k = Math.min(300, d.length >> 2); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * g * 1.05) * .95; for (let i = 0; i < k; i++) d[d.length - 1 - i] *= i / k; return d;
}

// ---------------------------------------------------------------- the air of a place
/** Long loops under everything. [seconds, loudness, recipe]; the recipe may run over by half a second, which is folded back. */
const LOOP = {
  fire: [9, .075, (d, L) => { hiss(d, 0, L + .5, .9, 170, { k: 'lp', a: .001, p: .001, m: 9, md: .75 }); hiss(d, 0, L + .5, .05, 900, { q: .4, a: .001, p: .001, m: 14, md: .8 }); cracks(d, 0, L + .4, 60, .55, [700, 4200], { s: .004 }); cracks(d, 0, L + .3, 8, 1.1, [300, 1300], { s: .012 }); }],
  pot: [7, .10, (d, L) => { bubbles(d, 0, L + .5, L * 15, .7); hiss(d, 0, L + .5, .10, 420, { k: 'lp', a: .001, p: .001, m: 11, md: .8 }); }],
  /** A room full of people heard through a wall: ten throats, no words, and now and then one of them laughs. */
  crowd: [11, .12, (d, L) => { for (let k = 0; k < 10; k++) { const man = k % 2, p = man ? rand(96, 140) : rand(180, 255), v = rand(.35, 1); let t = rand(1.2); while (t < L) { const n = 4 + Math.floor(Math.random() * 7), top = rand(1.05, 1.3), laugh = Math.random() < .13; for (let i = 0; i < n && t < L; i++) { const l = laugh ? .1 : rand(.09, .22), f = p * (laugh ? 1.5 - i * .06 : lerp(top, .85, i / n) * rand(.94, 1.07)), a = pick([AH, OH, OO, EE, [560, 1500, 2500]]), b = pick([AH, OH, EE, [500, 1100, 2400]]); throat(d, t, l, v * rand(.6, 1), glide([0, f], [1, f * rand(.92, 1.06)]), hump, mouth([0, a], [1, b]), { br: laugh ? .5 : .2, q: 5 }); t += l + (laugh ? .07 : rand(.05)); } t += rand(.3, 1.7); } } let y = 0, z = 0; for (let i = 0; i < d.length; i++) { y += (d[i] - y) * .11; z += (y - z) * .11; d[i] = z; } }]
};
/** What each place sounds like, as [1998, 1958]. wind: how much; f: its pitch in Hz; whine: a gap in the window. odd: things heard now and then: [noise, seconds between, loudness 1998, loudness 1958, how fast]. */
const PLACE = {
  post: { wind: [.42, .16], f: 330, whine: .5, fire: [0, .7], crowd: [0, .34], odd: [['pipe', 6, .5, .2, 1], ['pipe', 17, .3, 0, .6], ['cup', 13, 0, .22, 1], ['giggle', 31, 0, .16, .8]] },
  snow: { wind: [.5, .34], f: 460, whine: .12, crowd: [0, .16], odd: [['rook', 11, .5, 0, 1], ['rook', 19, .3, 0, .88], ['jingle', 16, 0, .3, 1], ['snow', 23, 0, .12, .9]] },
  night: { wind: [.34, .3], f: 300, whine: .1, crowd: [0, .12], odd: [['owl', 24, .5, .5, 1], ['dog', 47, .06, .06, .8]] },
  kitchen: { wind: [.26, .1], f: 300, whine: .3, fire: [0, .75], pot: [0, .4], clocks: [0, .5], odd: [['drip', 7, .3, 0, 1], ['pipe', 13, .2, 0, .8], ['cup', 15, 0, .25, 1], ['saucepan', 41, 0, .07, 1]] },
  station: { wind: [.55, .22], f: 390, whine: .45, fire: [0, .5], crowd: [0, .3], odd: [['creak', 14, .16, 0, .7], ['pipe', 9, .3, .2, 1], ['shovel', 2.6, 0, .5, 1], ['robin', 21, .15, .3, 1]] },
  hill: { wind: [.75, .4], f: 420, whine: .55, fire: [0, .5], odd: [['rook', 14, .4, 0, .95], ['creak', 21, .1, 0, .8], ['pipe', 11, 0, .3, 1], ['owl', 33, 0, .3, 1]] }
};

// ---------------------------------------------------------------- the 8-bit voices
/** Waves drawn in 32 steps of 16 heights, like an old game console's. */
const SHAPE = { p50: i => i < 16 ? 1 : -1, p25: i => i < 8 ? 1 : -.33, p12: i => i < 4 ? 1 : -.15, tri: i => i < 16 ? i / 7.5 - 1 : 1 - (i - 16) / 7.5, soft: i => .8 * Math.sin(i * PI / 16) + .42 * Math.sin(i * PI / 8) + .30 * Math.sin(i * PI * 3 / 16) + .16 * Math.sin(i * PI / 4) + .10 * Math.sin(i * PI * 5 / 16), saw: i => 1 - i / 15.5, thin: i => Math.sin(i * PI / 16) * .25 + Math.sin(i * PI / 4) * .3 + (i < 3 ? 1 : -.1) };
const wave = (x, name) => { const v = Array.from({ length: 32 }, (_, i) => Math.round(clamp(SHAPE[name](i), -1, 1) * 7.5) / 7.5), re = new Float32Array(48), im = new Float32Array(48); for (let k = 1; k < 48; k++) for (let j = 0; j < 32; j++) { const a = PI * k * j / 16, b = PI * k * (j + 1) / 16; re[k] += v[j] * (Math.sin(b) - Math.sin(a)) / (PI * k); im[k] += v[j] * (Math.cos(a) - Math.cos(b)) / (PI * k); } return x.createPeriodicWave(re, im); };
/** f: pitch, w: wave, d: length of a syllable, gap: time between two, b: which way it bends, br: brightness, v: loudness, vib: [cents, slow 0 or fast 1], n: gravel, t: the tune their syllables follow, in semitones. */
const WHO = {
  baker: { f: 147, w: 'tri', d: .16, gap: .15, b: .82, br: 1, v: 1.5, vib: [22, 0], t: [0, 4, 3, 1, -1, -3] },           // every word is half a yawn
  amos: { f: 116, w: 'soft', d: .115, gap: .125, b: .94, br: .85, v: 1.8, vib: [38, 0], t: [0, -1, 2, 0, -3] },
  dot: { f: 392, w: 'p25', d: .046, gap: .056, b: 1.12, br: 1.3, v: 1.1, t: [0, 4, 7, 2, 5, 9, 4] },
  olddot: { f: 247, w: 'p25', d: .068, gap: .078, b: 1.05, br: .72, v: 1.15, vib: [14, 0], t: [0, 4, 7, 2, 5, 9, 4] },    // the same tune as Dot, forty years down
  posy: { f: 587, w: 'p50', d: .055, gap: .068, b: 1.05, br: 1.5, v: 1.05, t: [0, 0, 5, 0, 0, 7] },
  crisp: { f: 156, w: 'p12', d: .03, gap: .082, b: 1, br: 1.15, v: 1.7, t: [0, 0, 0, 0, 0, -2] },
  colonel: { f: 78, w: 'saw', d: .09, gap: .1, b: .88, br: .85, v: 1.45, n: .5, t: [0, 0, 3, 0, -2] },
  ada: { f: 294, w: 'p50', d: .135, gap: .12, b: 1, br: 1.15, v: 1.1, vib: [48, 0], t: [0, 4, 7, 12, 7, 4] },            // she cannot say anything without singing it
  ivy: { f: 494, w: 'p12', d: .034, gap: .064, b: .93, br: 1.45, v: 1.35, t: [0, -1, 0, -1, 3, -1] },
  vane: { f: 330, w: 'thin', d: .09, gap: .104, b: .97, br: 1, v: 1.05, vib: [60, 1], t: [5, 4, 2, 0, -3] },
  teacher: { f: 208, w: 'tri', d: .062, gap: .09, b: 1.03, br: .9, v: 1.3, t: [0, 2, 4, 2, 0, 2] },
  clara: { f: 220, w: 'soft', d: .072, gap: .084, b: .98, br: 1.05, v: 1.2, t: [0, 2, 1, 0, -2] }
};
const VOWEL = { a: [0, 1250], e: [1, 1900], i: [2.5, 2500], o: [-1, 850], u: [-2.5, 700], y: [2, 2300] }, BEND = { '\u0301': 1.3, '\u0303': 1.2, '\u0300': .8, '\u0309': .9, '\u0323': .72 };   // the Vietnamese tone marks bend the note

// ---------------------------------------------------------------- the player
class Sound {
  x = null; cur = null; want = null; place = null; years = 0; near = 0; asked = 0; gust = .4; files = new Map(); noise = new Map(); left = {}; layer = {}; said = {}; level = { music: S.music, sfx: S.sfx }; t = { gust: 0, talk: -9, pluck: -9, sting: [-9, -9], clock: [0, 0] };
  get on() { return this.x?.state === 'running'; }
  /** Semitones from F to the note this place is at home on. */
  get key() { return TRACK[this.cur?.id]?.key || 0; }
  /** Must be called from a tap or a key press the first time. */
  start() {
    if (this.x) return this.wake(); const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* only iPhones have it: sound even with the ring switch off */ }
    let x; try { x = this.x = new AC(); } catch { this.x = null; return; } const g = (v, to) => { const n = x.createGain(); n.gain.value = v; n.connect(to); return n; }, lim = x.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 4; lim.ratio.value = 14; lim.attack.value = .002; lim.release.value = .15; lim.connect(x.destination);
    this.out = g(1, lim); this.mus = g(this.level.music, this.out); this.low = g(1, this.mus); this.sfx = g(this.level.sfx, this.out); this.air = g(.8, this.sfx);
    const n = Math.round(1.7 * x.sampleRate), ir = x.createBuffer(2, n, x.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / x.sampleRate; y += (N() - y) * (.12 + .7 * Math.exp(-t * 5)); d[i] = y * Math.exp(-t * 4.6) * Math.min(1, t / .012); } let e = 0; for (const v of d) e += v * v; const k = .8 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= k; for (const [ms, a] of [[7, .30], [13, -.22], [19, .18], [29, -.13], [41, .10]]) d[Math.round((ms + c * 1.7) / 1000 * x.sampleRate)] += a; }
    this.hall = x.createConvolver(); this.hall.normalize = false; this.hall.buffer = ir; this.hall.connect(this.sfx);
    const s = x.createBufferSource(), hush = x.createBuffer(1, 1, SR); s.buffer = hush; s.connect(x.destination); s.start(0);   // iPhones open the door at the first sound that is played inside a tap
    this.wake(); for (const e of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(e, () => this.wake(), { passive: true, capture: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) x.suspend?.()?.catch?.(() => {}); else this.wake(); });
    this.wind(); setInterval(() => { try { this.tick(); } catch { /* the weather can wait */ } }, 200); this.warm(Object.keys(NOISE).filter(k => k !== 'gas' && k !== 'boil'));
    if (this.want) this.music(this.want, this.near);
  }
  wake() { const x = this.x; if (x && x.state !== 'running' && x.state !== 'closed' && !document.hidden) try { x.resume()?.catch?.(() => {}); } catch { /* the next tap will do it */ } }
  /** Makes the first take of every noise beforehand, one at a time between frames. */
  warm(list) { const k = list.shift(); if (!k) return; if (this.on && !document.hidden) this.take(k); else list.unshift(k); setTimeout(() => this.warm(list), this.on ? 45 : 400); }
  vol({ music, sfx } = {}) { if (music != null) this.level.music = clamp(+music || 0); if (sfx != null) this.level.sfx = clamp(+sfx || 0); if (!this.x) return; const t = this.x.currentTime; this.mus.gain.setTargetAtTime(this.level.music, t, .04); this.sfx.gain.setTargetAtTime(this.level.sfx, t, .04); }
  buffer(...ch) { const b = this.x.createBuffer(ch.length, ch[0].length, SR); ch.forEach((d, i) => b.getChannelData(i).set(d)); return b; }
  play(b, { vol = 1, rate = 1, pan = 0, wet = 0, at = 0, to = this.sfx, cut = 0 } = {}) {
    const x = this.x, s = x.createBufferSource(), g = x.createGain(); s.buffer = b; s.playbackRate.value = clamp(rate, .1, 8); g.gain.value = vol; s.connect(g); let e = g; const next = n => { e.connect(n); e = n; };
    if (cut) { const f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; next(f); } if (pan && x.createStereoPanner) { const p = x.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); next(p); }
    e.connect(to); if (wet) { const w = x.createGain(); w.gain.value = wet; e.connect(w); w.connect(this.hall); } s.start(at ? x.currentTime + at : 0); s.onended = () => { try { g.disconnect(); } catch { /* gone already */ } }; return s;
  }
  /** One take of a noise, never the same twice running. */
  take(name, len = 0) { const many = NOISE[name][3], up = TUNED.includes(name) ? this.key : 0, key = name + (len || '') + (up && '@' + up || ''), had = this.noise.get(key) || (this.noise.set(key, { b: [], last: -1 }), this.noise.get(key)); let i = had.b.length < many ? had.b.length : Math.floor(Math.random() * many); if (i === had.last && many > 1) i = (i + 1) % many; had.last = i; return had.b[i] ||= this.buffer(render(name, i, len, up)); }
  fx(name, o = {}) {
    if (!this.on || !Object.hasOwn(NOISE, name)) return; try {
      o ||= {}; const [sec, , wet] = NOISE[name], held = o.dur && sec && ['gas', 'boil', 'steam'].includes(name) ? Math.max(.2, Math.round(o.dur * 10) / 10) : 0; if (name === 'gas') this.soon('film');   // the kettle is the last puzzle: the film follows it
      if (name === 'whistle' && this.cur?.id === 'film') name = 'loco';                                        // in the film it is an engine that whistles, not a kettle
      const now = this.x.currentTime, v = clamp(o.vol ?? 1, 0, 2) ** .8, rate = (o.rate || 1) * (o.pitch || 1) * (NOISE[name][3] > 1 ? rand(.97, 1.03) : 1), b = this.take(name, held); if (!v) return;
      for (let i = 0, n = clamp(Math.round(o.n || 1), 1, 24); i < n; i++) this.play(b, { vol: v * (i ? rand(.88, 1) : 1), rate, pan: o.pan || 0, wet: wet * (o.wet ?? 1), at: (o.at || 0) + i * (name === 'churchbell' ? 1.9 : .3) });
      if (name === 'churchbell') { if (this.cur?.T.pair) this.t.sting = [now, now + (o.n || 1) * 1.9 - 1]; else this.t.pluck = Math.max(this.t.pluck, now - 1.4); }
    } catch { /* a noise is never worth an error */ }
  }
  /** One plucked string: the only sign in the game that the papers hang right. */
  note(midi, { vol = 1, at = 0, pan = 0, mute = 0 } = {}) {
    if (this.pend) { this.pend.sing = midi; } if (!this.on || !(midi > 20 && midi < 110)) return; try { const key = 'n' + midi + (mute ? 'm' : ''); let b = this.noise.get(key); if (!b) { const [l, r] = strand(midi, { mute: mute ? .6 : 0 }); let top = 0; for (let i = 0; i < 6000; i++) top = Math.max(top, Math.abs(l[i])); const k = .5 / top, L = l.map((v, i) => k * (v * .95 + r[i] * .16)), Q = l.map((v, i) => k * (v * .78 + r[i] * .34)); this.noise.set(key, b = this.buffer(L, Q)); }
      this.play(b, { vol: clamp(vol, 0, 1.5) * .72, at, pan, wet: .5 }); if (vol > .3) { this.t.pluck = this.x.currentTime + at; this.hush(); } } catch { /* silent */ }
  }
  /** One letter of speech. Vowels sing, consonants tick; whoever is not in the list, and the narrator, hardly make a sound. */
  voice(who, ch, loud = false) { if (!this.on || !ch) return; const p = this.pend = { who, ch, loud, sing: 0 }; queueMicrotask(() => { if (this.pend === p) this.pend = null; try { this.say(p); } catch { /* silent */ } }); }   // a note() in the same breath gives the voice its pitch
  say({ who, ch, loud, sing }) {
    const x = this.x, t = x.currentTime + .002, W = Object.hasOwn(WHO, who) ? WHO[who] : null, m = this.said[who] ||= { v: -9, c: -9, i: 0 }; if (!W) { if (t - m.c > .075) { m.c = t; this.play(this.take('tap'), { vol: .16, rate: rand(1.7, 2.1) }); } return; }
    const s = ch.normalize('NFD').toLowerCase(), c = s[0], V = VOWEL[c] || (/\d/.test(c) ? [+c % 5 - 2, 1500] : null); this.t.talk = t; this.hush(); if (t - Math.max(m.v, m.c) > .34) m.i = 0;
    if (!V) { if (t - m.c < W.gap * .9 || t - m.v < .026) return; m.c = t; const rough = 'sfxchzkt'.includes(c); this.play(this.take('scritch'), { vol: (rough ? .16 : .06) * W.v, rate: 1.9 * (W.f / 200) ** .25, cut: 5200 * W.br }).stop(t + (rough ? .03 : .016)); if (rough) return; }
    else { if (t - m.v < W.gap && !sing) return; m.v = t; m.i++; }
    const tune = W.t[(m.i || 1) % W.t.length], f = sing ? hz(sing) : W.f * 2 ** ((tune + (V ? V[0] * .5 : -3) + (loud ? 3 : 0) + rand(-.25, .25)) / 12), d = sing ? .34 : (V ? W.d : W.d * .4) * (loud ? 1.35 : 1), bend = sing ? 1 : BEND[[...s].find(k => BEND[k])] || W.b;
    const o = x.createOscillator(), peak = x.createBiquadFilter(), low = x.createBiquadFilter(), g = x.createGain(), v = .10 * W.v * (loud ? 1.4 : 1) * (V ? 1 : .3); this.waves ||= {}; o.setPeriodicWave(this.waves[W.w] ||= wave(x, W.w)); o.frequency.setValueAtTime(f, t); if (bend !== 1) o.frequency.exponentialRampToValueAtTime(f * bend, t + d);
    peak.type = 'peaking'; peak.frequency.value = V ? V[1] : 900; peak.Q.value = 1.3; peak.gain.value = 9; low.type = 'lowpass'; low.frequency.value = Math.max(f * 2.2, 2500 * W.br); low.Q.value = .4;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.setValueAtTime(v, t + d * .62); g.gain.linearRampToValueAtTime(v * .45, t + d * .82); g.gain.linearRampToValueAtTime(0, t + d);
    if (W.vib) { const [c, q] = W.vib, l = x.createOscillator(), k = x.createGain(); l.frequency.value = q ? 7.6 : 5.4; k.gain.value = c; l.connect(k); k.connect(o.detune); l.start(t); l.stop(t + d + .02); }
    if (W.n && V) this.play(this.take('snow'), { vol: .12 * W.n, rate: .62, cut: 700 }).stop(t + d); o.connect(peak); peak.connect(low); low.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + d + .02); o.onended = () => g.disconnect();
  }

  /** Music gives way: a little to a voice, a lot to the string, and to whoever asks. */
  duck(k) { this.asked = clamp(+k || 0); if (this.x) this.hush(); }
  hush() { const t = this.x.currentTime, [a, b] = this.t.sting, d = Math.max(this.asked, t - this.t.talk < .7 ? this.mem ? .25 : .5 : 0, t - this.t.pluck < 2.4 ? .85 : 0, t > a && t < b ? .6 : 0); if (d === this.held) return; this.low.gain.setTargetAtTime(1 - .82 * d, t, d > (this.held || 0) ? .09 : .55); this.held = d; }
  /** Fetches what will be wanted: a memory's music, or a piece. */
  soon(name) { if (!this.x) return; const id = PIECE[name] ?? name, T = TRACK[id]; if (MEMORY[name]) this.load('then_' + name); else if (T) this.load(T.pair ? id + '_a' : id); }
  /** A file, fetched and unpacked once. A minute of music takes 20 MB when it is unpacked, so only about four minutes are kept: the ones used last. */
  load(file) {
    let p = this.files.get(file); if (p) { this.files.delete(file); this.files.set(file, p); return p; }
    p = this.fetch(file).then(b => { if (b) p.secs = b.duration; else this.files.delete(file); this.tidy(file); return b; }); this.files.set(file, p); return p;
  }
  async fetch(file) { try { const r = await fetch(where(file)); if (!r.ok) throw 0; const raw = await r.arrayBuffer(); return await new Promise((ok, no) => { const q = this.x.decodeAudioData(raw, ok, no); q?.then?.(ok, no); }); } catch { return null; } }
  tidy(last) { const used = [last, ...Object.values(this.cur?.had || {})]; let sum = 0; for (const p of this.files.values()) sum += p.secs || 0; for (const [k, p] of this.files) { if (sum <= 240) break; if (!p.secs || used.includes(k)) continue; this.files.delete(k); sum -= p.secs; } }

  /** near: see past(). */
  music(name, near = 0) {
    const id = name ? PIECE[name] ?? name : null; this.want = id; if (this.cur && this.cur.id === id) return this.past(near); this.near = near; if (!this.x) return; const old = this.cur, T = TRACK[id]; if (!T?.bar || !old?.T.bar || old.still) return this.turn(id);
    this.load(id).then(b => { if (b && this.want === id && this.cur === old) this.turn(id, (T.bar - (this.x.currentTime - old.t0 + .12) % T.bar) % T.bar + .12); });   // one step of the way home follows another on a bar line, and one that has not begun yet gives up its place
  }
  /** From one piece to the next, in wait seconds. */
  turn(id, wait = 0) {
    const x = this.x, t = x.currentTime + wait, old = this.cur, g = v => { const n = x.createGain(); n.gain.value = v; return n; };
    if (old) {
      const away = () => { for (const s of Object.values(old.src)) try { s.stop(); } catch { /* never started */ } old.g.disconnect(); }; old.off = true;
      if (old.t0 > x.currentTime) away();   // it was waiting for its bar line and now never comes in
      else { if (!wait) old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, id === 'film' ? .12 : wait ? .25 : .6); setTimeout(away, wait * 1000 + 4500); if (old.T.pair && !old.still) this.left[old.id] = [t - old.t0, t]; }
    }
    this.cur = null; const T = TRACK[id]; if (!T) return; const been = this.left[id], back = T.pair && been && t - been[1] < 120 ? been[0] : 0;   // come back within two minutes and the tune goes on where it was
    const c = this.cur = { id, T, src: {}, buf: {}, had: {}, g: g(0), a: g(1), b: g(0), far: x.createBiquadFilter(), t0: t + (wait ? 0 : .06) - back, still: 0, up: 0 }; c.far.type = 'lowpass'; c.far.frequency.value = 800; c.a.connect(c.g); c.b.connect(c.far); c.far.connect(c.g); c.g.connect(this.low);
    this.join(c, 'a', !T.pair ? id : T.after && this.near ? T.after : id + '_a'); if (T.pair && (T.both || this.near || this.years)) this.join(c, 'b', id + '_b'); if (T.next) this.soon(T.next); this.year(); if (T.key != null) { this.warm(['reveal', 'fade']); this.stings(); }
  }
  /** One of the two years of a piece, fetched and set going in time with the other. */
  join(c, k, file) { if (c.off || c.had[k] === file) return; c.had[k] = file; this.load(file).then(b => { if (!b) { if (c.had[k] === file) delete c.had[k]; } else if (!c.off && c.had[k] === file) { c.buf[k] = b; this.run(c, k); this.year(); } }); }
  run(c, k) {
    const x = this.x, b = c.buf[k], L = c.T.L, s = x.createBufferSource(), at = Math.max(x.currentTime + .03, c.t0), p = at - c.t0; s.buffer = b; s.connect(c[k]);
    if (L && b.duration > L + .1) { s.loop = true; s.loopStart = HEAD - .05; s.loopEnd = HEAD - .05 + L; s.start(at, HEAD - .05 + (p + .05) % L); } else { if (L) s.loop = true; else if (p > b.duration - HEAD) return; s.start(at, HEAD + p % b.duration); if (!L) s.onended = () => { if (this.cur === c && !c.off) c.over = true; }; }
    try { c.src[k]?.stop(at); } catch { /* it had not begun */ } c.src[k] = s; if (!c.up) { c.up = 1; c.g.gain.setValueAtTime(0, at); c.g.gain.linearRampToValueAtTime(1, at + (p > .5 ? .7 : c.T.pair ? .25 : .02)); }
  }
  /** From the top again, at that second: after a rest, or after a memory. */
  again(c, at) { c.still = 0; c.up = 0; c.t0 = at; c.g.gain.cancelScheduledValues(0); c.g.gain.setTargetAtTime(0, this.x.currentTime, .08); for (const k in c.buf) this.run(c, k); }
  /** Three times round, and then the music has nothing to say for twenty or thirty seconds. There is the wind, and the clock. */
  rest(t) {
    const c = this.cur; if (!(c?.T.pair || c?.T.bar) || !c.up || this.mem) return; const end = c.t0 + (c.T.rounds || 3) * c.T.L; if (c.still) { if (t > c.still) this.again(c, t + .1); return; }
    if (t > end - 1.6) { c.still = Math.max(t, end) + rand(20, 30); c.g.gain.cancelScheduledValues(t); c.g.gain.setTargetAtTime(0, Math.max(t, end - 1.1), .4); }
  }
  /** How much of the old band comes through the wall here: nothing until the memory of the place has been seen, and more as the evening goes on. */
  past(k) { this.near = clamp(+k || 0); const c = this.cur; if (!c?.T.pair) return; if (this.near) { this.join(c, 'b', c.id + '_b'); if (c.T.after) this.join(c, 'a', c.T.after); } this.year(); }
  /** A few notes in the key of the place, played by people, at seconds from now. The room's music makes way. */
  sting(name, { at = 0 } = {}) {
    if (!this.on || this.mem || !Object.hasOwn(STING, name)) return; const x = this.x, t0 = x.currentTime + at, [from, len] = STING[name];
    this.stings().then(b => { if (!b || this.mem) return; const t = Math.max(x.currentTime + .02, t0), s = x.createBufferSource(); s.buffer = b; s.connect(this.mus); s.start(t, from, len); this.t.sting = [t - .12, t + len * .6]; });
  }
  stings() { const k = 'sting_' + this.key; let p = this.noise.get(k); if (!p) { p = this.fetch(k); this.noise.set(k, p); p.then(b => b || this.noise.delete(k)); } return p; }
  /** The touch: the room's music stops to listen and the memory's own begins. False if the memory has none; then the room's 1958 will do. */
  recall(name) {
    if (!this.on || !MEMORY[name]) return false; this.forget(.2); const x = this.x, m = this.mem = { name, t0: x.currentTime + .04, g: x.createGain(), src: [], cut: Array.isArray(MEMORY[name]) ? MEMORY[name] : null, buf: null }; this.solo = true; m.g.connect(this.low); this.year();
    if (this.cur?.T.after) this.load(this.cur.T.after); this.load('then_' + name).then(b => { if (!b || this.mem !== m) return; m.buf = b; if (!m.src.length) this.enter(m, m.cut?.[0] || [HEAD, b.duration - HEAD], m.t0); }); return true;
  }
  /** Line i begins. What the music was doing dies away, and this line's own take comes in. */
  cue(i) { const m = this.mem, c = m?.cut?.[i + 1]; if (!c || !m.buf) return; const t = this.x.currentTime; for (const [, g] of m.src) g.gain.setTargetAtTime(0, t, .1); this.enter(m, c, t + .02); }
  /** One take of a memory, from that second of its file on, late if the file was late. */
  enter(m, [from, len], t0) { const x = this.x, at = Math.max(x.currentTime + .02, t0), p = at - t0; if (p > len - 1) return; const s = x.createBufferSource(), g = x.createGain(); s.buffer = m.buf; s.connect(g); g.connect(m.g); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + (p > .3 ? .5 : .02)); s.start(at, from + p, len - p); m.src.push([s, g]); }
  /** Seconds into the play, by the music, as it is heard; null when there is nothing to go by. */
  at() { const m = this.mem, x = this.x; return m && this.on ? x.currentTime - m.t0 - LEAD - Math.min(.3, x.outputLatency || 0) : null; }
  forget(secs = 1) { const m = this.mem; if (!m) return; this.mem = null; const t = this.x.currentTime; m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(0, t, secs / 3); setTimeout(() => { for (const [q] of m.src) try { q.stop(); } catch { /* it is over */ } m.g.disconnect(); }, secs * 2200); this.year(); if (this.cur?.T.pair && this.cur.up) this.again(this.cur, t + secs + .8); }   // and the room begins its tune again from the top
  /** How far we are from 1998 (0) to 1958 (1): the same bar of the same tune, other players. */
  then(k) { k = clamp(+k || 0); if (k === this.years || Math.abs(k - this.years) < .02 && k > 0 && k < 1) return; this.years = k; if (!this.x) return; const c = this.cur; if (k && c?.T.pair && !this.mem) this.join(c, 'b', c.id + '_b'); this.year(); this.breathe(.25); }
  year() {
    const c = this.cur; if (!c) return; const t = this.x.currentTime, own = !!this.mem, k = !c.T.pair || !c.src.b ? 0 : !c.src.a ? 1 : this.years; if (!this.years && !own) this.solo = false;   // solo: a memory that had its own music goes straight back to 1998
    const now = own ? 0 : Math.cos(k * PI / 2), then = own ? 0 : Math.max(this.solo ? 0 : Math.sin(k * PI / 2), c.T.pair ? this.near : 0); c.a.gain.setTargetAtTime(now, t, own ? .22 : .1); c.b.gain.setTargetAtTime(then, t, own ? .22 : this.years ? .1 : .5); c.far.frequency.setTargetAtTime(this.solo ? 1100 : 1100 * 18 ** k, t, .15);
  }

  amb(name) { this.place = name && Object.hasOwn(PLACE, name) ? PLACE[name] : null; if (this.x) this.breathe(1.1); }
  /** The wind is alive: two filters over one stretch of noise, pushed about by gusts. */
  wind() {
    const x = this.x, L = 5, d = new Float32Array((L + .5) * SR); for (let i = 0; i < d.length; i++) d[i] = N() * .5; const b = this.buffer(fold(d, L)), s = x.createBufferSource(), W = this.W = { f: x.createBiquadFilter(), w: x.createBiquadFilter(), g: x.createGain(), v: x.createGain() }; s.buffer = b; s.loop = true;
    W.f.type = 'lowpass'; W.f.frequency.value = 300; W.f.Q.value = .9; W.w.type = 'bandpass'; W.w.frequency.value = 800; W.w.Q.value = 11; W.g.gain.value = W.v.gain.value = 0; s.connect(W.f); s.connect(W.w); W.f.connect(W.g); W.w.connect(W.v); W.g.connect(this.air); W.v.connect(this.air); s.start();
  }
  /** Brings every layer of the place to where it belongs, within about tau seconds. */
  breathe(tau) {
    const p = this.place, k = this.years, t = this.x.currentTime, of = q => p?.[q] ? lerp(p[q][0], p[q][1], k) : 0, w = of('wind'), G = this.gust; this.W.g.gain.setTargetAtTime(w * (.24 + .40 * G), t, tau); this.W.v.gain.setTargetAtTime(w * (p?.whine || 0) * G * G * .34, t, tau); this.W.f.frequency.setTargetAtTime((p?.f || 300) * (.6 + .75 * G), t, tau); this.W.w.frequency.setTargetAtTime((p?.f || 300) * (1.9 + .9 * G), t, tau);
    for (const q in LOOP) { const v = of(q); if (v < .004 && !this.layer[q]) continue; (this.layer[q] ||= this.loop(q)).gain.setTargetAtTime(v, t, tau); }
  }
  loop(q) { const [L, level, make] = LOOP[q], g = this.x.createGain(); g.gain.value = 0; g.connect(this.air); setTimeout(() => { try { const d = new Float32Array(Math.round((L + .5) * SR)); make(d, L); let e = 0; for (const v of d) e += v * v; const k = level / Math.sqrt(e / d.length); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k); const s = this.x.createBufferSource(); s.buffer = this.buffer(fold(d, L)); s.loop = true; s.connect(g); s.start(0, Math.random() * L); } catch { /* without it, then */ } }, 30); return g; }
  tick() {
    if (!this.on) return; const t = this.x.currentTime, p = this.place, k = this.years; this.hush(); this.rest(t); if (t > this.t.gust) { this.t.gust = t + rand(1.4, 4.5); this.gust = Math.random() ** 1.3; this.breathe(1.1); } if (!p) return;
    for (const [name, every, now, then, rate] of p.odd) { const v = lerp(now, then, k); if (v > .02 && Math.random() < .2 / every) this.play(this.take(name), { vol: v, rate: rate * rand(.93, 1.07), pan: rand(-.7, .7), wet: NOISE[name][2] + .15, to: this.air, cut: name === 'giggle' || name === 'dog' ? 900 : 0 }); }
    if (p.clocks) { const v = lerp(...p.clocks, k); [.5, .531].forEach((every, i) => { const T = this.t.clock; if (T[i] < t) T[i] = t + every * Math.random(); while (T[i] < t + .4) { if (v > .02) this.play(this.take('tick'), { vol: v * (i ? .7 : .55), rate: i ? .84 : 1.12, pan: i ? .55 : -.55, wet: .1, at: T[i] - t, to: this.air }); T[i] += every; } }); }   // two clocks in one kitchen, and they do not agree
  }
}
export const A = new Sound();
/** Everything there is, for the test page. */
export const ALL = { fx: Object.keys(NOISE), voices: [...Object.keys(WHO), '*'], music: Object.keys(TRACK), rooms: PIECE, places: Object.keys(PLACE), track: TRACK };
