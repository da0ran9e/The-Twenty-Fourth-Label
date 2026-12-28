// Saved progress, settings and language. English is the default.
const KEY = 'label-24-v1';
const fresh = () => ({ lang: 'en', music: .7, sfx: .9, plain: false, seen: {}, found: [], order: [], been: [], act: 0, done: false, last: 'counter' });
export const S = fresh();
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* storage may be blocked: play without saving */ }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* same */ } };
/** Start again but keep language, volume and whether the ending has been seen. */
export const reset = () => { const { lang, music, sfx, plain, done } = S; Object.assign(S, fresh(), { lang, music, sfx, plain, done }); save(); };
/** tr(['English','Tiếng Việt']) gives the text in the current language. Vietnamese is set with straight quotes. */
export const tr = p => p == null ? '' : typeof p === 'string' ? p : S.lang === 'vi' ? p[1].replace(/[“”]/g, '"') : p[0];
const subs = new Set();
/** Runs f now and again each time the language changes. Returns a function that stops it. */
export const onLang = f => { subs.add(f); f(); return () => subs.delete(f); };
export const setLang = l => { S.lang = l; save(); document.documentElement.lang = l; for (const f of [...subs]) f(); };
