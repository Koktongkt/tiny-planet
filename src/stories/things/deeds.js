// What she does with her hands in a story: mend the gate, read and answer a letter, tie a ribbon up high. Each uses a pose and
// sounds the game already has. The place offers it like any other prompt, only while a story asks for it.
import { G, add, emit, toast } from '../../game/store.js'
import { HOME } from '../../home/state.js'
import { startAct, actLocked, blip } from '../../act.js'
import { atPlanet } from '../../game/prompt/anchors.js'
import { ITEMS } from '../../game/items.js'
import { isRainDay } from '../../systems/weather.js'
import { complete, deed, spots } from '../live.js'
import { LOAF_ENERGY, loafToday, postToday } from './after.js'
import { SITES } from './sites.js'

Object.assign(spots, SITES)
const later = (fn, s) => setTimeout(fn, s * 1000)
const paper = o => { G.ui.paper = o; G.ui.panel = 'paper'; emit() }
/** what it says afterwards: one line passes by, more than that is worth a card */
const tell = (step, icon) => { if (Array.isArray(step.tell)) paper({ tell: step.tell }); else if (step.tell) toast(step.tell, icon, 4200) }

const DO = {
  gate: { verb: 'Mend', name: 'the gate', icon: 'wood', act(r) {
    startAct('craft', { sound: 'craft', spark: SITES.gate.pos, sparkCol: 'gold' }); later(() => blip('craft'), .7)
    later(() => { if (!complete(r)) return; if (HOME.gateOpen) { HOME.gateOpen = false; HOME.gatePassable = false } tell(r.step, 'wood') }, 1.4)
  } },
  letter: { verb: 'Read', name: 'the letter', icon: 'letter', act(r) { startAct('door', { sound: 'page' }); later(() => paper({ done: () => complete(r), letter: r.step.letter, tell: [r.step.tell] }), .45) } },
  answer: { verb: 'Answer', name: 'the letter', icon: 'letter', act(r) { startAct('door', { sound: 'page' }); later(() => paper({ done: set => complete(r, set), replies: r.step.replies, tell: [r.step.tell] }), .45) } },
  ribbon: { verb: 'Tie', name: 'a ribbon here', icon: 'ribbon', act(r, at) {
    startAct('place', { sound: 'bag', spark: at.pos.clone().multiplyScalar(1 + .05), sparkDelay: 420, sparkCol: 'gold' }); later(() => { if (complete(r)) { blip('spark'); tell(r.step, 'ribbon') } }, .5)
  } },
}
// ---------- what finished stories bring: a letter from a friend, and a loaf on her step ----------
const POST = { verb: 'Read', name: 'your post', icon: 'letter', act(post) {
  const [id, n] = post.gift
  startAct('door', { sound: 'page' }); G.s.taken.post = G.s.taken['post:' + post.id] = G.s.day
  later(() => paper({ done: () => add(id, n), letter: post.text, tell: [`There’s something in with it: ${ITEMS[id].name}${n > 1 ? ` ×${n}` : ''}.`] }), .45)
} }
const LOAF = { verb: 'Pick up', name: 'the grey loaf', icon: 'shelf', act() {
  G.s.taken.oops = G.s.day; G.s.energy = Math.min(100, G.s.energy + LOAF_ENERGY)
  startAct('feed'); toast('Grey as a pavement, and still warm. It tastes like somebody noticed.', 'heart', 4600); emit()
} }
const visits = () => [postToday(G.s) && !deed('letter') && !deed('answer') && ['post', postToday(G.s), SITES.letter, POST], loafToday(G.s, isRainDay) && ['loaf', null, SITES.step, LOAF]].filter(Boolean)
/** what waits for her now, as [name, chapter, place, what she does] */
export const open = () => [...Object.entries(SITES).map(([name, at]) => [name, deed(name), at, DO[name.split(' ')[0]]]).filter(x => x[1]), ...visits()]

HOME.near.push((consider, pp) => {
  if (HOME.inside || HOME.busy || G.ui.lock || actLocked()) return
  for (const [name, r, at, does] of open()) {
    const d = pp.distanceTo(at.pos), lim = at.reach || .58
    // (a third of the way off, so it comes before the gate's own Open and Close)
    if (d < lim) consider({ kind: 'ext', id: 'story:' + name, at: atPlanet(at.pos, at.up || .5), icon: does.icon, verb: does.verb, name: does.name, act: () => does.act(r, at) }, d / 3, lim)
  }
})
