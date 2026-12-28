// Two cups on a table by a window. Drag a cup and it turns on its saucer; drag anywhere else to lean about. One has a secret on the far side.
import { hand } from '../hand.js';
import { damp } from '../util.js';
const CHIP = 128 * Math.PI / 180, TAU = Math.PI * 2, near = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
export default async function cups(ctx) {
  const { A, mem } = ctx, tall = ctx.root.clientWidth < ctx.root.clientHeight, turn = tall ? .78 : .06, away = Math.PI / 2 - CHIP - turn; let held = null, last = 0;
  // to: where the hand has turned it; y: where it is; up: how far it is off the saucer
  const cup = { cup1: { home: -152 * Math.PI / 180 - turn * .4 }, cup2: { home: away } };
  const h = await hand(ctx, 'cups', { size: tall ? [.346, .36] : [.42, .27], centre: [0, .022, .045], pose: [tall ? .72 : .60, turn], limit: [.24, .42], level: 0, weight: 1.6, far: .85, zoom: [.9, 3.2], light: { key: 2.5, keyAt: [1.3, 1.7, 1.2], win: 2.6, winAt: [-1.3, 1.5, -1.3] },
    onGrab(part, hit, h, x) {
      if (!cup[part]) return null; const c = held = cup[part], up = h.THREE; A.fx('cup', { vol: .35 }); const mid = () => h.screen(c.o.getWorldPosition(new up.Vector3())); let px = x, py = hit ? h.screen(hit.point).y : 0;
      // the side the finger is on follows the finger: near side one way, far side the other
      const front = py > mid().y - 4 ? 1 : -1; return { move(x) { const d = x - px; px = x; c.to += d * front / (h.ppm() * .050); if (Math.abs(c.to - last) > .5) { last = c.to; A.fx('scritch', { vol: .10 }); } }, up: () => set(c) };
    },
    tick(dt) { let on = false; for (const c of Object.values(cup)) { const y = c.y; c.y = damp(c.y, c.to, c === held ? 16 : 7, dt); const u = c.up; c.up = damp(c.up, c === held ? 1 : 0, c === held ? 14 : 20, dt); if (Math.abs(c.y - y) > 1e-4 || Math.abs(c.up - u) > 1e-3) { on = true; c.o.rotation.set(c.up * .045, c.y, 0, 'XYZ'); c.o.position.y = c.base + c.up * .0045; } else if (c.landing && c !== held) { c.landing = false; A.fx('clink', { vol: .45 }); h.nudge(.10, 0, 0); on = true; } } return on; },
    ready(h) { for (const [k, c] of Object.entries(cup)) { c.o = h.parts[k]; c.base = c.o.position.y; c.to = c.y = mem[k] ?? c.home; c.up = 0; c.o.rotation.set(0, c.y, 0); } for (const m of h.root.getObjectsByProperty('isMesh', true)) m.material.envMapIntensity = 1.05; } });
  // let go: it settles, and when the chip is nearly at the wall it finds its old place by itself
  const set = c => { held = null; c.landing = true; if (c === cup.cup2 && Math.abs(near(c.to - away)) < .45) c.to -= near(c.to - away); mem.cup1 = cup.cup1.to; mem.cup2 = cup.cup2.to; mem.near = Math.abs(near(cup.cup2.to - away)) > 1.2; ctx.keep(); h.wake(); };
  h.hover = p => !!cup[p]; return { close: h.close };
}
