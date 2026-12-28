// Runs one wall play: a list of scenes, the first at once, the others each on their own spoken line (or by themselves if no line comes).
import { A } from '../audio.js';
import { Puppet } from './puppet.js';
import * as cast from './people.js';

export class Play {
  constructor(script, opts = {}) {
    this.t = 0; this.all = []; this.todo = []; this.ticks = []; this.at = 0; this.scene = -1; this.opts = opts; this.quiet = !!opts.mute; this.cued = 0;
    /** scenes: functions(T) that place keys from time T on; len: how long each lasts; auto: how long to wait for the next line before going on alone. */
    const s = script(this, opts); this.scenes = s.scenes; this.len = s.len; this.auto = s.auto ?? 1.4; this.next();
  }
  /** Bring somebody on. d: distance from the wall (0 near, 1, 2 by the lamp). */
  puppet(who, v = {}, o = {}, d = 0) { const p = new Puppet(typeof who === 'string' ? cast[who](o) : who, v); if (who === 'pony') p.extra.push(cast.trot); p.d = d; this.all.push(p); return p; }
  /** Anything with draw(g, look, t) and perhaps update(t, dt). */
  prop(o, d = 0) { o.d ??= d; this.all.push(o); return o; }
  /** Do something once at time t. */
  on(t, fn) { this.todo.push([t, fn]); this.todo.sort((a, b) => a[0] - b[0]); }
  fx(t, name, o) { this.on(t, () => { if (!this.quiet && !this.rush) A.fx(name, o); }); }
  each(fn) { this.ticks.push(fn); }
  /** The n-th line begins (0 is the first). */
  cue(n) { while (this.scene < n + 1 && this.scene < this.scenes.length - 1) this.next(); }
  next() { // finish what is still to come from the scene before, quickly, then start the next
    if (this.scene >= 0) { for (const p of this.all) p.hurry?.(this.t); this.rush = true; for (const [, f] of this.todo.splice(0)) f(); this.rush = false; }
    this.scene++; this.at = this.t; this.scenes[this.scene]?.(this.t);
  }
  get done() { return this.scene >= this.scenes.length - 1 && this.t - this.at >= this.len[this.len.length - 1]; }
  update(dt) {
    this.t += dt; if (this.scene < this.scenes.length - 1 && this.t - this.at > this.len[this.scene] + (this.scene || !this.opts.wait ? this.auto : 99)) this.next();
    while (this.todo.length && this.todo[0][0] <= this.t) this.todo.shift()[1](); for (const f of this.ticks) f(this.t, dt); for (const p of this.all) p.update?.(this.t, dt);
  }
}
/** Turn round: the head goes first, the body follows, the coat arrives last. to: 1 right, -1 left. */
export const turn = (p, t, to, dur = .34) => { p.key(t, dur * .45, { hface: -1 }, 'q').key(t + dur * .45, dur, { face: to }, 'q').key(t + dur * .45 + dur * .5, .001, { hface: 1 }, 'h'); return p; };
/** Walk to x, starting at t, at speed centimetres a second. Returns the time of arrival. */
export const walk = (p, t, x, speed = 100, face) => { const x0 = p.val('x', t), d = Math.abs(x - x0) / speed, dir = Math.sign(x - x0) || 1; if (face !== 0 && Math.sign(p.val('face', t)) !== dir) p.key(t - .12, .24, { face: dir }, 'q'); p.key(t, .22, { walk: 1 }, 'q').key(t, d, { x }, u => u < .12 ? u * u / .24 / .88 : u > .88 ? 1 - (1 - u) ** 2 / .24 / .88 : (u - .06) / .88).key(t + d - .26, .3, { walk: 0 }, 'q'); return t + d; };
