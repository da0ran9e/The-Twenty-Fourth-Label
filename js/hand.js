// One solid thing in the player's hands: a see-through canvas, a warm lamp, a cool window, and some weight.
// const h = await hand(ctx, 'kettle', { size: [.3, .3], pose: [.3, -.5], weight: 3, onTap(part, hit, h) {}, onTurn(h) {}, onShake(k, h) {}, onGrab(part, hit, h) {}, tick(dt, t, h) {} })
import * as THREE from './lib/three.module.min.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { clamp, damp, ease, lerp } from './util.js';
import { bytes } from './bytes.js';
export { THREE };
const V3 = THREE.Vector3, Q = THREE.Quaternion, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);

// The film curve the rooms are graded with (_grade in build/roomkit.py), so a thing matches the room it came from.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 x ) { x *= toneMappingExposure; x = clamp( x * ( 2.35 * x + .06 ) / ( x * ( 2.25 * x + .62 ) + .13 ), 0., 1. ); return x; }');

// ---------------------------------------------------------------- the file
/** Pictures are read straight from the file's own bytes: the page's frame may refuse to fetch blob: addresses. */
const picture = blob => 'createImageBitmap' in window && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent) ? createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  : new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(blob); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; });
const direct = parser => ({ name: 'EXT_texture_webp', async loadTexture(n) {
  const { json } = parser, d = json.textures[n], im = json.images[d.extensions?.EXT_texture_webp?.source ?? d.source], t = new THREE.Texture(await picture(new Blob([await parser.getDependency('bufferView', im.bufferView)], { type: im.mimeType })));
  t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; parser.associations.set(t, { textures: n }); return t;
} });
const get = id => bytes(new URL(`../hands/${id}.json`, import.meta.url));
/** Ask the browser to have a thing ready before it is picked up. */
export const preload = id => get(id).then(() => true, () => false);
/** The bare model: { root, parts: { name: node } }. */
export async function load(id) {
  const g = await new GLTFLoader().register(direct).parseAsync(await get(id), ''), parts = {};
  g.scene.traverse(o => { if (o.name && !o.isMesh) parts[o.name] = o; if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); return { root: g.scene, parts, extras: g.scene.userData };
}
export const free = root => root.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) { v.image?.close?.(); v.dispose(); } m.dispose(); } o.shadow?.map?.dispose(); });

// ---------------------------------------------------------------- what metal and glaze have to reflect: a dim room, a window with panes, a lamp
function surroundings(ren, dim = 1) {
  const s = new THREE.Scene(), put = (geo, c, k, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k * dim), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); return m; };
  const room = new THREE.SphereGeometry(9, 32, 20), p = room.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color('#1a1410'), b = new THREE.Color('#5b554e'), c = new THREE.Color('#39404d'), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 9, x = p.getX(i) / 9; t.copy(a).lerp(b, clamp(y * 1.4 + .5)).lerp(c, clamp(-x * .7)).toArray(col, i * 3); } room.setAttribute('color', new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(room, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const w = new THREE.Group(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.92, 1.0), new THREE.MeshBasicMaterial({ color: new THREE.Color('#dbe8ff').multiplyScalar((9.5 + j * 2.6) * dim), side: THREE.DoubleSide })); m.position.set((i - 1) * 1.04, (j - 1) * 1.12, 0); w.add(m); } w.position.set(-4.1, 2.5, 2.6); w.lookAt(0, 0, 0); s.add(w);
  put(new THREE.CircleGeometry(.75, 24), '#ffc98a', 34, 3.2, 3.6, 3.4); put(new THREE.PlaneGeometry(1.3, 4.4), '#cfdcf2', 3.4, 4.2, .8, -4.2); put(new THREE.PlaneGeometry(5, 1.6), '#ffdcb4', .9, 0, 5.5, -1); put(new THREE.PlaneGeometry(9, 9), '#4b3322', .55, 0, -4.5, 1.5);
  const g = new THREE.PMREMGenerator(ren), rt = g.fromScene(s, .018); g.dispose(); free(s); return rt;
}

// ---------------------------------------------------------------- weave and skin too fine for the pictures, worked out in the shader. twill: how much of it is diagonal rib
export function grain(m, scale, depth, twill = 0) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position * length(modelMatrix[0].xyz);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vObj; float gh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float gn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float gH(vec3 p){ return gn(p)*.6+gn(p*2.3+7.)*.4+${twill.toFixed(2)}*(.5+.5*sin(dot(p,vec3(2.6,3.4,2.9))+gn(p*.4)*1.5)); }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 gp=vObj*${scale.toFixed(1)}, gx=dFdx(gp), gy=dFdy(gp); float gk=1.-smoothstep(.5,1.3,max(length(gx),length(gy))); if(gk>0.){ float g0=gH(gp); vec2 dh=vec2(gH(gp+gx)-g0,gH(gp+gy)-g0)*${depth.toFixed(6)}*gk; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1)*faceDirection; normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2)); } }`);
  }; m.needsUpdate = true; return m;
}

// ---------------------------------------------------------------- the viewer
/**
 * size: [width, height] in metres that must fit in the free part of the screen. far: distance of the eye, metres. pose: [tip towards you, turn, roll] or a quaternion. weight: 1 a cup, 3 a kettle.
 * free: false keeps it from turning past `limit` ([tip, turn] in radians either side of the pose). zoom: [least, most].
 */
export async function hand(ctx, id, { size = null, far = .8, pose = [.25, -.4], weight = 1, limit = null, zoom = [.85, 3], level = .9, centre = [0, 0, 0], light = {}, area = () => ctx.area(), onTurn, onTap, onShake, onGrab, tick, ready } = {}) {
  const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;outline:none;opacity:0;transition:opacity .3s,transform .35s ease-in'; cv.tabIndex = 0; ctx.box.append(cv);
  const ren = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .02, 6), pivot = new THREE.Group(), body = new THREE.Group(), anims = new Set();
  ren.toneMapping = THREE.CustomToneMapping; ren.toneMappingExposure = light.exposure || 1; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap; ren.setClearColor(0, 0); cam.position.z = far; scene.add(pivot); pivot.add(body);
  const toQ = p => p.isQuaternion ? p.clone() : new Q().setFromAxisAngle(Z, p[2] || 0).multiply(new Q().setFromAxisAngle(X, p[0])).multiply(new Q().setFromAxisAngle(Y, p[1])), R = size ? Math.max(...size) / 2 : .15;
  let env = null, dead = false, shown = false, dirty = 2, W = 1, H = 1, full = 1, dpr = 1, slow = 0; const rest = toQ(pose), off = [0, 0]; const goal = rest.clone(), spin = new V3(), held = new Map(), view = { x: 0, y: 0, k: 1 }, want = { x: 0, y: 0, k: 1 }, pan = { x: 0, y: 0, z: 1, tz: 1 };
  const h = { ctx, THREE, scene, cam, ren, canvas: cv, pivot, body, goal, get q() { return pivot.quaternion; }, get dead() { return dead; }, get zoom() { return pan.tz; }, parts: {}, lights: {}, spin };
  // ---- lights: lamp from the right and above, window from the left
  const sun = (c, k, x, y, z) => { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); scene.add(l); return l; }; const key = h.lights.key = sun(light.keyColor || '#ffcf9c', light.key ?? 3.1, ...(light.keyAt || [1.5, 2.1, 1.5])), win = h.lights.win = sun('#b9d0ff', light.win ?? 1.5, ...(light.winAt || [-2, 1.1, .7]));
  key.castShadow = light.shadow !== false; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -R * 1.5, right: R * 1.5, top: R * 1.5, bottom: -R * 1.5, near: .5, far: 5 }); key.shadow.bias = -.0006; key.shadow.normalBias = R * .012; key.shadow.radius = 3.2;
  // ---- tidy up. Registered with the shell first, so it happens however the thing is closed, even half loaded
  const close = h.close = () => { if (dead) return; dead = true; anims.clear(); cv.style.transform = 'translateY(5%) scale(.93)'; ro.disconnect(); setTimeout(() => { free(scene); env?.dispose(); ren.dispose(); ren.forceContextLoss(); cv.remove(); }, window.__fast ? 0 : 380); }; const ro = new ResizeObserver(() => measure());
  ctx.on({ addEventListener() {}, removeEventListener: close }, 'close', close);
  // ---- fitting it into the free part of the screen
  const measure = h.measure = () => { if (dead) return; const a = area(), w = cv.clientWidth || 1, t = cv.clientHeight || 1; want.k = Math.min(a.w / h.size[0], a.h / h.size[1]); want.x = a.x + a.w / 2 - off[0] * want.k; want.y = a.y + a.h / 2 + off[1] * want.k; if (w !== W || t !== H || !shown) { W = w; H = t; full = Math.min(2, devicePixelRatio || 1); dpr = full; ren.setPixelRatio(dpr); ren.setSize(W, H, false); Object.assign(view, want); } wake(); }; h.size = size || [.24, .24]; h.off = off;
  /** Ask for another stretch of the scene to fill the free part of the screen: [width, height] and its middle, metres. */
  h.frame = (wh, mid = [0, 0]) => { h.size = wh; off[0] = mid[0]; off[1] = mid[1]; measure(); };
  const wake = h.wake = () => { dirty = 2; };
  const lens = () => { const k = view.k * pan.z, x = view.x + pan.x, y = view.y + pan.y; cam.aspect = W / H; cam.fov = 2 * Math.atan(H / 2 / k / far) * 180 / Math.PI; cam.setViewOffset(W, H, W / 2 - x, H / 2 - y, W, H); };
  /** Where a point of the scene is on the canvas, in CSS pixels. */
  h.screen = v => { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; };
  h.ppm = () => view.k * pan.z;
  const ray = new THREE.Raycaster(), at = (x, y, list) => { ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); for (const i of ray.intersectObjects(list || [pivot], true)) { let o = i.object, vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false; if (!vis || o.userData.ghost) continue; while (o && !(o.name in h.parts)) o = o.parent; i.part = o?.name || ''; return i; } return null; }; h.at = at; h.ray = ray;
  // ---- moving things: h.anim(ms, k => ...) runs k from 0 to 1 and resolves
  h.anim = (ms, f, curve = ease) => new Promise(ok => { const a = { t: 0, ms: window.__fast ? 1 : ms, f, curve, ok }; anims.add(a); wake(); });
  /** Bring it to a pose, as the hands would. */
  h.pose = (p, z) => { goal.copy(toQ(p)); if (z) { pan.tz = z; pan.x = pan.y = 0; } wake(); };
  h.setPose = p => { goal.copy(toQ(p)); pivot.quaternion.copy(goal); spin.set(0, 0, 0); wake(); };
  h.nudge = (x, y, z) => { spin.x += x; spin.y += y; spin.z += z; wake(); };
  // ---- turning. The hand leads (goal), the thing follows on a spring; heavier things follow later and swing a little past
  const dq = new Q(), e = new V3(), u = new V3(), hold = () => { if (!limit) return; const a = new THREE.Euler().setFromQuaternion(dq.copy(goal), 'XYZ'), [p, y] = Array.isArray(pose) ? pose : [0, 0], soft = held.size ? .25 : 0, lim = (v, c, r) => v > c + r ? c + r + (v - c - r) * soft : v < c - r ? c - r + (v - c + r) * soft : v; goal.setFromEuler(new THREE.Euler(lim(a.x, p, limit[0]), lim(a.y, y, limit[1]), a.z * (held.size ? .6 : 0) + (pose[2] || 0) * (held.size ? .4 : 1), 'XYZ')); };
  const roll = (dx, dy) => { const k = 1.1 / (view.k * pan.z ** .6 * R); goal.premultiply(dq.setFromAxisAngle(Y, dx * k)).premultiply(dq.setFromAxisAngle(X, dy * k)).normalize(); hold(); };
  const settle = () => { if (level) { u.copy(Y).applyQuaternion(goal); const m = Math.hypot(u.x, u.y); if (m > .2) goal.premultiply(dq.setFromAxisAngle(Z, (u.y < 0 ? Math.atan2(-u.x, -u.y) : Math.atan2(u.x, u.y)) * level * Math.min(1, m * 1.6))); } hold(); };
  h.settle = settle;
  const inv = new Q(), follow = dt => {
    const w0 = 24 / Math.sqrt(weight), z = weight > 1.5 ? .58 : .66, n = Math.ceil(dt * 120), s = dt / Math.max(n, 1);
    for (let i = 0; i < n; i++) {
      dq.copy(goal).multiply(inv.copy(pivot.quaternion).invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const a = 2 * Math.acos(clamp(dq.w, -1, 1)), b = Math.sqrt(1 - dq.w * dq.w); b > 1e-6 ? e.set(dq.x, dq.y, dq.z).multiplyScalar(a / b) : e.set(0, 0, 0);
      spin.addScaledVector(e, w0 * w0 * s).multiplyScalar(Math.exp(-2 * z * w0 * s)); const l = spin.length(); if (l > 1e-5) pivot.quaternion.premultiply(dq.setFromAxisAngle(u.copy(spin).divideScalar(l), l * s)).normalize();
    } return e.length() + spin.length() * .06;
  };
  // ---- fingers
  const trail = []; let grab = null, tapAt = null, pinch = null, flips = [], lastDir = 0, lastShake = 0;
  const xy = ev => { const b = cv.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
  ctx.on(cv, 'pointerdown', ev => { if (!shown) return; try { cv.setPointerCapture(ev.pointerId); } catch { /* a script's own event */ } const [x, y] = xy(ev); held.set(ev.pointerId, [x, y]); cv.style.cursor = 'grabbing'; trail.length = 0; trail.push([x, y, performance.now()]); if (held.size === 1) { tapAt = [x, y, performance.now()]; const i = at(x, y); grab = onGrab?.(i?.part || '', i, h, x, y) || null; if (!grab) goal.copy(pivot.quaternion); } else { tapAt = null; grab?.up?.(true); grab = null; const [a, b] = [...held.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: pan.tz, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; } wake(); });
  const zoomTo = (z, x, y) => { const z1 = clamp(z, ...zoom), k = z1 / pan.z, m = Math.max(0, z1 - 1) * .5; pan.x = clamp((x - view.x) * (1 - k) + pan.x * k, -h.size[0] * view.k * m, h.size[0] * view.k * m); pan.y = clamp((y - view.y) * (1 - k) + pan.y * k, -h.size[1] * view.k * m, h.size[1] * view.k * m); pan.z = pan.tz = z1; wake(); };
  ctx.on(cv, 'pointermove', ev => {
    const p = held.get(ev.pointerId), [x, y] = xy(ev); if (!p) { if (ev.pointerType === 'mouse' && shown && h.hover) cv.style.cursor = h.hover(at(x, y)?.part || '') ? 'pointer' : 'grab'; return; } const dx = x - p[0], dy = y - p[1]; p[0] = x; p[1] = y; wake();
    if (held.size === 2 && pinch) { const [a, b] = [...held.values()], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; pan.x += c[0] - pinch.c[0]; pan.y += c[1] - pinch.c[1]; pinch.c = c; zoomTo(pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, ...c); return; }
    if (tapAt && Math.hypot(x - tapAt[0], y - tapAt[1]) > 9) tapAt = null; if (grab) { grab.move?.(x, y, dx, dy); return; } if (tapAt) return void (p[2] = (p[2] || 0) + dx, p[3] = (p[3] || 0) + dy); if (p[2] || p[3]) { roll(p[2] + dx, p[3] + dy); p[2] = p[3] = 0; } else roll(dx, dy);
    const n = performance.now(); trail.push([x, y, n]); while (trail.length > 2 && n - trail[0][2] > 90) trail.shift();
    // shaking: the finger turns back on itself three times within half a second or so
    const v = Math.abs(dx) > Math.abs(dy) ? dx : dy, d = Math.sign(v); if (Math.abs(v) > 3 && d !== lastDir) { if (lastDir) flips.push(n); lastDir = d; flips = flips.filter(t => n - t < 900); if (flips.length > 1 && n - lastShake > 500) { lastShake = n; onShake?.(flips.length, h); } }
  });
  const up = ev => { if (!held.delete(ev.pointerId)) return; cv.style.cursor = 'grab'; wake(); if (held.size) { pinch = null; const q = [...held.values()][0]; q[2] = q[3] = 0; return; } pinch = null; lastDir = 0; if (pan.tz < 1) { pan.tz = 1; } if (grab) { grab.up?.(ev.type === 'pointercancel', !!tapAt); grab = null; if (!tapAt) return; } if (tapAt && ev.type === 'pointerup' && performance.now() - tapAt[2] < 450) { const i = at(tapAt[0], tapAt[1]); onTap?.(i?.part || '', i, h); tapAt = null; return; } tapAt = null;
    const a = trail[0], b = trail[trail.length - 1], t = b && a ? Math.max(16, performance.now() - a[2]) : 1e9, k = .22 + weight * .05; if (a && b && performance.now() - b[2] < 80) roll((b[0] - a[0]) / t * 1000 * k, (b[1] - a[1]) / t * 1000 * k); settle(); };
  ctx.on(cv, 'pointerup', up); ctx.on(cv, 'pointercancel', up);
  ctx.on(cv, 'wheel', ev => { ev.preventDefault(); const [x, y] = xy(ev); zoomTo(pan.tz * Math.exp(-clamp(ev.deltaY, -120, 120) * .0022), x, y); if (pan.tz <= 1) pan.x = pan.y = 0; }, { passive: false });
  ctx.on(cv, 'keydown', ev => { const d = { ArrowLeft: [-70, 0], ArrowRight: [70, 0], ArrowUp: [0, -70], ArrowDown: [0, 70] }[ev.key]; if (d) { ev.preventDefault(); roll(...d); settle(); wake(); } else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onTap?.(h.main || '', null, h); } else if (ev.key === '+' || ev.key === '=' || ev.key === '-') zoomTo(pan.tz * (ev.key === '-' ? .8 : 1.25), view.x, view.y); });
  ctx.on(cv, 'webglcontextrestored', () => { env?.dispose(); env = surroundings(ren, light.env ?? 1); scene.environment = env.texture; wake(); });
  // ---- once a frame, called by the shell; draws only when something has moved
  let last = 0; const prev = new Q();
  ctx.every((dt, t) => {
    if (dead || !shown) return; let busy = held.size > 0; for (const a of [...anims]) { a.t += dt * 1000; const k = clamp(a.t / a.ms); a.f(a.curve(k), k); busy = true; if (k >= 1) { anims.delete(a); a.ok(true); } }
    if (follow(dt) > .0012) busy = true; else { pivot.quaternion.copy(goal); spin.set(0, 0, 0); } if (tick?.(dt, t, h)) busy = true;
    for (const c of ['x', 'y', 'k']) { const d = want[c] - view[c]; if (Math.abs(d) > want[c] * .0006) { view[c] = damp(view[c], want[c], 9, dt); busy = true; } else view[c] = want[c]; } if (Math.abs(pan.tz - pan.z) > .001) { const k = pan.z; pan.z = damp(pan.z, pan.tz, 10, dt); if (!held.size && pan.tz <= 1) { pan.x *= .8; pan.y *= .8; } busy = busy || k !== pan.z; } else pan.z = pan.tz; if (pan.tz <= 1 && !held.size && (pan.x || pan.y)) { pan.x = Math.abs(pan.x) < .4 ? 0 : damp(pan.x, 0, 8, dt); pan.y = Math.abs(pan.y) < .4 ? 0 : damp(pan.y, 0, 8, dt); busy = true; }
    if (Math.abs(prev.dot(pivot.quaternion)) < .9999999) { prev.copy(pivot.quaternion); onTurn?.(h); }
    if (busy) dirty = 2; if (!dirty) { last = 0; return; }
    // a slow phone gets fewer pixels while things move, and the full sharpness as soon as they stop
    if (busy && last && t - last < .2) { slow = lerp(slow, t - last, .08); if (slow > .027 && dpr > 1.2) { dpr = Math.max(1.2, dpr - .25); slow = .016; } } last = t; dirty = busy ? 2 : dirty - 1; const r = busy && !h.sharp ? dpr : full; if (ren.getPixelRatio() !== r) { ren.setPixelRatio(r); ren.setSize(W, H, false); } h.draw();
  });
  h.draw = () => { lens(); ren.render(scene, cam); h.frames = (h.frames || 0) + 1; };
  // ---- fetch it, light it, lift it into view
  env = surroundings(ren, light.env ?? 1); scene.environment = env.texture; const m = id ? await load(id) : { root: new THREE.Group(), parts: {} }; if (dead) { free(m.root); return h; } Object.assign(h, m); ctx.hand = h; body.add(m.root); body.position.set(-centre[0], -centre[1], -centre[2]); await ready?.(h); if (dead) return h;
  if (!size) { // how much room it takes in its resting pose, as the eye sees it
    const b = [9, -9, 9, -9], v = new V3(); pivot.quaternion.copy(goal); scene.updateMatrixWorld(true); body.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0, n = Math.max(1, p.count >> 10); i < p.count; i += n) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const k = far / (far - v.z), x = v.x * k, y = v.y * k; b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], y); b[3] = Math.max(b[3], y); } }); h.size = [(b[1] - b[0]) * 1.05, (b[3] - b[2]) * 1.05]; off[0] = (b[0] + b[1]) / 2; off[1] = (b[2] + b[3]) / 2;
  }
  ro.observe(ctx.root); const foot = ctx.root.querySelector('.foot'); if (foot) ro.observe(foot); measure(); lens(); ren.compile(scene, cam); shown = true; cv.style.opacity = 1; pivot.quaternion.copy(goal).premultiply(new Q().setFromAxisAngle(X, .5)).multiply(new Q().setFromAxisAngle(Y, -.55)); if (!window.__fast) h.anim(620, k => { pivot.position.y = (k - 1) * R * .9; }, k => 1 - (1 - k) ** 3); return h;
}
