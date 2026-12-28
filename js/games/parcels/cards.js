// The playing cards on the table: cardFace(id, w) and cardBack(id, w) give an element w pixels wide. They are the ones drawn in js/things/cards.js; if that cannot be loaded, plainer ones made here.
import { el } from '../../util.js';
import { tr } from '../../state.js';
import { T } from '../../text.js';
const SUIT = { S: '♠', C: '♣', H: '♥', D: '♦' }, red = id => /[HD]$/.test(id);
const shell = (w, cls, html) => { const c = el('div.g2std' + cls, { innerHTML: html }); c.style.cssText = `width:${w}px;height:${w * 1.4}px;font-size:${w / 10}px`; return c; };
function plainFace(id, w) { const j = id === 'JK', s = SUIT[id.slice(-1)] || '★', n = j ? '' : id.slice(0, -1); return shell(w, '.face' + (red(id) ? '.red' : ''), `<b>${n}<i>${s}</i></b><u>${j ? '☺' : n.length === 1 && /[JQK]/.test(n) ? n + s : s}</u><b class="r">${n}<i>${s}</i></b>`); }
function plainBack(id, w) { const c = shell(w, '.back', '<p></p>'); c.firstChild.textContent = tr(T.cards.list.find(([k]) => k === id)?.[1]); return c; }
let real = null;
/** Wait for this once before asking for a card. */
export const ready = import('../../things/cards.js').then(m => { if (m.cardFace && m.cardBack) real = m; }).catch(() => {});
export const cardFace = (id, w) => (real ? real.cardFace : plainFace)(id, w), cardBack = (id, w) => (real ? real.cardBack : plainBack)(id, w);
