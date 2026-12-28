// A touch, and it is Christmas 1958: the light spreads from the fingertip, shadows come up on the wall, somebody speaks, and it all drains away again.
import * as THREE from './lib/three.module.min.js';
import { S, save, tr } from './state.js';
import { clamp, wait } from './util.js';
import { T } from './text.js';
import { U } from './text2.js';
import { A } from './audio.js';
import { ShadowPlay } from './shadows.js';

// spot: where the touch is; wall: the rectangle the shadows fill (see Room.throwOn); reach: how far the light has to go, metres; look: where along the rail to stand
const big = (at, o = {}) => ({ at, x0: -3.1, y0: -.14, w: 6.2, h: 3.1, lamp: [0, 1.25, 1.3], ...o });
export const ECHOES = {
  coat: { place: 'counter', spot: 'coat', lines: T.coat.echo, reach: 13, look: 0, wall: big(-4.3) },
  stove: { place: 'sorting', spot: 'stove', reach: 13, look: 0, tall: -.3, wall: big(-4, { x0: -3.5, y0: .36 }) },
  floor: { place: 'upstairs', spot: 'floor', lines: T.floor.echo, reach: 12, look: 0, near: .5, wall: { at: -3.6, x0: -3.3, y0: .1, w: 6, h: 3, lamp: [-.2, .5, 1.6] } },
  line: { place: 'plums', spot: 'line', lines: T.line.echo, reach: 12, look: 0, wall: big(-3.4) },
  ward: { place: 'shed', spot: 'doll', reach: 12, look: 0, wall: big(-3.3) },
  nine: { place: 'tophouse', spot: 'cups', reach: 12, look: 0, wall: big(-3.1, { x0: -2.9, w: 5.8, h: 2.9, y0: -.13 }) },
  pony: { place: 'lane', spot: 'hollow', reach: 70, look: .45, wall: { at: -3.4, x0: -1.9, y0: -.11, w: 5, h: 2.5, lamp: [.6, 1.4, 2.6] } },
  dig: { place: 'station', spot: 'hat', reach: 45, look: 0, wall: big(-3, { x0: -2.9, w: 5.8, h: 2.9, y0: -.13 }) }
};
/** Fetches the music of what a place remembers, so that it is there at the touch. */
export const soon = id => { for (const k in ECHOES) if (ECHOES[k].place === id) A.soon(k); };
/** How much of the band of 1958 comes through the wall: nothing before the memory of the place has been seen, and more as the evening goes on. The street hears a little of them all. */
export const near = id => { const all = Object.keys(ECHOES), seen = all.filter(k => S.seen.echoes?.[k]), k = id === 'village' ? seen.length / all.length : +seen.some(n => ECHOES[n].place === id); return k * [.12, .16, .21, .27][(S.hour || 14) - 14]; };
let play = null, tex = null; const along = (view, e) => view.W < view.H && e.tall != null ? e.tall : e.look;
/** Gets the wall ready for shadows. Returns a function to call every frame. */
export function stage(view, name) {
  const e = ECHOES[name], room = view.room; if (!play) { play = new ShadowPlay(view.small ? 768 : 1024); tex = new THREE.CanvasTexture(play.canvas); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; } room.throwOn({ axis: 'z', ...e.wall }); room.U.uShadow.value = tex; room.U.uShadowK.value = 1; if (e.near) room.U.uNear.value = e.near; else room.U.uNear.value = .62;
  return dt => { play.update(dt); tex.needsUpdate = true; };
}
/** For test pictures: the wall as it is t seconds into the play, the light fully up. */
export function still(view, name, t) { const e = ECHOES[name], step = stage(view, name), room = view.room; room.U.uFrom.value.set(...room.spot[e.spot].pos); room.U.uR.value = e.reach; view.rig.go(null); view.rig.k = 0; view.rig.tx = view.rig.x = along(view, e); play.start(name, { mute: true, fade: 0 }); let c = 0; for (let s = 0; s < t; s += 1 / 30) { if (e.lines && s > c * 2.4) play.cue(c++); step(1 / 30); } }

export async function echo(game, name) {
  const e = ECHOES[name], { view } = game, room = view.room; if (!e || room.id !== e.place) return; const from = room.spot[e.spot].pos, seen = (S.seen.echoes ||= {}), again = seen[name], ctx = game.open('echo-' + name, { className: 'clear' }); let skip = false; const halt = new Promise(ok => { ctx.halt = () => { skip = true; ok(); }; }); const or = p => Promise.race([p, halt]);
  view.locked = true; view.rig.go(null); view.rig.tx = along(view, e); view.rig.ty = 0; view.toDim = 0;
  const own = A.recall?.(name) || false, draw = stage(view, name), step = dt => { const at = own && !e.lines ? A.at() : null; draw(at == null || !play.play ? dt : clamp(at - play.play.t, 0, .1)); };   // where the memory has its own music, the shadows keep to it
  if (again) ctx.after(900, () => ctx.act(U.skip, ctx.halt, { key: 'skip' }));
  A.fx('reveal', { vol: own ? .45 : 1 }); A.duck?.(own ? 0 : .6); const up = view.reveal(from, e.reach, 3.2, k => A.then(k)); await or(wait(1500)); const off = () => view.jobs.delete(step); view.jobs.add(step); if (!skip) play.start(name, { wait: !!e.lines }); await up;
  if (e.lines) { await or(wait(500)); for (let i = 0; i < e.lines.length && !skip; i++) { const [who, ...pair] = e.lines[i]; play.cue(i); if (own) A.cue(i); await or(ctx.speak(who, pair)); } }
  const t0 = performance.now(); while (!skip && !play.done && performance.now() - t0 < (window.__fast ? 60 : e.lines ? 9000 : 45000)) await or(wait(120)); if (!skip) await or(wait(e.lines ? 900 : 700));
  ctx.root.querySelectorAll('.line').forEach(l => l.classList.add('gone')); play.stop(); A.fx('fade'); if (own) A.forget(skip ? 1 : 2.2); await view.reveal(null, 0, skip ? 1.2 : 2.6, k => A.then(k)); off(); play.stop(true); play.update(0); room.U.uShadowK.value = 0; A.duck?.(0); ctx.close(); seen[name] = 1; save(); A.past?.(near(room.id));
}
