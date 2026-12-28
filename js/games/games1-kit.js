// What the three small puzzles (rub, knock, recipe) share: their stylesheet, their pictures, and hearing about a new size.
import { el } from '../util.js';
const here = p => new URL(p, import.meta.url).href;
let sheet = null; const got = {};
/** The stylesheet, once. Resolves when it is in use. */
export const css = () => sheet ||= new Promise(ok => { document.head.append(el('link', { rel: 'stylesheet', href: here('../../css/games1.css'), onload: ok, onerror: ok })); });
/** One picture of img/games1, fetched once. */
export const pic = n => got[n] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete got[n]; no(Error('picture ' + n)); }; i.src = here(`../../img/games1/${n}.webp`); });
export const pics = (...n) => Promise.all([css(), ...n.map(pic)]).then(a => a.slice(1));
/** A picture on the page, w x h CSS pixels at its own scale. */
export const sprite = (img, cls, w, h) => { const i = el('img', { src: img.src, alt: '', draggable: false }); i.className = cls; if (w) i.style.cssText = `width:${w}px;height:${h}px`; return i; };
/** Calls fn now and whenever the screen or the words at the foot of it change size. */
export function sized(ctx, fn) { ctx.root.classList.add('g1on'); const ro = new ResizeObserver(() => ctx.dead || fn()); ro.observe(ctx.root); ro.observe(ctx.root.querySelector('.foot')); fn(); return () => ro.disconnect(); }
/** Marks the puzzle as done: the way past it is no longer offered. */
export const over = ctx => ctx.root.classList.add('g1over');
export const title = (ctx, p) => { ctx.root.querySelector('.name').textContent = ctx.tr(p); };
