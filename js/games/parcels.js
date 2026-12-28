// 24 December 1958, before it is light. Nine parcels, eight cards, no labels. Pick a parcel up, shake it, smell it, listen to it, and put it down by whoever it must be for.
// Nothing here ever says whether that was right. People thank you, one way or another.
import { el, clamp, lerp, smooth, pick } from '../util.js';
import { style, pic } from './parcels/kit.js';
import { makeTable } from './parcels/table.js';
import { makeDoors } from './parcels/doors.js';
import { ready } from './parcels/cards.js';
import { makeHands } from './parcels/hands.js';
import { sounds } from './parcels/sounds.js';
// The words on the buttons are T.parcels.ui. TODO: until they are there, these.
const PLAIN = { shake: ['Shake', 'Lắc'], smell: ['Smell', 'Ngửi'], listen: ['Listen', 'Nghe'], leave: ['Leave it here', 'Đặt ở đây'], done: ['That’s all of them', 'Xong hết rồi'] };

export default async function parcels(ctx) {
  const T = ctx.T.parcels, TODO = { ...PLAIN, ...T.ui }, notes = ctx.T.cards.list, M = ctx.mem; M.at ||= {}; M.last ||= {};
  await Promise.all([style(), ready, pic('table.webp'), ...T.list.map(p => pic(p.id + '.webp'))]); if (ctx.dead) return {};
  const table = makeTable(ctx.box), doors = makeDoors(ctx, table), S = sounds(ctx), byId = Object.fromEntries(table.parcels.map(p => [p.id, p])), cardOf = id => table.cards.find(c => c.id === id);
  const placed = () => table.parcels.filter(p => p.card).length, right = () => table.parcels.filter(p => p.card === p.data.to).length;
  /** Remember the table, and give everything by one card its own spot. */
  function settle() { const n = {}; for (const p of table.parcels) if (p.card) p.place = n[p.card] = (n[p.card] ?? -1) + 1; M.at = Object.fromEntries(table.parcels.filter(p => p.card).map(p => [p.id, p.card])); ctx.keep(); table.layout(placed()); table.wake(); offer(); }
  for (const [id, card] of Object.entries(M.at)) if (byId[id] && cardOf(card)) byId[id].card = card;
  // ---------------------------------------------------------------- the round: footsteps, a knock, a voice
  const round = []; let walking = false;
  function deliver(p, card) { for (let i = round.length; i--;) if (round[i].p === p) round.splice(i, 1); round.push({ p, card }); if (!walking) walk(); }
  const pause = ms => new Promise(ok => ctx.after(ms, ok)), still = d => !ctx.dead && d.p.card === d.card.id && !d.p.held;
  async function walk() { walking = true; while (round.length && !ctx.dead) await call(round.shift()); walking = false; await pause(1500); if (!walking) hush(); }
  /** Let the last words fade from the screen. */
  function hush() { for (const e of ctx.root.querySelectorAll('.line')) { e.style.opacity = 0; setTimeout(() => e.remove(), 600); } }
  async function call(d) {
    const { p, card } = d, door = T.door[card.id], who = T.who[card.id]; await pause(420); if (!still(d)) return;
    const steps = round.length ? 2 : 4; for (let i = 0; i < steps; i++) { S.step(i, card); await pause(330); if (!still(d)) return; } S.knock(card); await pause(760); if (!still(d)) return;
    let line = door[p.id]; if (!line) { const w = door.wrong, last = M.last[card.id]; let i = Math.floor(Math.random() * w.length); if (w.length > 1 && i === last) i = (i + 1) % w.length; M.last[card.id] = i; ctx.keep(); line = w[i]; }
    if (card.id === 'JK') return p.data.to === 'JK' ? nobody() : pony(line);
    doors.door(card, who); S.open(card); await pause(380); doors.talk(card, true); await ctx.speak(who, line); doors.talk(card, false); await pause(260); doors.shut(card); S.shut(card); await pause(240);
  }
  /** No label, and nobody comes. Behind you somebody cannot keep a straight face. */
  async function nobody() { await pause(900); ctx.speak('dot', T.door.JK.cap, { hold: 200 }); await pause(700); doors.crowd(true); await pause(420); S.giggle(); await pause(1250); S.shush(); await pause(520); doors.crowd(false); await pause(500); }
  async function pony(line) { S.pony(); await pause(350); await ctx.speak('*', line); }
  // ---------------------------------------------------------------- enough
  let stop = null, ending = false;
  function offer() { const all = placed() === table.parcels.length && !ending; if (all && !stop) stop = ctx.act(TODO.done, finish, { main: true, key: 'done' }); if (!all && stop) { stop.remove(); stop = null; } }
  async function finish() { if (ending) return; ending = true; offer(); round.length = 0; hands.putBack(); const n = right(); if (n === table.parcels.length) await everyone(); else await pause(250); ctx.mem.right = n; ctx.keep(); if (ctx.dead) return; ctx.solve({ right: n }); ending = false; offer(); }
  /** Every door in the village opens a crack at once, and they all say it at once. Then somebody wants quiet. */
  async function everyone() {
    ctx.say(null); const said = []; await pause(500); S.creaks();
    for (const c of table.cards) { const good = table.parcels.find(p => p.data.to === c.id), line = T.door[c.id][good.id]; doors.door(c, null, c.id === 'JK' ? 0 : .22); if (c.id !== 'JK') said.push(chatter(c, line, said.length * 90)); }
    await pause(2700); S.shush(); for (const s of said) s(); ctx.speak('ivy', T.list.find(p => p.id === 'socks').listen); await pause(420); doors.shutAll(); S.slam(); await pause(1300);
  }
  /** A line spoken at somebody's own door instead of the foot of the screen. */
  function chatter(card, line, delay) {
    const text = ctx.tr(line).replace(/\*/g, ''), who = T.who[card.id], e = el('p.g2chat', {}, text), chars = [...text], L = table.L, tight = L.px < 130, w = L.px * (tight ? 1.5 : .92), row = table.cards.filter(c => Math.abs(c.hy - card.hy) < L.ch * .5).sort((a, b) => a.hx - b.hx), under = tight && card.hy > Math.min(...table.cards.map(c => c.hy)) + L.ch * .5, off = tight && row.indexOf(card) % 2 ? 40 : 0;
    /* where the doors stand close together the neighbours speak at two heights, and the lower row speaks underneath */ if (under) e.classList.add('under'); e.style.left = clamp(card.x, w / 2 + 4, L.W - w / 2 - 4) + 'px'; e.style.top = (under ? card.y + L.ch * 1.08 + off : card.y - L.ch * (tight ? .66 : .9) - off) + 'px'; e.style.width = w + 'px'; table.root.append(e); let i = 0, stopped = false;
    const next = () => { if (stopped || ctx.dead) return; if (i === 1) e.classList.add('on'); const ch = chars[i++ % chars.length]; if (/[\p{L}\d]/u.test(ch)) ctx.A.voice(who, ch, false); ctx.after(52 + Math.random() * 30, next); }; ctx.after(200 + delay, next); return () => { stopped = true; e.classList.remove('on'); setTimeout(() => e.remove(), 400); };
  }
  // ---------------------------------------------------------------- hands
  const hands = makeHands(ctx, table, { S, doors, TODO, notes, settle,
    sense(p, kind) { ctx.say(p.data[kind]); S[kind](p); }, hear(card) { ctx.say(T.door[card.id].hear); S.hear(card); }, give(p, card) { p.card = card.id; settle(); S.down(p); ctx.say(null); deliver(p, card); }, lift(p) { S.up(p); offer(); if (!walking) hush(); }, back(p, card) { p.card = card; settle(); S.down(p, true); } });
  ctx.on(window, 'resize', () => { table.layout(placed()); hands.layout(); }); const ro = new ResizeObserver(() => { if (table.root.clientWidth !== table.L.W || table.root.clientHeight !== table.L.H) { table.layout(placed()); hands.layout(); } }); ro.observe(table.root);
  ctx.every((dt, t) => { hands.frame(dt, t); table.frame(dt, t); if (doors.busy) doors.frame(dt); table.glow.style.opacity = (.93 + .035 * Math.sin(t * 2.1) * Math.sin(t * .83 + 1) + .022 * Math.sin(t * 9.7) * Math.sin(t * 1.3)).toFixed(3); });
  ctx.plain(() => notes.filter(([id]) => T.who[id]).map(([, n]) => n)); settle(); requestAnimationFrame(() => table.root.classList.add('lit'));
  return { relang() { hands.relang(); }, close() { ro.disconnect(); }, table, hands, doors };
}
