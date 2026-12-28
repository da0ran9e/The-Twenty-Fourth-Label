// Which noise goes with what. Names are the ones listed in SPEC.md; everything is quiet, it is before breakfast.
export function sounds(ctx) {
  const fx = (n, o) => ctx.A.fx(n, o), later = (ms, n, o) => ctx.after(ms, () => fx(n, o)), side = c => ({ pan: ((c.i % 4) - 1.5) * .4 });
  const SHAKE = { clock: () => { fx('rattle', { vol: .4 }); for (let i = 0; i < 7; i++) later(500 + i * 620, 'tick', { vol: .8 - i * .08 }); }, gloves: () => fx('rustle', { vol: .3 }), drum: () => { fx('boom'); later(340, 'boom', { vol: .7 }); }, doll: () => fx('mama'), sweets: () => { fx('rattle'); later(240, 'tin', { vol: .3 }); }, socks: () => { fx('thud', { vol: .35 }); fx('rustle', { vol: .3 }); }, plugs: () => fx('rattle', { vol: .25, rate: 1.8 }), biscuits: () => { fx('rattle', { vol: .5, rate: .8 }); later(260, 'snap'); }, cap: () => { fx('hat', { vol: .5 }); fx('rustle', { vol: .3 }); } };
  const LISTEN = { clock: () => { for (let i = 0; i < 4; i++) later(450 + i * 620, 'tick'); }, gloves() {}, drum: () => later(300, 'boom', { vol: .12 }), doll: () => later(700, 'creak', { vol: .08 }), sweets: () => later(400, 'rattle', { vol: .16, rate: 1.2 }), socks() {}, plugs() {}, biscuits: () => later(500, 'rustle', { vol: .16 }), cap: () => later(1100, 'giggle', { vol: .22 }) };
  const HEAR = { '3D': () => fx('yawn'), '10C': () => fx('scritch'), '2H': () => { fx('saucepan'); later(330, 'saucepan', { vol: .8 }); later(660, 'saucepan', { vol: .9 }); }, KS: () => fx('needle'), QC: () => tune(), QS: () => fx('steam', { vol: .35 }), QD: () => fx('boil', { vol: .5 }), JK: () => { fx('pony'); later(900, 'thud'); } };
  /** Ada, at full power: the first phrase of a carol. */
  function tune() { [[65, 0], [65, 420], [72, 840], [72, 1180], [70, 1520], [69, 1860], [67, 2200], [65, 2540]].forEach(([m, t], i) => ctx.after(t, () => { ctx.A.voice('ada', 'aoiaoeai'[i], true); ctx.A.note(m, { vol: .25 }); })); }
  return {
    shake: p => SHAKE[p.id]?.(), smell: () => { fx('sniff'); later(620, 'sniff', { vol: .7 }); }, listen: p => LISTEN[p.id]?.(), hear: c => HEAR[c.id]?.(),
    up: () => fx('rustle', { vol: .45 }), down: (p, quiet) => { later(130, 'thud', { vol: quiet ? .25 : .45 }); if (!quiet) later(300, 'string', { vol: .35 }); },
    step: (i, c) => fx('snow', { vol: .4 + i * .1, ...side(c) }), knock: c => fx('knock', side(c)), open: c => fx('creak', { vol: .45, ...side(c) }), shut: c => fx('door', { vol: .4, ...side(c) }),
    pony: () => fx('pony'), giggle: () => { fx('giggle'); later(420, 'giggle', { vol: .6, rate: 1.15 }); }, shush: () => fx('steam', { vol: .4, dur: .5, rate: 1.4 }), creaks: () => { for (let i = 0; i < 4; i++) later(i * 70, 'creak', { vol: .3 }); }, slam: () => { fx('door', { vol: .6 }); later(70, 'door', { vol: .5 }); later(120, 'door', { vol: .4 }); }
  };
}
