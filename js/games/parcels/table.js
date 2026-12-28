// The table: where everything lies, how large it looks and how it moves. It knows nothing about the story.
import { el, clamp, lerp, damp, smooth } from '../../util.js';
import { T } from '../../text.js';
import { PICS } from './pics.js';
import { cardFace } from './cards.js';
import { url } from './kit.js';

/** How much something lying flat is foreshortened: the pictures were taken from 48 degrees up. */
export const SQUASH = Math.sin(48 * Math.PI / 180);
const CARD = 120, ROWS = [['QC', '3D', 'KS', '2H'], ['10C', 'QD', 'JK', 'QS']]; // the two queens as far apart as the table allows
// where the parcels wait: upright screens use the strips above (a) and below (b) the cards, wide ones the sides left (a) and right (b)
const WAIT = {
  tall: { doll: ['a', .17, .36], sweets: ['a', .435, .16], clock: ['a', .635, .62], gloves: ['a', .87, .27], drum: ['b', .165, .42], socks: ['b', .475, .20], cap: ['b', .83, .33], biscuits: ['b', .60, .72], plugs: ['b', .375, .70] },
  wide: { doll: ['a', .30, .17], sweets: ['a', .80, .36], drum: ['a', .22, .52], clock: ['a', .66, .74], plugs: ['a', .19, .83], gloves: ['b', .28, .14], socks: ['b', .74, .30], cap: ['b', .30, .53], biscuits: ['b', .72, .76] }
};
const BESIDE = [[.14, .50], [-.34, .62], [.52, .70], [-.06, .86], [.40, .20], [-.5, .3], [.62, .42], [.1, .2], [-.2, .4]];

export function makeTable(box) {
  const wood = el('div.g2wood', {}, el('img', { src: url('table.webp'), alt: '', draggable: false })), dim = el('div.g2dim'), glow = el('div.g2glow'), root = el('div.g2p', {}, wood, glow, dim), L = { tall: true }, cam = { x: 0, y: 0, tx: 0, ty: 0 };
  // ---- parcels: a picture and, by itself, the shadow it throws
  const parcels = T.parcels.list.map(data => {
    const { p, s } = PICS[data.id], pic = el('img.pic', { src: url(data.id + '.webp'), alt: '', draggable: false }), sh = el('img.sh', { src: url(data.id + '_s.webp'), alt: '', draggable: false }), node = el('div.g2item', {}, sh, pic); root.append(node);
    return { id: data.id, data, p, s, node, pic, sh, wide: p.w / p.k, ratio: p.h / p.w, x: 0, y: 0, k: .4, r: 0, lift: 0, vx: 0, vy: 0, vr: 0, tx: 0, ty: 0, tk: .4, tr: 0, tlift: 0, z: 0, card: null, wob: 0, place: 0 };
  });
  const cards = ROWS.flat().map((id, i) => { const node = el('div.g2card', {}, cardFace(id, CARD)); root.append(node); return { id, i, node, x: 0, y: 0, lift: 0, tlift: 0, r: [-3, 2, -1.5, 4, 2.5, -2, 5, -3.5][i], hidden: false }; });
  /** Sizes and places for the screen as it is now. crowd: how many parcels lie by the cards; the rows move apart to make room. */
  function layout(crowd = 0) {
    const W = L.W = root.clientWidth || 1, H = L.H = root.clientHeight || 1, tall = L.tall = W < H * .95, top = L.top = tall ? 52 : 46, foot = L.foot = tall ? clamp(H * .165, 124, 160) : clamp(H * .17, 84, 118), h = L.h = H - top - foot; L.crowd = crowd;
    const cw = L.cw = tall ? Math.min(104, (W - 28) / 4.55, h * .15) : Math.min(108, W * .088, h * .205), ch = L.ch = cw * 1.4 * SQUASH, px = L.px = tall ? Math.min((W - 22) / 4, cw * 1.5) : cw * 1.52, py = L.py = ch + cw * (tall ? .56 : .60) * lerp(1, 1.75, crowd / 9), cy = L.cy = top + h * lerp(tall ? .455 : .5, .47, crowd / 9);
    for (const c of cards) { c.hx = W / 2 + (c.i % 4 - 1.5) * px + [2, -3, 3, -1][c.i % 4]; c.hy = cy + ((c.i >> 2) - .5) * py + [0, 4, -3, 2][(c.i + (c.i >> 2)) % 4]; }
    const z0 = cy - py / 2 - ch / 2 - 8, z1 = cy + py / 2 + ch / 2 + 10, xa = W / 2 - 1.5 * px - cw / 2 - 12, hand = L.hand = tall ? { x: W / 2, y: top + clamp(h * .19, 70, 150), w: Math.min(W * .6, 270), h: clamp(h * .385, 140, 290) } : { x: Math.max(xa * .56 + W * .03, 130), y: top + h * .44, w: Math.min(W * .30, 360), h: Math.min(h * .80, 390) };
    for (const p of parcels) {
      const f = (p.wide / .28) ** .65, big = Math.min(hand.w * (p.wide / .28) ** .42, hand.h / p.ratio); p.w = big; p.h = big * p.ratio; p.k0 = cw * (tall ? 1.16 : 1.22) * f / big; p.k1 = p.k0 * .84; const [zone, fx, fy] = WAIT[tall ? 'tall' : 'wide'][p.id];
      if (tall) { p.hx = fx * W; p.hy = zone === 'a' ? lerp(top, z0, fy) : lerp(z1, H - foot, fy); if (zone === 'a') p.hy = Math.max(p.hy, top + p.h * p.k0 / 2 - 6); } else { p.hx = zone === 'a' ? fx * xa : W - xa + fx * xa; p.hy = top + fy * h + 6; }
      const u = p.w / p.p.w, m = u * p.p.k; p.ax = (p.p.x - p.p.w / 2) * u; p.ay = (p.p.y - p.p.h / 2) * u; p.pic.style.cssText = `width:${p.w}px;height:${p.h}px;left:${-p.w / 2}px;top:${-p.h / 2}px`; p.sh.style.cssText = `width:${p.s.w / p.s.k * m}px;height:${p.s.h / p.s.k * m}px;left:${p.ax - p.s.x / p.s.k * m}px;top:${p.ay - p.s.y / p.s.k * m}px`;
    }
    awake = 2;
  }
  /** Where a parcel belongs when nobody holds it. */
  function rest(p) {
    const c = p.card && cards.find(c => c.id === p.card); p.tr = 0; p.tlift = 0;
    if (!c) { p.tx = p.hx; p.ty = p.hy; p.tk = p.k0; return; }
    const [dx, dy] = BESIDE[p.place % BESIDE.length]; p.tk = p.k1; p.tx = c.hx + dx * L.cw; p.ty = c.hy + L.ch / 2 + dy * L.cw - p.h * p.k1 / 2;
  }
  let awake = 2;
  const spring = (o, v, x, to, k, d, dt) => { o[v] += (k * (to - o[x]) - d * o[v]) * dt; o[x] += o[v] * dt; };
  function frame(dt, t) {
    const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; let moving = false; cam.x = damp(cam.x, cam.tx, 7, dt); cam.y = damp(cam.y, cam.ty, 7, dt); if (Math.abs(cam.x - cam.tx) + Math.abs(cam.y - cam.ty) > .3) moving = true;
    for (const c of cards) { c.lift = damp(c.lift, c.tlift, 12, dt); c.x = damp(c.x || c.hx, c.hx, 6, dt); c.y = damp(c.y || c.hy, c.hy, 6, dt); if (Math.abs(c.lift - c.tlift) + Math.abs(c.x - c.hx) + Math.abs(c.y - c.hy) > .04) moving = true; }
    for (const p of parcels) {
      if (!p.held) rest(p); const tx = p.tx + (p.held ? 0 : cam.tx), ty = p.ty + (p.held ? 0 : cam.ty), stiff = p.drag ? 900 : p.held ? 150 : 210, drag = p.drag ? 55 : p.held ? 20 : 24;
      for (let i = 0; i < n; i++) { spring(p, 'vx', 'x', tx, stiff, drag, h); spring(p, 'vy', 'y', ty, stiff, drag, h); spring(p, 'vr', 'r', p.tr + clamp(p.vx * .012, -16, 16) * (p.held ? 1 : .3) + p.wob, 220, 13, h); } p.k = damp(p.k, p.tk, 11, dt); p.lift = damp(p.lift, p.tlift, p.tlift > p.lift ? 9 : 13, dt);
      const busy = Math.abs(p.vx) + Math.abs(p.vy) > 1.5 || Math.abs(p.k - p.tk) > .002 || Math.abs(p.lift - p.tlift) > .004 || Math.abs(p.vr) > .3 || Math.abs(p.r) > .15; if (busy || p.held) moving = true; if (p.busy !== busy) { p.busy = busy; p.node.classList.toggle('mv', busy); }
    }
    if (!moving && !awake) return; awake = moving ? 2 : Math.max(0, awake - 1); draw();
  }
  function draw() {
    wood.style.transform = `translate(${cam.x * .92}px,${cam.y * .92}px)`;
    for (const c of cards) { const k = L.cw / CARD * (1 + c.lift * .07); c.node.style.transform = `translate(${c.x + cam.x}px,${c.y + cam.y - c.lift * 9}px) scale(${k},${k * SQUASH}) rotate(${c.r * (1 - c.lift)}deg)`; c.node.style.visibility = c.hidden ? 'hidden' : ''; }
    for (const p of parcels) {
      const hop = p.lift; p.node.style.transform = `translate(${p.x}px,${p.y}px) scale(${p.k}) rotate(${p.r}deg)`; p.sh.style.transform = `translate(${hop * p.w * .20}px,${hop * p.w * .26}px) scale(${1 + hop * .10})`; p.sh.style.opacity = lerp(.92, .42, smooth(0, 1, hop));
      const z = p.held ? 1400 : 200 + Math.round(p.y + p.ay * p.k + (p.lift > .3 ? 600 : 0)); if (z !== p.z) p.node.style.zIndex = p.z = z;
    }
  }
  box.append(root); layout(); for (const p of parcels) { rest(p); p.x = p.tx; p.y = p.ty; p.k = p.tk; } for (const c of cards) { c.x = c.hx; c.y = c.hy; } draw();
  return {
    root, wood, dim, glow, L, cam, parcels, cards, layout, frame, rest, wake() { awake = 2; },
    /** What is under a point: the parcel or the card. */
    hit(x, y) {
      let best = null, bz = -1; for (const p of parcels) { if (p.held) continue; const w = Math.max(24, p.w * p.k * .46), h = Math.max(24, p.h * p.k * .46), d = Math.max(Math.abs(x - p.x) / w, Math.abs(y - p.y) / h); if (d < 1 && p.z > bz) { best = { parcel: p }; bz = p.z; } }
      if (best) return best; for (const c of cards) if (Math.abs(x - c.x - cam.x) < L.cw * .56 && Math.abs(y - c.y - cam.y) < L.ch * .58) return { card: c }; return {};
    },
    /** The card nearest to a point, if it is near enough to mean it. */
    near(x, y) { let b = null, d = L.cw * 1.02; for (const c of cards) { const e = Math.hypot(x - c.x - cam.x, (y - c.y - cam.y) * .92); if (e < d) { d = e; b = c; } } return b; }
  };
}
