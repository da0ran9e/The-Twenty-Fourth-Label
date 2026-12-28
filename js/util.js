// Small helpers shared by every module.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const TAU = Math.PI * 2;
export const $ = (s, r = document) => r.querySelector(s);
/** Seeded random, so scattered things land in the same place every time. */
export const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** Make an element: el('div.card', {onclick}, child, 'text') */
export function el(sel, props = {}, ...kids) {
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) if (v != null) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : k in e && k !== 'style' ? e[k] = v : e.setAttribute(k, v);
  e.append(...kids.flat().filter(k => k != null && k !== false));
  return e;
}
export const wait = ms => new Promise(r => setTimeout(r, window.__fast ? Math.min(ms, 20) : ms));
