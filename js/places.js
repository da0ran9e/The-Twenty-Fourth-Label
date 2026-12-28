// What is where: every place, everything in it that can be touched, and what a touch leads to.
import { S } from './state.js';
import { T } from './text.js';
import { U, BITS } from './text2.js';

export const has = id => S.found.includes(id);
const mem = id => S.seen[id] || {}, seenEcho = n => !!S.seen.echoes?.[n];
/** What a thing is called: the two halves of the recipe share one entry in T. */
export const nameOf = id => id === 'recipeL' ? T.recipe.left.name : id === 'recipeR' ? T.recipe.right.name : T[id]?.name;
// Everything that counts as a clue; the light outside goes by how many of them have been found.
export const CLUES = ['pocket', 'notebook', 'newspaper', 'kettle', 'drawing', 'form', 'coat', 'cards', 'stove', 'tin', 'crumple', 'advert', 'stairs', 'floor', 'order', 'line', 'socks', 'slip', 'vicar', 'recipeL', 'recipeR', 'recipe', 'admissions', 'doll', 'receipt', 'harness', 'hollow', 'cups', 'spike', 'visitors', 'linelog', 'photo', 'hat', 'rub'];
/** Papers for the string, in no order. */
export const PAPERS = ['stairs', 'socks', 'order', 'linelog', 'notebook', 'newspaper', 'visitors', 'rub', 'photo'];

// Some things have more in them than the first look shows: their light stays on until that has been found too.
const MORE = { notebook: () => !mem('notebook').solved || (mem('linelog').solved && !mem('rub').solved), newspaper: 0, crumple: 0, tin: 0, stairs: 0, socks: 0, linelog: 0, visitors: 0, spike: () => !mem('spike').done };
const unfinished = id => id in MORE && (MORE[id] ? MORE[id]() : !mem(id).solved);

// ---------------------------------------------------------------- the three sorts of marks
const thing = (id, o = {}) => ({ id, type: 'thing', spot: id, view: id, name: nameOf(id), fresh: () => !has(id) || unfinished(id), run: g => g.thing(id), ...o });
/** Seen as it stands in the room, with one thing to do to it; that calls up 1958. */
const live = (id, say, go, echo, o = {}) => ({ id, type: 'thing', spot: id, view: id, clear: true, name: nameOf(id) || say, fresh: () => !has(id), async run(g) { if (await g.clear(id, { name: nameOf(id), say, go })) { g.find(id); await g.echo(echo); } }, ...o });
const bits = (place, sounds, o = {}) => Object.entries(sounds).map(([id, fx]) => ({ id, type: 'bit', spot: id, say: BITS[place][id], fx, name: BITS[place][id], ...(o[id] || {}) }));
const door = (to, o = {}) => ({ id: 'door:' + to, type: 'door', spot: 'door:' + to, to, label: T.places[to], edge: true, fresh: from => leads(to, from), ...o });
const slide = (part, d, secs = .55) => ({ before: g => g.part(part, d, secs, true), after: g => g.part(part, d, secs, false) }), hide = (...parts) => ({ opened: g => parts.forEach(p => g.view.room.move(p, { hide: true })), after: g => parts.forEach(p => g.view.room.move(p, {})) });
/** The same for something that is baked into the room: what lies within r of c leaves its place while it is held. */
const lift = (part, c, r) => ({ opened: g => { g.view.room.lift(part, c, r); g.view.room.move(part, { hide: true }); }, after: g => g.view.room.move(part, {}) });

export const PLACES = {
  counter: {
    music: 'counter', amb: 'post', tall: .3, spots: { 'door:village': [1.74, 1.5, -4.2], 'door:sorting': [2.72, 1.45, -3.0] }, views: { string: { pos: [-.72, 1.62, -.9], aim: [-.72, 1.55, -4.3], fov: 33 }, clockmark: { pos: [-1.72, 1.66, -2.2], aim: [-2.0, 1.88, -4.3], fov: 48 } },
    marks: () => [
      thing('notebook'), thing('newspaper', slide('drawer', [0, 0, .3])), thing('kettle', hide('kettle')), thing('form'), thing('drawing'),
      live('coat', T.coat.look, U.sleeve, 'coat'),
      { ...thing('nail'), when: () => mem('tin').solved, view: 'string', warm: true, name: T.string.name, fresh: () => !mem('string').solved, run: g => g.string() },
      ...bits('counter', { deskbell: 'bell', ring: 'gas', clockmark: null }, { clockmark: { when: () => !mem('tin').solved } }), door('village'), door('sorting')]
  },
  sorting: {
    music: 'sorting', amb: 'post',
    marks: () => [
      thing('cards'), { ...live('stove', null, null, 'stove'), name: BITS.sorting.tortoise, async run(g) { g.find('stove'); await g.echo('stove'); } },
      thing('tin', { ...lift('tin', [.93, 1.58, -3.885], [.17, .22, .2]), then: g => mem('tin').solved && g.once('string', U.gotString) }), thing('advert'), thing('crumple'), thing('stairs', { then: g => g.refresh() }),
      { ...thing('table'), spot: 'table', when: () => has('cards') && has('stove'), warm: true, name: U.morning, fresh: () => !mem('parcels').solved, run: g => g.morning() },
      ...bits('sorting', { tortoise: 'clink', thimble: 'rattle', scales: 'tick', cat: 'rustle' }), door('counter'), door('upstairs', { when: () => mem('stairs').solved })],
    spots: { table: [-1.0, .8, -.95] }
  },
  upstairs: {
    music: 'sorting', amb: 'post',
    marks: () => [
      { ...live('floor', T.floor.look, U.knock, 'floor'), async run(g) { if (!await g.clear('floor', { name: T.floor.name, say: T.floor.look, go: U.knock })) return; g.find('floor'); if (mem('knock').solved || await g.play('knock', { auto: 500 })) await g.echo('floor'); } },
      thing('order'), ...bits('upstairs', { window: null, pot: 'clink', pipe: 'boil', stick: 'knock' }), door('sorting')]
  },
  plums: {
    music: 'plums', amb: 'kitchen', enter(g) { if (!has('socks')) g.view.room.move('drawer', { d: [0, 0, -.3] }); },
    marks: () => [
      live('line', T.line.look, U.inch, 'line'), thing('socks', { before: g => g.part('drawer', [0, 0, -.3], .6, false) }), thing('slip', { when: () => mem('socks').solved }), thing('vicar'), thing('recipeL', { spot: 'recipe', view: 'recipe' }),
      { id: 'tenth', type: 'bit', spot: 'tenth', view: 'tenth', say: T.socks.tenth, name: T.socks.tenth, fx: 'rustle', when: () => has('socks') }, ...bits('plums', { dogs: 'clink', sisters: 'tap', cosy: 'rustle', tins: 'tin', music: 'page' }), door('village')]
  },
  shed: {
    music: 'shed', amb: 'snow',
    marks: () => [thing('admissions'), thing('receipt'), live('doll', BITS.shed.doll, U.sock, 'ward'), ...bits('shed', { limbs: 'rattle', eyes: 'clink', bugle: 'tin', gnome: 'thud' }), door('village')]
  },
  lane: {
    music: 'lane', amb: 'hill',
    marks: () => [thing('harness', lift('harness', [-2.62, 1.4, -2.55], [.44, .8, .3])), live('hollow', T.hollow.look, U.stand, 'pony'), ...bits('lane', { icicles: 'snap', churn: 'thud', bucket: 'clink', horseshoe: 'clink', nosebag: 'rustle', robin: 'tap' }), door('village'), door('tophouse')]
  },
  tophouse: {
    music: 'tophouse', amb: 'hill',
    marks: () => [thing('cups', { ...hide('cup1', 'cup2'), then: g => seenEcho('nine') ? 0 : g.echo('nine') }), thing('spike', lift('receipts', [-1.33, .865, -.88], [.085, .11, .085])), thing('visitors', { ...lift('book', [-1.36, 1.03, -2.62], [.26, .11, .205]), then: g => { if (mem('visitors').solved && !has('recipeR')) { g.find('recipeR'); return g.halves(U.gotRight); } } }), ...bits('tophouse', { chair2: 'creak', glasses: 'tap', clockgap: null, captain: null, bellpull: 'bell' }), door('village')]
  },
  station: {
    music: 'station', amb: 'station',
    marks: () => [thing('linelog', { then: g => mem('linelog').solved && g.once('pencil', U.gotPencil) }), thing('photo', lift('print', [1.6, 1.6, -2.9743], [.24, .18, .0018])), live('hat', BITS.station.hat, U.smooth, 'dig', { view: 'hatlook' }),
      ...bits('station', { datepress: 'stamp', levers: 'creak', blockbell: 'bell', nest: 'rustle' }, { levers: { act: g => g.lever() } }), door('village')],
    views: { hatlook: { pos: [1.35, .95, -.35], aim: [2.0, .1, -1.45], fov: 38 } }
  },
  village: {
    music: 'village', amb: 'snow',
    marks: () => [...['counter', 'plums', 'shed', 'lane', 'tophouse', 'station'].map(p => ({ id: 'go:' + p, type: 'door', spot: 'go:' + p, to: p, label: p === 'counter' ? T.places.office : T.places[p], low: 26, edge: true, fresh: () => p === 'counter' ? fresh('counter') || fresh('sorting') || (mem('stairs').solved && fresh('upstairs')) : fresh(p) })),
      ...bits('village', { pillarbox: 'thud', snowman: 'giggle', sledge: 'rattle', ducks: 'duck', washing: 'rustle', schoolbell: 'bell', signal: 'creak' }, { schoolbell: { act: g => g.swing('schoolbell') }, signal: { act: g => g.swing('signalarm', 'z', .3) } })]
  }
};
// Which door goes where, to know whether there is anything new behind one: a red ring on its label.
const WAYS = { village: ['counter', 'plums', 'shed', 'lane', 'tophouse', 'station'], counter: ['village', 'sorting'], sorting: ['counter', 'upstairs'], upstairs: ['sorting'], lane: ['village', 'tophouse'] };
const leads = (to, from, seen = new Set([from])) => !seen.has(to) && (seen.add(to), to !== 'upstairs' || !!mem('stairs').solved) && ((to !== 'village' && fresh(to)) || (WAYS[to] || ['village']).some(p => leads(p, to, seen)));
/** Is there anything in this place that has not been touched yet? */
export const fresh = p => PLACES[p].marks().some(m => m.type === 'thing' && (m.when ? m.when() : true) && m.fresh());
/** Found things by place, for the pockets. */
export const kept = () => [['own', ['pocket']], ...Object.entries({ counter: ['notebook', 'rub', 'newspaper', 'kettle', 'drawing', 'form'], sorting: ['cards', 'tin', 'crumple', 'advert', 'stairs'], upstairs: ['order'], plums: ['socks', 'slip', 'vicar', 'recipeL', 'recipe'], shed: ['admissions', 'receipt'], lane: ['harness'], tophouse: ['cups', 'spike', 'visitors', 'recipeR'], station: ['linelog', 'photo'] }).map(([p, ids]) => [p, ids.filter(has)])];
