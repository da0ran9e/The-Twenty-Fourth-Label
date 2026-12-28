// Scene e: the label itself, swinging a little, in his neat hand. The only words in the film, and they come from the game's own label (things/pocket.js).
import { clamp, ease } from '../../util.js';
import { sheet } from '../stage.js';
import { BEATS as B } from './beats.js';
import { Flakes, fibres, glow, ring } from './paint.js';

/** Ask for the picture of the label early, so that it is dry by the time we get there. Gives a canvas of 760 by 500 units with the paper at (110, 70), 540 by 360. */
export const fetchLabel = async ctx => { try { const m = await import('../../things/pocket.js'), e = m.labelFront(ctx); return e.querySelector('canvas'); } catch { return plain(ctx.T); } };
/** If that picture cannot be had: a plain one, with the same words. */
function plain(T) { const c = sheet(1520, 1000), g = c.getContext('2d'), P = T.pocket.paper, i = Math.max(0, ['en', 'vi'].indexOf(document.documentElement.lang)), say = p => Array.isArray(p) ? p[i] ?? p[0] : p; g.scale(2, 2); g.translate(110, 70); g.fillStyle = '#f3e2b8'; g.beginPath(); for (const [x, y] of [[0, 90], [70, 0], [540, 0], [540, 360], [70, 360], [0, 270]]) g.lineTo(x, y); g.fill(); g.fillStyle = '#5a3a20'; g.beginPath(); g.arc(52, 186, 13, 0, 7); g.fill(); g.fillStyle = '#26324f'; g.font = 'italic 74px Georgia, serif'; g.fillText(say(P.to), 130, 160, 380); g.fillText(say(P.from), 130, 284, 390); return c; }
export function sceneLabel(S) {
  const F = S.F, t0 = B.label, flakes = new Flakes(34, [-80, -80, 160, 160], { fall: 9, size: .42, col: '#ffe9c4' });
  const dark = S.layer({ x: -110, y: -110, w: 220, h: 220, px: 3, f: .4, paint(g) { g.fillStyle = ring(g, -18, -26, 130, [0, '#8a4a22'], [.4, '#54260f'], [1, '#1a0a07']); g.fillRect(-110, -110, 220, 220); for (let i = 0; i < 16; i++) glow(g, -90 + (i * 53 % 180), -92 + (i * 37 % 190), 9 + i % 5 * 5, i % 3 ? '255,196,110' : '255,120,80', .2 + (i % 4) * .05); fibres(g, -110, -110, 220, 220, 260, 9, .07); } });
  S.fx(t0 + .2, 'paper', { vol: .3 }); S.fx(98.6, 'fade', { vol: .4 });
  return { dark: .8, base: [[0, 0, 100], [0, 0, 100]], cam: [[t0, 9, [3, 1, 90], [3, 1, 92], 'l']], update(t, dt) { flakes.update(t, dt); },
    draw(g, t) {
      dark.draw(g); F.view(g, .8); flakes.draw(g, .6); const c = F.card; if (!c?.width) return; const a = t - t0, u = clamp(a / 9), s = Math.min(F.W * .9 / 560, F.H * .56 / 380) * (.94 + .06 * ease(u)), rot = Math.sin(a * 1.9 + .6) * (.11 * Math.exp(-a * .36) + .012), y = Math.sin(a * 1.3) * 3 * Math.exp(-a * .2);
      g.setTransform(1, 0, 0, 1, 0, 0); glow(g, F.W / 2, F.H / 2, F.W * .62 + F.H * .2, '255,196,110', .3 + .08 * Math.sin(t * 1.4)); g.setTransform(s, 0, 0, s, F.W / 2 - 270 * s, F.H / 2 - (180 - y) * s); g.translate(52, 186); g.rotate(rot); g.translate(-52, -186); g.drawImage(c, -110, -70, 760, 500);
    } };
}
