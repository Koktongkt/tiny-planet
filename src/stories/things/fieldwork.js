// What she does in the stories of the rice farm, the mill, the bee farm and the lake: listen at the gates, take the scarecrow his
// boots and his hat, catch people humming, follow a petal and a bee, hold a hinge and then a handle, and sit by the lake with
// nothing in her hands. And what stays afterwards. The same shape as play.js; deeds.js offers them.
import { Vector3 } from 'three'
import { G, add, emit, toast } from '../../game/store.js'
import { HOME } from '../../home/state.js'
import { ITEMS } from '../../game/items.js'
import { startAct, blip } from '../../act.js'
import { TALK, talkActor, periodAt } from '../../talk/state.js'
import { line } from '../../talk/chats/pick.js'
import { takeMarketSeat } from '../../world/marketSeat.js'
import { bankSeat, guestBank } from '../../world/lakeBank.js'
import { wind, R } from '../../world.js'
import { complete, deed, starts } from '../live.js'
import { GOODBYE, ashore, forWater, greeting, honeyToday, humTonight, mudToday, setAfloat, takeAshore, wearNext } from './afterFields.js'
import { DOOR, LOW, face, later, tell, watch } from './body.js'
import { BEE_WAY, CART_WAY, WATER } from './fields.js'
import { FOLLOW, follow } from './follow.js'
import { SITES } from './sites.js'
import { busy, leave, stand, talkAt } from './scenes.js'

const P = () => window.__player
const says = (key, text, feel, ms = 4600) => { toast(text, null, ms, key); window.__tpAudio?.recall?.(key, feel) }
const water = () => { for (const s of [0, .7, 1.5]) later(() => blip('water'), s) }
const FIELD = { back: 1.05, side: .5, up: .7, ahead: .5, lookUp: .22, fov: 40 }, MILL = { back: 1.5, side: .55, up: .55, ahead: .5, lookUp: .24, fov: 42 }, YARD = { back: .9, side: -1, up: .5, ahead: .25, lookUp: .26, fov: 42 }, GATE = { back: .75, side: -.7, up: .85, ahead: .28, lookUp: .1, fov: 42 }, OVER = { back: .66, side: .36, up: .95, ahead: .5, lookUp: .22, fov: 48 }, ROAD = { back: .95, side: -.42, up: .55, ahead: .8, lookUp: .2, fov: 42 }, SHORE = { back: 1.25, side: .55, up: .92, ahead: .75, lookUp: .02, fov: 44 }
/** a talk at a place: the screen dims while everybody takes their place, and she stands there too */
const there = (r, at, places, shot, more) => talkAt(r, places, { soft() { P().n.copy(at.stand || at.n); P().h = 0; face(at.at) }, shot: () => { window.__camBehind?.(); return shot }, ...more })
const by = (n, at, more) => ({ n, at, ...more })

export const DO = {
  spill: { verb: 'Listen', name: r => ({ top: 'at the top gate', high: 'at this gate', mid: 'at this gate', low: 'at the last gate' })[r.step.deed.split(' ')[1]], icon: 'music', act(r, at) {
    face(at.at); startAct('storyListen', { dur: 2.9, sound: false }); water(); watch(r.step.deed === 'spill low' ? { ...FIELD, back: .8, up: .5 } : LOW, 3.4); later(() => { if (complete(r)) tell(r.step, 'music') }, 2.6)
  } },
  boot: { verb: 'Take him', name: 'the boot', icon: 'boots', act(r, at) { if (!busy()) there(r, at, { farmer: by(at.tetsuo, at.at) }, FIELD) } },
  hat: { verb: 'Meet', name: 'Tetsuo', icon: 'talk', act(r, at) { if (!busy()) there(r, at, { farmer: by(at.tetsuo, at.at) }, FIELD) } },
  hum: { verb: 'Listen', name: 'quietly', icon: 'music', act(r, at) {
    if (busy()) return
    face(at.n); talkAt(r, {}, { before() { startAct('storyListen', { dur: 2.2, sound: false }); window.__tpAudio?.recall?.(r.step.with, 'happy'); return new Promise(done => later(done, 2.1)) } })
  } },
  petal: { verb: 'Put in', name: 'your petal', icon: 'flower', act(r, at) { face(at.at); startAct('place', { sound: 'water' }); later(() => follow(r, 'petal', WATER, { pace: .6, icon: 'flower' }), .7) } },
  hello: { verb: 'Look', name: 'at the water', icon: 'flower', act(r, at) { if (!busy()) there(r, at, { yui: by(at.yui, at.at) }, GATE) } },
  bank: { verb: 'Wait', name: 'with Yui', icon: 'clock', act(r, at) { if (!busy()) there(r, at, { yui: by(at.yui, at.at) }, ROAD) } },
  sails: { verb: 'Turn', name: 'the sails', icon: 'hand', act(r, at) { if (!busy()) there(r, at, { genji: by(at.genji, at.at) }, MILL, { before() { G.sailUntil = wind.time.value + 40; startAct('craft', { sound: 'craft', dur: 1.6 }); for (const t of [.5, 1.1]) later(() => blip('mill_axle'), t); return new Promise(done => later(done, 1.7)) } }) } },
  hinge: { verb: r => r.step.deed ? 'Hold' : 'Go back to', name: r => r.step.deed ? 'the top hinge' : 'Suzu', icon: 'craft', act(r, at) {
    if (busy()) return
    if (!r.step.deed) return void there(r, at, { 'miller girl': by(at.suzu, at.n) }, MILL)
    const cast = stand({ 'miller girl': by(at.suzu, at.at) }); P().n.copy(at.n); face(at.at); watch({ ...MILL, back: 1.05 }, 4.4); startAct('storyHold', { dur: 3.6, sound: false })
    for (const s of [.6, 1.2, 1.8, 2.7]) later(() => blip('craft'), s)
    later(() => { leave(cast); if (complete(r)) tell(r.step, 'craft') }, 3.7)
  } },
  handle: { verb: 'Hold', name: 'the handle', icon: 'craft', act(r, at) { if (!busy()) there(r, at, { genji: by(at.genji, at.n) }, YARD, { before() { startAct('storyHold', { dur: 1.9, sound: false }); for (const s of [.3, .8, 1.3]) later(() => blip('craft'), s); return new Promise(done => later(done, 1.9)) } }) } },
  door: { verb: 'Watch', name: 'the door', icon: 'door', act(r, at) { if (!busy()) there(r, at, { genji: by(at.genji, at.at), 'miller girl': by(at.suzu, at.at) }, OVER) } },
  flour: { verb: 'Take', name: 'a pinch of flour', icon: 'flour', act(r, at) { face(at.at); startAct('pick', { item: 'flour', sound: 'pick' }); later(() => { if (complete(r)) tell(r.step, 'flour') }, .8) } },
  dust: { verb: 'Go up', name: 'slowly, sideways', icon: 'flour', act(r, at) { if (!busy()) there(r, at, { mitsuki: by(at.mitsuki, at.at), koharu: by(at.koharu, at.at) }, { ...LOW, back: .95, up: .62, lookUp: .2, fov: 42 }) } },
  bee: { verb: 'Follow', name: 'the floury bee', icon: 'look', act(r, at) { face(at.at); follow(r, 'bee', BEE_WAY, { pace: 2.3, lead: 2, icon: 'sprout' }) } },
  still: { verb: 'Sit', name: 'and do nothing', icon: 'sit', act(r) { quiet(r) } },
  shore: { verb: 'Sit', name: 'with Ren', icon: 'sit', act(r, at) {
    if (busy()) return
    talkAt(r, { 'tall teen': { n: guestBank.n, at: at.at, act: 'sit', bench: guestBank.n } }, { soft() { P().n.copy(at.n); P().h = 0; takeMarketSeat(P(), bankSeat) }, shot: () => { window.__camBehind?.(); return SHORE } })
  } },
}

// ---------- by the lake, with nothing in her hands ----------
/** `on`: the twelfth colour comes up between `from` and `to` seconds, and then a duck goes through it (Finds.jsx) */
export const LAKE = { on: null, r: null, t: 0, said: 0, seen: 0, colour: null }
if (globalThis.window?.__stories) window.__stories.lake = LAKE // for tests and pictures
const EVERY = 6.5, COMES = 3 * EVERY + 1.5
/** it goes through `after` seconds of the colour, and takes `long` */
export const DUCK = { after: 6.5, long: 7.5 }
function quiet(r) {
  takeMarketSeat(P(), bankSeat); if (P().marketSeat?.n !== bankSeat.n) return
  face(SITES.still.at); window.__camBehind?.(); window.__camShot = LAKE.shot = { ...SHORE }
  Object.assign(LAKE, { r, t: 0, said: 0 }); G.ui.hush = true; emit()
}
const enough = () => { LAKE.r = null; G.ui.hush = false; if (window.__camShot === LAKE.shot) window.__camShot = null; emit() }
function lakeTick(dt) {
  const { r } = LAKE, seated = P()?.marketSeat?.n === bankSeat.n && !HOME.inside
  if (r) { // she got up: then it doesn't come, and she can sit down again
    if (!seated) return enough()
    if (G.ui.panel) return
    LAKE.t += dt
    const { walk } = r.step
    if (LAKE.said < walk.length && LAKE.t > (LAKE.said + 1) * EVERY - 2.5) { toast(line(walk[LAKE.said++]).text, 'look', 4200); if (LAKE.said === 1) blip('dip') }
    if (LAKE.t > COMES - 1 && LAKE.on == null) LAKE.on = 0
    if (LAKE.t > COMES + DUCK.after + 5) { enough(); if (complete(r)) tell(r.step, 'look') }
  } else if (LAKE.idle != null && (!seated || G.ui.fish || LAKE.day !== G.s.day && LAKE.on == null)) LAKE.idle = seated ? 0 : null
  if (!r && seated && G.s.stories.twelfth?.done != null && !G.ui.fish) { // once she knows about it, it comes on some days
    LAKE.idle = (LAKE.idle || 0) + dt; if (LAKE.idle > 16 && LAKE.on == null && G.s.day % 3 !== 1 && LAKE.day !== G.s.day) { LAKE.on = 0; LAKE.day = G.s.day }
  }
  const talk = TALK.open?.key === 'tall teen' && TALK.lines?.story?.id === 'twelfth' && TALK.lines.story.with !== 0 && seated && TALK.page >= TALK.lines.pages.length - 3 && !TALK.lines.replies
  if (talk && LAKE.on == null) LAKE.on = 0
  if (LAKE.on != null && (LAKE.on += dt) > DUCK.after + DUCK.long) LAKE.on = null
}

// ---------- Sachi comes home, and for once somebody waves at the front of the cart ----------
const CART = { on: null }, length = CART_WAY.map((p, i) => i ? p.angleTo(CART_WAY[i - 1]) * R : 0)
starts.cart = () => {
  const { yui, at } = SITES.bank, sachi = { n: CART_WAY[0].clone(), at: CART_WAY[1].clone(), pace: 1, cart: true }
  CART.on = { cast: stand({ yui: { n: yui, at }, 'farm wife': sachi }), sachi, i: 0, u: 0, t: 0, still: 0 }
  face(at); watch({ ...ROAD }, 9.5)
}
function cartTick(dt) {
  const c = CART.on; if (!c) return
  c.t += dt
  if (HOME.inside || c.t > 14) { leave(c.cast); CART.on = null; return }
  if (c.i < CART_WAY.length - 1) {
    c.u += .42 * dt / length[c.i + 1]
    while (c.u >= 1 && c.i < CART_WAY.length - 2) { c.i++; c.u = 0 }
    const a = CART_WAY[c.i], b = CART_WAY[c.i + 1]; c.sachi.n.lerpVectors(a, b, Math.min(1, c.u)).normalize(); c.sachi.at.copy(b).addScaledVector(new Vector3().subVectors(b, a), 4)
    if (c.t > 1.5 && !c.waved) { c.waved = true; c.cast[0].scene.act = 'wave'; says('yui', 'MAMA!', 'happy', 2600) }
    if (c.u >= 1) c.i++
  } else if (!c.still) { c.still = c.t; Object.assign(c.sachi, { pace: 0, act: 'wave', cart: false, at: SITES.bank.yui }); says('farm wife', 'Oh! It’s YOU! Look at you! At the FRONT!', 'surprise', 3600) }
  else if (c.t > c.still + 3.6) { leave(c.cast); CART.on = null }
}

// ---------- every frame ----------
export function tick(dt) { lakeTick(dt); cartTick(dt) }
/** the site of whoever hums is wherever they are; nobody else's moves */
export function near(floorAt) { for (const key of ['cook', 'baker', 'genji', 'mio']) { const s = SITES['hum ' + key], o = talkActor(key); if (o?.n) { s.n.copy(o.n); s.pos.copy(o.n).multiplyScalar(floorAt(o.n)) } } }

// ---------- once a story is over ----------
const DRESS = { quiet: true, verb: 'Dress', name: 'the scarecrow', icon: 'outfit', act(_, at) {
  const text = wearNext(G.s); face(at.at); startAct('storyHold', { dur: 1.6, sound: 'bag' }); watch(FIELD, 3.4)
  later(() => { emit(); const o = talkActor('farmer'), here = o?.ready && o.n && o.n.distanceTo(at.n) * R < 7; here ? says('farmer', greeting(G.s, periodAt(window.__rot?.a ?? .4)), 'soft') : toast(text, 'outfit', 3800) }, 1)
} }
const MUD = { verb: 'Look', name: 'what the mud gave back', icon: 'look', act({ id, n, text }, at) {
  face(at.at); watch(LOW, 2.4); startAct('pick', { item: id, dur: 1.6, sound: 'pick' }); G.s.taken.mud = G.s.day
  later(() => { add(id, n); toast(text, id, 4800); emit() }, 1)
} }
const HUM = { quiet: true, verb: 'Hum', name: 'along', icon: 'music', act(_, at) {
  G.s.taken.hum = G.s.day; face(talkActor('farm wife')?.n || at.at); startAct('storyListen', { dur: 2, sound: false })
  says('farm wife', '…and in goes the ginger, and in goes the rice…', 'happy', 3600)
  later(() => toast('Tetsuo takes a breath.', 'music', 2200), 3.7); later(() => says('farmer', 'And one for whoever’s not come home yet…', 'soft', 3800), 6)
  later(() => { says('farm wife', '…and then everybody’s full!', 'laugh', 3200); window.__sb?.Fr.addHearts(G.s.friends, 'farm wife', .25, G.s.day); emit() }, 9.8)
} }
/** the flower she has just let go of, for as long as it takes to be gone */
export const FLOATED = { id: null, until: 0 }
const FLOAT = { quiet: true, verb: 'Put in', name: id => `a ${ITEMS[id].name.toLowerCase()}`, icon: 'flower', act(id, at) {
  if (!setAfloat(G.s, id)) return
  Object.assign(FLOATED, { id, until: performance.now() + 9000 }); face(at.at); watch(LOW, 4.6); startAct('place', { sound: 'water' }); emit(); later(() => toast(GOODBYE[G.s.day % GOODBYE.length], 'flower', 3800), .9)
} }
const BACK = { verb: 'Take', name: 'the flower that came round', icon: 'flower', act(got, at) {
  face(at.at); startAct('pick', { item: got.id, dur: 1.4, sound: 'water' }); takeAshore(G.s)
  later(() => { add(got.id, 1); if (got.with) add(got.with, 1); toast(got.text, got.with || got.id, 5000); emit() }, .9)
} }
const HONEY = { verb: 'Pick up', name: 'a jar of honey', icon: 'honey', act({ label }) {
  startAct('pick', { item: 'honey', sound: 'bag' }); G.s.taken.honey = G.s.day; add('honey', 1); toast(`The label says “${label}”.`, 'honey', 4600); emit()
} }
export const AFTER = {
  boot: () => G.s.stories.boot?.done != null && ['dress', null, DRESS],
  mud: () => { const got = mudToday(G.s); return got && ['mud', got, MUD] },
  song: () => { const a = talkActor('farm wife'), b = talkActor('farmer'); return humTonight(G.s, periodAt(window.__rot?.a ?? .4)) && [a, b].every(o => o?.ready && o.n && o.n.distanceTo(SITES.song.at) * R < 2.2) && ['hum', null, HUM] },
  afloat: () => { const id = !deed('spill low') && forWater(G.s); return id && ['afloat', id, FLOAT] },
  ashore: () => { const got = ashore(G.s); return got && ['ashore', got, BACK] },
  honey: () => { const jar = honeyToday(G.s); return jar && ['honey', jar, HONEY] },
}
export const following = () => !!FOLLOW.on || !!LAKE.r || !!CART.on
