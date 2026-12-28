// Puts the game together: the rooms behind, the marks on them, what a touch does, and the way from the title page to the string.
import { $, el, wait, ease } from './util.js';
import { S, save, reset, tr, onLang } from './state.js';
import { open as shellOpen, rich } from './shell.js';
import { T } from './text.js';
import { U, EXTRA } from './text2.js';
import { A } from './audio.js';
import { View } from './world/view.js';
import { feet } from './world/feet.js';
import { Marks } from './marks.js';
import { hud } from './hud.js';
import { PLACES, CLUES, has, kept, nameOf } from './places.js';
import { echo, near } from './echo.js';
import { title } from './title.js';

Object.assign(T.parcels, EXTRA.parcels); document.documentElement.lang = S.lang; onLang(() => { document.title = tr(T.title); }); S.seen.echoes ||= {};
const ui = $('#ui'), GAMES = ['rub', 'recipe', 'parcels', 'knock', 'steam', 'string'], later = f => new Promise(ok => f(ok));

// ---------------------------------------------------------------- words over the room, and the dark between places
const words = el('p'), strip = el('div.aside', { 'aria-live': 'polite' }, words), black = el('div.fade.on'); ui.append(strip, black); let said = null, hurry = null, count = 0; onLang(() => { if (said) words.innerHTML = rich(tr(said)); });
/** Narration over the room. Resolves when it has been read, or tapped away. */
function aside(pair, ms) {
  hurry?.(); const me = ++count; if (!pair) { strip.classList.remove('on'); return Promise.resolve(); } said = pair; words.innerHTML = rich(tr(pair)); strip.classList.add('on');
  return later(ok => { const end = () => { hurry = null; clearTimeout(h); if (me === count) strip.classList.remove('on'); setTimeout(ok, window.__fast ? 0 : 220); }, h = setTimeout(end, window.__fast ? 30 : ms ?? 1700 + tr(pair).length * 55); hurry = end; });
}
const fade = (on, slow) => { black.classList.toggle('slow', !!slow); black.classList.toggle('on', !!on); return wait(slow ? 1600 : 480); };

let view, marks, box, busy = false;
export const game = {
  get view() { return view; }, get busy() { return busy; }, set busy(v) { busy = v; }, fade, aside, echo: n => echo(game, n), kept, nameOf,
  open(id, opts = {}) { const ctx = shellOpen(id, opts); ctx.game = game; ctx.view = view; game.ctx = ctx; return ctx; },
  quiet(on) { marks.show(!on); box.show(!on); },
  /** Something has been found: remember it. */
  find(id) { if (!has(id)) { S.found.push(id); save(); if (id !== 'pocket' && CLUES.includes(id)) setTimeout(() => A.sting?.('found'), 700); return true; } },
  once(key, pair) { if ((S.seen.once ||= {})[key]) return; S.seen.once[key] = 1; save(); return aside(pair); },
  /** Moves a loose part of the room (a drawer, a lever): there with on, home again without. */
  part(name, d, secs = .5, on = true) { const room = view.room; if (on) A.fx('drawer', { vol: .5 }); return view.tween(secs, k => { const q = on ? ease(k) : 1 - ease(k); room.move(name, { d: d.map(v => v * q) }); }); },
  // -------------------------------------------------------------- close looks
  /** Opens things/<id>.js and resolves with whatever it was closed with. */
  async thing(id) {
    let ctx; const W = id === 'recipeL' ? T.recipe.left : id === 'recipeR' ? T.recipe.right : T[id] || {}, out = later(ok => { ctx = game.open(id, { name: nameOf(id), onClose: ok }); }); view.paused = true;
    let m; try { m = await import(`./things/${id}.js`); } catch (e) { m = { default: () => { ctx.root.classList.add('bare'); return {}; } }; if (!(window.__missing ||= new Set()).has(id)) { window.__missing.add(id); console.info('not here yet:', id); } }
    if (ctx.dead) return out; if (W.look && !m.quiet) ctx.say(W.look); ctx.act(U.back, () => ctx.close(), { key: 'back' }); const more = EXTRAS[id]; ctx.onsolve = v => more?.(ctx, v); more?.(ctx); game.find(id);
    if (!window.__fast) await later(ok => requestAnimationFrame(() => setTimeout(ok))); if (ctx.dead) return out; // the words come up first: writing a page out by hand can take a slow phone a second
    try { ctx.use(await m.default(ctx)); } catch (e) { console.error(e); ctx.root.classList.add('bare'); } return out.then(v => { view.paused = false; return v; });
  },
  /** Opens games/<id>.js; resolves with what solved it, or nothing. auto: milliseconds after the solution when it puts itself away. */
  async play(id, { auto } = {}) {
    let ctx, solved; const out = later(ok => { ctx = game.open(id, { name: nameOf(id) ?? { string: T.string.name, parcels: T.places.sorting }[id], onClose: () => ok(solved) }); }); view.paused = id !== 'string'; ctx.onsolve = v => { if (!solved && id !== 'string') A.sting?.('solved', { at: .1 }); solved = v ?? true; if (auto != null) ctx.after(auto, () => ctx.close()); }; ctx.act(U.leave, () => ctx.close(), { key: 'back' });
    try { const m = await import(`./games/${id}.js`); if (T[id]?.look && !m.quiet) ctx.say(T[id].look); ctx.use(await m.default(ctx)); } catch (e) { console.error(e); ctx.close(); } return out.then(v => { view.paused = false; return v; });
  },
  /** Something seen where it stands, with one thing that can be done to it. Resolves true if it is done. */
  clear(id, { name, say, go }) { return later(ok => { const ctx = game.open('see-' + id, { className: 'clear', name, onClose: ok }); ctx.say(say); ctx.act(U.leave, () => ctx.close(), { key: 'back' }); ctx.act(go, () => ctx.close(true), { main: true, key: 'go' }); }); },
  // -------------------------------------------------------------- places
  async go(id, { from, silent } = {}) {
    busy = true; game.quiet(true); aside(null); const was = view.room?.id, coming = view.load(id); if (was === 'village' && view.rig.v['go:' + id]) { view.rig.go('go:' + id); await wait(850); }
    if (was && !silent) A.fx(was === 'village' && id === 'counter' ? 'bell' : was === 'village' || id === 'village' ? 'door' : 'step'); await fade(true); const late = setTimeout(() => { black.textContent = tr(U.loading); black.classList.add('late'); }, 900); let room; try { room = await coming; } catch (e) { console.error(e); } clearTimeout(late); black.classList.remove('late'); if (!room) { view.rig.go(null); await fade(false); busy = false; game.quiet(false); return void aside(U.lost, 5000); }
    const P = PLACES[id]; for (const [k, pos] of Object.entries(P.spots || {})) room.spot[k] ||= { pos }; Object.assign(room.view, P.views); view.show(room); P.enter?.(game); if (id === 'village') { room.feet && room.scene.remove(room.feet); room.feet = feet(room, S.been.map(p => room.spot['path:' + p]?.pts).filter(Boolean)); }
    const first = !S.been.includes(id), start = view.W < view.H ? P.tall || 0 : 0; view.rig.x = view.rig.tx = start; S.last = id; if (first) S.been.push(id); save(); A.music(P.music, near(id)); A.amb(P.amb); const back = id === 'village' && 'go:' + (from || { sorting: 'counter', upstairs: 'counter' }[was] || was); if (back && view.rig.v[back]) { view.rig.go(back); view.rig.k = 1; view.rig.go(null); }
    if (first && id !== 'village' && !silent) view.glance(start - (view.W < view.H ? .62 : .3), start, 3.4); game.refresh(); await fade(false); if (silent) return; if (back) await view.settle(.14); busy = false; game.quiet(false); hours(); if (!view.small) (id === 'village' ? ['counter', 'plums'] : ['village']).forEach(p => view.cache.has(p) || view.hint(p));
  },
  refresh() { const room = view.room; if (!room) return; marks.set(PLACES[room.id].marks().filter(m => room.spot[m.spot] && (!m.when || m.when())).map(m => ({ ...m, pos: room.spot[m.spot].pos, fresh: m.fresh?.(room.id) }))); },
  async touch(m) {
    if (busy) return; A.start(); if (m.type === 'door') return game.go(m.to); if (m.type === 'bit') { if (m.fx) A.fx(m.fx, { vol: .7 }); m.act?.(game); return void aside(m.say); }
    busy = true; aside(null); game.quiet(true); const V = view; V.locked = true; V.rig.go(m.view); V.toDim = m.clear ? .06 : .5; A.fx('step', { vol: .4 }); m.before?.(game); await wait(620); setTimeout(() => m.opened?.(game), window.__fast ? 0 : 260);
    let v; try { v = await m.run(game); } catch (e) { console.error(e); } if (v === 'rub' || v === 'recipe') { game.find(v); await game.play(v); } m.after?.(game); V.rig.go(null); V.toDim = 0; V.locked = false; V.paused = false; if (V.room?.id === S.last) game.refresh(); if (game.over) return; const p = m.then?.(game); if (p) await p; await hours(); await V.settle(); busy = false; game.refresh(); game.quiet(false);
  },
  /** Something from the pockets, looked at again. */
  async again(id) { if (busy) return; busy = true; aside(null); game.quiet(true); view.toDim = .5; let v = GAMES.includes(id) ? await game.play(id) : await game.thing(id); if (v === 'rub' || v === 'recipe') { game.find(v); await game.play(v); } view.toDim = 0; await hours(); busy = false; game.refresh(); game.quiet(false); },
  /** Both halves of the recipe are in hand. */
  async halves(pair) { if (pair) await aside(pair); if (!has('recipeL') || !has('recipeR') || S.seen.recipe?.solved) return; if (await game.clear('halves', { name: T.recipe.name, say: U.both, go: U.join })) { game.find('recipe'); await game.play('recipe'); } },
  /** The morning of the 24th, 1958: Dot at the table with nine parcels and no labels. */
  async morning() { const room = view.room; view.rig.go('table'); view.toDim = 0; A.fx('reveal'); await view.reveal(room.spot.table.pos, 13, 2.4, k => A.then(k)); await wait(400); await game.play('parcels', { auto: 1200 }); A.fx('fade'); await view.reveal(null, 0, 2, k => A.then(k)); },
  async string() { A.soon('home'); const v = await game.play('string'); if (!v) return; game.over = true; try { const m = await import('./ending.js'); await m.ending(game); } catch (e) { console.error(e); game.home(); } },
  lever() { const n = 'lever' + (1 + Math.floor(Math.random() * 3)); view.tween(.35, k => view.room.move(n, { axis: 'x', turn: .5 * ease(k) })).then(() => wait(500)).then(() => view.tween(.6, k => view.room.move(n, { axis: 'x', turn: .5 * (1 - ease(k)) }))); },
  swing(part, axis = 'x', a = .5) { let t = 0; const room = view.room, f = dt => { t += dt; room.move(part, { axis, turn: a * Math.sin(t * 9) * Math.exp(-t * 1.5) }); if (t > 4) { room.move(part, {}); view.jobs.delete(f); } }; view.jobs.add(f); },
  // -------------------------------------------------------------- beginning and end
  async home() { busy = true; game.over = false; game.quiet(true); aside(null); await fade(true); await go0(); },
  restart() { S.hour = 14; save(); game.home(); }
};
/** Extra buttons on some things, when there is something to do with them. Called when the thing opens and again when it is solved. */
const EXTRAS = {
  notebook(ctx) { if (ctx.mem.turned && S.seen.linelog?.solved && !ctx.more) ctx.more = ctx.act(U.pencil, () => ctx.close('rub'), { main: true, key: 'rub' }); },
  recipeL: half, recipeR: half
};
function half(ctx) { if (has('recipeL') && has('recipeR') && !ctx.more) { ctx.say(U.both); ctx.more = ctx.act(U.join, () => ctx.close('recipe'), { main: true, key: 'recipe' }); } }

// ---------------------------------------------------------------- the light goes by what has been found
const hourOf = () => { const n = S.found.filter(id => CLUES.includes(id)).length; return n >= 23 ? 17 : n >= 15 ? 16 : n >= 7 ? 15 : 14; };
async function hours() { const h = hourOf(); if (h <= (S.hour || 14)) { view.toHour = Math.max(h, S.hour || 14); return; } S.hour = h; save(); view.toHour = h; A.fx('churchbell', { n: h - 12 }); setTimeout(() => { A.sting?.('hour'); if (view.room) A.past?.(near(view.room.id)); }, (h - 12) * 1900 + 300); if (h === 17) await game.once('six', U.six); }

// ---------------------------------------------------------------- title page, first steps
const face = title({ start: () => begin(), carry: () => carry(), afresh: () => { reset(); S.seen.echoes = {}; begin(); } });
async function go0() { busy = true; const room = await view.load('village'); Object.assign(room.view, PLACES.village.views); view.show(room); room.feet && room.scene.remove(room.feet); room.feet = null; view.forceNight = 1; view.toHour = view.hour = S.hour || 14; view.locked = true; view.rig.lift = view.W < view.H ? 2.6 : .6; A.music('village', near('village')); A.amb('night'); $('#wait')?.remove(); face.show(); await fade(false, true); }
async function begin() {
  busy = true; A.start(); face.hide(); game.find('pocket'); view.toHour = view.hour = 14; S.hour = 14; save(); A.fx('snow'); await view.tween(3, k => { view.forceNight = 1 - ease(k); if (k > .42 && !view.rig.tk) view.rig.go('go:counter'); }); await wait(250); await fade(true, true); view.forceNight = undefined; view.rig.lift = 0; await game.go('counter', { silent: true, from: 'title' });
  A.fx('door'); view.locked = true; await aside(T.opening[0]); view.rig.go('clockmark'); await wait(700); await aside(T.opening[1]); view.rig.go(null); await wait(500); await aside(T.opening[2]); view.locked = false; busy = false; game.refresh(); game.quiet(false); box.nudge(); aside(U.hint, 7000);
}
async function carry() { busy = true; A.start(); face.hide(); game.find('pocket'); await fade(true); view.forceNight = undefined; view.rig.lift = 0; view.locked = false; view.toHour = view.hour = Math.max(hourOf(), S.hour || 14); await game.go(PLACES[S.last] ? S.last : 'counter', { from: 'title' }); }

async function boot() {
  try { view = new View($('#c')); } catch (e) { $('#wait').textContent = tr(U.noise); console.error(e); return; }
  marks = new Marks(view, ui, m => game.touch(m)); box = hud(game); ui.append(black); view.onDown = () => { if (!marks.on) hurry?.(); }; game.quiet(true); const w = $('#wait'); w.textContent = tr(U.loading);
  const loop = n => { requestAnimationFrame(loop); view.tick(n); }; requestAnimationFrame(loop); try { await go0(); } catch (e) { console.error(e); w.textContent = tr(U.broken); w.classList.add('broken'); w.onclick = () => location.reload(); return; } window.ready = 1;
}
/** For those without a mouse or a finger: Escape puts back what is open, the arrows look round. */
addEventListener('keydown', e => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !view) return; const top = [...ui.querySelectorAll(':scope > .thing.on, :scope > .sheet.on')].pop(); if (e.key === 'Escape') { top?.querySelector('[data-k=back], .x')?.click(); return; }
  const d = { ArrowLeft: .2, ArrowRight: -.2 }[e.key]; if (d && !top && !busy && !view.locked) { e.preventDefault(); view.rig.drag(d, 0); }
});
window.game = game; window.S = S; game.marks = () => marks; addEventListener('pointerdown', () => { A.start(); }, { once: true });
// On its host page a new version carries the saved state over by itself; anywhere else the game just starts.
const hot = window.claude?.hot; let booted = false; const go1 = d => { if (booted) return; booted = true; if (d?.found?.length >= S.found.length) Object.assign(S, d); boot(); }; try { hot?.snapshot?.(() => S); } catch { /* not on that host */ } if (hot?.ready) { hot.ready(go1); setTimeout(go1, 5000); } else go1(hot?.data);
