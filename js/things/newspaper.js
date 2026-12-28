// The local paper, lining a drawer. Pull it out by the edge. The story is ripped through just where it matters.
import { X, stage, sheet, ground, spring, finger, canvas, picsOf, faces, texture, paperMat, noise, wear, lay } from '../paper1.js';
import { clamp, seeded } from '../util.js';
const W = 420, H = 580, LX = 88, CW = 250, ABOVE = 401, BELOW = 462, INK = '#26221e', HEAD = '"League Gothic"', BODY = '"Old Standard TT"', FRONT = -300, DESK = 130, START = 40;   // ABOVE, BELOW: the last line over the rip and the first one under it
/** Break a paragraph into lines for a narrow column. */
function breakUp(g, text, w, indent) { const sp = g.measureText(' ').width * .8, out = []; let line = [], x = indent; for (const q of text.split(' ')) { const l = g.measureText(q).width; if (line.length && x + l > w) { out.push({ line, indent }); line = []; x = indent = 0; } line.push([q, l]); x += l + sp; } out.push({ line, indent, last: true }); return out; }
/** Set one line with both ends straight, as a compositor would. */
function setLine(g, { line, indent, last }, x, y, w, R) { const sum = line.reduce((t, [, l]) => t + l, 0), n = line.length - 1, sp = last || !n ? g.measureText(' ').width : (w - indent - sum) / n; x += indent; for (const [q, l] of line) { g.globalAlpha = .84 + R() * .16; g.fillText(q, x, y + (R() - .5) * .5); g.globalAlpha = .4; g.fillText(q, x + .35, y); x += l + sp; } g.globalAlpha = 1; }
function printed(base, P, tr) {
  const c = canvas(W, H), k = canvas(W, H), g = k.g, R = seeded(24), rule = (x0, y0, x1, y1, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }; c.g.drawImage(base, 0, 0, W, H); g.fillStyle = g.strokeStyle = INK; g.textAlign = 'left';
  // our story: a headline in two decks, where it happened, and a column down to the rip
  const mid = LX + CW / 2, deck = tr(P.head).split(/ (?=[“"])/), marks = /[ÔẬẾĐ]/.test(deck.join('')), fit = (list, z, w) => { g.font = `${z}px ${HEAD}`; const m = Math.max(...list.map(t => g.measureText(t).width)); return Math.min(z, z * w / m); }, z = fit(deck, marks ? 60 : 66, CW - 6); g.font = `${z}px ${HEAD}`; g.textAlign = 'center'; let y = 91 + z * (marks ? .98 : .84); rule(LX, 88, LX + CW, 88, .7); for (const t of deck) { g.fillText(t, mid, y); y += z * (marks ? 1.02 : .88); } y += -z * (marks ? 1.02 : .88) + (marks ? 26 : 22);
  const place = tr(P.place); g.font = `italic 400 16.5px ${BODY}`; g.fillText(place, mid, y); const half = g.measureText(place).width / 2 + 9; rule(LX, y - 5, mid - half, y - 5, .7); rule(mid + half, y - 5, LX + CW, y - 5, .7); g.textAlign = 'left'; y += 24;
  let size = 19, rows; for (; size > 13; size -= .25) { g.font = `400 ${size}px ${BODY}`; rows = P.body.flatMap(p => breakUp(g, tr(p), CW, 13)); if ((rows.length - 1) * size * 1.09 <= ABOVE - y) break; } const lh = Math.min(size * 1.24, (ABOVE - y) / (rows.length - 1)); rows.at(-1).last = rows.at(-1).line.reduce((t, [, l]) => t + l, 0) < CW * .8; rows.forEach((r, i) => setLine(g, r, LX, ABOVE - (rows.length - 1 - i) * lh, CW, R));
  const after = P.after.flatMap(p => breakUp(g, tr(p), CW, 0)); after.forEach((r, i) => setLine(g, r, LX, BELOW + i * lh, CW, R)); const end = BELOW + (after.length - 1) * lh + 15; rule(mid - 26, end, mid + 26, end, .8); rule(LX, end + 14, LX + CW, end + 14, 2); rule(LX, end + 17.5, LX + CW, end + 17.5, .6);
  // what is next to it: ends and beginnings of lines, and a headline cut through by the scissors
  g.save(); g.beginPath(); g.rect(LX, end + 18, CW, 200); g.clip(); const town = [place.split(',')[0].toUpperCase()], q = fit(town, 64, CW); g.font = `${q}px ${HEAD}`; g.textAlign = 'center'; g.fillText(town[0], mid, H + q * .22); g.restore(); rule(LX - 7, 0, LX - 7, H, .7); rule(LX + CW + 7, 84, LX + CW + 7, H, .7);
  const bag = P.body.flatMap(p => tr(p).split(' ')), some = n => Array.from({ length: n }, () => bag[Math.floor(R() * bag.length)]).join(' ').replace(/["“”.]/g, ''), beside = (x, w, y0, al) => { g.save(); g.beginPath(); g.rect(x, 0, w, H); g.clip(); g.textAlign = al; for (let y = y0, i = 0; y < H + 10; y += lh * .97, i++) { if (i % 13 === 8) { rule(x, y - 9, x + w, y - 9, .8); g.font = `27px ${HEAD}`; g.fillText(some(1).toUpperCase().repeat(1) + ' ' + some(1).toUpperCase(), al === 'right' ? x + w - 3 : x + 2, y + 19); y += 30; continue; } g.font = `400 ${size * .97}px ${BODY}`; g.globalAlpha = .82 + R() * .18; g.fillText(some(5), al === 'right' ? x + w - 1 : x + 1, y); } g.restore(); }; beside(0, LX - 11, 22, 'right'); beside(LX + CW + 11, 80, 104, 'left');
  wear(k, noise('press', 256, 5, .2, 2.8, 9), .34, 2.2); wear(k, noise('tooth', 256, 1, .1, 1.5), .30, 1.1); g.globalCompositeOperation = 'destination-in'; g.drawImage(base, 0, 0, W, H); lay(c, k, 'multiply', .92); return c;
}
export default function newspaper(ctx) {
  const P = ctx.T.newspaper.paper, m = ctx.mem, tr = ctx.tr; let g, base, veil, tugs = 0, told = false; const out = spring(m.out ? 1 : 0, 16, 7), pull = spring(0, 90, 15), flap = spring(0, 55, 5); ctx.plain(() => [P.head, P.place, ...P.body, ctx.T.newspaper.torn, ...P.after]);
  const s = stage(ctx, { max: 1.6, reach: 620, frame: a => a > 1.15 ? (m.out ? { w: 470, h: 456, y: -11 } : { w: 760, h: 520, y: -80 }) : (m.out ? { w: 366, h: 560, y: -6 } : { w: 510, h: 660, y: -70 }) }), ease = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  function bend() {
    const a = ease(out.x * 2.1), b = ease(out.x * 1.9 - .9), y0 = (START - pull.x) * (1 - a) - 182 * a * (1 - b), hx = -W / 2 + 60, hy = H / 2 - 436, f = flap.x, C = Math.cos(f) - 1, S = Math.sin(f);
    g.shape((x, y, p) => { const w = y + y0, over = clamp((-228 - w) / 66, 0, 1); p.z = 68 * over * over * (3 - 2 * over) * (1 - b) - Math.max(0, -350 - w) * .32 * (1 - b) + (Math.sin(x * .013 + 1) * Math.cos(y * .009) + 1) * 3 + 2.6 * Math.abs(y - 0) / H; if (y < H / 2 - 434 + (x + W / 2) * .028) { const dx = x - hx, dy = y - hy; p.x += dx * C - dy * S; p.y += dy * C + dx * S; p.z += Math.max(0, dx) * Math.abs(f) * .5; } });
    g.position.set(0, y0, 2 + 150 * b); g.rotation.z = -.012 + .02 * b; veil.material.opacity = .6 * b; s.dirty = 1;
  }
  const build = async () => {
    const [im, nor, oak, oakn] = await picsOf('news.webp', 'news_n.webp', 'oak.webp', 'oak_n.webp'); await faces(`60px ${HEAD}`, `17px ${BODY}`, `italic 17px ${BODY}`); if (ctx.dead) return; base = im; const N = texture(nor, { data: true }), M = texture(oak, { repeat: [1, 1] }), MN = texture(oakn, { data: true, repeat: [1, 1] });
    ground(s, { map: oak, nor: oakn, tile: 1100, z: -190, tint: '#4d3f38', dim: '.soft' });
    const wood = (w, h, d, x, y, z, tint, across) => { const q = new X.BoxGeometry(w, h, d), u = q.attributes.uv; for (let i = 0; i < 24; i++) { const f = i >> 2, a = u.getX(i) * (f < 2 ? d : w) / 700 + x * .003, b = u.getY(i) * (f < 2 || f > 3 ? h : d) / 700 + y * .002; across ? u.setXY(i, b, a) : u.setXY(i, a, b); } const o = new X.Mesh(q, new X.MeshStandardMaterial({ map: M, normalMap: MN, color: tint, roughness: .85 })); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; s.scene.add(o); return o; };
    wood(480, 900, 8, 0, 140, -4, '#d8c2a6'); wood(24, 900, 78, -252, 140, 26, '#c4a88a'); wood(24, 900, 78, 252, 140, 26, '#c4a88a'); wood(548, 40, 92, 0, FRONT - 20, 20, '#a8958a', true); wood(3000, 1300, 40, 0, DESK + 650, 100, '#8d7c74', true);
    const brass = new X.MeshStandardMaterial({ color: '#b98f4a', roughness: .34, metalness: .25 }); for (const [r, y] of [[15, -350], [24, -368]]) { const o = new X.Mesh(new X.SphereGeometry(r, 28, 18), brass); o.scale.y = .72; o.position.set(0, y, 22); o.castShadow = o.receiveShadow = true; s.scene.add(o); }
    veil = new X.Mesh(new X.PlaneGeometry(4000, 3000), new X.MeshBasicMaterial({ color: '#0a0604', transparent: true, opacity: 0, depthWrite: false })); veil.position.z = 126; s.scene.add(veil);
    g = sheet(s, { w: W, h: H, nx: 26, ny: 58, front: paperMat(texture(printed(im, P, tr)), N, { relief: 1.3 }), order: 4 }); bend(); if (m.out) torn();
  };
  const torn = () => { if (told) return; told = true; ctx.after(m.told ? 0 : 1100, () => { ctx.say(ctx.T.newspaper.torn); if (!m.told) { m.told = true; ctx.keep(); ctx.solve(); } }); };
  const free = () => { if (m.out) return; m.out = true; ctx.keep(); out.to = 1; ctx.A.fx('unfold', { vol: .8 }); s.fit(); torn(); };
  s.tick = dt => { if (!g) return 0; const a = out.step(dt), b = pull.step(dt), c = flap.step(dt), mv = a || b || c; if (mv) bend(); return mv; };
  finger(ctx, s, {
    down() { if (!g) return false; ctx.A.fx('paper', { vol: .4 }); },
    move(p, d) { if (m.out) { flap.to = clamp((d.y + d.x * .3) * .0007, -.09, .05); s.dirty = 1; return; } const v = clamp(-d.y, 0, 460); if (Math.floor(v / 70) > Math.floor(pull.to / 70)) ctx.A.fx('rustle', { vol: .4 }); pull.to = v; s.dirty = 1; if (v > 250) free(); },
    up(d, tap) { flap.to = 0; if (m.out) { if (tap) { flap.v += .5; ctx.say(ctx.T.newspaper.torn); } return; } if (pull.to > 110) free(); else { pull.to = 0; if (tap && ++tugs > 1) free(); else if (tap) { pull.v = 900; ctx.A.fx('drawer', { vol: .5 }); } } },
  });
  build().catch(e => console.error(e));
  return { relang() { if (!g) return; g.front.material.map.dispose(); g.front.material.map = texture(printed(base, P, tr)); s.dirty = 1; }, close: () => s.end() };
}
