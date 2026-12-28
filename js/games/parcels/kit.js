// What both puzzles in this pair use: their stylesheet and their pictures (site/img/games2), each fetched once.
import { el } from '../../util.js';
const at = p => new URL('../../../' + p, import.meta.url).href;
export const url = name => at('img/games2/' + name);
let sheet; const got = {};
/** Resolves when css/games2.css is in place. */
export const style = () => sheet ||= new Promise(ok => { const l = el('link', { rel: 'stylesheet', href: at('css/games2.css') }); l.onload = l.onerror = ok; document.head.append(l); });
/** A picture, ready to draw. */
export const pic = name => got[name] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode?.() ?? Promise.resolve()).then(() => ok(i), () => ok(i)); i.onerror = () => { delete got[name]; no(Error('picture ' + name)); }; i.src = url(name); });
/** Asks for both halves of a font, Latin and Vietnamese, so that a canvas can use it. */
export const font = f => document.fonts.load(`24px "${f}"`, 'Aaửđạ“').catch(() => 0);
