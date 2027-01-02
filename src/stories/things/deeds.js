// What she does with her hands in a story: mend the gate, read and answer a letter, tie a ribbon up high, look under a leaf,
// pour the tea. Each uses sounds the game already has. The place offers it like any other prompt, only while a story asks for it.
import { G, add, emit, toast } from '../../game/store.js'
import { HOME } from '../../home/state.js'
import { handContact } from '../../home/contacts.js'
import { startAct, actLocked, blip } from '../../act.js'
import { atPlanet, atRoom } from '../../game/prompt/anchors.js'
import { LAYOUT } from '../../home/interior.jsx'
import { ITEMS } from '../../game/items.js'
import { isRainDay } from '../../systems/weather.js'
import { PROFILES } from '../../talk/profiles.js'
import { bankSeat } from '../../world/lakeBank.js'
import { teaGuestSeat, teaTable } from '../../world/teaHouse.js'
import { pierLevel } from '../../world/walkDeck.js'
import { R } from '../../world.js'
import { complete, deed, doors, floors, spots } from '../live.js'
import { LOAF_ENERGY, loafToday, postToday } from './after.js'
import { DOORS, SITES, floorAt } from './sites.js'
import { talkActor } from '../../talk/state.js'
import { HOLD } from './poses.js'
import { DOOR, LOW, PORCH, UP, face, later, lift, paper, tell, watch } from './body.js'
import { AFTER as PLAYED, DO as PLAY, raceAgain } from './play.js'
import { AFTER as WORKED, DO as FIELDWORK, following, near } from './fieldwork.js'
import { AFTER as STAYED, DO as COASTWORK, near as coastNear, ready, showing } from './coastwork.js'
import { onIt } from './race.js'
import { busy, talkAt } from './scenes.js'
import { WALK, setOff } from './walk.js'

Object.assign(spots, SITES); Object.assign(doors, DOORS); floors.pier = onIt; floors.dock = n => pierLevel(n) != null
const short = key => PROFILES[key].name.split(' ').at(-1)
/** the tea goes into the cup, wrist and not arm */
async function pour() {
  face(teaTable); HOLD.what = 'pot'; startAct('storyPour', { dur: 2.5, sound: false }); later(() => blip('tea'), .6)
  await new Promise(r => later(r, 2.4)); HOLD.what = null
}

/** across the tea table, past her shoulder, at whoever is on the stool */
const table = npc => {
  const P = window.__player, left = P.n.clone().cross(P.fwd), side = npc.n.clone().sub(P.n).dot(left) < 0 ? 1.35 : -1.35
  window.__camBehind?.(); return { back: -.22, side, up: .56, ahead: .08, lookUp: .27, fov: 40 }
}

const DO = {
  ...PLAY, ...FIELDWORK, ...COASTWORK,
  duck: { verb: 'Look at', name: 'the duck on the roof', icon: 'look', act(r, at) { face(at.at); startAct('storyUp', { dur: 3.1, ease: .5, sound: 'pick' }); watch(UP, 3.2); later(() => { if (complete(r)) tell(r.step, 'look') }, 2) } },
  under: { verb: 'Look', name: r => ({ leaf: 'under the big leaf', bark: 'behind the loose bark', log: 'in the hollow log' })[r.step.deed.split(' ')[1]], icon: 'look', act(r, at) {
    face(at.at); startAct('pick', { item: 'moss', dur: 1.9, sound: 'pick' }); lift(r.step.deed, 4.6); watch(LOW, 4.2); later(() => { if (complete(r)) tell(r.step, 'look') }, 1.3)
  } },
  half: { verb: 'Look', name: 'between the roots', icon: 'look', act(r, at) { face(at.at); watch(LOW, 1.6); startAct('pick', { item: 'moss', dur: 1.7, sound: 'pick' }); later(() => { if (complete(r)) { blip('spark'); tell(r.step) } }, 1.5) } },
  jar: { verb: 'Take', name: 'the jar of moss', icon: 'glowmoss', act(r) { blip('bag'); setOff(r) } },
  moth: { verb: 'Watch', name: 'the last moth', icon: 'look', act(r, at) {
    face(at.at); lift('moth', 5.4); startAct('pick', { item: 'moss', dur: 5.2, sound: false }); watch(PORCH, 6.4); later(() => { if (complete(r)) tell(r.step) }, 5)
  } },
  pour: { verb: 'Pour', name: r => `tea for ${short(r.step.with)}`, icon: 'teacup', act(r) { if (!busy()) talkAt(r, {}, { shot: npc => { face(teaTable); return table(npc) }, before: pour }) } },
  cup: { verb: 'Pour', name: 'a cup for Shizuka', icon: 'teacup', act(r, at) {
    if (busy()) return
    const { n, bench } = teaGuestSeat, P = window.__player
    talkAt(r, { 'yukata lady': { n, at: teaTable, bench, act: 'sit' } }, { soft() { P.n.copy(at.stand); P.h = 0; face(teaTable) }, shot: () => table({ n }), before: pour })
  } },
  knock: { verb: 'Knock', name: 'on Ume’s door', icon: 'door', act(r, at) {
    if (busy()) return
    face(at.at); startAct('storyKnock', { dur: 1.3, sound: false }); for (const ms of [420, 660, 900]) handContact('knock', ms, at.at)
    talkAt(r, { 'old lady': { n: at.at, at: at.n }, 'big sister': { n: SITES.jar.back, at: at.n, act: 'wave' } }, { after: 1.4, shot: () => DOOR })
  } },
  gate: { verb: 'Mend', name: 'the gate', icon: 'wood', act(r) {
    startAct('craft', { sound: 'craft', spark: SITES.gate.pos, sparkCol: 'gold' }); later(() => blip('craft'), .7)
    later(() => { if (!complete(r)) return; if (HOME.gateOpen) { HOME.gateOpen = false; HOME.gatePassable = false; blip('gate_fixed_close') } tell(r.step, 'wood') }, 1.4)
  } },
  letter: { verb: 'Read', name: 'the letter', icon: 'note', act(r) { startAct('door', { sound: 'page' }); later(() => paper({ done: () => complete(r), letter: r.step.letter, tell: [r.step.tell] }), .45) } },
  answer: { verb: 'Answer', name: 'the letter', icon: 'write', act(r) { startAct('door', { sound: 'page' }); later(() => paper({ done: set => complete(r, set), replies: r.step.replies, tell: [r.step.tell] }), .45) } },
  ribbon: { verb: 'Tie', name: 'a ribbon here', icon: 'ribbon', act(r, at) {
    startAct('place', { sound: 'bag', spark: at.pos.clone().multiplyScalar(1 + .05), sparkDelay: 420, sparkCol: 'gold' }); later(() => { if (complete(r)) { blip('spark'); tell(r.step, 'ribbon') } }, .5)
  } },
}
// ---------- what finished stories bring: a letter from a friend, and a loaf on her step ----------
const POST = { verb: 'Read', name: 'your post', icon: 'note', act(post) {
  const [id, n] = post.gift
  startAct('door', { sound: 'page' }); G.s.taken.post = G.s.taken['post:' + post.id] = G.s.day
  later(() => paper({ done: () => add(id, n), letter: post.text, tell: [`There’s something in with it: ${ITEMS[id].name}${n > 1 ? ` ×${n}` : ''}.`] }), .45)
} }
const LOAF = { verb: 'Pick up', name: 'the grey loaf', icon: 'bread', act() {
  G.s.taken.oops = G.s.day; G.s.energy = Math.min(100, G.s.energy + LOAF_ENERGY)
  startAct('pick'); toast('Grey as a pavement, and still warm. It tastes like somebody noticed.', 'heart', 4600); emit()
} }
const AFTER = { ...PLAYED, ...WORKED, ...STAYED }
/** what she can do at one of the places now: [name, chapter or letter, what she does], or null */
function wanted(place) {
  if (!ready(place)) return null
  const r = place !== 'step' && !WALK.on && deed(place)
  if (r) return [place, r, DO[place.split(' ')[0]]]
  if (AFTER[place]) return AFTER[place]() || null
  if (place === 'step') return loafToday(G.s, isRainDay) ? ['loaf', null, LOAF] : null
  const post = place === 'letter' && !deed('answer') && postToday(G.s)
  return post ? ['post', post, POST] : null
}
/** the race starts wherever Kenta is, and whoever hums is wherever they are */
function follow() { near(floorAt); coastNear(); const o = talkActor('dock boy'); if (o?.n) { SITES.race.n.copy(o.n); SITES.race.pos.copy(o.n).multiplyScalar(floorAt(o.n)) } }
/** what waits for her now, as [name, place] */
export const open = () => following() || showing() ? [] : WALK.on ? [['jar', SITES.knock]] : Object.keys(SITES).flatMap(place => { const it = wanted(place); return it && !it[2].quiet ? [[it[0], SITES[place]]] : [] })

/** the seat by the lake is the story's own, for as long as a story asks her to sit there */
G.seatFor = seat => seat.n === bankSeat.n && !!(deed('still') || deed('shore'))

HOME.near.push((consider, pp) => {
  if (HOME.inside || HOME.busy || G.ui.lock || actLocked() || following() || showing()) return
  follow()
  for (const place in SITES) { // this runs every frame, so the stories are only asked once she stands at the place
    const at = SITES[place], d = pp.distanceTo(at.pos), lim = at.reach || .58, it = d < lim && wanted(place); if (!it) continue
    const [name, r, does] = it, word = x => x.call ? x(r) : x
    // (a third of the way off, so it comes before the gate's own Open and Close; and before a chat with whoever stands there)
    consider({ kind: 'ext', id: 'story:' + name, seatPriority: !does.last, at: atPlanet(at.pos, at.up || .5), icon: does.icon, verb: word(does.verb), name: word(does.name), act: () => does.act(r, at), sea: !!at.sea }, does.last ? lim - .01 : d / 3, lim) // (`last`: anything else she could do there comes first)
  }
})
// her own desk, for a letter with the queen's name under it
HOME.near.push(consider => {
  if (!HOME.inside || HOME.busy || HOME.pose || G.ui.lock || actLocked()) return
  const { stool, desk } = LAYOUT, d = Math.hypot(HOME.hp.x - stool.x, HOME.hp.z - stool.z), r = d < .42 && deed('desk')
  if (r) consider({ kind: 'ext', inside: true, id: 'story:desk', at: atRoom(desk.x, desk.z, .55), icon: DO.desk.icon, verb: DO.desk.verb, name: r.step.letter ? 'the letter' : DO.desk.name, act: () => DO.desk.act(r) }, d / 3, .42)
})
export { raceAgain }
