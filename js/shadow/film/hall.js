// The post office at night, painted on five sheets, and the sixty people in it.
import { TAU, seeded, clamp } from '../../util.js';
import { Extra } from '../extra.js';
import { stand, hush, laugh } from '../crowd.js';
import { shut } from '../acts.js';
import { curve } from '../cut.js';
import { sheet } from '../stage.js';
import * as who from '../people.js';
import { chain, cutout, fade, fibres, glow, ring } from './paint.js';

export const CLOCK = [0, -250, 25];
/** The far wall: pigeon-holes, all empty at last, lamps, paper chains, and a half-moon window full of night. */
export const wall = S => S.layer({ x: -430, y: -470, w: 860, h: 480, px: 1.5, f: .8, paint(g) {
  g.fillStyle = '#4a2110'; g.fillRect(-430, -470, 860, 480); g.fillStyle = ring(g, 0, -178, 400, [0, '#ffdc92'], [.22, '#f6b659'], [.5, '#c8742f'], [.78, '#7c3a18'], [1, '#43200f']); g.fillRect(-430, -470, 860, 480);
  for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.fillStyle = 'rgba(110,48,18,.42)'; g.fillRect(58, -262, 330, 270); for (let i = 0; i < 13; i++) for (let j = 0; j < 7; j++) { g.fillStyle = (i * 5 + j * 3) % 11 ? 'rgba(255,196,110,.34)' : 'rgba(255,226,160,.6)'; g.fillRect(62 + i * 25, -258 + j * 25, 21, 20.6); } g.fillStyle = 'rgba(84,34,14,.75)'; g.fillRect(50, -270, 340, 8); g.restore(); }
  // roof timbers and the window under the gable
  g.save(); g.beginPath(); g.arc(0, -330, 50, Math.PI, TAU); g.closePath(); g.fillStyle = fade(g, 0, -380, 0, -330, [0, '#1d3a6b'], [1, '#6f9bd0']); g.fill(); g.clip(); const r = seeded(4); g.fillStyle = '#eef5ff'; for (let i = 0; i < 70; i++) { g.globalAlpha = .4 + r() * .6; g.beginPath(); g.arc(-50 + r() * 100, -380 + r() * 52, .5 + r() * 1.3, 0, TAU); g.fill(); } g.restore();
  g.strokeStyle = '#4b2110'; g.lineWidth = 3; g.beginPath(); for (let a = 1; a < 6; a++) { g.moveTo(0, -330); g.lineTo(Math.cos(Math.PI + a * Math.PI / 6) * 50, -330 + Math.sin(Math.PI + a * Math.PI / 6) * 50); } g.moveTo(-26, -330); g.arc(0, -330, 26, Math.PI, TAU); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(0, -330, 52, Math.PI, TAU); g.closePath(); g.stroke();
  cutout(g, '-430,-300! 0,-446! 430,-300! 430,-318! 0,-464! -430,-318!', '#3c1a0d'); cutout(g, '-430,-290! 430,-290! 430,-281! -430,-281!', '#4a200f'); for (const x of [-210, 210]) cutout(g, `${x - 5},-290! ${x + 5},-290! ${x + 5},-392! ${x - 5},-392!`, '#43200f');
  chain(g, [[-300, -284], [-150, -282], [-62, -284]], 3); chain(g, [[62, -284], [150, -282], [300, -284]], 7); chain(g, [[-210, -352], [-52, -336]], 5); chain(g, [[52, -336], [210, -352]], 9);
  // two lamps on long flexes
  for (const x of [-92, 92]) { g.fillStyle = 'rgba(255,214,140,.16)'; g.beginPath(); g.moveTo(x - 14, -226); g.lineTo(x + 14, -226); g.lineTo(x + 120, 10); g.lineTo(x - 120, 10); g.fill(); g.strokeStyle = '#3c1a0d'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, -284); g.lineTo(x, -244); g.stroke(); cutout(g, `${x - 4},-246! ${x + 4},-246! ${x + 7},-240! ${x + 24},-227! ${x + 25},-223! ${x - 25},-223! ${x - 24},-227! ${x - 7},-240!`, '#2f4a37'); g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(x, -221, 6, 0, TAU); g.fill(); }
  fibres(g, -430, -470, 860, 480, 900, 5, .09);
} });
/** The counter and the floor in front of it. */
export const counter = S => S.layer({ x: -330, y: -100, w: 660, h: 250, px: 2.4, f: 1, paint(g) {
  g.fillStyle = fade(g, 0, 0, 0, 150, [0, '#7a3f1a'], [.25, '#54290f'], [1, '#1c0c07']); g.fillRect(-330, -4, 660, 154); g.strokeStyle = 'rgba(30,12,6,.5)'; g.lineWidth = .8; for (let i = -14; i < 15; i++) { g.beginPath(); g.moveTo(i * 24, -4); g.lineTo(i * 58, 150); g.stroke(); } g.fillStyle = 'rgba(255,200,120,.16)'; g.beginPath(); g.ellipse(0, 26, 190, 34, 0, 0, TAU); g.fill();
  g.fillStyle = fade(g, 0, -95, 0, 0, [0, '#8c4c20'], [1, '#54290f']); g.fillRect(-182, -92, 364, 92); g.fillStyle = 'rgba(255,196,110,.2)'; g.beginPath(); g.ellipse(4, -92, 130, 60, 0, 0, Math.PI); g.fill(); for (let i = -3; i < 3; i++) { g.strokeStyle = 'rgba(42,18,8,.65)'; g.lineWidth = 1.4; g.strokeRect(i * 60 + 6, -78, 48, 62); g.strokeStyle = 'rgba(255,196,110,.22)'; g.lineWidth = .8; g.strokeRect(i * 60 + 7.6, -76.4, 48, 62); }
  g.fillStyle = '#3a1a0c'; g.fillRect(-190, -97, 380, 6.4); g.fillStyle = 'rgba(255,214,140,.5)'; g.fillRect(-190, -97, 380, 1); g.fillStyle = '#33160a'; g.fillRect(-184, -6, 368, 6); fibres(g, -190, -97, 380, 97, 160, 8, .07);
} });
export function clock(g, t, late, strike) {
  const [x, y, R] = CLOCK, hand = (a, L, w) => { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-w, 4); g.lineTo(-w * .7, -L + 3); g.lineTo(0, -L); g.lineTo(w * .7, -L + 3); g.lineTo(w, 4); g.fill(); g.restore(); };
  g.save(); g.translate(x, y); glow(g, 0, 0, 74, '255,226,150', .5 + strike * .5); g.fillStyle = '#3a1a0d'; g.beginPath(); g.arc(0, 0, R + 4.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-11, 18); g.lineTo(11, 18); g.lineTo(9, 58); g.lineTo(0, 65); g.lineTo(-9, 58); g.fill(); g.fillStyle = '#c67a32'; g.fillRect(-6, 32, 12, 24); g.save(); g.beginPath(); g.rect(-6, 30, 12, 26); g.clip(); g.rotate(Math.sin(t * Math.PI) * .09); g.fillStyle = '#ffe2a0'; g.fillRect(-.5, 0, 1, 48); g.beginPath(); g.arc(0, 48, 4.2, 0, TAU); g.fill(); g.restore();
  g.fillStyle = '#fff2cd'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.fillStyle = '#2a120a'; for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * TAU / 60); if (i % 5) g.fillRect(-.22, -R + 1.6, .44, 1.6); else g.fillRect(i % 15 ? -.55 : -.95, -R + 1.6, i % 15 ? 1.1 : 1.9, 4.6); g.restore(); }
  hand(-late * TAU / 720, R * .58, 1.6); hand(-late * TAU / 60, R * .86, 1.05); g.beginPath(); g.arc(0, 0, 2.1, 0, TAU); g.fill(); g.restore();
}
/** A parcel on the counter with a lid that opens. */
export const box = { x: 5, y: -95, w: 36, h: 25, open: 0, draw(g, t) {
  const { x, y, w, h, open } = this; g.save(); g.translate(x, y); glow(g, 0, -h * .6, 60, '255,206,120', .35 + open * .5); if (open > .02) { g.save(); g.translate(w / 2 + 1, -h); g.rotate(open * 1.9); g.fillStyle = '#7c4a20'; g.fillRect(-w - 2, -6, w + 2, 6); g.restore(); } g.fillStyle = fade(g, 0, -h, 0, 0, [0, '#cf9250'], [1, '#93592a']); g.fillRect(-w / 2, -h, w, h); if (open < .02) { g.fillStyle = '#dba262'; g.fillRect(-w / 2 - 1.4, -h - 6, w + 2.8, 7); } g.strokeStyle = '#5a2c12'; g.lineWidth = .9; g.beginPath(); g.moveTo(-6, open < .02 ? -h - 6 : -h); g.lineTo(-6, 0); g.moveTo(-w / 2, -h * .45); g.lineTo(w / 2, -h * .45); g.stroke();
  if (open < .02) { g.beginPath(); g.ellipse(-10, -h - 8.4, 4.4, 2.2, .4, 0, TAU); g.ellipse(-2, -h - 8.4, 4.4, 2.2, -.4, 0, TAU); g.stroke(); } g.restore(); } };
const RED = ['#e4553a', '#f8c852', '#74b060', '#6ca4dc', '#f09aa4', '#fff1d2'], SHAPE = ['-11,0! -13,-13! -7,-8! -4,-16! 0,-8! 4,-16! 7,-8! 13,-13! 11,0!', '-16,0! -10,-6! -3,-6! 0,-15! 3,-6! 10,-6! 16,0!', '-8,0! 0,-26! 8,0!', '-14,0! -8.6,-1.8! -8.6,-8 -4,-12 4,-12 8.6,-8 8.6,-1.8! 14,0!'].map(s => new Path2D(curve(s)));
/** Hats in the air: up, over and down again, some of them slowly. */
export function hats(t0) { const r = seeded(21), all = Array.from({ length: 34 }, (_, i) => { const x = (i / 33 - .5) * 440 + (r() - .5) * 20, s = i % 4; return { x, y: -165 - r() * 24, t: t0 + Math.abs(x - 98) / 700 + r() * .5, vx: (r() - .5) * 60, vy: -250 - r() * 170, w: (r() - .5) * 9, s, c: s === 3 ? '#3b1a0e' : RED[Math.floor(r() * 6)], k: .9 + r() * .4, q: r() * 6, back: r() < .62 }; });
  return { draw(g, t, back) { for (const h of all) { if (h.back !== back) continue; const a = t - h.t; if (a < 0 || a > 5) continue; const top = -h.vy / 330, fall = Math.max(0, a - top), y = h.y + (fall ? h.vy * top / 2 + 95 * fall * (1 - Math.exp(-fall * 1.3)) + 20 * fall * fall : h.vy * a + 165 * a * a), x = h.x + h.vx * (1 - Math.exp(-a)) + Math.sin(a * 2.4 + h.q) * 14 * Math.min(1, fall); if (y > -60) continue; g.save(); g.translate(x, y); g.rotate(fall ? Math.sin(a * 2.4 + h.q) * .5 + h.w * top * .2 : h.w * a * .8); g.scale(h.k, h.k); g.fillStyle = h.c; g.globalAlpha = h.s === 3 ? 1 : .92; g.fill(SHAPE[h.s]); if (h.s !== 3) { g.globalAlpha = .28; g.fillStyle = '#fff'; g.fillRect(-9, -4, 18, 1.4); } g.restore(); } g.globalAlpha = 1; } }; }

/** The neighbours. Thirty are cut out and each stands in the room twice; they are redrawn fifteen times a second, as in the old paper films. */
export function crowd(S, B) {
  const box = [-310, -262, 620, 206], px = 1.6, c = sheet(box[2] * px, box[3] * px), g = c.getContext('2d'), rows = [[], [], []], inks = ['#4d240e', '#7a4019', '#aa652c'], front = [], bare = { '@hat': null, '@paper': null }; let last = -1;
  const poses = n => ({ stand: stand(n), hush: hush(n), laugh: { ...laugh(n), ...(n % 3 ? bare : {}) } }), join = (e, row, x, y) => { const q = Object.assign(Object.create(e), { x, y, n: e.n + row.length * 31, face: x > 0 ? -1 : 1, d: Math.abs(x - 98) / 620 }); row.push(q); return q; };
  for (let n = 0; n < 30; n++) S.job(() => { const k = Math.floor(n / 10), j = n % 10, e = new Extra(n, { child: k === 0 && j % 5 === 3 ? true : k ? false : undefined }, poses(n), px, { ink: inks[k], gap: 1.5, line: .6 }); const put = i => { let x = (i - 9.5) * 30.5 + (n * 37 % 11) - 5 + k * 9; if (!k && Math.abs(x) < 62) x += Math.sign(x || 1) * 250; join(e, rows[k], x, [4, -20, -44][k] + (n * 7 % 5)); }; put(j); put(19 - j); if (k === 0) rows[0].sort((a, b) => a.x - b.x); });
  // the people we know, in front, at the two sides
  const V = [['colonel', -196, 1], ['ivy', -152, 1], ['ada', -238, 1], ['baker', 158, -1], ['teacher', 204, -1], ['ada', 246, -1, 1]]; for (const [name, x, f, skip] of V) if (!skip) S.job(() => { const m = shut(), up = { F: [156, 26, 0], B: [30, 88, 0], '@handF': 'open' }, e = new Extra(who[name](), { x, y: 0, face: f }, { stand: { head: -2 }, hush: { F: m, '@handF': 'flat', shrug: 2, body: 5, head: 6 }, laugh: { ...up, jaw: 20, head: -18, body: -5 } }, 2.4, { ink: '#2b140b', gap: .9, line: .5 }); e.n = 60 + front.length; e.d = Math.abs(x - 98) / 620; front.push(e); });
  const mood = (e, t) => {
    const late = (e.n * 13 % 17) / 17; e.lean = 0; e.shake = 0; e.hop = 0; e.look = 1; e.tilt = 0; e.pose = 'stand'; if (t > B.circle && t < B.looksUp) { e.lean = 3 * clamp(t - B.herBack + late); e.tilt = 4 * clamp(t - B.herBack); }
    if (t > B.looksUp - .5 + late * .9 && t < B.everybody + e.d) { e.pose = 'hush'; const u = clamp((t - B.heldBreath - .7) / 2); e.shake = u * u * (.35 + .65 * late); if (t > B.snort && t < B.snort + .7) { e.look = Math.sign(98 - e.x) * e.face || 1; e.shake = 0; } }
    else if (t >= B.everybody + e.d && t < 31.2 + late * 1.6) { const a = t - B.everybody - e.d; e.pose = 'laugh'; e.shake = Math.min(1, a * 6) * clamp((31.6 + late - t)); e.hop = Math.abs(Math.sin(a * (6.2 + late * 2.4))) * (4 + 9 * late) * clamp((30.8 + late - t) * .7); }
    if (t > B.ceiling + .5 && t < B.capOn - .2) e.look = Math.sign(-100 - e.x) * e.face || 1; if (t > B.itFits + .3 + late * .3 && t < 38.4 && e.n % 3) { e.pose = 'laugh'; e.hop = Math.abs(Math.sin((t - B.itFits) * 7 + late * 3)) * 6; } e.update(t);
  };
  return {
    front, draw(F, m, t) { if (t - last > .0666 || t < last) { last = t; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(px, 0, 0, px, -box[0] * px, -box[1] * px); for (const k of [2, 1, 0]) for (const e of rows[k]) { mood(e, t); e.draw(g); } } F.view(m, .93); m.drawImage(c, ...box); },
    drawFront(m, t) { for (const e of front) { mood(e, t); e.draw(m); } }
  };
}
