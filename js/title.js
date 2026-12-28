// The title page: the village after dark, and the name of the story on a label that hangs in the sky.
import { el, $ } from './util.js';
import { S, tr, onLang, setLang } from './state.js';
import { T } from './text.js';
import { U } from './text2.js';
import { A } from './audio.js';

export function title({ start, carry, afresh }) {
  const h = el('h1'), sub = el('p'), hang = el('div.hang'), go = el('div.go'), langs = el('div.seg.langs'), box = el('div.title.off', {}, hang, langs, go);
  hang.innerHTML = '<svg viewBox="0 0 240 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M113 -40C112 80 108 190 115 262C117 284 128 290 126 306M129 -40C128 90 133 180 124 262C121 282 113 292 114 308" /></svg>'; hang.append(el('div.lab', {}, h, sub)); $('#ui').append(box);
  const once = f => () => { if (box.classList.contains('off')) return; A.start(); A.fx('tap'); f(); };
  const draw = () => {
    h.innerHTML = tr(S.lang === 'vi' ? 'Cái nhãn<br>thứ hai<br>mươi tư' : 'The<br>Twenty-Fourth<br>Label'); sub.textContent = tr(U.sub); const on = S.been.length > 0;
    let sure = false; const again = el('button.tag', { 'data-k': 'again', onclick: () => { if (!sure) { sure = true; again.textContent = tr(U.sure); setTimeout(() => { sure = false; again.textContent = tr(U.again); }, 4000); return; } once(afresh)(); } }, tr(U.again));
    go.replaceChildren(...(on ? [el('button.tag.main', { 'data-k': 'cont', onclick: once(carry) }, tr(U.cont)), again] : [el('button.tag.main', { 'data-k': 'start', onclick: once(start) }, tr(U.start))]), el('span.note', {}, tr(U.sound)));
    langs.replaceChildren(...[['en', 'English'], ['vi', 'Tiếng Việt']].map(([l, n]) => el('button' + (S.lang === l ? '.on' : ''), { 'data-l': l, onclick: () => { A.start(); A.fx('page'); setLang(l); } }, n)));
  };
  onLang(draw); return { box, show() { draw(); box.classList.remove('off'); }, hide() { box.classList.add('off'); } };
}
