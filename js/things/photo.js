// A press photograph without a date, and somebody's magnifying glass. Drag the glass along the rows of people. At the far end a man is looking at his watch.
import { el, clamp, damp, lerp, wait } from '../util.js';
import { has } from '../places.js';
import { U } from '../text2.js';

const IMG = new URL('../../img/photo/', import.meta.url).href, CSS = new URL('../../css/photo.css', import.meta.url).href;
const SHAPE = 760 / 540, BOX = [-1.32, 1.32, 1.32, -3.62], SHADE = .16;               // glass.webp reaches this far from the middle of its lens (left, right, up, down), in lens radii; its shadow a little further
/** Who can be heard if the glass stays on them: place on the print (0..1), how near, what they sound like. */
const HEARD = { man: [.920, .492, .055, 'tick', { vol: .5 }], baker: [.440, .452, .036, 'yawn', { vol: .4 }], drum: [.429, .690, .050, 'boom', { vol: .22 }], pony: [.135, .515, .055, 'pony', { vol: .45 }], sisters: [.335, .490, .040, 'giggle', { vol: .3 }] };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let sheet = null; const style = () => sheet ||= new Promise(ok => { const l = el('link', { rel: 'stylesheet', href: CSS }); l.onload = l.onerror = ok; document.head.append(l); });
const picture = async n => { const i = new Image(); i.decoding = 'async'; i.src = IMG + n; await i.decode(); return i; };

export default async function photo(ctx) {
  const { A, T, mem } = ctx, [front, rear, frame, shade] = await Promise.all([picture('big.webp'), picture('back.webp'), picture('glass.webp'), picture('glass_shade.webp'), style()]); if (ctx.dead) return {};
  front.alt = rear.alt = frame.alt = shade.alt = ''; rear.className = 'rear'; frame.className = 'ph-glass'; shade.className = 'ph-shade';
  const print = el('div.ph-print', { role: 'img' }, front, rear), glass = lens([front, rear]), root = el('div.ph', { tabIndex: 0 }, print, shade, glass.node, frame); glass.node.classList.add('ph-lens'); ctx.box.append(root);
  let W = 1, H = 1, pw = 1, ph = 1, px = 0, py = 0, x0 = 0, slip = 0, R = 90, zoom = 2.5, tall = false, low = 1e9, side = 0, angle = 0, turning = false, dirty = true, lost = false;
  // g: the glass. x, y: the middle of its lens; a: which way the handle hangs; up: how far it is off the table. t: where the hand wants it
  const g = { x: 0, y: 0, a: 0, up: 0, vx: 0, va: 0 }, t = { x: 0, y: 0, a: 0, up: 0, k: 7 }; let held = null, rests = true;

  // ---------------------------------------------------------------- where things lie
  const home = () => tall ? { x: x0 + pw * .295, y: Math.min(py + ph + R * 1.02, H - R * 2.6), a: -1.08 } : { x: Math.min(x0 + pw + R * .72, W - R * .8), y: py + Math.max(R * 1.05, ph * .36), a: -.10 };
  const lay = () => {
    const a = ctx.area(), x = (g.x - px) / pw, y = (g.y - py) / ph; if (a.W !== W || a.H !== H) low = 1e9; low = Math.min(low, a.h); W = a.W; H = a.H; tall = a.H > a.W;             // the words below grow and shrink by a line; the print does not follow them
    const w = Math.min(tall ? a.W - 10 : a.w, (tall ? low * .62 : low) * SHAPE, 1080); pw = w; ph = w / SHAPE; x0 = (W - pw) / 2; px = x0 + slip; py = tall ? a.y + Math.max(0, (low - ph) * .16) : a.y + (low - ph) / 2;
    R = clamp(pw * (tall ? .235 : .165), 66, 128); zoom = tall ? 2.6 : 2.4; Object.assign(print.style, { width: pw + 'px', height: ph + 'px' }); glass.size(R); frame.style.width = (BOX[1] - BOX[0]) * R + 'px'; shade.style.width = (BOX[1] - BOX[0] + 2 * SHADE) * R + 'px';
    if (rests) { const h = home(); Object.assign(t, h); Object.assign(g, h); } else { g.x = t.x = px + x * pw; g.y = t.y = py + y * ph; } dirty = true;
  };
  const ro = new ResizeObserver(() => ctx.dead || lay()); ro.observe(ctx.root); ro.observe(ctx.root.querySelector('.foot')); lay();
  /** Send the glass somewhere; it may only just leave the print. */
  const go = (x, y, k = 16) => { rests = false; const m = spare(); t.x = clamp(x, x0 + m - R * .2, x0 + pw - m + R * .2); t.y = clamp(y, py - R * .2, py + ph + R * .3); t.k = k; };
  /** On a narrow screen the print slides under the glass, or its ends could never be seen whole. How far it has to go to each side. */
  const spare = () => Math.max(0, R * 1.12 - x0), slide = () => rests ? 0 : -clamp((g.x - W / 2) / (pw / 2 - spare()), -1, 1) * spare();
  /** Hold it as anybody would who sits in front of the picture: the handle comes towards you. */
  const hang = () => rests ? home().a : clamp(Math.atan2(g.x - W / 2, H * 1.25 - g.y), -.62, .62);

  // ---------------------------------------------------------------- hands
  const at = e => { const b = root.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }; let from = null;
  const over = e => e.pointerType === 'mouse' ? 0 : R + 34;                                     // a finger must not hide what it is looking at
  ctx.on(root, 'pointerdown', e => {
    if (held !== null || e.button > 0 || turning) return; const p = at(e); held = e.pointerId; lost = true; try { root.setPointerCapture(held); } catch { /* a made-up event in a test */ }
    const near = Math.hypot(p.x - g.x, p.y - g.y) < R * 1.15; from = { ...p, dx: near && !over(e) ? g.x - p.x : 0, dy: near && !over(e) ? g.y - p.y : -over(e), far: 0, corner: p.x < px + pw * .09 && p.y > py + ph * .88 && !near }; if (from.corner) return; root.classList.add('held'); t.up = 1; A.fx(rests ? 'clink' : 'tap', { vol: rests ? .22 : .10 }); go(p.x + from.dx, p.y + from.dy, 13); e.preventDefault();
  });
  ctx.on(root, 'pointermove', e => { if (e.pointerId !== held) return; const p = at(e); from.far = Math.max(from.far, Math.hypot(p.x - from.x, p.y - from.y)); if (from.corner && from.far < 9) return; from.corner = false; t.up = 1; root.classList.add('held'); go(p.x + from.dx, p.y + from.dy, 30); });
  const up = e => { if (e.pointerId !== held) return; held = null; t.up = 0; root.classList.remove('held'); if (from.corner && e.type === 'pointerup') turn(); }; ctx.on(root, 'pointerup', up); ctx.on(root, 'pointercancel', up);
  ctx.on(window, 'keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || turning) return; e.preventDefault(); lost = true; const s = pw * (e.shiftKey ? .10 : .035); rests ? go(x0 + pw * .4, py + ph * .5, 9) : go(t.x + d[0] * s, t.y + d[1] * s, 12); });

  // ---------------------------------------------------------------- the other side: old paper, and nothing on it
  async function turn() {
    if (turning) return; turning = lost = true; rests = true; t.up = 0; Object.assign(t, home(), { k: 11 }); A.fx('paper', { vol: .7 }); const a0 = angle, a1 = angle + 180, ms = calm() ? 1 : 760; let s = 0; const stop = ctx.every(dt => { s = Math.min(1, s + dt * 1000 / ms); const v = s * s * (3 - 2 * s); angle = lerp(a0, a1, v); if (v >= .5) side = (a1 / 180) % 2; dirty = true; if (s >= 1) { angle = a1 % 360; stop(); turning = false; } });
  }
  ctx.act(U.turn, turn, { key: 'turn' });

  // ---------------------------------------------------------------- what is under the glass
  const stay = {}, heard = {}; let ticking = 0;
  const met = () => has('notebook') || !!ctx.S.seen.echoes?.dig;                                // the coat belongs to whoever kept the notebook; at the station you may have seen its shadow
  const found = async () => { mem.end = 1; ctx.keep(); ctx.say(T.photo.end); await wait(met() ? 6200 : 1500); if (ctx.dead) return; if (met()) { ctx.say(T.photo.know); mem.know = 1; ctx.keep(); } ctx.solve('photo'); };
  const listen = dt => {
    const u = (g.x - px) / pw, v = (g.y - py) / ph, slow = Math.hypot(t.x - g.x, t.y - g.y) < R * .22; if (side || rests || turning) { ticking = 0; return; }
    for (const [n, [x, y, r, fx, o]] of Object.entries(HEARD)) { const on = slow && Math.hypot(u - x, (v - y) / SHAPE) < r; stay[n] = on ? (stay[n] || 0) + dt : 0; if (heard[n] || stay[n] < (n === 'man' ? .85 : .55)) continue; heard[n] = 1; A.fx(fx, o); if (n === 'man') { ticking = 2.7; found(); } }
    if (ticking > 0) { const b = ticking; ticking -= dt; if (Math.floor(b / .5) !== Math.floor(ticking / .5) && stay.man) A.fx('tick', { vol: .4 }); }
  };

  // ---------------------------------------------------------------- every frame
  const put = () => {
    const s = 1 + g.up * .045, tf = (dx, dy) => `translate3d(${g.x + dx}px,${g.y + dy}px,0)`, ext = R * s; print.style.transform = `translate3d(${px}px,${py}px,0) perspective(${pw * 3.6}px) rotateY(${angle}deg) scale(${1 - .09 * Math.sin(angle * Math.PI / 180) ** 2})`;
    frame.style.transform = `${tf(0, 0)} rotate(${g.a}rad) scale(${s}) translate(${BOX[0] * R}px,${-BOX[2] * R}px)`; shade.style.transform = `${tf(7 + g.up * 11, 10 + g.up * 17)} rotate(${g.a}rad) scale(${s}) translate(${(BOX[0] - SHADE) * R}px,${-(BOX[2] + SHADE) * R}px)`; shade.style.opacity = .78 - g.up * .20;
    glass.node.style.transform = `${tf(-ext, -ext)} scale(${s})`; glass.draw({ u: (g.x - px) / pw, v: (g.y - py) / ph, w: R / pw, h: R / ph, zoom: zoom * (1 + g.up * .05), side, hide: turning ? Math.abs(Math.cos(angle * Math.PI / 180)) : 1, gx: (g.x / W - .5) * 2, gy: (g.y / H - .5) * 2 });
  };
  ctx.every(dt => {
    if (!dt) return; const ox = g.x, oy = g.y, oa = g.a, ou = g.up, still = calm(); g.x = still && held === null ? t.x : damp(g.x, t.x, t.k, dt); g.y = still && held === null ? t.y : damp(g.y, t.y, t.k, dt); g.up = damp(g.up, t.up, 12, dt); const os = slip; slip = still ? slide() : damp(slip, slide(), 14, dt); px = x0 + slip; g.vx = damp(g.vx, (g.x - ox) / dt, 10, dt);
    const want = hang() + (still ? 0 : clamp(g.vx * .00042, -.34, .34)); g.va += ((want - g.a) * 95 - g.va * 13) * Math.min(dt, .033); g.a += g.va * Math.min(dt, .033); listen(dt);
    if (!dirty && Math.abs(slip - os) + Math.abs(g.x - ox) + Math.abs(g.y - oy) < .02 && Math.abs(g.a - oa) < 2e-4 && Math.abs(g.up - ou) < 1e-3) return; dirty = false; put();
  });
  put();
  // left alone, it slides on to the picture by itself, to show what it is for
  if (!lost) ctx.after(1500, () => { if (!lost && !turning && rests) { A.fx('scritch', { vol: .06 }); t.up = .5; go(x0 + pw * .40, py + ph * .50, 2.6); ctx.after(1500, () => { if (held === null) t.up = 0; }); } });
  return { relang() { print.setAttribute('aria-label', ctx.tr(T.photo.name)); dirty = true; }, close() { ro.disconnect(); glass.end(); } };
}

// ============================================================================ the lens
// The lens of the magnifying glass: a round picture of what lies under it, larger, squeezed and a little coloured towards the rim, with a window reflected in it.
// const l = lens([pictures]); l.size(radius); l.draw({ u, v, w, h, zoom, side, hide, gx, gy }); l.end(). Drawn by the graphics chip; plainly on a canvas where there is none.
const VS = 'attribute vec2 a; varying vec2 p; void main() { p = vec2(a.x, -a.y); gl_Position = vec4(a, 0., 1.); }';
const FS = `precision highp float; varying vec2 p; uniform sampler2D t; uniform vec2 c, s, g; uniform float z, px, hide;
vec4 look(vec2 q) { vec2 u = c + q * s; vec2 e = step(vec2(0.), u) * step(u, vec2(1.)); return texture2D(t, u) * e.x * e.y; }
vec4 near(vec2 q) { float o = px * .28 / z; return .25 * (look(q + vec2(o, o * .5)) + look(q + vec2(-o * .5, o)) + look(q + vec2(-o, -o * .5)) + look(q + vec2(o * .5, -o))); }
float pane(vec2 q, vec2 b) { vec2 d = smoothstep(b + .035, b - .035, abs(q)); return d.x * d.y; }
void main() {
  float r = length(p); if (r > 1.) discard; float r2 = r * r, r6 = r2 * r2 * r2, k = (1. + .14 * r6 + .40 * r6 * r6) / z, f = .010 * r6;
  vec4 m = near(p * k); vec4 a = near(p * k * (1. + f)), b = near(p * k * (1. - f)); vec4 col = vec4(a.r, m.g, b.b, m.a) * hide;
  col.rgb *= 1.05 - .62 * smoothstep(.80, 1., r); col.rgb += col.a * .035 * smoothstep(.9, .0, r); col.a = max(col.a, .30 * smoothstep(.84, 1., r));
  vec2 q = p * (1. + .22 * r2) - vec2(-.44, -.47) + g * vec2(.07, .05); q = mat2(.94, -.34, .34, .94) * q; float w = pane(q - vec2(-.085, -.10), vec2(.068, .085)) + pane(q - vec2(.085, -.10), vec2(.068, .085)) + pane(q - vec2(-.085, .10), vec2(.068, .085)) + pane(q - vec2(.085, .10), vec2(.068, .085));
  float rim = smoothstep(.80, .97, r) * smoothstep(1., .965, r) * smoothstep(.55, 1., dot(normalize(p + 1e-4), normalize(vec2(.62, .78)))); float l = w * .17 * smoothstep(1., .72, r) + rim * .32 + .05 * smoothstep(.2, 1.1, dot(p, vec2(-.6, -.75)));
  col = vec4(col.rgb * (1. - l) + l * vec3(1., .985, .95), col.a * (1. - l) + l); gl_FragColor = col * smoothstep(1., 1. - px * 1.5, r);
}`;
function lens(pics) {
  const node = el('canvas'), dpr = Math.min(2, devicePixelRatio || 1), gl = node.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); let R = 1;
  const size = r => { if (Math.abs(r - R) < .5) return; R = r; node.width = node.height = Math.round(2 * R * dpr); node.style.width = node.style.height = 2 * R + 'px'; gl?.viewport(0, 0, node.width, node.height); };
  if (!gl) { // no graphics chip to be had: a round hole with the enlarged picture in it
    const c = node.getContext('2d'); return { node, size, end() {}, draw({ u, v, w, h, zoom, side, hide }) { const n = node.width, i = pics[side], a = i.naturalWidth, b = i.naturalHeight; c.clearRect(0, 0, n, n); c.save(); c.globalAlpha = hide; c.beginPath(); c.arc(n / 2, n / 2, n / 2, 0, 7); c.clip(); c.drawImage(i, (u - w / zoom) * a, (v - h / zoom) * b, 2 * w / zoom * a, 2 * h / zoom * b, 0, 0, n, n); c.restore(); } };
  }
  const sh = (k, src) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); return s; }, P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) console.error('lens', gl.getProgramInfoLog(P), gl.getShaderInfoLog(gl.getAttachedShaders(P)[1]));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); const U = n => gl.getUniformLocation(P, n), at = Object.fromEntries(['c', 's', 'g', 'z', 'px', 'hide'].map(n => [n, U(n)]));
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const tex = pics.map(i => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); return t; });
  gl.disable(gl.BLEND); return { node, size, draw({ u, v, w, h, zoom, side, hide, gx, gy }) { gl.bindTexture(gl.TEXTURE_2D, tex[side]); gl.uniform2f(at.c, u, v); gl.uniform2f(at.s, w, h); gl.uniform2f(at.g, gx, gy); gl.uniform1f(at.z, zoom); gl.uniform1f(at.px, 1 / (R * dpr)); gl.uniform1f(at.hide, hide); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); }, end() { tex.forEach(t => gl.deleteTexture(t)); gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
