// What every close look, puzzle and echo is given to work with: a box to draw in, a narrator, voices, buttons, and a tidy way out.
import { S, save, tr, onLang } from './state.js';
import { $, el, clamp, wait } from './util.js';
import { A } from './audio.js';
import { T } from './text.js';

/** *stress*, ~~struck out~~ and line breaks, safely, as HTML. */
export const rich = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/~~([^~]+)~~/g, '<s>$1</s>').replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
let layer = 0;
/** Opens a full-screen layer over the room and hands back ctx. Everything started through ctx stops by itself on close. */
export function open(id, { onClose, name, className = '' } = {}) {
  const off = [], tick = new Set(), box = el('div.box'), foot = el('div.foot'), said = el('p.said', { 'aria-live': 'polite' }), bar = el('div.bar'), title = el('h2.name'), root = el('div.thing', { id: 'thing-' + id, role: 'dialog' }, box, title, foot); if (className) root.classList.add(className); foot.append(said, bar); $('#ui').append(root); root.style.zIndex = 20 + ++layer; requestAnimationFrame(() => root.classList.add('on'));
  let dead = false, t0 = performance.now(), last = t0, words = null, plainOf = null, sheet = null; const fits = [];
  const ctx = {
    id, box, root, S, tr, T, A, lang: () => S.lang,
    /** Saved for this thing only: ctx.mem.x = 1; ctx.keep(). */
    mem: (S.seen[id] ||= {}), keep: save,
    /** Narration at the foot of the screen; null clears it. */
    say(p) { words = p; said.innerHTML = p ? rich(tr(p)) : ''; said.classList.remove('in'); void said.offsetWidth; if (p) said.classList.add('in'); },
    /** One spoken line with its little voice. Resolves when it has been said. */
    speak: (who, p, opt) => speak(who, p, { ...opt, root, dead: () => dead }),
    /** A button (shaped like a luggage label) in the bar. Returns the element; .remove() takes it away. */
    act(p, fn, { main = false, key } = {}) { const b = el('button.tag' + (main ? '.main' : ''), { onclick: () => { A.fx('tap'); fn(); } }); b._p = p; b.textContent = tr(p); if (key) b.dataset.k = key; bar.prepend(b); return b; },
    /** Plain-type copy of whatever is written on the thing: fn returns an array of pairs or strings. Adds the “Aa” button. */
    plain(fn) { if (plainOf) { plainOf = fn; return; } plainOf = fn; const b = el('button.aa', { onclick: () => { A.fx('page'); if (sheet) { sheet.remove(); sheet = null; return; } sheet = el('div.plain', { onclick: () => { sheet.remove(); sheet = null; } }); sheet.innerHTML = plainOf().map(p => `<p>${rich(tr(p))}</p>`).join(''); root.append(sheet); } }, 'Aa'); b.setAttribute('aria-label', 'Plain text'); root.append(b); },
    /** The part of the screen that is free for the thing itself. */
    area() { const W = root.clientWidth, H = root.clientHeight, f = Math.max(foot.offsetHeight, H * .16); return { x: 12, y: 58, w: W - 24, h: Math.max(160, H - 58 - f - 8), W, H }; },
    /** Keep an element of design size w×h centred in the free area and as large as fits (at most max times). */
    fit(node, w, h, max = 1.5) { const f = () => { const a = ctx.area(), k = Math.min(max, a.w / w, a.h / h); node.style.cssText += `;position:absolute;left:0;top:0;width:${w}px;height:${h}px;transform-origin:0 0;transform:translate(${a.x + (a.w - w * k) / 2}px,${a.y + (a.h - h * k) / 2}px) scale(${k})`; node._k = k; }; fits.push(f); f(); return f; },
    /** Called every frame with (dt, t) until closed. Returns a stopper. */
    every(fn) { tick.add(fn); return () => tick.delete(fn); },
    on(target, type, fn, o) { target.addEventListener(type, fn, o); off.push(() => target.removeEventListener(type, fn, o)); },
    after(ms, fn) { const h = setTimeout(() => dead || fn(), window.__fast ? Math.min(ms, 20) : ms); off.push(() => clearTimeout(h)); },
    /** Puzzles: tell the game it is solved. Things: mark something as found out. */
    solve(v = true) { if (!ctx.mem.solved) { ctx.mem.solved = v; save(); } ctx.onsolve?.(v); },
    /** After ms, or when called with 0, offer a way past a puzzle that has the player stuck. */
    offerSkip(fn, ms = 60000) { ctx.after(ms, () => ctx.act(['Just show me', 'Cho xem luôn'], fn, { key: 'skip' })); },
    close(v) { if (dead) return; dead = true; layer--; off.forEach(f => f()); tick.clear(); api?.close?.(); root.classList.remove('on'); setTimeout(() => root.remove(), window.__fast ? 0 : 350); onClose?.(v); }, get dead() { return dead; }
  };
  let api = null; ctx.use = a => (api = a, ctx); const refit = () => fits.forEach(f => f()); ctx.refit = refit; const ro = new ResizeObserver(refit); ro.observe(root); ro.observe(foot); off.push(() => ro.disconnect());
  let first = true; off.push(onLang(() => { title.textContent = name ? tr(name) : T[id]?.name ? tr(T[id].name) : ''; for (const b of bar.children) if (b._p) b.textContent = tr(b._p); if (words) said.innerHTML = rich(tr(words)); if (!first) api?.relang?.(); first = false; }));
  const loop = n => { if (dead) return; requestAnimationFrame(loop); if (window.__manual) return; const dt = clamp((n - last) / 1000, 0, .05); last = n; tick.forEach(f => f(dt, (n - t0) / 1000)); }; requestAnimationFrame(loop); ctx.step = dt => { t0 -= 0; tick.forEach(f => f(dt, (ctx._t = (ctx._t || 0) + dt))); };
  return ctx;
}
/** A line of speech: letters arrive with 8-bit syllables. No names: the player works out who it is. */
export async function speak(who, p, { root = $('#ui'), dead = () => false, hold = 650, side } = {}) {
  root.querySelectorAll('.line').forEach(e => e.classList.add('old')); const box = root.querySelector('.lines') || root.appendChild(el('div.lines')), e = el('p.line', { 'data-who': who }); if (side) e.classList.add(side); box.append(e); while (box.children.length > 3) box.firstChild.remove();
  const s = tr(p), parts = []; let em = false; for (const ch of s) { if (ch === '*') { em = !em; continue; } parts.push([ch, em]); } const spans = parts.map(([ch, m]) => el('span' + (m ? '.em' : ''), {}, ch)); e.append(...spans); let tall = 0; for (const k of [...box.children].reverse()) { tall += k.offsetHeight + 4; if (k !== e && tall > Math.max(110, root.clientHeight * .15)) k.classList.add('gone'); } let hurry = false; const tap = () => { hurry = true; }; root.addEventListener('pointerdown', tap);
  for (let i = 0; i < parts.length && !dead(); i++) { spans[i].classList.add('on'); if (window.__fast || hurry) continue; const ch = parts[i][0]; if (/[\p{L}\d]/u.test(ch)) A.voice(who, ch, parts[i][1]); await wait(/[.?!…]/.test(ch) ? 210 : ch === ',' ? 130 : who === '*' ? 22 : 38); }
  root.removeEventListener('pointerdown', tap); if (!dead()) await wait(hold); return e;
}
