// The cap from the coat pocket. Turn it over: a quilted lining, one corner loose, and the edge of a gummed paper that will not come.
import { hand, grain, THREE } from '../hand.js';
import { clamp } from '../util.js';
const POSE = [.20, -.42], OVER = [2.42, .25];
/** Lifts one corner of a flat piece. The corner is at `c`; the lift dies away over `reach` metres; `up` is how far the tip comes away. */
function peel(o, c, reach, up, slide = 0) {
  const g = o.geometry, p = g.attributes.position, b = o.userData.flat ||= p.array.slice(), dx = -c[0], dz = -c[1], l = Math.hypot(dx, dz);
  for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2], t = clamp(1 - ((x - c[0]) * dx + (z - c[1]) * dz) / l / reach), k = t * t * (1.6 - .6 * t); p.setXYZ(i, x + dx / l * (k * up * .42 - slide), y - k * up, z + dz / l * (k * up * .42 - slide)); } p.needsUpdate = true; g.computeVertexNormals();
}
/** The cap in the hand, with loose(pad, paper): how far each corner is lifted, 0 to 1. */
async function capHand(ctx, opt) { let pad, paper; return hand(ctx, 'cap', { centre: [0, .036, .012], pose: POSE, weight: 1.25, far: .8, zoom: [.9, 3.4], light: { key: 3.4 }, ...opt,
  onTurn(h) { const u = h.upv.set(0, 1, 0).applyQuaternion(h.q); h.lamp.intensity = .075 * clamp(-u.y * .6 - u.z * .7); opt.onTurn?.(h); },
  ready(h) { h.upv = new THREE.Vector3(); h.lamp = new THREE.PointLight('#ffe3c0', 0, .7, 1.4); h.lamp.position.set(.03, -.14, .05); h.body.add(h.lamp); const mesh = k => { let m; h.parts[k].traverse(o => { if (o.isMesh) m = o; }); return m; }; pad = mesh('pad'); paper = mesh('paper'); const done = new Set(); for (const m of h.root.getObjectsByProperty('isMesh', true)) { if (done.has(m.material)) continue; done.add(m.material); if (m.material.name === 'out') grain(m.material, 900, .00030, .7); else m.material.side = THREE.DoubleSide; }
    h.loose = (a, b, slide = 0) => { peel(pad, [.058, .050], .040 + a * .075, .0062 + a * .040); peel(paper, [.044, .0315], .016 + b * .10, .0004 + b * .036, slide); h.wake(); }; h.loose(0, 0); return opt.ready?.(h); } }); }
export default async function cap(ctx) {
  const { A, mem } = ctx, s = { x: 0, v: 0, to: 0 }; let pull = 0, sound = 0;
  const h = await capHand(ctx, { onTap(part, hit, h) { if (part === 'outside' || part === 'cap') { h.pose(h.upv.y > 0 ? OVER : POSE); A.fx('rustle', { vol: .25 }); } }, onGrab(part, hit, h, x, y) {
      if ((part !== 'pad' && part !== 'paper') || !hit) return null; const c = h.parts.pad.localToWorld(new THREE.Vector3(.050, 0, .043)); if (part === 'pad' && c.distanceTo(hit.point) > .045) return null; const x0 = x, y0 = y; pull = 1;
      return { move(x, y) { s.to = Math.min(1, Math.hypot(x - x0, y - y0) / 70); if (s.to > .85 && !sound) { sound = 1; A.fx('paper', { vol: .3 }); mem.picked = (mem.picked || 0) + 1; ctx.keep(); } }, up(cancel, tap) { if (tap) { s.v += 9; A.fx('paper', { vol: .22 }); mem.picked = (mem.picked || 0) + 1; ctx.keep(); } else if (s.x > .3) A.fx('snap', { vol: .12 }); s.to = 0; pull = 0; sound = 0; } }; },
    // the lining comes a finger's breadth, the paper a millimetre, and both spring back
    tick(dt, t, h) { const still = Math.abs(s.x - s.to) < .002 && Math.abs(s.v) < .02; if (still) { if (s.x !== s.to) { s.x = s.to; h.loose(s.x * .16, s.x * .020); } return false; } for (let i = 0; i < 4; i++) { s.v += ((s.to - s.x) * 420 - s.v * (pull ? 34 : 13)) * dt / 4; s.x += s.v * dt / 4; } h.loose(Math.max(-.02, s.x * .16), Math.max(0, s.x * .020)); return true; } });
  h.main = 'pad'; h.hover = p => p === 'pad' || p === 'paper'; return { close: h.close };
}
/** The cap held upside down, for whoever needs the paper out: const c = await capUp(ctx); c.lift(0..1). At 1 it is clear of the cap. */
export async function capUp(ctx, opt = {}) { const h = await capHand(ctx, { pose: OVER, ...opt }); h.lift = k => { k = clamp(k); const a = clamp(k / .75), b = clamp((k - .7) / .3); h.loose(Math.min(1, a * 1.25), a, -b * .03); const p = h.parts.paper; p.userData.y ??= p.position.y; p.position.y = p.userData.y - b * .055; h.wake(); }; return h; }
