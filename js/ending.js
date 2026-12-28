// From the string to the last words. Every step can be started on its own: ending(game, { from: 'coat'|'cap'|'steam'|'label'|'door'|'film'|'credits' }).
import { wait } from './util.js';
import { S, save } from './state.js';
import { T } from './text.js';
import { U } from './text2.js';
import { A } from './audio.js';

const PARTS = ['frontdoor', 'frontdoor_glass'];
const css = () => { if (document.querySelector('link[data-end]')) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../css/end.css', import.meta.url).href; l.dataset.end = 1; document.head.append(l); };
/** The coat has gone from its hook: the wall is a little paler there. The room's own picture has the shade of the coat painted into it, so a piece of clean wall is hung in front. */
async function bare(room, view) {
  room.move('coat', { hide: true }); if (view) view.dirty = 3; if (room.bare) return; room.bare = 1; const THREE = await import('./lib/three.module.min.js'); let src; room.scene.traverse(o => { if (o.material?.defines?.MODE === 0) src ||= o.material; }); if (!src) return; const tex = await new Promise(ok => new THREE.TextureLoader().load('img/end/wall.webp', ok, undefined, () => ok(null))); if (!tex) return; tex.colorSpace = THREE.NoColorSpace; tex.flipY = false;
  const g = new THREE.BufferGeometry(), [x0, x1, y1, y0] = [.3457, 1.2543, 1.9714, .5]; g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y1, 0, x1, y1, 0, x0, y0, 0, x1, y0, 0], 3)); g.setAttribute('buv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 2, 1, 1, 2, 3]);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...room.U, tNow: { value: tex }, tThen: { value: tex } }, vertexShader: src.vertexShader, fragmentShader: src.fragmentShader.replace('gl_FragColor=vec4(c,1.)', 'gl_FragColor=vec4(c,texture2D(tNow,vUv).a)'), defines: { MODE: 0 }, side: THREE.DoubleSide, transparent: true, extensions: { derivatives: true } })); m.position.z = -4.238; m.frustumCulled = false; room.scene.add(m); room.bare = m; if (view) view.dirty = 3;
}
const dress = room => { room.move('coat', {}); if (room.bare?.isMesh) { room.scene.remove(room.bare); room.bare.geometry.dispose(); room.bare.material.uniforms.tNow.value.dispose(); room.bare.material.dispose(); } room.bare = null; };
const nap = ms => wait(window.__fast ? 10 : ms);
/** The hook gives up; the back of the coat, by torchlight; the darker patch. */
async function coat(game) {
  const { view } = game, room = view.room; A.music('coat'); view.locked = true; view.rig.go('coat'); view.toDim = 0; await nap(1300); A.fx('crack'); let t = 0; const drop = dt => { t += dt; room.move('coat', { d: [0, -.012 * Math.min(1, t * 9), 0], axis: 'z', turn: .05 * Math.sin(t * 11) * Math.exp(-t * 2.4) }); }; view.jobs.add(drop); await game.aside(T.coatback.crack, window.__fast ? 20 : 3300); view.jobs.delete(drop); A.fx('rustle'); await view.tween(.75, k => room.move('coat', { d: [0, -.012, .08 * Math.sin(k * 3.1)], turn: 1.5 * k * k }));
  const { coatBack } = await import('./ending/coat.js'), ctx = game.open('coat-back', { className: 'dark' }); let ok; const seen = new Promise(r => { ok = r; }), c = await coatBack(ctx, { found: () => ok() }); ctx.use(c); ctx.api = c; A.fx('rustle', { vol: .6 }); bare(room, view); view.paused = true; ctx.after(24000, () => c.go(...c.LABEL)); ctx.offerSkip(() => c.go(...c.LABEL), 14000);
  await seen; ctx.root.querySelector('[data-k=skip]')?.remove(); A.fx('good', { vol: .4 }); c.zoom(1); ctx.say(T.coatback.look); await nap(2600); await new Promise(r => ctx.act(U.pick, r, { main: true, key: 'pick' })); A.fx('rustle'); await nap(250); ctx.close();
}
/** The cap from the pocket, and what is stuck in it. */
async function cap(game) {
  A.music('pocket'); const ctx = game.open('cap', { name: T.cap.name }), m = await import('./things/cap.js'); bare(game.view.room, game.view); game.view.paused = true; ctx.say(T.cap.look); ctx.use(await m.default(ctx)); const n = ctx.mem.picked || 0, t0 = performance.now(), read = window.__fast ? 20 : 7500; let tried = 0; while (!ctx.dead && performance.now() - t0 < 24000 && !(tried && performance.now() - tried > 1500 && performance.now() - t0 > read)) { if (!tried && ((ctx.mem.picked || 0) > n || performance.now() - t0 > read * 1.6)) tried = performance.now(); await wait(window.__fast ? 10 : 150); }
  ctx.say(T.cap.kettle); await nap(500); await new Promise(r => ctx.act(T.kettle.name, r, { main: true, key: 'kettle' })); ctx.close();
}
/** Gas, water, five minutes. It cannot be left undone. The kettle's own window begins by daylight, so it is told that it is late. */
async function steam(game) { const { view } = game; A.music('kettle'); view.rig.go('kettle'); bare(view.room, view); view.toDim = .5; const dusk = () => { const st = [...document.querySelectorAll('#thing-steam canvas')].at(-1)?.steam?.st; if (!st) return void setTimeout(dusk, 40); st.night = Math.max(st.night, .46); }; let v; while (!v) { dusk(); v = await game.play('steam', { auto: 900 }); if (!v) await game.aside(T.cap.kettle, 1600); } }
/** Everybody's names, and a letter C. */
async function label(game) { const { view } = game; A.music('names'); bare(view.room, view); view.toDim = .72; const ctx = game.open('label24', { className: 'dark' }), m = await import('./ending/label.js'); view.paused = true; await m.label(ctx); A.fx('fade'); await game.fade(true, true); view.paused = false; ctx.close(); await nap(500); }
/** Two shadows and a kettle. */
async function door(game) {
  const { view } = game, m = await import('./ending/door.js'), room = view.room; A.music('two'); await game.fade(true); await bare(room, view); room.view.two = m.VIEW(view.W < view.H); view.locked = true; view.paused = false; view.toDim = view.dim = 0; view.toHour = view.hour = 18; view.rig.go('two'); view.rig.k = 1; const ctx = game.open('door', { className: 'clear' }); ctx.root.classList.add('pool'); game.fade(false, true); const w = await m.door(ctx); await game.fade(true, true); ctx.close(); w.last();
}
async function film(game) { game.view.paused = true; await game.fade(true); const m = await import('./film.js'), ctx = game.open('film', { className: 'film' }); ctx.offerSkip = (fn, ms) => ctx.after(ms, () => ctx.act(U.skip, fn, { key: 'skip' })); await new Promise(r => m.film(ctx, { onEnd: r })); ctx.close(); await nap(400); }
async function credits(game) { game.view.paused = true; await game.fade(true); const m = await import('./ending/credits.js'), ctx = game.open('credits', { className: 'dark' }); await m.credits(ctx); ctx.close(); }
export const STEPS = { coat, cap, steam, label, door, film, credits };
export async function ending(game, { from } = {}) {
  css(); game.quiet?.(true); const mem = S.seen.ending ||= {}, names = Object.keys(STEPS); let i = Math.max(0, names.indexOf(from || mem.at)); 
  for (; i < names.length; i++) { mem.at = names[i]; save(); await STEPS[names[i]](game); }
  delete mem.at; S.done = true; save(); const { view } = game; view.paused = false; view.locked = false; dress(view.room); for (const n of PARTS) view.room.move(n, {}); setTimeout(() => game.home(), 0); // a moment later, so that whoever opened the string has finished with it first
}
