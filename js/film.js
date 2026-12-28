// The last film: paper people in lamplight, a minute and three quarters, without a word. One sentence is written in it, on the label at the end.
//   const f = film(ctx, { onEnd });  draws in ctx.box; onEnd() is called once, at the end or when the player skips.
// Main beats for the music, in seconds from A.music('film') (the full list with names is BEATS):
//   0 clock, ticking      3 the packed room       8.6 a circle in the air   11.8 she turns    13.4 her back    14.4 15.1 15.8 three brushes, light grows
//   18 the label comes off   21 she reads   23 looks up   24 sixty people hold their breath (silence)   26.4 one snort   27.2 everybody   28.2 midnight, bell every 1.25
//   31.5 the last box   33.4 the ceiling   35 cap on   36.2 it fits
//   39.5 dawn, drum every .62   48 pink light, drum stops   49.4 whistle   51.5 the little train   55 by the window   58.5 he writes   60.5 stops   63.5 two more words, slowly
//   69 street, church bells   75 at the door   76.2 three knocks   77.6 door   79.8 she sees the hat   82.4 tries not to   84.4 the parcel   86.8 she has him   89.6 his arms know
//   92 the label   101 end
import { A } from './audio.js';
import { BEATS } from './shadow/film/beats.js';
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
  let over = false, ready = false, frames = 0, spent = 0, sharp = Math.min(window.devicePixelRatio || 1, 2); const sound = ctx.A || A;
  const reel = new Reel({ w: 390, h: 844, T: ctx.T, fx: (n, o) => sound.fx(n, o), scenes: SCENES, end: BEATS.end }), cv = reel.canvas; cv.setAttribute('aria-hidden', 'true'); Object.assign(cv.style, { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', background: '#080403' }); ctx.box.append(cv);
  // never more than two pixels to a point, nor more than about three million in all
  const fit = () => { const w = ctx.box.clientWidth || innerWidth, h = ctx.box.clientHeight || innerHeight; reel.size(w, h, Math.min(sharp, Math.sqrt(2.9e6 / (w * h)))); if (ready) reel.draw(); }; fit(); ctx.on(window, 'resize', fit); fetchLabel(ctx).then(c => { reel.card = c; });
  const finish = () => { if (over) return; over = true; stop(); onEnd?.(); };
  const stop = ctx.every(dt => {
    if (over) return; if (!ready) { ready = reel.now.work(14); if (ready) sound.music('film'); return; } // the sixty neighbours are cut out first, in the dark
    reel.update(dt); reel.draw(); if (reel.t >= BEATS.end) return finish();
    // a slow machine gets a coarser picture rather than a slower film
    frames++; spent += dt; if (frames >= 50) { if (spent / frames > .0215 && sharp > 1) { sharp = Math.max(1, sharp * .8); fit(); } frames = spent = 0; }
  });
  ctx.offerSkip(finish, 6000); return { reel, finish };
}
