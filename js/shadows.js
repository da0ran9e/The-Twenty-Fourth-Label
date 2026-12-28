// Shadows of the people of 1958, thrown on the walls of the rooms: eight small wordless plays.
//   const s = new ShadowPlay(1024); room.U.uShadow.value = texture of s.canvas; s.start('coat');
//   every frame: s.update(dt) and texture.needsUpdate = true.  s.cue(n) when the n-th spoken line begins (0 is the first).
// The canvas is 2:1 and transparent; its alpha is the shadow. The floor is 11 cm of 250 above the bottom edge; the action stays within the middle half, so it reads on a phone too.
import { clamp, damp } from './util.js';
import { Stage } from './shadow/stage.js';
import { Play } from './shadow/play.js';
import coat from './shadow/plays/coat.js';
import dig from './shadow/plays/dig.js';
import floor from './shadow/plays/floor.js';
import line from './shadow/plays/line.js';
import nine from './shadow/plays/nine.js';
import pony from './shadow/plays/pony.js';
import stove from './shadow/plays/stove.js';
import ward from './shadow/plays/ward.js';

export const PLAYS = { coat, floor, line, stove, ward, nine, pony, dig };
export class ShadowPlay {
  constructor(size = 1024) { this.stage = new Stage(size); this.canvas = this.stage.canvas; this.stage.fade = 0; this.play = null; this.want = 0; this.name = null; }
  /** opts: mute (no knocks and thumps of its own), wait (true: hold the first scene until cue(0)), fade (seconds to appear, 0 for at once). */
  start(name, opts = {}) { this.name = name; this.opts = opts; this.play = new Play(PLAYS[name], opts); this.want = 1; if (opts.fade === 0) this.stage.fade = 1; this.play.update(0); return this; }
  update(dt) { if (!this.play) return; this.stage.fade = damp(this.stage.fade, this.want, this.want ? 3.2 : 4.5, dt); if (!this.want && this.stage.fade < .01) { this.play = null; this.stage.fade = 0; this.stage.g.clearRect(0, 0, this.canvas.width, this.canvas.height); return; } this.play.update(clamp(dt, 0, .1)); this.stage.draw(this.play.all, this.play.t); }
  cue(n) { this.play?.cue(n); }
  /** True once the story part is over; the figures go on breathing until stop(). */
  get done() { return !this.play || this.play.done; }
  /** Fades out over about half a second of update() calls. now: at once. */
  stop(now) { this.want = 0; if (now) this.stage.fade = .001; }
}
