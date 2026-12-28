// The last film: paper people in lamplight, a minute and three quarters, without a word. One sentence is written in it, on the label at the end.
//   const f = film(ctx, { onEnd });  draws in ctx.box; onEnd() is called once, at the end or when the player skips.
// What happens when is in shadow/film/beats.js, and how it meets the music.
import { A } from './audio.js';
import { clamp } from './util.js';
import { BEATS, pictured } from './shadow/film/beats.js';
import { Reel } from './shadow/film/reel.js';
import { sceneA } from './shadow/film/a.js';
import { sceneB } from './shadow/film/b.js';
import { sceneTrain, sceneWindow } from './shadow/film/c.js';
import { sceneStreet } from './shadow/film/d.js';
import { sceneLabel, fetchLabel } from './shadow/film/e.js';

export { BEATS };
/** [start, scene, colour of the fade between it and the scene before; null: a plain cut] */
export const SCENES = [[0, sceneA, '#080403'], [BEATS.dawn, sceneB, '#0b0e1c'], [BEATS.train, sceneTrain, '#ffe9dc'], [BEATS.compartment, sceneWindow, null], [BEATS.street, sceneStreet, '#fff3dc'], [BEATS.label, sceneLabel, '#2a120a']];

export function film(ctx, { onEnd } = {}) {
  let over = false, ready = false, heard = 0, frames = 0, spent = 0, sharp = Math.min(window.devicePixelRatio || 1, 2); const sound = ctx.A || A;
  const reel = new Reel({ w: 390, h: 844, T: ctx.T, fx: (n, o) => sound.fx(n, o), scenes: SCENES, end: BEATS.end }), cv = reel.canvas; cv.setAttribute('aria-hidden', 'true'); Object.assign(cv.style, { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', background: '#080403' }); ctx.box.append(cv);
  // never more than two pixels to a point, nor more than about three million in all
  const fit = () => { const w = ctx.box.clientWidth || innerWidth, h = ctx.box.clientHeight || innerHeight; reel.size(w, h, Math.min(sharp, Math.sqrt(2.9e6 / (w * h)))); if (ready) reel.draw(); }; fit(); ctx.on(window, 'resize', fit); fetchLabel(ctx).then(c => { reel.card = c; });
  const finish = () => { if (over) return; over = true; stop(); onEnd?.(); };
  const stop = ctx.every(dt => {
    if (over) return; if (!ready) { ready = reel.now.work(14); if (ready) sound.music('film'); return; } // the sixty neighbours are cut out first, in the dark
    const at = window.__manual ? null : sound.at?.('film'), off = at == null ? 0 : at - heard - dt; heard += dt + (off > .1 ? off : clamp(off * .25, -dt / 2, dt / 2)); reel.update(pictured(heard) - reel.t);   // in step with what can be heard, without a jerk
    reel.draw(); if (reel.t >= BEATS.end) return finish();
    // a slow machine gets a coarser picture rather than a slower film
    frames++; spent += dt; if (frames >= 50) { if (spent / frames > .0215 && sharp > 1) { sharp = Math.max(1, sharp * .8); fit(); } frames = spent = 0; }
  });
  ctx.offerSkip(finish, 6000); return { reel, finish };
}
