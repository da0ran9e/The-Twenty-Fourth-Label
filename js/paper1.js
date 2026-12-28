// What the papers of the post office share: a small lit stage where sheets can bend, pens and pencils that write unevenly, and Mr Crisp's hand.
import * as X from './lib/three.module.min.js';
import { el, clamp, damp, seeded, TAU } from './util.js';
import { tr } from './state.js';

const here = p => new URL(p, import.meta.url).href;
if (!document.querySelector('#paper1css')) document.head.append(el('link', { id: 'paper1css', rel: 'stylesheet', href: here('../css/paper1.css') }));
export { X };

// ---------------------------------------------------------------- pictures and fonts, each fetched once
const pics = {};
export const pic = name => pics[name] ||= new Promise((ok, no) => { const get = shared => { const i = new Image(); if (shared) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => shared ? get(false) : no(Error('picture ' + name)); i.src = here(`../img/paper1/${name}`); }; get(true); });   // shared: in a sandboxed frame only such a picture may go on a canvas that is read back, or into a texture
export const picsOf = (...n) => Promise.all(n.map(pic));
/** Waits until fonts can be used on a canvas: faces('400 20px Estonia', ...). Both the Latin and the Vietnamese halves are asked for. */
export const faces = (...f) => Promise.all(f.map(x => document.fonts.load(x, 'Aaửđ“').catch(() => 0)));
export const canvas = (w, h, q = 2) => { const c = el('canvas'); c.width = Math.round(w * q); c.height = Math.round(h * q); const g = c.getContext('2d'); g.scale(q, q); c.g = g; c.q = q; c.W = w; c.H = h; return c; };

// ---------------------------------------------------------------- noise to roughen ink with
const tiles = {};
/** A square of noise that repeats, as an alpha picture. soft: how many times it is smoothed; lo..hi: the part of the range that shows. */
export function noise(id, n, soft, lo, hi, seed = 5) {
  return tiles[id] ||= (() => {
    const r = seeded(seed); let a = Float32Array.from({ length: n * n }, r); for (let k = 0; k < soft; k++) { const b = new Float32Array(n * n), s = 1 << Math.min(k, 5); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) b[y * n + x] = (a[y * n + x] * 2 + a[y * n + (x + s) % n] + a[y * n + (x - s + n) % n] + a[((y + s) % n) * n + x] + a[((y - s + n) % n) * n + x]) / 6; a = b; }
    let m = 0, d = 0; for (const v of a) m += v; m /= a.length; for (const v of a) d += (v - m) ** 2; d = Math.sqrt(d / a.length); const c = el('canvas'); c.width = c.height = n; const g = c.getContext('2d'), I = g.createImageData(n, n); a.forEach((v, i) => { I.data[i * 4 + 3] = clamp(((v - m) / d - lo) / (hi - lo)) * 255; }); g.putImageData(I, 0, 0); return c;
  })();
}
/** Takes ink away through a noise tile: k = how strongly, z = size of the grain on the paper. */
export function wear(c, tile, k = .5, z = 1, ox = 0, oy = 0) { const g = c.g; g.save(); g.setTransform(z, 0, 0, z, ox, oy); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = k; g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(-ox / z, -oy / z, c.width / z, c.height / z); g.restore(); }

// ---------------------------------------------------------------- Mr Crisp's capital C: his own, and the same wherever he writes it
/** SVG outline. 100 units are one em of his writing; the pen starts at x = 0 on the baseline y = 0 (y grows downwards). The next letter starts at x = crispStep. */
export const crispC = 'M22.1,-40.3 22.8,-37.1 24.5,-34.3 27.1,-32.7 30.4,-32.5 33.3,-33.7 35.6,-35.4 37.4,-37.7 38.8,-40.2 39.7,-42.9 40.1,-45.9 39.8,-49.0 38.4,-51.8 36.1,-54.2 33.4,-55.8 30.3,-56.2 27.4,-55.7 24.7,-54.7 22.3,-53.4 20.1,-51.8 18.1,-50.1 16.3,-48.4 14.5,-46.6 12.9,-44.6 11.3,-42.6 9.9,-40.4 8.6,-38.3 7.3,-36.1 6.1,-33.7 5.1,-31.4 4.3,-29.0 3.5,-26.5 2.8,-24.0 2.1,-21.5 1.9,-18.8 1.9,-16.1 1.9,-13.4 2.1,-10.6 2.8,-7.9 3.9,-5.3 5.5,-2.8 7.5,-0.6 9.8,1.3 12.3,2.6 14.9,3.5 17.6,4.3 20.2,4.8 22.8,5.1 25.3,5.2 27.8,5.2 30.1,5.5 32.3,6.3 34.7,6.9 37.0,7.7 39.4,8.4 41.7,9.1 44.2,9.8 46.7,10.3 49.1,10.8 51.6,11.2 54.1,11.6 56.7,12.0 59.2,12.2 61.7,12.1 64.2,12.0 66.8,11.9 69.3,11.6 71.8,11.4 74.3,11.0 76.7,10.2 79.1,9.5 81.4,8.9 83.7,7.8 86.0,6.5 88.2,5.2 88.8,4.0 86.7,5.2 84.5,6.2 82.2,7.3 80.0,8.2 77.6,8.8 75.2,9.4 72.8,10.0 70.4,10.0 67.9,9.9 65.5,10.1 63.0,10.2 60.6,10.1 58.2,9.7 55.8,9.1 53.4,8.5 51.1,7.8 48.7,7.3 46.4,6.5 44.1,5.7 41.8,4.9 39.4,4.1 37.0,3.4 34.6,2.7 32.1,2.1 29.5,1.7 27.0,1.4 24.5,1.2 22.1,0.8 19.8,0.3 17.7,-0.2 15.7,-1.2 13.8,-2.3 12.0,-3.8 10.4,-5.2 9.1,-6.8 8.2,-8.7 7.6,-10.7 6.8,-12.8 6.3,-15.1 6.2,-17.5 6.1,-19.8 6.2,-22.1 6.7,-24.5 7.4,-26.8 7.9,-29.2 8.6,-31.5 9.5,-33.7 10.5,-35.8 11.4,-38.1 12.7,-40.2 14.1,-42.3 15.3,-44.4 16.8,-46.3 18.5,-48.1 20.3,-49.7 22.2,-51.2 24.4,-52.0 26.7,-52.4 29.0,-52.4 30.8,-51.9 32.3,-51.2 33.7,-49.8 34.7,-48.1 35.5,-46.4 36.1,-44.4 36.2,-42.3 35.7,-40.1 34.6,-38.0 33.0,-36.4 31.1,-35.7 29.2,-36.1 27.6,-36.9 25.7,-37.4 24.9,-39.1Z';
export const crispStep = 36.5;
let pathC;

// ---------------------------------------------------------------- handwriting
export const HAND = {
  crisp: { font: 'Estonia', ink: '#1b2547', rim: '#10173a', up: .010, turn: .010, size: .014, letter: .0045, lean: 0 },
  amos: { font: 'Mansalva', ink: '#35343a', up: .035, turn: .022, size: .05, letter: .020, lean: 0 },
  dot: { font: 'Oooh Baby', ink: '#3a3a42', up: .055, turn: .035, size: .07, letter: .022, lean: -.10 }
};
/** Writes text with a person's hand. o: hand, size, w (wrap at), lh, seed, align, dark (0..1), blot, dry. Marks *stress* and ~~struck out~~. Returns { y: baseline after the last line, lines, box }. */
export function write(g, text, x, y, o) {
  const h = HAND[o.hand] || o.hand, z = o.size, R = seeded(o.seed || 1), n = () => R() + R() - 1, font = k => `${h.weight || 400} ${z * k}px "${h.font}"`; g.save(); g.font = font(1); g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const adv = s => { if (h.font !== 'Estonia') return g.measureText(s).width; const p = s.split('C'); return g.measureText(p.join('')).width + (p.length - 1) * crispStep / 100 * z; }, sp = g.measureText(' ').width * (o.space || 1.25);
  let cut = false, em = false; const words = []; for (const raw of tr(text).split(/(\s+|~~|\*)/)) { if (raw === '~~') cut = !cut; else if (raw === '*') em = !em; else if (/\n/.test(raw)) words.push({ br: 1 }); else if (raw.trim()) words.push({ s: raw, w: adv(raw), cut, em, glue: words.length && words.at(-1).open }); }
  const lines = [[]]; let lw = 0; for (const w of words) { if (w.br) { lines.push([]); lw = 0; continue; } if (o.w && lw && lw + sp + w.w > o.w) { lines.push([]); lw = 0; } lw += (lw ? sp : 0) + w.w; lines.at(-1).push(w); lines.at(-1).w = lw; }
  const lh = o.lh || z * 1.2, out = []; let cy = y;
  for (const L of lines) {
    let cx = o.align === 'center' ? x - (L.w || 0) / 2 : o.align === 'right' ? x - (L.w || 0) : x + (o.ragged ? n() * o.ragged : 0); const drift = n() * h.turn * .5;
    for (const w of L) {
      const up = n() * h.up * z + drift * (cx - x), a = n() * h.turn * .6 + drift, k = 1 + n() * h.size, dens = o.dark ?? (.80 + R() * .16); g.save(); g.translate(cx, cy + up); g.rotate(a); g.transform(k, 0, h.lean + n() * .02, k, 0, 0); g.font = font(1); g.fillStyle = o.ink || h.ink; let px = 0; const chars = [...w.s];
      chars.forEach((ch, i) => { const at = adv(chars.slice(0, i).join('')); g.save(); g.translate(at, n() * h.letter * z); g.rotate(n() * h.letter * 1.6); g.globalAlpha = clamp(dens * (.93 + R() * .14)); if (ch === 'C' && h.font === 'Estonia') { g.scale(z / 100, z / 100); g.fill(pathC ||= new Path2D(crispC)); } else { g.fillText(ch, 0, 0); if (h.rim) { g.globalAlpha *= .5; g.strokeStyle = h.rim; g.lineWidth = z * .007 * (o.heavy || 1); g.strokeText(ch, 0, 0); } else if (o.blunt) { g.globalAlpha *= .8; g.strokeStyle = g.fillStyle; g.lineWidth = o.blunt; g.strokeText(ch, 0, 0); } } g.restore(); px = at; });
      g.restore(); w.x = cx; w.y = cy; if (w.cut) out.push(w); cx += w.w + sp;
    } cy += lh;
  }
  for (const w of out) { g.strokeStyle = o.ink || h.ink; g.lineCap = 'round'; for (let k = 0; k < (o.cuts || 2); k++) { g.globalAlpha = .85; g.lineWidth = z * (.045 + R() * .02); g.beginPath(); const y0 = w.y - z * (.24 + n() * .07), y1 = w.y - z * (.20 + n() * .09); g.moveTo(w.x - z * .10, y0); g.bezierCurveTo(w.x + w.w * .3, y0 + n() * z * .16, w.x + w.w * .7, y1 + n() * z * .16, w.x + w.w + z * .10, y1); g.stroke(); } }
  g.restore(); return { y: cy, lines: lines.length, words };
}
/** The look of a fountain pen or a pencil, for a layer that has been written on. */
export const penned = c => wear(c, noise('pool', 256, 5, -.2, 2.6), .42, c.q * .8);
export const pencilled = (c, k = .8) => { wear(c, noise('tooth', 256, 1, .1, 1.5), k, c.q * .52); wear(c, noise('press', 256, 5, .2, 2.8, 9), k * .5, c.q * .9, 31, 17); };
/** Lays a written layer on a painted sheet. */
export const lay = (under, ink, mode = 'multiply', a = 1) => { const g = under.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = mode; g.globalAlpha = a; g.drawImage(ink, 0, 0, under.width, under.height); g.restore(); };

// ---------------------------------------------------------------- the stage
let shared = null;
function renderer() {
  if (shared && !shared.busy) return shared; const r = new X.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); r.shadowMap.enabled = true; r.shadowMap.type = X.VSMShadowMap; r.setClearColor(0, 0); r.domElement.className = 'p1-gl'; if (!shared) shared = r; else r.spare = true; return r;
}
export const texture = (src, { data = false, repeat, flip = true } = {}) => { const t = new X.Texture(src); t.colorSpace = data ? X.NoColorSpace : X.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = !data; t.flipY = flip; if (repeat) { t.wrapS = t.wrapT = X.RepeatWrapping; t.repeat.set(...repeat); } t.needsUpdate = true; return t; };
/** Paper: no shine to speak of, clean soft edges cut by the alpha of its picture. */
export const paperMat = (map, nor, o = {}) => new X.MeshStandardMaterial({ map, normalMap: nor || null, normalScale: new X.Vector2(1, 1).multiplyScalar(o.relief ?? 1), roughness: o.rough ?? .92, metalness: 0, transparent: true, alphaTest: .03, blending: X.CustomBlending, blendSrc: X.OneFactor, blendDst: X.OneMinusSrcAlphaFactor, side: o.side ?? X.FrontSide, ...o.more });

/** A little photographic studio inside a thing. One unit is one design pixel; w x h is what must fit in the free part of the screen. frame(aspect) may return another { w, h, x, y } for wide screens. */
export function stage(ctx, { w, h, frame, max = 1.6, fov = 24, sun = [-.52, .62, .72], bright = 3.0, fill = 1.25, reach } = {}) {
  let r; try { r = renderer(); } catch { r = null; } if (r) { r.busy = true; ctx.box.append(r.domElement); }
  const scene = new X.Scene(), cam = new X.PerspectiveCamera(fov, 1, 50, 6000), key = new X.DirectionalLight('#fff1dc', bright), sky = new X.HemisphereLight('#cfdcf2', '#8d7c69', fill), S = reach || Math.max(w, h) * .75; scene.add(cam, key, key.target, sky); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 10, far: 4000 }); key.shadow.radius = 7; key.shadow.blurSamples = 14; key.shadow.bias = -.0004; key.shadow.normalBias = 1.5;
  const s = { X, scene, cam, key, sky, r, k: 1, cx: 0, cy: 0, sun: new X.Vector3(...sun).normalize(), want: new X.Vector3(...sun).normalize(), w, h, shift: { x: 0, y: 0 }, dirty: 1, size(nw, nh) { s.w = nw; s.h = nh; fit(); } }, to = { k: 1, cx: 0, cy: 0 }, trash = []; let W = 1, H = 1, first = true;
  const aim = () => { const d = H / (2 * s.k * Math.tan(fov * Math.PI / 360)); cam.position.set(s.cx, s.cy, d); cam.aspect = W / H; cam.near = d * .2; cam.far = d * 3; cam.updateProjectionMatrix(); };
  const fit = () => { const a = ctx.area(); if (!a.W) return; if (W !== a.W || H !== a.H) { W = a.W; H = a.H; if (r) { r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(W, H, false); } first = true; } if (frame) { const f = frame(a.w / a.h); s.w = f.w; s.h = f.h; s.shift.x = f.x || 0; s.shift.y = f.y || 0; } to.k = Math.min(max, a.w / s.w, a.h / s.h); to.cx = -(a.x + a.w / 2 - W / 2) / to.k + s.shift.x; to.cy = (a.y + a.h / 2 - H / 2) / to.k + s.shift.y; if (first) { Object.assign(s, to); first = false; } s.dirty = 1; }; s.fit = fit; fit();
  const ro = new ResizeObserver(fit); ro.observe(ctx.root); ro.observe(ctx.root.querySelector('.foot'));
  /** Where a finger is on the table, in design units (y up). */
  s.at = e => { const b = ctx.box.getBoundingClientRect(); return { x: (e.clientX - b.left - W / 2) / s.k + s.cx, y: -(e.clientY - b.top - H / 2) / s.k + s.cy }; };
  /** Darkness round the edges of the picture, as in an old photograph. */
  s.dim = (cls = '') => { if (!s.vig) ctx.box.append(s.vig = el('div.p1-dim' + cls)); };
  s.keep = (...o) => { trash.push(...o); return o[0]; }; s.add = (...o) => { scene.add(...o); return o[0]; };
  const lamp = () => { key.position.copy(s.sun).multiplyScalar(1500); };
  ctx.every((dt, t) => {
    let mv = 0; for (const k of ['k', 'cx', 'cy']) { const n = damp(s[k], to[k], 7, dt); if (Math.abs(n - s[k]) > 1e-4) mv = 1; s[k] = n; } if (s.sun.distanceToSquared(s.want) > 1e-6) { s.sun.lerp(s.want, 1 - Math.exp(-6 * dt)).normalize(); mv = 1; }
    if (s.tick?.(dt, t)) mv = 1; if (!mv && !s.dirty) return; s.dirty = 0; aim(); lamp(); r?.render(scene, cam);
  });
  s.end = () => { ro.disconnect(); scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.normalMap?.dispose(); m.alphaMap?.dispose(); m.dispose(); } }); trash.forEach(t => t.dispose?.()); key.shadow.map?.dispose(); if (r) { r.domElement.remove(); r.renderLists.dispose(); r.busy = false; if (r.spare) { r.dispose(); r.forceContextLoss(); } } };
  return s;
}
/** A sheet that can be bent: shape(f) calls f(x, y, p) for every point of the flat sheet (centre 0,0; y up) and f fills in p.x, p.y, p.z. */
export function sheet(s, { w, h, nx = 24, ny = 32, front, back, order = 1, shadow = true }) {
  const g = new X.PlaneGeometry(w, h, nx, ny), flat = g.attributes.position.array.slice(), P = g.attributes.position, p = { x: 0, y: 0, z: 0 }, G = new X.Group(), a = new X.Mesh(g, front); a.renderOrder = order; a.castShadow = shadow; a.receiveShadow = true; G.add(a); a.frustumCulled = false; front.shadowSide = X.DoubleSide;
  if (back) { back.side = X.BackSide; const b = new X.Mesh(g, back); b.renderOrder = order + .5; b.receiveShadow = true; b.frustumCulled = false; G.add(b); G.back = b; }
  G.shape = f => { for (let i = 0; i < flat.length; i += 3) { p.x = flat[i]; p.y = flat[i + 1]; p.z = 0; f(flat[i], flat[i + 1], p); P.array[i] = p.x; P.array[i + 1] = p.y; P.array[i + 2] = p.z; } P.needsUpdate = true; g.computeVertexNormals(); s.dirty = 1; }; G.front = a; G.geo = g; s.scene.add(G); return G;
}
/** The corner of a sheet lifted by a finger: returns a shape for sheet(). c: the corner; t: where it has been pulled to; R: how tightly it bends. hold(p) may add the rest of the shape. */
export function curl(c, t, R, base = 1, hold) {
  const dx = c.x - t.x, dy = c.y - t.y, D = Math.hypot(dx, dy) || 1e-6, nx = dx / D, ny = dy / D; let s; if (D > Math.PI * R) s = (D + Math.PI * R) / 2; else { let lo = 0, hi = Math.PI * R; for (let i = 0; i < 22; i++) { s = (lo + hi) / 2; s - R * Math.sin(s / R) < D ? lo = s : hi = s; } }
  const mx = c.x - nx * s, my = c.y - ny * s; return (x, y, p) => { const d = (x - mx) * nx + (y - my) * ny; p.z = base; hold?.(x, y, p); if (d <= 0) return; const a = Math.min(d / R, Math.PI), on = d > Math.PI * R ? d - Math.PI * R : 0, k = R * Math.sin(a) - on - d; p.x += nx * k; p.y += ny * k; p.z += R * (1 - Math.cos(a)); };
}
/** What the paper lies on: a big tiled picture that fills the screen; the corners go dark. */
export function ground(s, { map, nor, w = 2800, h = 2400, x = 0, y = 0, z = -4, tile = 400, relief = 1, tint = '#fff', rough = .95, dim = '' }) {
  const rep = [w / tile, h / tile], m = new X.MeshStandardMaterial({ map: texture(map, { repeat: rep }), normalMap: nor ? texture(nor, { data: true, repeat: rep }) : null, normalScale: new X.Vector2(relief, relief), roughness: rough, color: tint }), o = new X.Mesh(new X.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.receiveShadow = true; o.renderOrder = -10; s.scene.add(o); s.dim(dim); return o;
}
/** Something that swings back when let go. */
export const spring = (x = 0, k = 120, c = 9) => ({ x, v: 0, to: x, step(dt) { for (let i = 0; i < 3; i++) { const d = dt / 3; this.v += ((this.to - this.x) * k - this.v * c) * d; this.x += this.v * d; } return Math.abs(this.v) > .0004 || Math.abs(this.to - this.x) > .0004; } });
/** Follow one finger from press to release: down(p, e) may return false to refuse; move(p, d, e); up(d, tapped). d is the distance from where it began. */
export function finger(ctx, s, { down, move, up, target = ctx.box }) {
  let id = null, a, t, far; ctx.on(target, 'pointerdown', e => { if (id !== null) return; a = s.at(e); if (down?.(a, e) === false) return; id = e.pointerId; t = performance.now(); far = 0; try { target.setPointerCapture(id); } catch { /* a made-up event in a test */ } });
  const d = e => { const p = s.at(e); return { x: p.x - a.x, y: p.y - a.y, from: a, p }; }; ctx.on(target, 'pointermove', e => { if (e.pointerId !== id) { if (id === null) s.hover?.(s.at(e)); return; } const v = d(e); far = Math.max(far, Math.hypot(v.x, v.y) * s.k); move?.(v.p, v, e); }); const end = e => { if (e.pointerId !== id) return; id = null; up?.(d(e), far < 9 && performance.now() - t < 600); }; ctx.on(target, 'pointerup', end); ctx.on(target, 'pointercancel', end);
}

// ---------------------------------------------------------------- string
/** Twisted cotton along a curve. set(points) moves it. */
export function cord(s, pts, { r = 3.2, col = '#e2d3b2', seg = 90, order = 3 } = {}) {
  const c = el('canvas'); c.width = 64; c.height = 32; const g = c.getContext('2d'), R = seeded(4); g.fillStyle = col; g.fillRect(0, 0, 64, 32); for (let i = -2; i < 6; i++) { const G = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); G.addColorStop(0, 'rgba(70,45,20,.62)'); G.addColorStop(.3, 'rgba(90,60,30,.06)'); G.addColorStop(.6, 'rgba(255,248,225,.28)'); G.addColorStop(1, 'rgba(70,45,20,.62)'); g.save(); g.transform(1, 0, -.95, 1, 32, 0); g.fillStyle = G; g.fillRect(i * 16, 0, 16.5, 32); g.restore(); } for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${R() < .5 ? '255,250,235' : '80,55,30'},${R() * .3})`; g.beginPath(); const x = R() * 64, y = R() * 32; g.moveTo(x, y); g.lineTo(x - 9, y + 8); g.stroke(); }
  const V = a => a.map(p => new X.Vector3(p[0], p[1], p[2] ?? 0)), curve = new X.CatmullRomCurve3(V(pts), false, 'centripetal'), len = curve.getLength(), t = texture(c, { repeat: [len / (r * 7), 1] }), m = new X.MeshStandardMaterial({ map: t, roughness: 1 }), o = new X.Mesh(new X.TubeGeometry(curve, seg, r, 7), m); o.castShadow = o.receiveShadow = true; o.renderOrder = order; o.frustumCulled = false; s.scene.add(o);
  o.set = a => { o.geometry.dispose(); o.geometry = new X.TubeGeometry(new X.CatmullRomCurve3(V(a), false, 'centripetal'), seg, r, 7); s.dirty = 1; }; return o;
}
