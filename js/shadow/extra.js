// Extras: neighbours cut once and kept as small pictures, a body and a head for every way of standing, so that sixty of them cost next to nothing.
import { Puppet } from './puppet.js';
import { villager } from './crowd.js';
import { sheet } from './stage.js';
import { wander } from './cut.js';

const PAD = 66, HIGH = 214;
export class Extra {
  /** n: which neighbour (or a ready rig). o: villager options plus x, y, size, face. poses: { name: channels }. px: pixels to a centimetre. look: ink and light. dress(p) may add a hat. */
  constructor(n, o = {}, poses = { stand: {} }, px = 2, look = { ink: '#000' }, dress) {
    const rig = typeof n === 'number' ? villager(n, o) : n; this.n = typeof n === 'number' ? n : 0; this.x = o.x || 0; this.y = o.y || 0; this.size = o.size || 1; this.face = o.face || 1; this.px = px; this.tilt = 0; this.look = 1; this.hop = 0; this.shake = 0; this.pic = {}; this.lean = 0; this.sq = 1; this.calm = 1;
    for (const [name, v] of Object.entries(poses)) this.pic[name] = this.shoot(rig, v, px, look, dress); this.pose = Object.keys(poses)[0]; this.rig = rig;
  }
  shoot(rig, v, px, look, dress) {
    const p = new Puppet(rig, { ...v, seed: this.n + 1 }); p.lag = 0; dress?.(p, this.n); for (let i = 0; i < 40; i++) p.update(i / 30, 1 / 30); const neck = p.point('head'), heads = new Set(['head', 'jaw', 'hat', 'paper', 'tash', 'pipe', 'bird', 'cosy', 'bun', 'specs', 'whiskers', 'tail', 'tuft', 'plaitF', 'plaitB', 'braid']), all = p.order;
    // two tight pictures: the body, and the head with room for a tall hat
    const snap = (keep, x, y, w, h) => { const c = sheet(w * px, h * px), g = c.getContext('2d'); g.setTransform(px, 0, 0, px, -x * px, -y * px); p.order = all.filter(q => heads.has(q.id) === keep); p.draw(g, look); return { c, x, y, w, h }; };
    const arms = all.some(q => q.id === 'armF') && /flat|open|point/.test(v['@handF'] || ''); return { body: snap(false, -PAD, -HIGH, PAD * 2, HIGH + 6), head: snap(true, neck[0] - 36, neck[1] - 88, 74, 104), neck, over: arms };
  }
  /** Small movements: breath, looking about, holding in a laugh (shake 0 to 1). */
  update(t) { const s = this.n * 1.7; this.t = t; this.j = this.shake ? Math.sin(t * 41 + s) * this.shake : 0; this.br = (Math.sin(t * 1.6 + s) * .5 + wander(t * .5, s) * .8) * this.calm; }
  draw(g) {
    const P = this.pic[this.pose]; if (!P) return; const { j = 0, br = 0 } = this, k = this.size; g.save(); g.translate(this.x, this.y - this.hop); g.scale(this.face * k, k); g.rotate((this.lean + br * .5 + j * .9) * Math.PI / 180); g.scale(1 / Math.sqrt(this.sq), this.sq * (1 + br * .002) - Math.abs(j) * .006);
    const lay = q => g.drawImage(q.c, q.x, q.y, q.w, q.h), body = () => lay(P.body), head = () => { const [nx, ny] = P.neck; g.save(); g.translate(nx, ny); g.scale(this.look, 1); g.rotate((this.tilt + br * 1.6 + j * 2) * Math.PI / 180); g.translate(-nx, -ny); lay(P.head); g.restore(); };
    if (P.over) { head(); body(); } else { body(); head(); } g.restore();
  }
}
