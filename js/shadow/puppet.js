// A jointed paper figure. Units are centimetres, feet at (0, 0), up is minus y, drawn facing right.
// Angles are in degrees and mean what an actor would mean: arms and legs forward and up are positive (0 hangs down, 90 points ahead, 180 straight up), elbows only bend forward, body and head positive lean or nod forward.
import { clamp } from '../util.js';
import { Track } from './track.js';
import { D, mul, put, inv, about, wander } from './cut.js';

const NUL = [1, 0, 0, 1, 0, 0];
/** Two bones of length a and b from the origin to (x ahead, y down). side 1 is an elbow, -1 a knee. Returns both angles. */
export function twoBone(x, y, a, b, side = 1) {
  const d = clamp(Math.hypot(x, y), Math.abs(a - b) + .2, a + b - .02); let f = Math.atan2(x, y) / D; if (side > 0 && f < -100) f += 360;
  const off = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)) / D, bend = 180 - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)) / D; return [f - off * side, bend * side];
}
export class Puppet {
  /** rig: see people.js. v: starting values for any channel, for example { x: 200, face: -1 }. */
  constructor(rig, v = {}) {
    this.rig = rig; this.tr = {}; this.v = {}; this.W = {}; this.F = {}; this.sim = {}; this.t = 0; this.seed = v.seed ?? 1; this.extra = []; this.lag = .05; this.parts = rig.parts.slice(); this.sort();
    const all = { x: 0, y: 0, rot: 0, face: 1, hface: 1, size: 1, hx: 0, hy: 0, body: 0, head: 0, jaw: 0, F: [3, 8, 0], B: [-3, 10, 0], fF: [5, 0, 0], fB: [-5, 0, 0], walk: 0, talk: 0, sing: 0, shake: 0, shrug: 0, neck: 0, squash: 0, breathe: 1, lid: 0, ...rig.rest, ...v };
    for (const c in all) if (c !== 'seed') this.tr[c] = new Track(all[c]);
  }
  sort() { this.order = this.parts.map((p, i) => [p.z || 0, i, p]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(a => a[2]); }
  /** Put something in a hand, on a head, on a back: a part like any other. */
  add(p) { this.parts.push(p); this.sort(); return this; }
  /** From time t, take dur seconds to reach this pose; ease as in cut.js. Channels starting with '@' swap a shape: {'@handF': 'point'}. */
  key(t, dur, pose, ease) { for (const c in pose) (this.tr[c] ||= new Track(c[0] === '@' ? undefined : 0)).add(t, dur, pose[c], ease); return this; }
  /** Several moves in a row, times counted from t0: seq(2, [0, .3, {...}], [.5, .2, {...}, 'b']). */
  seq(t0, ...moves) { for (const [t, d, p, e] of moves) this.key(t0 + t, d, p, e); return this; }
  hurry(t) { for (const c in this.tr) this.tr[c].hurry(t); }
  val(c, t = this.t) { return this.tr[c]?.num(t); }
  /** A place on the head's own 100-unit grid, on the stage: face(43, -24) is the mouth. */
  face(x, y) { const h = this.rig.head; return this.point('head', h.at[0] + x * h.k, h.at[1] + y * h.k); }
  /** Where a point of a part is on the stage right now. */
  point(id, x, y) { const p = this.parts.find(q => q.id === id); return put(this.W[id] || NUL, x ?? p.at[0], y ?? p.at[1]); }
  arm(side, t) {
    const A = this.rig.arm, T = this.F.torso, S = put(T, A[side].at[0], A[side].at[1] - this.v.shrug), back = -this.bodyNow;
    const solve = q => { if (typeof q === 'function') q = q(this); if (Array.isArray(q)) return q; if (q.mix) { const a = solve(q.mix[0]), b = solve(q.mix[1]); return a.map((x, i) => x + (b[i] - x) * q.mix[2]); }
      let X = q.x, Y = q.y; if (q.on) { const w = q.on.point(q.part, q.x, q.y); [X, Y] = put(this.rootInv, w[0], w[1]); } else if (q.w) [X, Y] = put(this.rootInv, X, Y);
      const [u, f] = twoBone(X - S[0], Y - S[1], A.a, A.b, q.side || 1); return [u - back, f, q.hw === undefined ? q.h || 0 : q.hw - (u + f)]; };
    const tr = this.tr[side], a = solve(tr.at(t)); if (this.lag) { const b = solve(tr.at(t - this.lag)), c = solve(tr.at(t - this.lag * 2)); return [a[0], b[1], c[2]]; } return a;
  }
  /** Feet on the ground while walking: each foot stays exactly where it was put down. */
  gait(v, side) {
    const S = this.rig.stride || 74, ph = (((v.x * Math.sign(v.face || 1)) / (S * (this.rig.k || 1) * v.size) + (side === 'F' ? 0 : .5)) % 1 + 1) % 1, st = .6; const h = this.rig.lift || 9;
    if (ph < st) { const u = ph / st; return [S * st * (.5 - u), Math.max(0, u - .72) * 14, u < .12 ? 16 * (1 - u / .12) : -Math.max(0, u - .6) * 62]; }
    const u = (ph - st) / (1 - st), e = u * u * (3 - 2 * u); return [S * st * (e - .5), Math.sin(Math.PI * u) * h + (1 - u) * 3.9, -25 * (1 - u) ** 1.5 + 16 * u * u];
  }
  /** Work out where every piece is at time t; dt moves the loose pieces on. */
  update(t, dt = 0) {
    this.t = t; const v = this.v, R = this.rig, k = (R.k || 1); for (const c in this.tr) if (c !== 'F' && c !== 'B') v[c] = this.tr[c].num(t); for (const f of this.extra) f(v, t, this);
    const w = v.walk, sg = v.face < 0 ? -1 : 1, K = k * v.size; let ff = v.fF, fb = v.fB, bob = 0, sway = 0;
    if (w > 0) { const a = this.gait(v, 'F'), b = this.gait(v, 'B'), m = (p, q) => q.map((z, i) => z * w + p[i] * (1 - w)); ff = m(ff, a); fb = m(fb, b); const ph = v.x * sg / ((R.stride || 74) * K) * Math.PI * 2; bob = (Math.cos(ph * 2 - 1.1) * 1.5 - 1) * w; sway = Math.sin(ph + .6) * w; }
    const lol = v.shake ? Math.sin(t * 43 + this.seed) * v.shake : 0, br = Math.sin(t * 1.75 + this.seed * 2) * v.breathe, hy = v.hy - bob + Math.abs(lol) * 1.3, hx = v.hx;
    const syl = v.talk ? v.talk * Math.max(0, Math.sin(t * 17 + this.seed) * .6 + Math.sin(t * 9.7) * .45 + .15) : 0, note = v.sing ? v.sing * (.72 + .28 * Math.sin(t * 2.6) + .08 * Math.sin(t * 34)) : 0;
    const body = this.bodyNow = v.body + (R.lean || 0) * w + sway * 1.4 + lol * .8, A = { ...v, torso: body, head: v.head + br * .5 + lol * 1.6 - sway * .8 + wander(t, this.seed) * .8 * v.breathe, jaw: Math.max(v.jaw, syl * 16, note * 26) };
    this.root = mul([v.face * K, 0, 0, K, v.x, v.y], about(0, R.pivot || 0, v.rot)); this.rootInv = inv([sg * K, 0, 0, K, v.x, v.y]);
    const F = this.F = { root: NUL }, hip = R.hip, th = {};
    F.torso = about(hip[0], hip[1], body, hx, hy, 1, 1 + br * .004);
    for (const s of ['F', 'B']) {
      const arm = R.arm ? this.arm(s, t) : [0, 0, 0]; if (w && R.arm) { const p = sway * (s === 'F' ? -1 : 1) * 17 * v.walk * (R.swing ?? 1); arm[0] += p; arm[1] += Math.max(0, p) * .5; } A['arm' + s] = -arm[0]; A['fore' + s] = -arm[1]; A['hand' + s] = -arm[2];
      if (R.leg) { const L = R.leg, f = s === 'F' ? ff : fb, j = [L[s][0] + hx, L[s][1] + hy], ank = L.ankle, r = f[2] * D, ax = f[0] - Math.sin(r) * ank * .4, ay = -f[1] - Math.cos(r) * ank, [a, b] = twoBone(ax - j[0], ay - j[1], L.a, L.b, -1); A['leg' + s] = -a; A['shin' + s] = -b; A['foot' + s] = a + b - f[2]; th[s] = a; if (L.free) this['free' + s] = [ax, ay, clamp((ax - j[0]) * -.5, -34, 34)]; }
    }
    if (R.leg && R.skirt) { const f = Math.max(th.F, th.B), b = Math.min(th.F, th.B); const lean = body * (R.hang ?? .8), sit = v['@skirtF'] === 'sit' ? 1 : v.squash || 0; A.skirtF = -lean - Math.max(0, f) * R.skirt - Math.min(0, f) * .3; A.skirtB = -lean - Math.min(0, b) * R.skirt - clamp(b, 0, 24) * .3; if (sit) { A.skirtF += (-body - A.skirtF) * sit; A.skirtB += (-body - A.skirtB) * sit; } }
    for (const p of this.parts) {
      // under a long skirt nobody sees the knees: the shin simply stands on the foot, wherever that is
      if (R.leg?.free && p.id.startsWith('shin')) { const s = p.id[4], [x, y, r] = this['free' + s], ay = p.at[1] + R.leg.b; F[p.id] = about(p.at[0], ay, r, x - p.at[0], y - ay); A['foot' + s] = -r - (s === 'F' ? ff : fb)[2]; continue; }
      const up = F[p.up || 'root']; if (p.id === 'torso') continue; let sx = 1, dx = 0, dy = 0; if (p.id === 'headp') sx = v.look ?? 1; if (p.id === 'head') { sx = v.hface; dx = v.neck * .3; dy = v.shrug * .25 - v.neck; } else if (p.sh) dy = -v.shrug; if (p.hip) { dx = hx; dy = hy; } if (p.lift) dy -= p.lift * R.head.k;
      let r = (A[p.id] || 0) + (p.turn || 0); if (p.level) r -= Math.atan2(up[1], up[0]) / D * p.level;
      if (p.loose) r += this.swing(p, up, sg, dt, dx, dy, v, K, r); let sy = 1; if (v.squash && p.id.startsWith('skirt')) { sx = 1 + .3 * v.squash; sy = 1 - .66 * v.squash; } F[p.id] = mul(up, about(p.at[0], p.at[1], r, dx, dy, sx, sy));
    }
    for (const id in F) this.W[id] = mul(this.root, F[id]); for (const p of this.parts) p.tick?.(this, dt); return this;
  }
  /** Loose pieces (hems, plaits, moustaches) trail behind whatever carries them. Returns the extra turn in degrees. */
  swing(p, up, sg, dt, dx, dy, v, K, r) {
    const L = p.loose, ox = v.x * sg / K, oy = v.y / K, m = mul(up, about(p.at[0], p.at[1], r, dx, dy)), a = put(m, p.at[0], p.at[1]), z = put(m, p.at[0] + L.tip[0], p.at[1] + L.tip[1]), P = [a[0] + ox, a[1] + oy], Q = [z[0] + ox, z[1] + oy], len = Math.hypot(L.tip[0], L.tip[1]);
    let s = this.sim[p.id]; if (!s || Math.hypot(P[0] - s.P[0], P[1] - s.P[1]) > 45 || s.sg !== sg) { const kick = s && s.sg !== sg ? (L.kick ?? 9) : 0; s = this.sim[p.id] = { q: Q.slice(), o: [Q[0] + kick, Q[1]], P, sg }; }
    let h = Math.min(dt, .1); const n = Math.max(1, Math.ceil(h / .0085)); h /= n; const damp = Math.exp(-(L.damp ?? 3) * h), g = (L.g ?? 980) * h * h, pull = 1 - Math.exp(-(L.stiff ?? 6) * h);
    if (dt > 0) for (let i = 1; i <= n; i++) { const u = i / n, px = s.P[0] + (P[0] - s.P[0]) * u, py = s.P[1] + (P[1] - s.P[1]) * u; let x = s.q[0] + (s.q[0] - s.o[0]) * damp, y = s.q[1] + (s.q[1] - s.o[1]) * damp + g; const T = L.spring ? h * h * L.spring : 0; x += (Q[0] - x) * (T || pull); y += (Q[1] - y) * (T || pull); const ex = x - px, ey = y - py, l = Math.hypot(ex, ey) || 1; s.o = s.q; s.q = [px + ex / l * len, py + ey / l * len]; }
    s.P = P; let e = (Math.atan2(s.q[1] - P[1], s.q[0] - P[0]) - Math.atan2(Q[1] - P[1], Q[0] - P[0])) / D; e = ((e + 540) % 360) - 180; const M = L.max ?? 70; return clamp(e, L.min ?? -M, M);
  }
  /** look: { ink, light, gap, line }. Without light the cuts are real holes. halo (centimetres) keeps a figure clear of whatever is behind it. */
  draw(g, look) {
    const { ink = '#000', light, gap = 1.3, line = .55 } = look; const slit = () => { if (light) { g.globalCompositeOperation = 'source-over'; g.strokeStyle = g.fillStyle = light; } else g.globalCompositeOperation = 'destination-out'; };
    const cutFor = p => { const use = this.v['@' + p.id]; return p.shapes ? p.shapes[use === undefined ? p.first : use] : use === null ? null : p.shape; }, open = {};
    if (this.halo) { slit(); g.lineWidth = this.halo * 2; g.lineJoin = 'round'; for (const q of this.order) { const s = cutFor(q); if (s?.p) { g.save(); g.transform(...this.W[q.id]); g.stroke(s.p); g.restore(); } } g.globalCompositeOperation = 'source-over'; }
    for (const p of this.order) {
      if (p.group && gap && !open[p.group]) { open[p.group] = 1; slit(); g.lineWidth = gap * 2 * (p.fine || 1); g.lineJoin = 'round'; for (const q of this.order) if (q.group === p.group) { const s = cutFor(q); if (s?.p) { g.save(); g.transform(...this.W[q.id]); g.stroke(s.p); g.restore(); } } g.globalCompositeOperation = 'source-over'; }
      const s = cutFor(p); if (!s && !p.draw) continue; g.save(); g.transform(...this.W[p.id]); if (p.draw) { p.draw(g, look, this); g.restore(); continue; }
      const rim = p.rim?.(this.v); if (rim && gap) { slit(); g.lineWidth = rim * 2; g.stroke(s.p); g.globalCompositeOperation = 'source-over'; } if (s.p) { g.fillStyle = look.tint?.[s.tint || p.tint] || ink; if (s.eo) g.fill(s.p, 'evenodd'); else g.fill(s.p); }
      if (s.holes) { slit(); g.fill(s.holes, 'evenodd'); } if (s.lines && line) { slit(); g.lineWidth = line; g.lineCap = g.lineJoin = 'round'; g.stroke(s.lines); } g.restore();
    }
  }
}
