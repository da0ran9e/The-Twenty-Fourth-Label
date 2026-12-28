// Scene b: dawn on Christmas Day. Everybody digs, the smallest one beats time, and the wall of snow gets lower until the light comes over it.
import { clamp, ease, seeded, TAU } from '../../util.js';
import { digger } from '../plays/dig.js';
import { villager, PAPER } from '../crowd.js';
import * as who from '../people.js';
import { toStage, salute } from '../acts.js';
import { puff, lantern } from '../props.js';
import { sheet } from '../stage.js';
import { curve } from '../cut.js';
import { BEATS as B, STROKE } from './beats.js';
import { postCap } from './dress.js';
import { Flakes, Vapour, fade, fibres, glow, ring } from './paint.js';

const seg = (t, a, b) => ease(clamp((t - a) / (b - a)));
export const ENGINE = new Path2D(curve('0,-60! 0,-76! 8,-76! 8,-90! 12,-90! 12,-150! 18,-157! 30,-157! 30,-188! 24,-191! 24,-198! 49,-198! 49,-191! 43,-188! 43,-157! 84,-157! 84,-170 93,-181 102,-170 102,-157! 150,-157! 150,-208! 141,-208! 143,-216! 238,-216! 240,-208! 230,-208! 230,-60! 240,-60! 240,-44! 8,-44! 8,-60!') + [[42, -19, 19], [98, -31, 31], [166, -31, 31]].map(([x, y, r]) => `M${x + r},${y}A${r},${r},0,1,1,${x - r},${y}A${r},${r},0,1,1,${x + r},${y}Z`).join(''));
const CAB = new Path2D(curve('162,-198! 184,-198! 184,-164! 162,-164!|194,-198! 218,-198! 218,-164! 194,-164!'));
/** The same far sheet twice, by night and by morning; one is laid over the other. */
const sky = (S, c) => S.layer({ x: -420, y: -520, w: 840, h: 640, px: .8, f: .16, paint(g) { g.fillStyle = fade(g, 0, -500, 0, 60, ...c.sky); g.fillRect(-420, -520, 840, 640); if (c.sun) { g.fillStyle = ring(g, 150, -70, 330, [0, 'rgba(255,246,214,1)'], [.12, 'rgba(255,226,170,.95)'], [.45, 'rgba(255,176,140,.5)'], [1, 'rgba(255,150,140,0)']); g.fillRect(-420, -520, 840, 640); } else { const r = seeded(6); g.fillStyle = '#dfe9ff'; for (let i = 0; i < 90; i++) { g.globalAlpha = r() * .8; g.beginPath(); g.arc(-420 + r() * 840, -510 + r() * 260, .5 + r() * .8, 0, TAU); g.fill(); } g.globalAlpha = 1; } fibres(g, -420, -520, 840, 640, 420, 8, .06); } });
const hills = (S, c) => S.layer({ x: -560, y: -330, w: 1120, h: 460, px: 1, f: .45, paint(g) {
  const ridge = (y, amp, seed, col) => { const r = seeded(seed), a = r() * 6, b = r() * 6; g.beginPath(); g.moveTo(-560, 130); for (let x = -560; x <= 560; x += 8) g.lineTo(x, y - Math.sin(x * .0062 + a) * amp - Math.sin(x * .017 + b) * amp * .35 - (x > 150 ? (x - 150) * .16 : 0)); g.lineTo(560, 130); g.fillStyle = col; g.fill(); }; ridge(-120, 30, 3, c.h1); ridge(-84, 22, 8, c.h2);
  // the village on its hill, lamps still lit
  g.fillStyle = c.h3; const r = seeded(15); for (let i = 0; i < 9; i++) { const x = -330 + i * 27 + r() * 8, y = -112 - Math.sin(i * .4) * 26, w = 15 + r() * 8, h = 13 + r() * 8; g.fillRect(x, y - h, w, h + 30); g.beginPath(); g.moveTo(x - 2, y - h); g.lineTo(x + w / 2, y - h - 10); g.lineTo(x + w + 2, y - h); g.fill(); g.fillRect(x + 2, y - h - 12, 3, 9); } g.beginPath(); g.moveTo(-226, -136); g.lineTo(-226, -176); g.lineTo(-219, -200); g.lineTo(-212, -176); g.lineTo(-212, -136); g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = '#ffd98a'; g.fillRect(-326 + i * 27 + (i * 5 % 7), -119 - Math.sin(i * .4) * 26, 3.4, 4.4); }
  ridge(-46, 10, 5, c.h4); fibres(g, -560, -330, 1120, 460, 300, 3, .06);
} });
const ground = (S, c) => S.layer({ x: -480, y: -34, w: 1060, h: 330, px: 1, f: 1, paint(g) { g.beginPath(); g.moveTo(-480, 300); g.lineTo(-480, -12); const r = seeded(9); for (let x = -480; x <= 580; x += 22) g.quadraticCurveTo(x + 11, -10 - r() * 9, x + 22, -9 - r() * 4); g.lineTo(580, 300); g.fillStyle = fade(g, 0, -20, 0, 200, ...c.snow); g.fill(); g.strokeStyle = c.rail; g.lineWidth = 3; g.beginPath(); g.moveTo(-480, 30); g.lineTo(580, 30); g.moveTo(-480, 46); g.lineTo(580, 46); g.stroke(); g.lineWidth = 5; g.globalAlpha = .5; g.beginPath(); for (let x = -470; x < 580; x += 34) { g.moveTo(x + 5, 26); g.lineTo(x - 5, 51); } g.stroke(); g.globalAlpha = 1; } });
const NIGHT = { sky: [[0, '#101d42'], [.45, '#2f4c86'], [.78, '#7286b4'], [1, '#c79fae']], h1: '#4a66a0', h2: '#3a5389', h3: '#22335f', h4: '#6d88b9', snow: [[0, '#a9bfe0'], [.3, '#7089b8'], [1, '#26365f']], rail: '#33456f' };
const DAWN = { sun: 1, sky: [[0, '#5a78b8'], [.4, '#c9a0b8'], [.7, '#ffb49a'], [1, '#ffdf9e']], h1: '#c98fa6', h2: '#a7728f', h3: '#5d3f62', h4: '#f0b6ac', snow: [[0, '#ffe2cf'], [.3, '#eaa9a6'], [1, '#76506f']], rail: '#7a5470' };

export function sceneB(S) {
  const F = S.F, t0 = B.dawn, end = B.pinkLight, L = [sky(S, NIGHT), hills(S, NIGHT), ground(S, NIGHT)], M = [sky(S, DAWN), hills(S, DAWN), ground(S, DAWN)], flakes = new Flakes(70, [-420, -400, 840, 420], { wind: -14 }), steam = new Vapour('255,230,220', { rise: 46, wind: -40, grow: 60, size: 20, life: 3.4, a: .55 }), clods = puff(9, { g: 520, life: 1.1, size: 2, ink: '#dce7f7' }), lamp = lantern();
  // near the front: people we know
  const crew = [['baker', -226, 0], ['colonel', -156, .04], ['crisp', -70, .02]].map(([n, x, o]) => { const p = digger(who[n](), { x, '@hat': null, seed: x }, t0 + o, STROKE * 2); if (n === 'crisp') who.birdHat(p); else who.paperHat(p, n === 'baker' ? 'crown' : 'boat', n === 'baker' ? 'red' : 'blue'); S.cast.push(p); return p; });
  const posy = who.paperHat(S.puppet('posy', { x: -268, F: [28, 52, 8], B: [28, 52, 8], seed: 4 }, { drum: true }), 'crown', 'gold'), pony = S.puppet('pony', { x: 128, size: .92, nk: 6, hd: 6, lid: .8 }), cart = S.puppet('cart', { x: -4, size: .92 }, { load: 2 }), dot = postCap(S.puppet('dot', { x: 266, face: 1, F: [104, 16, 0], B: [6, 20, 0], seed: 8 })); dot.key(-9, .001, { '@pcap': undefined, '@pband': undefined, '@pbadge': undefined }); S.cast.push(clods);
  posy.key(t0, .3, { walk: 1 }).key(t0, end - t0, { x: 64 }, 'l').key(end - .3, .3, { walk: 0 }); posy.lag = 0; posy.extra.push((v, t) => { const q = (t - t0) / STROKE, u = ((q % 1) + 1) % 1, on = t < end, h = on ? Math.max(0, Math.sin(Math.min(1, u * 1.15) * Math.PI)) ** .7 : 0; posy.up = Math.floor(q) % 2 ? [h, .25] : [.25, h]; v.head += on ? 3 - h * 6 : 0; }); for (const [c, i] of [['F', 0], ['B', 1]]) posy.key(t0 - 1, .001, { [c]: q => [28 + (q.up?.[i] || 0) * 46, 52, 8] }, 'h'); posy.seq(end, [.05, .3, { F: [150, 14, 0], B: [40, 60, 0], head: -16 }, 'b']);
  for (let k = 0; k * STROKE < end - t0; k++) { S.fx(t0 + k * STROKE, 'boom', { vol: k % 2 ? .22 : .34 }); if (k % 2) S.fx(t0 + k * STROKE + .1, 'snow', { vol: .3 }); }
  // the far line: three neighbours cut out in eight poses each and shown one after another
  const N = 8, cells = []; for (let n = 0; n < 3; n++) for (let i = 0; i < N; i++) S.job(() => { const c = sheet(210 * 1.2, 240 * 1.2), g = c.getContext('2d'); g.scale(1.2, 1.2); g.translate(90, 226); const p = who.paperHat(digger(villager([5, 13, 46][n], { child: false }), { '@hat': null }, 0, 1), PAPER[n]); p.digs = true; for (let j = 0; j < 14; j++) p.update(i / N + 3, .05); p.draw(g, { ink: ['#2b3d6b', '#31457a', '#263762'][n], gap: .9, line: .5, snow: '#c6d6ee' }); cells[n * N + i] = c; });
  const wall = t => { const u = clamp((t - t0) / (end - t0)), step = Math.floor(u * 7) / 7, h = 236 - 116 * (step + (u - step) * .25), fall = clamp((t - end + .15) / .9); return h * (1 - fall * fall * .8); };
  S.fx(end - .15, 'thud'); S.fx(end, 'reveal', { vol: .5 }); S.fx(B.whistle, 'whistle'); S.fx(B.whistle + .3, 'steam', { vol: .6 });
  // the light: everyone stops
  dot.seq(end, [0, .35, { F: [150, 20, 0], head: -10 }], [.9, .5, { F: toStage(290, -138, 200), body: -4 }], [1.9, .3, { F: [160, 10, 0], B: [150, 16, 0], hy: -2 }, 'b']); pony.seq(end + .2, [0, .5, { nk: -10, hd: -10, lid: .2, ear: 10 }], [1.6, .3, { lid: 1 }], [2.1, .3, { lid: .6 }]); crew[1].seq(end + .5, [0, .3, { B: salute }]); crew[2].seq(end + .8, [0, .3, { head: 18 }]);
  const train = { x: 560 }, hang = { draw(g) { const [x, y] = dot.point('flapF', -2, -50); g.save(); g.translate(x, y); g.rotate(Math.sin(F.t * 2.6) * .1); g.fillStyle = '#160b0b'; g.fill(lamp.p); g.fillStyle = '#ffe9ae'; g.fill(lamp.holes); g.restore(); } };
  posy.halo = dot.halo = 1.3;
  return {
    dark: .5, base: [[-60, -150, 262], [10, -122, 560]], cam: [[t0 - 1, .1, [-214, -92, 176], [-150, -104, 330]], [t0 + 1.2, 3, [-140, -140, 240], [-80, -118, 500]], [t0 + 3.4, 5, [96, -150, 262], [84, -122, 540], 'io'], [end - .2, 2.6, [258, -156, 272], [190, -128, 570]]],
    update(t, dt) {
      flakes.update(t, dt); for (const [i, p] of crew.entries()) { p.calm = seg(t, end + i * .1, end + .5 + i * .1); if (p.was < .55 && p.u >= .55 && p.calm < .1) clods.go(t, p.v.x - 4, -178, -70, -120, 40, 7); p.was = p.u; }
      if (Math.floor((t - t0) / (end - t0) * 7) !== this.k && t < end) { this.k = Math.floor((t - t0) / (end - t0) * 7); clods.go(t, 322, -wall(t), -60, -40, 90, 12); } if (t > end - .15 && !this.fell) { this.fell = true; clods.go(t, 330, -100, -90, -150, 170, 40); }
      train.x = 540 - 206 * ease(clamp((t - end - .6) / 2.9)); if (t > end) { steam.stream(t, dt, 9, train.x + 36, -200, -10, -70, 1.3); steam.stream(t, dt * .6, 9, train.x + 6, -40, -90, -8, 1); }
    },
    draw(g, t) {
      const p = seg(t, end - 1.4, end + 1.1), k = Math.floor((((t - t0) / STROKE / 2) % 1 + 1) % 1 * N); L[0].draw(g); M[0].draw(g, p); L[1].draw(g); M[1].draw(g, p);
      F.view(g, .72); for (let i = 0; i < 15; i++) { const x = -330 + i * 44, n = i % 3, c = cells[n * N + (t < end ? (k + (i % 2)) % N : 7)]; if (c) g.drawImage(c, x - 63, -168, 147, 168); if (i % 3 === 1) { g.strokeStyle = '#1f2c52'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 24, -4); g.lineTo(x + 24, -148); g.lineTo(x + 34, -148); g.stroke(); g.fillStyle = '#ffeab0'; g.fillRect(x + 31, -143, 6, 9); glow(g, x + 34, -138, 40, '255,206,120', .75 * (1 - p * .6)); glow(g, x + 34, -30, 60, '255,190,110', .22 * (1 - p), true, 24); } }
      F.view(g); glow(g, 340, -90, 330, '255,170,120', p * .5); if (t > end) { g.save(); g.translate(train.x, -4); g.fillStyle = '#2b1a2c'; g.fill(ENGINE); g.fillStyle = '#ffd98a'; g.fill(CAB); g.beginPath(); g.arc(5, -104, 9, 0, TAU); g.fill(); glow(g, 3, -104, 46, '255,240,196', .8); g.restore(); } steam.draw(g, t);
      const h = wall(t); if (h > 8) { g.beginPath(); g.moveTo(640, 20); g.lineTo(286, 20); g.bezierCurveTo(300, -h * .2, 296, -h * .6, 320, -h * .82); g.bezierCurveTo(336, -h * 1.02, 370, -h * .98, 396, -h * 1.06); g.bezierCurveTo(440, -h * 1.16, 500, -h, 640, -h * 1.1); g.fillStyle = fade(g, 0, -h, 0, 10, [0, p > .5 ? '#ffe9da' : '#dbe7f8'], [.3, p > .5 ? '#f2bdb4' : '#a4b9dd'], [1, '#6c83b3']); g.fill(); }
      L[2].draw(g); M[2].draw(g, p); F.view(g); glow(g, dot.v.x + 30, -140, 60, '255,206,120', .5 * (1 - p * .7));
      const mix = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * p))})`, tint = { red: '#d8492f', blue: '#4f86c9', gold: '#f2b93f', crown: '#e0523a', bird: '#1a0d0b', cap: '#3563a6' }; F.actors([cart, pony, ...crew], { ink: mix([22, 28, 56], [74, 36, 50]), tint }); F.actors([dot, hang, posy, clods], { tint, shade: a => { F.view(a); glow(a, 320, -120, 420, '255,120,90', .42 * p); glow(a, 0, -260, 420, '90,130,220', .16 * (1 - p)); } });
      F.view(g, 1.1); flakes.draw(g, .85 - .35 * p); if (p > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,150,110,${.13 * p})`; g.fillRect(0, 0, F.W, F.H); g.globalCompositeOperation = 'source-over'; }
    }
  };
}
