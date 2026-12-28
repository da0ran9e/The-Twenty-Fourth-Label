// The wall. Figures are drawn sharp on small canvases, one per distance from the wall, then smeared a little and laid together:
// near the wall crisp, near the lamp big and soft. The result is a transparent canvas whose alpha is the shadow.
import { clamp } from '../util.js';
import { wander } from './cut.js';

/** The stage in centimetres: x from -250 to 250, floor at y = 0, ceiling about -238. */
export const WIDE = 500, TALL = 250, FLOOR = 11;
export const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
// 0 at the wall, 1 behind, 2 far behind by the lamp, 3 big and soft but dark, for something that matters. res: canvas scale, r: smear in centimetres, dark: how black, sway: how much it moves with the flame
const DEPTH = [{ res: 1, r: .6, taps: 4, dark: 1, sway: .5 }, { res: .5, r: 2, taps: 7, dark: .6, sway: 1 }, { res: .34, r: 4.6, taps: 10, dark: .42, sway: 2.1 }, { res: .5, r: 1.8, taps: 7, dark: .9, sway: 1.2 }];
export class Stage {
  constructor(size = 1024) {
    this.canvas = sheet(size, size / 2); this.g = this.canvas.getContext('2d'); this.k = size / WIDE; this.fade = 1; this.lamp = { x: 0, y: -150 };
    this.L = DEPTH.map(d => { const a = sheet(size * d.res, size / 2 * d.res), b = sheet(size * d.res, size / 2 * d.res); return { ...d, a, b, ga: a.getContext('2d'), gb: b.getContext('2d') }; });
  }
  /** list: things with draw(g, look) and d, the distance from the wall: 0, 1 or 2. */
  draw(list, t) {
    const { g, canvas: C, k } = this, W = C.width, H = C.height, flame = 1 + wander(t * 7.3, 3) * .025 + wander(t * 1.9, 5) * .03; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); if (this.fade <= .002) return;
    for (const i of [2, 1, 3, 0]) {
      const L = this.L[i], on = list.filter(o => (o.d || 0) === i && !o.off); if (!on.length) continue; const { ga, gb, a, b, res } = L, w = a.width, h = a.height;
      // the flame moves, so the picture leans about the feet
      const sx = wander(t * 5.1, i + 1) * .0045 * L.sway + wander(t * .8, i + 7) * .006 * L.sway, sc = 1 + wander(t * 3.7, i + 2) * .003 * L.sway, s = k * res;
      ga.setTransform(1, 0, 0, 1, 0, 0); ga.clearRect(0, 0, w, h); ga.setTransform(s * sc, 0, -sx * s, s * sc, w / 2, h - FLOOR * s); const look = { ink: '#000', light: null, gap: [1.4, .8, 0, 1.4][i], line: [.7, 0, 0, 0][i], eyes: false };
      for (const o of on) { ga.save(); if (o.alpha !== undefined) ga.globalAlpha = o.alpha; o.draw(ga, look, t); ga.restore(); }
      gb.setTransform(1, 0, 0, 1, 0, 0); gb.clearRect(0, 0, w, h); gb.globalCompositeOperation = 'lighter'; gb.globalAlpha = 1 / L.taps; const r = L.r * s; for (let n = 0; n < L.taps; n++) { const q = n * 2.399, m = r * Math.sqrt((n + .5) / L.taps); gb.drawImage(a, Math.cos(q) * m, Math.sin(q) * m); }
      g.globalAlpha = clamp(L.dark * flame * this.fade); g.drawImage(b, 0, 0, W, H); if (i !== 2) { g.globalAlpha = .13 * this.fade; g.drawImage(b, -W * .012, -H * .018, W * 1.016, H * 1.02); }
    } g.globalAlpha = 1;
  }
}
