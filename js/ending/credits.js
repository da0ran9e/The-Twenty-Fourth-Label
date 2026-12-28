// After the film: a photograph coming up out of the dark, who made this, a pair of headlights going over the glass, six o'clock, and two sisters.
import { el, wait } from '../util.js';
import { U } from '../text2.js';
import { rich } from '../shell.js';

const PIC = ['img/photo/small.jpg', 'img/pegs/photo.webp'];
const load = async () => { for (const s of PIC) { const i = new Image(); i.src = s; try { await i.decode(); return i; } catch { /* the next one */ } } return new Image(); };
export async function credits(ctx) {
  const { A } = ctx, fast = window.__fast; let tapped = null; const pause = ms => new Promise(ok => { const h = setTimeout(done, fast ? 20 : ms); function done() { clearTimeout(h); tapped = null; ok(); } tapped = done; }); ctx.on(ctx.root, 'pointerdown', () => tapped?.());
  const pic = await load(), frame = el('div.print', {}, el('div.pic', {}, pic), el('i.beam')), line = el('p.made'), last = el('p.finis'), all = el('div.credits', {}, frame, line, last); pic.alt = ''; ctx.box.append(all); let now = null; const put = p => { now = p; line.classList.remove('in'); void line.offsetWidth; line.innerHTML = p ? rich(ctx.tr(p)) : ''; if (p) line.classList.add('in'); }; ctx.use({ relang() { if (now) line.innerHTML = rich(ctx.tr(now)); if (last.innerHTML) last.innerHTML = rich(ctx.tr(U.finis)); } });
  A.music('credits'); await pause(300); all.classList.add('on'); await pause(4200); for (const p of U.made) { put(p); await pause(4300); } put(null); await pause(900);
  // the van
  all.classList.add('van'); await pause(1500); A.fx('snow', { vol: .5 }); await pause(4300); A.fx('churchbell', { n: 6 }); await pause(2200); put(U.end); await pause(8800); put(null); all.classList.add('out'); await pause(2600); A.music(null);
  for (const [who, ...p] of U.after) { await ctx.speak(who, p, { hold: 0 }); await pause(900); } await pause(1300); ctx.root.querySelectorAll('.line').forEach(l => l.classList.add('gone')); await pause(900); last.innerHTML = rich(ctx.tr(U.finis)); last.classList.add('in'); await pause(5200); last.classList.remove('in'); await wait(fast ? 10 : 900);
}
