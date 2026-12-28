// Timing: every joint, foot and prop of a puppet is a channel; a channel is a list of moves "from t0, take dur seconds, go to v".
import { clamp } from '../util.js';
import { EASE } from './cut.js';

const mix = (a, b, u) => Array.isArray(b) ? b.map((v, i) => mix(a?.[i] ?? 0, v, u)) : typeof b === 'number' ? (a ?? 0) + (b - (a ?? 0)) * u : u > 0 ? b : a;
/** Moves for one channel. Later moves take over from wherever the earlier ones have got to, so moves may overlap. */
export class Track {
  constructor(v) { this.v0 = v; this.k = []; }
  add(t, dur, v, ease = 'io') { const e = typeof ease === 'function' ? ease : EASE[ease] || EASE.io, m = { t, dur: Math.max(dur, 1e-4), v, e }; let i = this.k.length; while (i && this.k[i - 1].t > t) i--; this.k.splice(i, 0, m); return this; }
  at(t, i = this.k.length - 1) {
    while (i >= 0 && this.k[i].t > t) i--; if (i < 0) return this.v0; const m = this.k[i], u = (t - m.t) / m.dur;
    if (u >= 1) return m.v; if (typeof m.v === 'string' || m.v === null || typeof m.v === 'boolean') return m.v;
    return { mix: [this.at(t, i - 1), m.v, m.e(clamp(u))] };
  }
  /** Plain numbers and lists, already mixed. */
  num(t) { const r = v => v && v.mix ? mix(r(v.mix[0]), v.mix[1], v.mix[2]) : v; return r(this.at(t)); }
  /** Everything still to come happens now, quickly: used when a spoken line arrives early. */
  hurry(t, dur = .35) { const p = this.k.filter(m => m.t > t); if (!p.length) return; const last = p[p.length - 1]; this.k = this.k.filter(m => m.t <= t); this.k.push({ t, dur, v: last.v, e: EASE.io }); }
  /** Forget moves that are long over, to keep long idles cheap. */
  trim(t) { let i = this.k.length - 1; while (i >= 0 && this.k[i].t + this.k[i].dur > t) i--; if (i > 0) this.k.splice(0, i); }
}
