// The small lights on things that can be touched, and the labels on doors. They follow the camera; a tap goes to the label under the finger or to the nearest light.
import { el, clamp } from './util.js';
import { tr, onLang } from './state.js';

// Where a label may stand when its own place is taken: the nearest free spot first.
const STEPS = []; for (let dy = -150; dy <= 150; dy += 6) for (const dx of [0, 14, -14, 28, -28, 42, -42]) STEPS.push([dx, dy, Math.abs(dy) * (dy < 0 ? 1.05 : 1) + Math.abs(dx) * .8]); STEPS.sort((a, b) => a[2] - b[2]);
const TALL = 35, TOP = 62, FOOT = 96;

export class Marks {
  constructor(view, ui, onTouch) {
    this.view = view; this.box = el('div.marks'); this.peeks = [el('i.peek.left'), el('i.peek.right')]; ui.append(this.box); this.list = []; this.onTouch = onTouch; view.onTap = (x, y) => this.tap(x, y); view.onframe = () => this.place();
    view.cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) this.hover(this.under(e.clientX, e.clientY, 30)); }); view.cv.addEventListener('pointerleave', () => this.hover(null));
    onLang(() => { for (const m of this.list) { if (m.label) { m.e.textContent = tr(m.label); m.w = 0; } else if (m.name) m.e.setAttribute('aria-label', tr(m.name)); } this.place(true); });
  }
  /** list: { id, pos, type: 'thing'|'bit'|'door', fresh, warm, label, name } */
  set(list) {
    this.hot = null; this.box.replaceChildren(); this.list = list.map(m => { const go = e => { if (this.on) { e.stopPropagation(); this.onTouch(m); } }; m.e = m.type === 'door' ? el('button.tag.door' + (m.fresh ? '.new' : ''), { onclick: go }, tr(m.label)) : el(`button.mark.${m.type === 'bit' ? 'bit' : m.fresh ? 'fresh' : 'seen'}${m.warm ? '.warm' : ''}`, { onclick: go, 'aria-label': m.name ? tr(m.name) : m.id }); this.box.append(m.e); return m; }); this.box.append(...this.peeks); this.place(true);
  }
  get on() { return !this.box.classList.contains('off'); }
  show(v) { this.box.classList.toggle('off', !v); if (v) this.place(true); else this.hover(null); }
  hover(m) { if (m !== this.hot) { this.hot?.e.classList.remove('hot'); m?.e.classList.add('hot'); this.hot = m; } this.view.cv.style.cursor = m ? 'pointer' : 'grab'; }
  place(force) {
    if (!force && !this.on) return; const { W, H } = this.view, doors = [], dots = [], put = (m, x, y, ok) => { m.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const v = ok ? 'visible' : 'hidden'; if (m.vis !== v) m.e.style.visibility = m.vis = v; };
    for (const m of this.list) {
      const [x, y, ok, front] = this.view.at(m.pos); m.x = x; m.y = y; m.ok = ok;
      if (m.type !== 'door') { put(m, x, y, ok); if (ok) dots.push(m); continue; }
      m.ok = ok || !!(m.edge && front); if (!m.ok) { put(m, x, y, false); continue; }
      const w = (m.w ||= m.e.offsetWidth), off = ok ? 0 : x < W / 2 ? -1 : 1; m.ax = clamp(x - w / 2, 8, W - w - 8); m.ay = clamp(y - 17 + (m.low || 0), TOP, H - FOOT);
      if (off !== m.off) { m.off = off; m.e.classList.toggle('left', off < 0); m.e.classList.toggle('right', off > 0); } doors.push(m);
    }
    this.peek();
    // labels keep out of each other's way and off the lights; the ones that only point off the screen make room for the others
    const set = [], free = (m, dx, dy, gap) => {
      const x = m.ax + dx, y = m.ay + dy; if (x < 7 || x + m.w > W - 7 || y < TOP - 1 || y > H - FOOT + 1) return false;
      for (const u of set) if (Math.abs(u.ty - y) < TALL + gap && x < u.tx + u.w + gap && u.tx < x + m.w + gap) return false;
      for (const d of dots) { const r = (d.type === 'bit' ? 2 : 9) + gap; if (d.x > x - r && d.x < x + m.w + r && d.y > y - r && d.y < y + TALL + r) return false; } return true;
    };
    for (const m of doors.sort((p, q) => !!p.off - !!q.off)) {
      if (!m.d || !free(m, m.d[0], m.d[1], 1)) m.d = STEPS.find(s => free(m, s[0], s[1], 4)) || m.d || [0, 0]; else if ((m.d[0] || m.d[1]) && free(m, 0, 0, 10)) m.d = [0, 0];
      m.tx = m.ax + m.d[0]; m.ty = m.ay + m.d[1]; set.push(m); if (force || !m.o) m.o = [m.d[0], m.d[1]]; else { m.o[0] += (m.d[0] - m.o[0]) * .16; m.o[1] += (m.d[1] - m.o[1]) * .16; } m.lx = m.ax + m.o[0]; m.ly = m.ay + m.o[1]; put(m, m.lx, m.ly, true);
    }
  }
  /** Something new stands just out of the picture: a little light comes in at that edge, as long as the room can still be slid that way. */
  peek() {
    const { rig, W, H } = this.view, best = [null, null]; if (!rig.tk) for (const m of this.list) if (m.type === 'thing' && m.fresh && !m.ok) { const c = this.view.side(m.pos), s = c < 0 ? 0 : 1; if ((s ? rig.reach - rig.tx : rig.tx + rig.reach) < .06) continue; if (!best[s] || Math.abs(c) < Math.abs(best[s][0])) best[s] = [c, m]; }
    this.peeks.forEach((e, i) => { const b = best[i], on = !!b; if (on) { const y = clamp(b[1].y > 0 && b[1].y < H ? b[1].y : H * .5, H * .22, H * .72); this.py ||= [y, y]; this.py[i] += (y - this.py[i]) * (e.on ? .12 : 1); e.style.transform = `translate(${i ? W : 0}px,${this.py[i].toFixed(1)}px)`; } if (e.on !== on) { e.on = on; e.classList.toggle('on', on); } });
  }
  /** What a finger at this point means: the label under it, or the nearest light within reach. */
  under(x, y, reach = 54) {
    if (!this.on) return null; const l = this.list.find(m => m.type === 'door' && m.ok && x > m.lx - 5 && x < m.lx + m.w + 5 && y > m.ly - 5 && y < m.ly + TALL + 5); if (l) return l;
    let best = null, bd = reach; for (const m of this.list) if (m.ok && m.type !== 'door') { const d = Math.hypot(m.x - x, m.y - y) + (m.type === 'bit' ? 8 : 0); if (d < bd) { bd = d; best = m; } } return best;
  }
  tap(x, y) { const m = this.under(x, y); if (m) return this.onTouch(m); if (!this.on) return; const r = this.view.rig, i = x < 44 ? 0 : x > this.view.W - 44 ? 1 : -1; if (i >= 0 && this.peeks[i].on) r.tx = clamp(r.tx + (i ? .5 : -.5), -r.reach, r.reach); }
}
