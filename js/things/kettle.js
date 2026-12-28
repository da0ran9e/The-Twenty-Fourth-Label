// The kettle. Heavy. Something ticks about in it, once. The lid lifts, and inside is thirty years of hard water.
import { hand, THREE } from '../hand.js';
export default async function kettle(ctx) {
  let open = false, busy = false, ticked = false, lid, home; const up = new THREE.Vector3(), first = new THREE.Vector3(), { A } = ctx;
  // whatever went in once: it ticks against the side three times, each fainter, and sticks for good
  const tick = () => { if (ticked) return; ticked = true; A.fx('paper', { vol: .25 }); [0, 130, 330].forEach((ms, i) => ctx.after(ms, () => { A.fx('tick', { vol: .6 - i * .18 }); h.nudge(0, 0, (i % 2 ? .5 : -.7) / (i + 1)); })); };
  const inside = new THREE.PointLight('#ffe6c4', 0, .6, 1.5); inside.position.set(.03, .20, .05);
  const h = await hand(ctx, 'kettle', { centre: [.022, .128, 0], pose: [.30, -.42], weight: 3.4, far: .9, onTap: part => { if (part === 'lid' || open) lift(!open); }, onShake: tick, onTurn: h => { up.set(0, 1, 0).applyQuaternion(h.q); if (!first.lengthSq()) first.copy(up); else if (up.angleTo(first) > .85 && !open) tick(); }, ready: h => { h.parts.inside.traverse(o => { if (o.isMesh) (o.material = o.material.clone()).side = THREE.DoubleSide; }); lid = h.parts.lid; home = lid.position.clone(); h.body.add(inside); } });
  h.main = 'lid'; h.hover = p => p === 'lid';
  async function lift(on) {
    if (busy) return; busy = true; open = on; const p = lid.position, r = lid.rotation; A.fx(on ? 'clink' : 'cup', { vol: .5 });
    if (on) { await h.anim(260, k => { p.y = home.y + k * .055; r.z = k * .10; }); h.pose([1.13, -.42], 1.55); }
    const a = [home.x, home.y + .055, home.z], b = [-.115, .245, -.075]; await h.anim(620, k => { if (!on) k = 1 - k; p.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * .02, a[2] + (b[2] - a[2]) * k); r.z = .10 + k * .75; r.x = -k * .35; inside.intensity = k * .085; });
    if (!on) { h.pose([.30, -.42], 1); await h.anim(240, k => { p.y = home.y + (1 - k) * .055; p.x = home.x; p.z = home.z; r.z = (1 - k) * .10; r.x = 0; }, k => k * k); A.fx('clink', { vol: .8 }); A.fx('thud', { vol: .15 }); h.nudge(.35, 0, 0); } busy = false;
  }
  return { close: h.close };
}
