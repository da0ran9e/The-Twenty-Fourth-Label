// The two round buttons: pockets (everything found so far, to look at again) and settings.
import { el, $ } from './util.js';
import { S, tr, setLang, save, reset, onLang } from './state.js';
import { T } from './text.js';
import { U } from './text2.js';
import { A } from './audio.js';

const I = { pocket: '<svg viewBox="0 0 24 24"><path d="M4 8.5 9 4h10.5v16H9L4 15.5z"/><circle cx="8.6" cy="12" r="1.5"/><path d="M13 10h3.5M13 14h3.5"/></svg>', gear: '<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h7M15 17h5"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="13" cy="17" r="2"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>' };
const ico = (svg, name, fn) => { const b = el('button.ico', { onclick: fn }); b.innerHTML = svg; onLang(() => b.setAttribute('aria-label', tr(name))); return b; };
/** A full-page sheet over everything. build(box) fills it and is called again when the language changes. */
export function sheet(build) {
  const box = el('div'), root = el('div.sheet', {}, box), x = ico(I.x, U.close, () => close()); x.classList.add('x'); const off = onLang(() => { box.replaceChildren(x); build(box); });
  function close() { off(); root.classList.remove('on'); setTimeout(() => root.remove(), 250); A.fx('tap'); } $('#ui').append(root); requestAnimationFrame(() => root.classList.add('on')); return { root, close };
}

export function hud(game) {
  const bag = ico(I.pocket, U.pocket, () => pockets(game)), set = ico(I.gear, U.settings, () => settings(game)), box = el('div.hud.off', {}, bag, set); $('#ui').append(box);
  return { box, show: v => box.classList.toggle('off', !v), nudge() { bag.classList.remove('nudge'); void bag.offsetWidth; bag.classList.add('nudge'); } };
}
function pockets(game) {
  A.fx('rustle'); let s = null; s = sheet(box => { box.append(el('h2', {}, tr(U.pocket))); const by = game.kept(); for (const [place, ids] of by) { if (!ids.length) continue; box.append(el('h3', {}, tr(place === 'own' ? U.own : T.places[place])), el('div.items', {}, ids.map(id => el('button.tag', { onclick: () => { s.close(); game.again(id); }, 'data-id': id }, tr(game.nameOf(id)))))); } });
}
export function settings(game, { short } = {}) {
  A.fx('tap'); let s = null; s = sheet(box => {
    const row = (name, ...k) => el('div.row', {}, el('span', {}, tr(name)), ...k), range = key => el('input', { type: 'range', min: 0, max: 1, step: .05, value: S[key], 'aria-label': tr(U[key]), oninput: e => { S[key] = +e.target.value; A.vol({ music: S.music, sfx: S.sfx }); save(); if (key === 'sfx') A.fx('tap'); } }), lang = l => el('button' + (S.lang === l ? '.on' : ''), { onclick: () => { A.fx('page'); setLang(l); } }, l === 'en' ? 'English' : 'Tiếng Việt');
    box.append(el('h2', {}, tr(U.settings)), row(U.language, el('div.seg', {}, lang('en'), lang('vi'))), row(U.music, range('music')), row(U.sfx, range('sfx'))); if (short) return; let armed = false; const again = el('button.tag', { onclick: () => { if (!armed) { armed = true; again.textContent = tr(U.sure); setTimeout(() => { armed = false; again.textContent = tr(U.again); }, 4000); return; } s.close(); reset(); game.restart(); } }, tr(U.again)), home = el('button.tag', { onclick: () => { s.close(); game.home(); } }, tr(U.title)); box.append(el('div.items', { style: 'margin-top:26px' }, home, again));
  }); return s;
}
