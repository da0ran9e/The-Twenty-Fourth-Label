// The player's hands: picking a parcel up, shaking it, carrying it to a card; turning a card over, or holding it to listen at the door.
import { el, clamp, damp, lerp, smooth } from '../../util.js';
import { cardFace, cardBack } from './cards.js';

export function makeHands(ctx, table, on) {
  const { root, L, cam, parcels, cards, dim } = table, { TODO } = on; let held = null, from = null, raised = null, g = null, near = null, idle = 0, listening = null, wob = null;
  // ---- three labels hanging from whatever is in the hand
  const act = (key, fn) => { const b = el('button.tag.g2tag', { onclick: e => { e.stopPropagation(); fn(); } }, ctx.tr(TODO[key])); b.dataset.k = key; return b; };
  const tags = el('div.g2tags', {}, act('shake', () => sense('shake')), act('smell', () => sense('smell')), act('listen', () => sense('listen'))), leave = el('div.g2tags.one', {}, act('leave', () => { if (held && raised) { const c = raised.card; lower(); drop(c); } })); root.append(tags, leave);
  for (const b of root.querySelectorAll('.g2tag')) b.addEventListener('pointerdown', e => e.stopPropagation());
  const show = () => { tags.classList.toggle('on', !!held && !held.drag && !raised); leave.classList.toggle('on', !!held && !!raised); dim.classList.toggle('on', !!held || !!raised || !!listening); dim.classList.toggle('deep', !!listening); };
  function layout() { const h = L.hand; tags.style.left = leave.style.left = h.x + 'px'; if (held) { tags.style.top = h.y + held.h / 2 + 10 + 'px'; const block = L.py + L.ch, first = L.cy - L.py / 2 - L.ch / 2; cam.tx = L.tall ? 0 : L.W * .13; cam.ty = L.tall ? Math.max(0, Math.min(h.y + held.h / 2 + 62 - first, L.H - L.foot * .72 - block - first)) : 0; if (!held.drag) { held.tx = h.x; held.ty = h.y; } } else cam.tx = cam.ty = 0; if (raised) placeRaised(); table.wake(); }
  // ---- parcels
  function take(p) { if (held) back(); held = p; from = p.card; p.card = null; p.held = true; p.tk = 1; p.tlift = 1; p.tr = 0; idle = 0; on.lift(p); ctx.say(null); layout(); show(); }
  function release() { const p = held; if (p) { p.held = p.drag = false; p.wob = 0; } held = null; near = null; wob = null; for (const c of cards) c.tlift = 0; layout(); show(); return p; }
  /** Put it down where it was. */
  function back(home = false) { if (!held) return; const c = home ? null : from, p = release(); on.back(p, c); }
  function drop(card) { const p = release(); on.give(p, card); }
  function sense(kind) { if (!held) return; idle = 0; wob = { kind, t: 0 }; on.sense(held, kind); }
  /** What the hand does while it shakes, smells or listens. */
  function gesture(dt, t) {
    const p = held, h = L.hand; if (!wob) { if (!p.drag) { p.tx = h.x; p.ty = h.y + Math.sin(t * 1.3) * 2.5; p.tk = 1; p.tr = Math.sin(t * .9) * .8; } return; } wob.t += dt; const u = wob.t;
    if (wob.kind === 'shake') { const e = Math.exp(-u * 1.1) * (u < 1 ? 1 : 0), s = Math.sin(u * 26); if (!p.drag) { p.tx = h.x + s * 26 * e; p.ty = h.y + Math.abs(Math.cos(u * 26)) * -9 * e; } p.wob = s * 11 * e; if (u > 1) { p.wob = 0; wob = null; } }
    else if (wob.kind === 'smell') { const e = smooth(0, .35, u) * (1 - smooth(1.5, 1.95, u)); p.tk = 1 + .20 * e; p.ty = h.y + (L.tall ? 26 : 34) * e; p.tr = Math.sin(u * 5.2) * 3 * e; if (u > 2) wob = null; }
    else { const e = smooth(0, .4, u) * (1 - smooth(2.1, 2.6, u)), side = L.tall ? 1 : -1; p.tk = 1 + .13 * e; p.tx = h.x + side * L.hand.w * .32 * e; p.tr = side * 11 * e; dim.classList.toggle('deep', e > .4); if (u > 2.7) { wob = null; show(); } }
  }
  // ---- cards
  function raise(c) {
    if (raised) lower(); const w = L.tall ? Math.min(230, L.W * .58, L.h * .42) : Math.min(260, L.h * .60), node = el('div.g2up', {}, el('div.g2flip', {}, el('div.g2side', {}, cardFace(c.id, w)), el('div.g2side.b', {}, cardBack(c.id, w)))); node.style.width = w + 'px'; node.style.height = w * 1.4 + 'px'; root.append(node); raised = { card: c, node, w }; c.hidden = true; ctx.A.fx('paper', { vol: .7 }); const a = spot(c, w); node.style.transform = a; void node.offsetWidth; node.classList.add('on'); placeRaised(); show(); table.wake();
  }
  const spot = (c, w) => { const k = L.cw / w; return `translate(${c.x + cam.x - w / 2}px,${c.y + cam.y - w * .7}px) scale(${k},${k * .743}) rotate(${c.r}deg)`; };
  function placeRaised() { const { w, node } = raised, h = w * 1.4; let x = L.W / 2, y = L.top + L.h * .52; if (held) { if (L.tall) { y = Math.min(L.H - L.foot * .8 - h / 2, L.hand.y + held.h / 2 + 62 + h / 2); } else x = Math.min(L.W - w / 2 - 30, L.W * .60); } node.style.transform = `translate(${x - w / 2}px,${y - h / 2}px) rotate(-1.2deg)`; leave.style.left = x + 'px'; leave.style.top = (L.tall ? y - h / 2 - 24 : y + h / 2 - 20) + 'px'; }
  function lower() { const r = raised; if (!r) return; raised = null; r.node.classList.remove('on'); r.node.style.transform = spot(r.card, r.w); ctx.A.fx('paper', { vol: .4 }); setTimeout(() => { r.card.hidden = false; table.wake(); r.node.remove(); }, window.__fast ? 0 : 430); show(); }
  function hear(c) { listening = c; c.tlift = 0; on.doors.door(c, null, .10); on.hear(c); show(); }
  function unhear() { if (!listening) return; on.doors.shut(listening); listening = null; show(); }
  // ---- the finger
  const at = e => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, inHand = (x, y) => held && Math.abs(x - held.x) < held.w * .5 && Math.abs(y - held.y) < held.h * .5;
  ctx.on(root, 'contextmenu', e => e.preventDefault());
  ctx.on(root, 'pointerdown', e => {
    if (g || e.button > 0) return; const [x, y] = at(e); g = { id: e.pointerId, x, y, px: x, py: y, t: performance.now(), far: 0, turns: [], dir: 0, run: 0 }; idle = 0; try { root.setPointerCapture(e.pointerId); } catch { /* a made-up event in a test */ }
    if (raised) { g.what = 'lower'; return; } if (inHand(x, y)) { g.what = 'held'; g.dx = held.x - x; g.dy = held.y - y; return; }
    const h = table.hit(x, y); if (h.parcel) { g.what = 'parcel'; g.p = h.parcel; h.parcel.tlift = .25; table.wake(); } else if (h.card) { g.what = 'card'; g.c = h.card; h.card.tlift = .6; table.wake(); g.timer = setTimeout(() => { if (g?.c === h.card && !ctx.dead) { g.what = 'hear'; hear(h.card); } }, 380); } else g.what = 'table';
  });
  ctx.on(root, 'pointermove', e => {
    if (!g || e.pointerId !== g.id) return; const [x, y] = at(e); g.far = Math.max(g.far, Math.hypot(x - g.x, y - g.y));
    if (g.what === 'parcel' && g.far > 9) { const p = g.p; take(p); g.what = 'held'; g.dx = p.x - x; g.dy = p.y - y; g.quick = true; }
    if (g.what === 'card' && g.far > 14) { clearTimeout(g.timer); g.c.tlift = 0; g.what = 'none'; table.wake(); }
    if (g.what === 'held' && held && (g.far > 7 || held.drag)) { if (!held.drag) { held.drag = true; if (wob?.kind !== 'shake') wob = null; show(); } shaking(x); g.fx = x; g.fy = y; }
    g.px = x; g.py = y;
  });
  /** Three quick changes of direction are a shake. */
  function shaking(x) { const d = x - g.px, now = performance.now(); if (!d) return; const s = Math.sign(d); if (s !== g.dir) { if (g.run > 15) g.turns.push(now); g.dir = s; g.run = 0; } g.run += Math.abs(d); g.turns = g.turns.filter(t => now - t < 800); if (g.turns.length >= 3 && now - (g.shook || 0) > 850) { g.shook = now; g.turns = []; idle = 0; on.sense(held, 'shake'); } }
  function up(e) {
    if (!g || e.pointerId !== g.id) return; const q = g; g = null; clearTimeout(q.timer); if (q.c) { q.c.tlift = 0; table.wake(); } const tap = e.type === 'pointerup' && q.far < 10;
    if (q.what === 'lower') { if (tap) lower(); return; } if (q.what === 'hear') return unhear();
    if (q.what === 'held' && held) { if (!held.drag) { if (tap) sense('shake'); return; } const p = held; p.drag = false; if (near) return drop(near); const d = Math.hypot(p.x - L.hand.x, p.y - L.hand.y); if (d < Math.min(L.W, L.H) * .36 || q.quick && d < L.H * .3) { p.tlift = 1; layout(); show(); } else back(true); return; }
    if (q.what === 'parcel') { if (tap) take(q.p); else q.p.tlift = 0; table.wake(); return; }
    if (!tap) return; if (q.what === 'card') raise(q.c); else if (q.what === 'table' && held) back();
  }
  ctx.on(root, 'pointerup', up); ctx.on(root, 'pointercancel', up);
  function frame(dt, t) {
    if (!held) return; const p = held; idle += dt; gesture(dt, t);
    if (p.drag && g) {
      const far = Math.hypot(g.fx + g.dx - L.hand.x, g.fy + g.dy - L.hand.y), away = smooth(L.hand.h * .22, L.hand.h * .72, far), small = p.k1 * 1.22; g.dx = damp(g.dx, g.dx * (1 - away), 9, dt); g.dy = damp(g.dy, lerp(g.dy, -p.h * small * .34, away), 9, dt); p.tx = g.fx + g.dx; p.ty = g.fy + g.dy; p.tk = lerp(1, small, away); p.tlift = lerp(1, .55, away);
      const c = away > .55 ? table.near(p.tx, p.ty + p.h * p.tk * .30) : null; if (c !== near) { near = c; for (const q of cards) q.tlift = q === c ? 1 : 0; if (c) ctx.A.fx('tap', { vol: .15 }); }
    } else if (!raised && idle > 11) { const u = (idle - 11) % 7; if (u < .9 && !wob) p.ty = L.hand.y + Math.sin(u / .9 * Math.PI) * 20; for (const c of cards) c.tlift = u > .3 && u < 1.8 && Math.abs(u - .4 - c.i * .12) < .13 ? .6 : 0; } // it gets heavy, and the cards stir
  }
  return { layout, frame, putBack() { if (raised) lower(); if (held) back(); }, get held() { return held; }, relang() { for (const b of root.querySelectorAll('.g2tag')) b.textContent = ctx.tr(TODO[b.dataset.k]); if (raised) { const b = raised.node.querySelector('.b'); b.replaceChildren(cardBack(raised.card.id, raised.w)); } } };
}
