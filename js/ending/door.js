// Six o'clock. The torch has been put down behind you, so for the first time there is somebody on the wall in 1998: you. Then the door sticks, and there are two.
import * as THREE from '../lib/three.module.min.js';
import { clamp, damp, ease, wait } from '../util.js';
import { Stage } from '../shadow/stage.js';
import { Play, turn, walk } from '../shadow/play.js';
import { toStage, toFace } from '../shadow/acts.js';
import { cup, thing } from '../shadow/props.js';
import { cut } from '../shadow/cut.js';
import { olddot, grown } from './two.js';

const HOOK = [80, -181], SHELF = [36, 104, -204], WALL = { axis: 'z', at: -4.3, x0: -2.5, y0: -.11, w: 5, h: 2.5, lamp: [.1, 1.25, 1.2] }; // stage x is centimetres along the wall
/** Rig views for this scene: both women, the hook between them and the door behind. */
export const VIEW = tall => tall ? { pos: [.72, 1.52, 1.35], aim: [.80, 1.16, -4.3], fov: 24.5 } : { pos: [.62, 1.5, .55], aim: [.72, 1.33, -4.3], fov: 35 };
/** Steam from a full cup: three thin curls. */
const curls = (at, o = {}) => ({ d: 0, amount: 0, x: 0, y: 0, ...o, update(t) { this.t = t; [this.x, this.y] = at(); }, draw(g) { if (this.amount < .01) return; g.strokeStyle = '#000'; g.lineCap = 'round'; for (let i = -1; i < 2; i++) for (let k = 0; k < 9; k++) { const f = u => [this.x + i * 3.4 + Math.sin(u * 5.2 - this.t * 1.7 + i * 1.3) * (1 + u * 3.4), this.y - 2 - u * (30 + i * 4)], u = k / 9, a = f(u), b = f(u + .125); g.globalAlpha = this.amount * .5 * Math.sin(Math.min(1, u * 1.1 + .12) * 3); g.lineWidth = 1.5 + u * 1.6; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } g.globalAlpha = 1; } });
const RAY = new THREE.Raycaster(), P2 = new THREE.Vector2();

/** Lights and figures. Returns { P, me, dot, off } ; the wall goes on living until off(). */
function wall(view, small) {
  const room = view.room, U = room.U, stage = new Stage(small ? 1024 : 1536), tex = new THREE.CanvasTexture(stage.canvas); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; stage.fade = 0;
  let me, dot; const P = new Play(p => { me = p.puppet(grown(), { x: -20, face: 1, head: 4, F: [6, 14, 0], B: [2, 12, 0] }, {}, 0); dot = p.puppet(olddot(), { x: 290, face: -1, head: 2 }, {}, 0); return { scenes: [() => {}], len: [1e9], auto: 1e9 }; }, { mute: true });
  const board = P.prop(thing(cut('-34,0! 34,0! 34,2.6! 28,2.6! 27,9 20,11.4! 19,11.4! 25,8 26,2.6! -26,2.6! -25,8 -19,11.4! -20,11.4! -27,9 -28,2.6! -34,2.6!'), { x: (SHELF[0] + SHELF[1]) / 2, y: SHELF[2] }), 0), cups = [44, 66, 88].map((x, i) => P.prop(thing(cup(), { x, y: SHELF[2], face: i === 1 ? -1 : 1 }), 0)); room.throwOn(WALL); U.uShadow.value = tex; U.uShadowK.value = 1; U.uShadeNow.value = 1; U.uNear.value = .62; U.uR.value = 0; const w = { P, me, dot, cups, stage, want: 1, warm: 0, toWarm: 1, van: null };
  const step = dt => { P.update(Math.min(dt, .1)); w.tick?.(); stage.fade = damp(stage.fade, w.want, 1.6, dt); stage.draw(P.all, P.t); tex.needsUpdate = true; w.warm = damp(w.warm, w.toWarm, 1.2, dt); }; view.jobs.add(step); step(0);
  // the torch lies still on the packing case behind you: its light no longer follows the finger, and the whole wall is a little warmer
  const light = view.light, aim = new THREE.Vector3(); view.light = function (dt) { light.call(this, dt); const k = w.warm; U.uGrade.value.lerp(aim.set(1.05, .84, .64), k); this.lampOn *= 1 - .3 * k; }; const steady = () => view.toTorch.set(.02, .05); view.jobs.add(steady);
  w.off = () => { view.jobs.delete(step); view.jobs.delete(steady); delete view.light; U.uShadowK.value = 0; U.uShadeNow.value = 0; tex.dispose(); }; return w;
}
/** Where the finger is on the back wall, in stage centimetres. */
const onWall = (view, x, y) => { RAY.setFromCamera(P2.set(x / view.W * 2 - 1, 1 - y / view.H * 2), view.cam); const o = RAY.ray.origin, d = RAY.ray.direction, k = (-4.3 - o.z) / d.z; return [clamp((o.x + d.x * k) * 100, -240, 240), clamp(-(o.y + d.y * k) * 100, -238, 0)]; };

export async function door(ctx) {
  const { A, T, view } = ctx, room = view.room, fast = window.__fast, w = wall(view, view.small), { P, me, dot, cups } = w; let over = false, tapped = null; const at = s => P.t + s, stop = [];
  /** Waits, unless somebody taps. */
  const pause = ms => new Promise(ok => { const end = P.t + (fast ? .02 : ms / 1000); const done = () => { w.tick = tapped = null; ok(); }; w.tick = () => { if (P.t >= end || ctx.dead) done(); }; tapped = done; }); ctx.on(ctx.root, 'pointerdown', () => { const f = tapped; if (f && !mine.held) f(); });
  const talk = (p, on) => p.key(at(0), .05, { talk: on ? 1 : 0 }), say = async (who, line) => { const p = who === 'clara' ? me : dot; talk(p, 1); await ctx.speak(who, line.slice(1), { hold: 0 }); talk(p, 0); await pause(520); };
  // ---- your own shadow does what you do: it looks where the finger is, and its hand goes there
  const mine = { x: 120, y: -150, k: 1, held: 0, arm: 0, moved: 0, head: 0, look: 1 }; const follow = p => { const s = p.rig.arm.F.at, a = p.point('torso', s[0], s[1]), dx = mine.x - a[0], dy = mine.y - a[1]; return { w: 1, x: mine.x, y: mine.y, hw: clamp(Math.atan2(Math.abs(dx), dy) * 57.3, 0, 180) }; };
  const aim = e => { const [x, y] = onWall(view, e.clientX, e.clientY); mine.moved += Math.hypot(x - mine.x, y - mine.y); mine.x = x; mine.y = y; }; ctx.on(ctx.root, 'pointermove', aim); ctx.on(ctx.root, 'pointerdown', e => { aim(e); if (!mine.k) return; mine.held = 1; me.key(at(0), .45, { F: follow, '@handF': 'point' }); }); const drop = () => { if (!mine.held) return; mine.held = 0; me.key(at(0), .6, { F: [6, 14, 0], '@handF': 'rest' }); }; ctx.on(ctx.root, 'pointerup', drop); ctx.on(ctx.root, 'pointercancel', drop);
  me.extra.push((v, t) => { if (!mine.k) return; const h = me.rig.head.at, dx = mine.x - v.x, up = clamp((-mine.y + h[1]) / 90, -1, 1); mine.head = damp(mine.head, -up * 26, 6, 1 / 60); mine.look = damp(mine.look, dx * v.face < -12 ? -1 : 1, 9, 1 / 60); v.head += mine.head * mine.k; v.hface = v.hface * (1 - mine.k) + mine.look * mine.k; v.body += clamp(dx / 260, -.6, .6) * 5 * mine.k * v.face; });
  await wait(fast ? 20 : 2600); const t0 = performance.now(); while (!fast && !ctx.dead && performance.now() - t0 < 9000 && !(mine.moved > 260 && !mine.held && performance.now() - t0 > 3500)) await wait(120);
  // ---- the door
  for (const [s, x] of [[0, .5], [.62, .7], [1.2, .9]]) ctx.after(s * 1000, () => A.fx('snow', { vol: x })); await pause(1900);
  const jolt = async (a, secs) => { await view.tween(secs, k => { const u = Math.sin(k * Math.PI) * a; for (const n of ['frontdoor', 'frontdoor_glass']) room.move(n, { turn: u }); }); }; A.fx('rattle'); jolt(.012, .16); drop(); mine.k = 0; me.seq(at(.1), [0, .25, { hface: 1, head: -4, body: -3 }, 'q'], [.2, .4, { shrug: 2.4 }]); ctx.say(T.ending.door); await pause(700); A.fx('thud', { vol: .5 }); await jolt(.02, .2); await pause(520);
  A.fx('door'); A.fx('bell', { at: .25 }); view.tween(1.5, k => { for (const n of ['frontdoor', 'frontdoor_glass']) room.move(n, { turn: -1.25 * ease(k) }); }); let swing = 0; const chime = dt => { swing += dt; room.move('bell', { axis: 'z', turn: .5 * Math.sin(swing * 13) * Math.exp(-swing * 1.3) }); if (swing > 5) view.jobs.delete(chime); }; view.jobs.add(chime); stop.push(() => view.jobs.delete(chime));
  const a0 = walk(dot, at(.9), 164, 74); for (const s of [1.1, 1.75, 2.4]) ctx.after(s * 1000, () => A.fx('step', { vol: .7 })); dot.seq(a0, [0, .3, { body: -3, head: -8 }], [.35, .5, { head: 2, body: 0 }]); me.key(at(1), .4, { shrug: 0 }); await pause(3400);
  ctx.after(700, () => view.tween(1.4, k => { for (const n of ['frontdoor', 'frontdoor_glass']) room.move(n, { turn: -1.25 * (1 - ease(k)) }); }).then(() => A.fx('door', { vol: .5 })));
  // ---- the kettle
  dot.key(at(0), .5, { head: -4, hface: 1 }); ctx.say(null); await say('olddot', T.ending.a[0]); me.seq(at(0), [0, .12, { shrug: 3 }], [.05, .3, { B: [30, 96, 0], head: 6 }], [.5, .5, { shrug: 0 }]); await say('clara', T.ending.a[1]); dot.seq(at(.1), [0, .3, { head: 8 }, 'b'], [.4, .4, { head: 0 }]); await say('olddot', T.ending.a[2]); await pause(500);
  // ---- the hook (and the handbag goes on the counter: she will need both hands)
  ctx.root.querySelectorAll('.line').forEach(l => l.classList.add('gone')); const a1 = walk(dot, at(.1), 113, 60); dot.seq(a1, [-.25, 1.1, { F: toStage(HOOK[0] + 4, HOOK[1] + 6, 186), '@handF': 'flat', body: 5, head: -28, shrug: 3, hy: -2 }, 'io'], [1.25, .35, { '@handF': 'grip' }], [1.7, .9, { head: 12, body: 3, shrug: 1, hy: 0 }]); me.key(at(1.4), .5, { head: -8, B: [2, 12, 0] }).key(at(3), .7, { head: 14 }); A.fx('step', { at: .2, vol: .5 }); P.on(a1 + .3, () => { dot.parts = dot.parts.filter(p => p.id !== 'bag'); dot.sort(); A.fx('thud', { vol: .2 }); }); await pause(1500); ctx.say(T.ending.hook); await pause(1500 + ctx.tr(T.ending.hook).length * 58);
  // ---- three hours late
  ctx.say(null); me.key(at(.2), .6, { head: 0 }); await pause(700); me.key(at(0), .3, { F: [20, 40, 0] }); await say('clara', T.ending.b[0]); dot.seq(at(0), [0, .3, { hface: 1, head: -2 }], [.4, .3, { head: 4 }]); await say('olddot', T.ending.b[1]); await pause(650); me.seq(at(0), [0, .3, { body: -4, head: -10, neck: 1.5, F: [4, 8, 0], B: [2, 8, 0], shrug: 0 }]); await say('clara', T.ending.b[2]); await pause(500);
  // ---- sixty people were in on it; so are these two
  ctx.root.querySelectorAll('.line').forEach(l => l.classList.add('gone')); const L = at(0); dot.seq(L, [.1, .3, { shrug: 3, head: 10 }], [.5, .16, { shake: .5 }], [1.2, .3, { shake: 1, jaw: 16, head: -16, body: -6 }, 'b'], [2.6, .4, { shake: 1.3, body: 17, head: 18, hy: 3 }, 'b'], [4.4, .5, { body: 6, head: -4, shake: .6, jaw: 8, hy: 0, B: toFace(30, -52, 200), '@handB': 'flat' }]); me.seq(L, [1.5, .2, { shake: .4 }], [2.1, .3, { shake: .9, head: -14, jaw: 13, body: -4 }, 'b'], [3.2, .4, { body: 8, head: 12, F: toFace(44, -22, 200), '@handF': 'flat' }], [4.9, .5, { shake: .35, jaw: 4, body: 0, head: 0 }]);
  ctx.after(1200, () => A.fx('giggle', { vol: .6, rate: .62 })); ctx.after(2300, () => A.fx('giggle', { vol: .7, rate: .52 })); await pause(2300); ctx.say(T.ending.cups); await pause(3600);
  // ---- two cups, from the shelf over the hook
  const c0 = at(.1); dot.seq(c0, [0, .5, { shake: .15, jaw: 0, body: 0, head: -2, shrug: 0, B: [0, 20, 0], '@handB': 'rest', F: [6, 14, 0], '@handF': 'rest' }]); walk(dot, c0 + .2, 109, 40, 0); dot.seq(c0 + .9, [0, .7, { F: toStage(91, SHELF[2] + 12, 184), '@handF': 'grip', body: 2, head: -34, hy: -6, shrug: 4 }], [.25, .7, { B: toStage(70, SHELF[2] + 13, 190), '@handB': 'grip' }], [1.5, .9, { F: [34, 92, 0], B: [-14, 70, 0], body: 1, head: 4, hy: 0, shrug: 0 }]); me.key(c0 + 1, .6, { shake: 0, jaw: 0, F: [6, 14, 0], '@handF': 'rest', head: -14 }).key(c0 + 2.6, .5, { head: 2 });
  const inHand = (who, s, y) => { const [x, Y] = who.point('hand' + s, who.rig.arm[s].at[0], y); return [x + 5 * Math.sign(who.v.face), Y + 3]; }, carry = (c, who, s) => { const y = who.rig.arm[s].at[1] + 54 + 8; c.face = 1; c.update = function () { [this.x, this.y] = inHand(who, s, y); }; }; P.on(c0 + 2.35, () => { carry(cups[2], dot, 'F'); carry(cups[1], dot, 'B'); A.fx('cup'); ctx.after(260, () => A.fx('cup', { vol: .7 })); });
  const a2 = walk(dot, c0 + 3.9, 80, 40); dot.seq(a2, [-.3, .7, { F: [50, 44, 0] }]); me.seq(a2, [-.1, .6, { F: [48, 46, 0], '@handF': 'grip' }, 'io'], [.9, .6, { F: [14, 104, 0], body: 1, head: 6 }]); P.on(a2 + .75, () => { carry(cups[2], me, 'F'); A.fx('cup', { vol: .4 }); }); dot.key(a2 + .9, .6, { F: [8, 20, 0], B: [12, 104, 0], head: 4 }); const hot = [cups[2], cups[1]].map(c => P.prop(curls(() => [c.x, c.y - 8]), 0)); P.each((t, dt) => { if (t > a2 + 1.3) for (const h of hot) h.amount = damp(h.amount, .9, 1.2, dt); });
  await pause(10200); w.last = () => { over = true; stop.forEach(f => f()); w.off(); for (const n of ['frontdoor', 'frontdoor_glass', 'bell']) room.move(n, {}); }; return w;
}
