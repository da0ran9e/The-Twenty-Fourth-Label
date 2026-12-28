// The window on the world: draws the current place, moves the camera, turns drags and taps into looking and touching.
import * as T from '../lib/three.module.min.js';
import { Room, Rig } from './room.js';
import { Air } from './air.js';
import { clamp, damp, lerp } from '../util.js';

/** Light and sky by the hour (14 to 18): colour over the room, torch, night outside, three sky colours. */
const HOURS = [
  { h: 14, g: [1, 1, 1], out: [1, 1, 1], torch: 0, night: 0, sky: ['#86ade0', '#d3e3f4', '#fdf3e6'], dust: .6 },
  { h: 15, g: [1.05, .96, .84], out: [1.05, .93, .80], torch: 0, night: .04, sky: ['#7f9fd6', '#ecd9c6', '#ffcb8e'], dust: .75 },
  { h: 16, g: [.60, .60, .74], out: [.68, .64, .84], torch: 0, night: .42, sky: ['#3d5390', '#9484b4', '#f3a487'], dust: .25 },
  { h: 17, g: [.24, .27, .40], out: [.26, .31, .52], torch: 1, night: 1, sky: ['#0d1533', '#1e2b58', '#46507f'], dust: 0 },
  { h: 18, g: [.17, .20, .32], out: [.20, .25, .46], torch: 1, night: 1, sky: ['#080e26', '#141f45', '#2b3767'], dust: 0 }];
const OUT = { village: { out: true, size: .55, box: [44, 22, 40], cen: [0, 8, 3], flakes: 900 }, lane: { out: true, size: .6, box: [13, 6.5, 13], cen: [0, 2.6, -4], flakes: 800 }, station: { cen: [0, 1.3, -1] } };
for (const h of HOURS) h.sky = h.sky.map(c => new T.Color(c).convertLinearToSRGB()); // everything here is painted in plain screen colours
const v3 = new T.Vector3();

export class View {
  constructor(canvas) {
    this.cv = canvas; this.small = Math.min(screen.width, screen.height) < 600 || (navigator.deviceMemory || 8) < 4; this.keep = this.small || (navigator.maxTouchPoints > 1 && !navigator.deviceMemory) ? 1 : 2; /* rooms held in memory: one on phones, and on tablets that will not say what they have */ const gl = this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.outputColorSpace = T.LinearSRGBColorSpace; gl.setClearColor('#07090f');
    this.cam = new T.PerspectiveCamera(50, 1, .05, 260); this.rig = new Rig(this.cam); this.cache = new Map(); this.room = null; this.hour = 14; this.toHour = 14; this.dim = 0; this.toDim = 0; this.R = { on: 0, r: 0 }; this.t = 0; this.last = 0; this.torch = new T.Vector2(0, -.1); this.toTorch = new T.Vector2(0, -.1); this.frames = []; this.paused = false; this.dpr = Math.min(devicePixelRatio || 1, 2.5);
    this.pointer(); this.resize(); addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 400)); /* iPhones give the old size at first */ addEventListener('pointerdown', () => { this.awake = true; }, { once: true, capture: true }); canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { this.dirty = 2; });
  }
  resize() { const w = this.W = innerWidth, h = this.H = innerHeight, px = Math.min(this.dpr, Math.sqrt(3.2e6 / (w * h))); this.gl.setPixelRatio(px); this.gl.setSize(w, h, false); this.px = px; this.dirty = 2; }
  // ---------------------------------------------------------------- places
  async load(id) {
    let r = this.cache.get(id); if (r) { this.cache.delete(id); this.cache.set(id, r); return r; }
    r = await Room.load(id, { small: this.small }); r.air = new Air(r, OUT[id] || {}); this.cache.set(id, r); for (const [k, o] of this.cache) if (this.cache.size > this.keep && o !== this.room && k !== id) { o.air.mesh.geometry.dispose(); o.dispose(); this.cache.delete(k); }
    return r;
  }
  /** Fetch the files of a place quietly, so that going there is quick. */
  hint(id) { const s = this.small ? '_s' : ''; for (const f of ['room.json', 'geo.json', `now${s}.webp`, `then${s}.webp`]) fetch(`rooms/${id}/${f}`, { priority: 'low' }).then(r => r.arrayBuffer()).catch(() => {}); /* read to the end: a body left unread holds its connection, and after six of them nothing else loads */ }
  show(room) { const old = this.room; this.room = room; this.rig.set(room); room.U.uR.value = 0; room.U.uShadowK.value = 0; this.R = { r: 0 }; this.gl.compile(room.scene, this.cam); if (this.keep < 2 && old && old !== room && !this.cache.has(old.id)) old.dispose(); this.light(0); }
  // ---------------------------------------------------------------- the reveal: 1958 spreads from a point, or drains away
  reveal(from, reach, secs, onK) { const U = this.room.U, r0 = U.uR.value, r1 = reach ? reach : 0; if (from) U.uFrom.value.set(...from); return this.tween(secs, k => { const far = Math.max(r0, r1), q = reach ? k : 1 - k, near = Math.min(9, far); U.uR.value = q < .82 ? near * (q / .82) ** 1.9 : near + (far - near) * ((q - .82) / .18) ** 2; onK?.(q); }).then(() => { if (!reach) U.uR.value = 0; }); }
  /** Resolves when the camera is back from a close look, near enough to touch things again. */
  settle(k = .1) { if (window.__fast || window.__still) return Promise.resolve(); return new Promise(ok => { let t = 0; const f = dt => { t += dt; if (t > 1.6 || (!this.rig.tk && this.rig.k < k)) { this.jobs.delete(f); ok(); } }; this.jobs.add(f); }); }
  /** A slow look along the room, given up as soon as a hand takes over. */
  glance(from, to, secs) { if (window.__fast || window.__still) { this.rig.x = this.rig.tx = to; return; } this.rig.x = this.rig.tx = from; let t = 0, last = from; const f = dt => { if (this.rig.tk || Math.abs(this.rig.tx - last) > 1e-6 || t >= 1) return void this.jobs.delete(f); t = clamp(t + dt / secs); const k = t * t * (3 - 2 * t); last = this.rig.tx = from + (to - from) * k; }; this.jobs.add(f); }
  tween(secs, fn) { if (window.__fast) { fn(1); return new Promise(ok => setTimeout(ok, 5)); } const T0 = secs; return new Promise(ok => { let t = 0; const f = dt => { t += dt; const k = clamp(t / T0); fn(k); if (k >= 1) { this.jobs.delete(f); ok(); } }; this.jobs.add(f); }); }
  jobs = new Set();
  // ---------------------------------------------------------------- light of the hour
  light(dt) {
    const room = this.room; if (!room) return; this.hour = dt ? lerp(this.hour, this.toHour, 1 - Math.exp(-.55 * dt)) : this.toHour; if (Math.abs(this.hour - this.toHour) < .004) this.hour = this.toHour; const i = clamp(Math.floor(this.hour) - 14, 0, 3), a = HOURS[i], b = HOURS[i + 1], k = clamp(this.hour - a.h), U = room.U, out = room.id === 'village' || room.id === 'lane', key = out ? 'out' : 'g';
    U.uGrade.value.set(...[0, 1, 2].map(n => lerp(a[key][n], b[key][n], k))); this.lampOn = lerp(a.torch, b.torch, smoothK(k)); U.uNight.value = room.id === 'village' ? (this.forceNight ?? lerp(a.night, b.night, smoothK(k))) : 0;
    for (const [n, u] of [[0, 'uSkyA'], [1, 'uSkyM'], [2, 'uSkyB']]) U[u].value.copy(a.sky[n]).lerp(b.sky[n], k); room.air.U.uDust.value = lerp(a.dust, b.dust, k);
  }
  // ---------------------------------------------------------------- pointer
  pointer() {
    const c = this.cv, P = new Map(); let start = null, moved = 0, pinch = 0;
    c.addEventListener('pointerdown', e => { this.onDown?.(); P.set(e.pointerId, [e.clientX, e.clientY]); try { c.setPointerCapture(e.pointerId); } catch { /* gone already */ } if (P.size === 1) { start = [e.clientX, e.clientY, performance.now()]; moved = 0; } else pinch = this.span(P); this.aimAt(e); }); addEventListener('pointermove', e => this.aimAt(e), { passive: true });
    c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.hypot(dx, dy); if (this.locked) return; if (P.size === 2) { const s = this.span(P); this.rig.tz = clamp(this.rig.tz + (s - pinch) / 260); pinch = s; } else this.rig.drag(dx / Math.min(this.W, 760) * 1.5, dy / this.H * 1.6); });
    const up = e => { if (!P.delete(e.pointerId)) return; if (!P.size && start && moved < (e.pointerType === 'mouse' ? 12 : 20) && performance.now() - start[2] < 700 && e.type === 'pointerup') this.onTap?.(e.clientX, e.clientY); if (!P.size) start = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    let z0 = 0; for (const [n, f] of [['gesturestart', () => { z0 = this.rig.tz; }], ['gesturechange', e => { if (!P.size && !this.locked) this.rig.tz = clamp(z0 + Math.log2(e.scale || 1)); }], ['gestureend', () => {}]]) addEventListener(n, e => { e.preventDefault(); f(e); }, { passive: false }); // Safari: two fingers on a trackpad come nearer, and nowhere do they enlarge the page
    c.addEventListener('wheel', e => { e.preventDefault(); if (this.locked) return; if (e.ctrlKey) this.rig.tz = clamp(this.rig.tz - e.deltaY / 160); else this.rig.drag(-(Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY * .6) / 700, 0); }, { passive: false });
  }
  span(P) { const [a, b] = [...P.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  aimAt(e) { this.toTorch.set(e.clientX / this.W * 2 - 1, 1 - e.clientY / this.H * 2); }
  /** Where a point of the room is on the screen: [x, y, in front and inside?]. */
  at(p) { v3.set(...p).project(this.cam); return [(v3.x + 1) / 2 * this.W, (1 - v3.y) / 2 * this.H, v3.z < 1 && Math.abs(v3.x) < 1.02 && Math.abs(v3.y) < 1.02, v3.z < 1]; }
  /** Which side a point is on, for things out of the picture: below nought to the left, and the further the bigger. */
  side(p) { v3.set(...p).applyMatrix4(this.cam.matrixWorldInverse); return Math.atan2(v3.x, -v3.z); }
  // ---------------------------------------------------------------- one frame
  frame(dt, draw = true) {
    this.t += dt; for (const f of [...this.jobs]) f(dt); this.dim = damp(this.dim, this.toDim, 5, dt); const room = this.room; if (!room) return; this.light(dt); this.rig.update(dt, this.t, this.W / this.H); const U = room.U; U.uT.value = this.t; U.uDim.value = this.dim; U.uFlick.value = 1 + Math.sin(this.t * 7.1) * .008 + Math.sin(this.t * 17.3) * .006; room.air.U.uPx.value = this.H * this.px;
    this.torch.lerp(this.toTorch, 1 - Math.exp(-9 * dt)); const sway = .02; v3.set(this.torch.x + Math.sin(this.t * .9) * sway, this.torch.y + Math.sin(this.t * 1.3) * sway, .5).unproject(this.cam).sub(this.cam.position).normalize(); U.uTorch.value.set(v3.x, v3.y, v3.z, this.lampOn * (1 - U.uNight.value)); if (draw) this.gl.render(room.scene, this.cam);
  }
  /** A slow machine gets fewer pixels, not fewer frames. But where fewer pixels change nothing (a phone that saves its battery shows thirty pictures a second, whatever one does) the sharp picture comes back and stays. */
  pace(avg) {
    const was = this.was; if (was && (this.dpr <= 1 || this.dpr < was.dpr * .7)) { this.was = null; if (avg > was.avg * .9) { this.best = Math.max(avg, was.avg); this.dpr = was.dpr; return this.resize(); } }
    if (this.dpr <= 1 || avg < Math.max(.026, (this.best || 0) * 1.15)) return; this.was ||= { dpr: this.dpr, avg }; this.dpr = Math.max(1, this.dpr * .82); this.resize();
  }
  /** Draw only when it is worth it: always while something moves, and at rest behind an open thing not at all. */
  tick(now) {
    const real = Math.min(.25, (now - this.last) / 1000), dt = clamp(real, 0, .05); this.last = now; if (window.__still) return; if (this.paused && !this.dirty && !this.jobs.size && Math.abs(this.dim - this.toDim) < .01 && Math.abs(this.rig.tk - this.rig.k) < .002) return; if (this.dirty) this.dirty--;
    if (this.awake && this.frames.push(real) > 80) this.pace(this.frames.splice(0).reduce((a, b) => a + b) / 81); this.frame(dt); this.onframe?.(dt);
  }
}
const smoothK = k => k * k * (3 - 2 * k);
