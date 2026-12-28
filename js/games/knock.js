// Looking straight down at the boards beside the bed. A tap brings the rubber foot of the walking stick down. The house answers according to how many knocks it heard.
// Three even ones are the old signal: warm light comes up between the boards, and somebody is moving about down there.
import { el, clamp, damp, rand, TAU } from '../util.js';
import { over, pics, sized, sprite, title } from './games1-kit.js';
const W0 = 1800, H0 = 1400, QUIET = 1.1;                                                     // the picture in units of half a millimetre; seconds of silence before the knocks are counted
const BOARDS = [[-46, 189, .9], [199, 419, 1.04], [431, 696, .94], [705, 903, 1.1], [911, 1108, 1], [1118, 1307, 1.13], [1319, 1515, .92], [1523, 1721, 1.06], [1732, 1952, .97]];   // left and right edge, pitch
const now = () => performance.now() / 1000;

export default function knock(ctx) {
  const { T, A } = ctx, root = el('div.g1.g1knock'), floor = el('div.g1floor'), dim = el('div.g1dim'), glow = el('canvas.g1full.g1glow'), air = el('canvas.g1full'), g = glow.getContext('2d'), d = air.getContext('2d'); ctx.box.append(root); title(ctx, T.floor.name); ctx.say(T.floor.look);
  let P = null, W = 1, H = 1, s = 1, ox = 0, oy = 0, q = 1, foot = { x: 0, y: 0, up: 1 }, to = { x: 0, y: 0, up: .12 }, resting = true, stick, shade, shake = 0, knocks = [], heard = 0, lit = false, solved = false, warm = 0, dust = [], motes = [], glint = null, touched = 0, gen = 0;
  const unit = (x, y) => [(x - ox) / s, (y - oy) / s], rest = () => ({ x: W * (W < H ? .80 : .73), y: H * (W < H ? .62 : .60), up: .1 });
  function layout() {
    W = root.clientWidth; H = root.clientHeight; if (!W || !P) return; s = Math.max(W / W0, H / H0); ox = clamp(W / 2 - 835 * s, W - W0 * s, 0); oy = clamp(H * .44 - 640 * s, H - H0 * s, 0); floor.style.transform = `translate(${ox}px,${oy}px) scale(${s})`;
    q = Math.min(1.5, devicePixelRatio || 1); glow.width = W * q; glow.height = H * q; air.width = W; air.height = H; if (resting) { to = rest(); foot = { ...to }; } pose();
  }
  /** The stick leans towards a hand somewhere below the right corner of the screen. */
  function pose() {
    const a = -Math.atan2(W * 1.06 + 60 - foot.x, H * 1.35 + 160 - foot.y), l = foot.up, k = s * (1 + .10 * l), x = foot.x - 7 * l, y = foot.y - 34 * l; stick.style.transform = `translate(${x - 130 * k}px,${y - 60 * k}px) rotate(${a}rad) scale(${k})`;
    shade.style.transform = `translate(${foot.x + 16 * l - 110 * s}px,${foot.y + 20 * l - 10 * s}px) rotate(${a - .3}rad) scale(${s * (1 + .12 * l)})`; shade.style.opacity = .85 - .4 * l;
  }
  function strike(x, y, soft) {
    const [ux] = unit(x, y), b = BOARDS.reduce((m, c) => Math.abs((c[0] + c[1]) / 2 - ux) < Math.abs((m[0] + m[1]) / 2 - ux) ? c : m), edge = Math.min(ux - b[0], b[1] - ux); resting = false; foot = { x, y, up: .22 }; to = { x, y, up: 0 }; shake = 1; glint = null; pose();
    ctx.after(110, () => { if (to.x === x && to.y === y) to.up = .55; }); A.fx('knock', { pitch: b[2] * (1 + clamp(1 - edge / 90) * .05), vol: soft ? .7 : 1 }); try { navigator.vibrate?.(16); } catch { /* not here */ }
    for (const gap of [b[0] - 5, b[1] + 5]) { const near = clamp(1.25 - Math.abs(gap - ux) / 190); for (let i = 0; i < 15 * near; i++) dust.push({ x: ox + (gap + rand(-4, 4)) * s, y: y + rand(-1, 1) * rand(80) * s, vx: rand(-15, 15), vy: rand(-46, -8), t: 0, l: rand(.5, 1.5), r: rand(.5, 1.5) }); }
    for (let i = 0; i < 7; i++) { const a = rand(TAU); dust.push({ x: x + Math.cos(a) * 24 * s, y: y + Math.sin(a) * 24 * s, vx: Math.cos(a) * rand(20, 60), vy: Math.sin(a) * rand(20, 50) - 8, t: 0, l: rand(.3, .8), r: rand(.5, 1.2) }); } if (dust.length > 150) dust.splice(0, dust.length - 150);
  }
  const later = (ms, fn) => { const n = gen; ctx.after(ms, () => { if (n === gen) fn(); }); };   // answers stop when the player knocks again
  function judge(t) {
    const n = t.length, gaps = t.slice(1).map((v, i) => v - t[i]), lo = Math.min(...gaps), hi = Math.max(...gaps);
    if (n === 1) return later(250, () => A.fx('cup', { vol: .5 }));
    if (n === 2) return later(300, () => A.fx('dog', { vol: .3 }));
    if (n > 3) { let at = 250; for (let i = 0; i < Math.min(n, 14); i++) { later(at, () => A.fx('dog', { vol: .62, pitch: rand(.97, 1.06) })); at += clamp(gaps[i] || .3, .2, .7) * 1000; } return; }
    if (lo >= .18 && hi <= 1 && hi / lo <= 2.05) return up();
    later(350, () => { A.fx('creak', { vol: .5 }); glint = { t: 0, x: foot.x / W, y: foot.y / H }; });
  }
  function up() { if (lit) return; lit = true; over(ctx); root.classList.add('g1lit'); A.fx('creak', { vol: .18 }); ctx.after(2900, () => { solved = true; ctx.solve(true); }); }
  // ---- light from below: the picture of the lit gaps, darkened where people pass underneath
  const people = [[.30, .34, .62, .23, 0], [.36, .28, .41, .31, 2.2], [.24, .40, .29, .47, 4.1]];
  function below(t) {
    const k = q * s; g.globalCompositeOperation = 'copy'; g.globalAlpha = 1; g.drawImage(P[1], ox * q, oy * q, W0 * k, H0 * k); const blob = (x, y, r, a) => { const G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, `rgba(0,0,0,${a})`); G.addColorStop(.45, `rgba(0,0,0,${a * .85})`); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(x - r, y - r, r * 2, r * 2); };
    if (lit) { g.globalCompositeOperation = 'destination-out'; const R = Math.min(W, H * .8) * .42 * q; for (const [ax, ay, wx, wy, f] of people) blob((W * .5 + W * (ax + .24) * Math.sin(t * wx + f) + 18 * Math.sin(t * 2.6 + f)) * q, (H * .45 + H * ay * Math.sin(t * wy + f * 2)) * q, R * (.8 + .2 * Math.sin(f)), .93); }
    else { g.globalCompositeOperation = 'destination-in'; blob((glint.x * W + W * .16 * (glint.t - .5)) * q, (glint.y * H + H * .5 * (glint.t - .5)) * q, 120 * q, .5 * Math.sin(Math.PI * clamp(glint.t))); }
  }
  function motesAndDust(dt, t) {
    d.clearRect(0, 0, W, H); d.fillStyle = lit ? '#ffd9a2' : '#e9dfcb'; for (const p of dust) { p.t += dt / p.l; p.vx *= 1 - 2.4 * dt; p.vy *= 1 - 2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; d.globalAlpha = .55 * clamp(p.t * 9) * clamp(1 - p.t); d.beginPath(); d.arc(p.x, p.y, p.r * (1 + p.t), 0, TAU); d.fill(); } dust = dust.filter(p => p.t < 1);
    if (lit) { if (motes.length < 26 && Math.random() < dt * 9) { const b = BOARDS[1 + Math.floor(rand(7))]; motes.push({ x: ox + (b[1] + 5) * s, y: rand(H * .1, H * .85), f: rand(TAU), t: 0, l: rand(3, 6), r: rand(.5, 1.3) }); } d.fillStyle = '#ffcb84'; for (const p of motes) { p.t += dt / p.l; p.x += Math.sin(t * .9 + p.f) * 9 * dt + 3 * dt; p.y -= 9 * dt; d.globalAlpha = .6 * Math.sin(Math.PI * clamp(p.t)) * warm; d.beginPath(); d.arc(p.x, p.y, p.r, 0, TAU); d.fill(); } motes = motes.filter(p => p.t < 1); }
  }
  ctx.on(root, 'pointerdown', e => { if (!P || (e.button || 0) > 0) return; const b = root.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; gen++; strike(x, y); touched = heard = now(); if (!lit) knocks.push(heard); });
  let half = 0, busy = false; ctx.every((dt, t) => {
    if (!P) return; if (knocks.length && now() - heard > QUIET) { const k = knocks; knocks = []; judge(k); } if (!resting && !knocks.length && now() - heard > 2.6) { resting = true; to = rest(); to.up = .5; ctx.after(420, () => { if (resting) to = rest(); }); }
    const fast = to.up < foot.up && !resting ? 60 : 9, was = foot.x + foot.y + foot.up; foot = { x: damp(foot.x, to.x, 6, dt), y: damp(foot.y, to.y, 6, dt), up: damp(foot.up, to.up, fast, dt) }; if (Math.abs(foot.x + foot.y + foot.up - was) > .002) pose();
    if (shake) { shake = shake < .04 ? 0 : shake * Math.exp(-dt * 26); floor.style.transform = `translate(${ox + shake * .8}px,${oy + shake * 1.7}px) scale(${s})`; }
    if (lit) warm = damp(warm, 1, 1.2, dt); if (glint && (glint.t += dt / 1.5) > 1) glint = null; if (lit || glint || glow._on) { half ^= 1; if (half) { if (lit || glint) below(t); else g.clearRect(0, 0, glow.width, glow.height); glow._on = lit || !!glint; glow.classList.toggle('peep', !!glint && !lit); } if (lit) glow.style.filter = ''; }
    if (dust.length || motes.length || lit || busy) { motesAndDust(dt, t); busy = !!dust.length; }
  });
  let stop = null; pics('floor', 'glow', 'stick', 'sh_stick').then(p => {
    if (ctx.dead) return; P = p; stick = sprite(p[2], 'g1stick', 260, 1640); shade = sprite(p[3], 'g1stsh', 220, 900); stick.style.transformOrigin = '130px 60px'; shade.style.transformOrigin = '110px 10px'; stick.style.marginLeft = shade.style.marginLeft = 0; floor.append(sprite(p[0], '', W0, H0)); root.append(floor, dim, glow, shade, air, stick);
    stop = sized(ctx, () => { if (root.clientWidth !== W || root.clientHeight !== H) layout(); }); root.classList.add('on'); ctx.root.dataset.ready = 1; ctx.after(25000, () => { if (!lit) ctx.say(T.floor.touch); });
    ctx.offerSkip(() => { if (lit) return; gen++; knocks = []; const x = ox + 806 * s, y = oy + 640 * s; [0, 460, 920].forEach(ms => ctx.after(ms, () => strike(x, y))); ctx.after(1900, up); }, 75000);
  }).catch(e => console.error(e));
  ctx.peek = () => ({ lit, solved, foot, resting, glint: !!glint });
  return { relang() { title(ctx, T.floor.name); }, close() { stop?.(); } };
}
