// Dot from behind: the one drawing of her that the story has been saving up. A bell of a coat, two empty sleeve ends, snow on everything, and under the snow the label.
import { seeded } from '../../util.js';
import { curve } from '../cut.js';
import { sheet } from '../stage.js';
import { label } from './paint.js';

const P = s => new Path2D(curve(s));
const coat = P('-11,-133! -20,-128 -29,-119 -33,-104 -37,-76 -43,-48 -50,-25! -30,-20.6 0,-19 30,-20.6 50,-25! 43,-48 37,-76 33,-104 29,-119 20,-128 11,-133! 6,-131 -6,-131'), collar = P('-15,-126! -16.4,-139 -13,-148! -6,-144 6,-144 13,-148! 16.4,-139 15,-126! 8,-122.6 -8,-122.6');
const hair = P('0,-163.6 8,-161.6 11.6,-154 11,-144 7.4,-136 0,-133.4 -7.4,-136 -11,-144 -11.6,-154 -8,-161.6'), tail = P('-3.4,-157! 0,-160 3.4,-157! 6,-150 7.4,-140 4,-129 1.4,-121! -.4,-126 -3,-120.4! -7,-131 -7,-143 -5,-151'), sleeve = P('-1,-124! -10,-117 -14,-100 -16,-80 -17.6,-64 -17,-50! -11,-47.6 -4,-47.4 1.6,-50! 2,-66 4,-90 5,-110'), boot = P('-6,-27! 6,-27! 6.4,-8 7.6,-2 6,0! -6,0! -7.6,-2 -6.4,-8');
const seams = P('~0,-122! .6,-84!|~0,-80! -.6,-50 .4,-21!|~-24,-86! -10,-83.6 10,-83.6 24,-86!|~-24,-80! -10,-77.6 10,-77.6 24,-80!|~-28,-116! -14,-121 0,-122 14,-121 28,-116!'), X = -62, Y = -172, W = 124, H = 160, PX = 4;
export function dotBack() {
  const c = sheet(W * PX, H * PX), g = c.getContext('2d'), r = seeded(12), blob = (x, y, R, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, R * (1 + r() * .5), R, r() * 3, 0, 7); g.fill(); }; g.scale(PX, PX); g.translate(-X, -Y);
  // the snow lies thick on the shoulders and the back, thin towards the hem
  const probe = (p, x, y) => g.isPointInPath(p, (x - X) * PX, (y - Y) * PX); g.save(); const edge = new Path2D(); edge.addPath(coat); edge.addPath(hair); g.clip(edge); for (let i = 0; i < 1500; i++) { const y = -166 + r() ** 1.25 * 146, x = (r() - .5) * 104, body = probe(coat, x, y) && y < -20, top = probe(hair, x, y) && y < -148 + r() * 10, u = (y + 130) / 110; if (!(body || top) || (body && r() < u * .8)) continue; const s = r(); blob(x, y, (body ? 1.3 + r() * 4.6 * (1.1 - u * .75) : 1.6 + r() * 2.4), s < .16 ? '#cfdcec' : s < .4 ? '#e2eaf5' : '#f3f7fd'); }
  g.restore(); for (let i = 0; i < 200; i++) blob((r() - .5) * 70, -128 + r() * 88, .5 + r() * 1.1, r() < .5 ? '#ffffff' : '#bccbe0');
  return {
    x: 0, y: 0, sx: 0, tilt: 0, lean: 0, bob: 0, shiver: 0, breath: 0, off: true, label: true, shine: 0, one: 1,
    /** Wipe the snow away at a place in stage centimetres. */
    wipe(x, y, R) { const u = (x - this.x) / (this.sx || 1), v = y - this.y; g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(u + (r() - .5) * R * .5, v + (r() - .5) * R * .5, R * (.7 + r() * .3), R * (.6 + r() * .25), r() * 3, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; },
    draw(q, look, t) {
      const cloth = '#24130e', line = 'rgba(214,150,88,.5)', j = Math.sin(t * 38) * this.shiver, stroke = p => { q.strokeStyle = line; q.lineWidth = .5; q.stroke(p); }; q.save(); q.translate(this.x + j * .4, this.y - this.bob); q.scale(this.sx, 1 + Math.sin(t * 1.8) * .003); q.rotate(this.lean * Math.PI / 180); q.lineJoin = 'round';
      for (const s of [-1, 1]) { q.save(); q.translate(s * 10, 0); q.fillStyle = look.ink; q.fill(boot); q.restore(); } q.fillStyle = cloth; q.fill(coat); stroke(seams); for (const s of [-1, 1]) { q.fillStyle = 'rgba(214,150,88,.7)'; q.beginPath(); q.arc(s * 9, -81.4, 1.2, 0, 7); q.fill(); }
      if (this.label) label(q, 0, -101, -5, 1.12, { shine: this.shine, wide: 1.5 });
      q.drawImage(c, X, Y, W, H); // the snow, with whatever has been brushed away
      for (const s of [-1, 1]) { q.save(); q.scale(s, 1); q.translate(-27, 0); q.rotate(.05 + j * .01); q.globalCompositeOperation = 'destination-out'; q.lineWidth = 1.5; q.stroke(sleeve); q.globalCompositeOperation = 'source-over'; q.fillStyle = cloth; q.fill(sleeve); q.fillStyle = '#e9f0f9'; q.beginPath(); q.ellipse(-6, -118, 8.6, 3.6, -.72, 0, 7); q.ellipse(-12, -106, 2.6, 6, .2, 0, 7); q.fill(); q.restore(); }
      q.fillStyle = cloth; q.fill(collar); stroke(collar); q.save(); q.translate(0, -138); q.rotate(this.tilt * Math.PI / 180); q.translate(0, 138); q.fillStyle = look.ink; q.fill(hair); q.fillStyle = '#eef4fb'; q.beginPath(); q.ellipse(0, -161, 9, 3.4, 0, 0, 7); q.ellipse(-7, -157, 3.6, 2.4, -.7, 0, 7); q.ellipse(7, -157, 3.6, 2.4, .7, 0, 7); q.fill(); q.globalCompositeOperation = 'destination-out'; q.lineWidth = 1.2; q.stroke(tail); q.globalCompositeOperation = 'source-over'; q.fillStyle = look.ink; q.fill(tail); q.restore(); q.restore();
    }
  };
}
