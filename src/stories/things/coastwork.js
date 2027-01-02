// What she does in the stories of the lake's dock and the harbour: try a fly on the Mayor, rub down a boat, let Margaret go three
// times, take a bottle out to where the sound changes, show a heron a float, and stand in a queue. And what stays afterwards.
// The same shape as play.js; deeds.js offers them. What is seen of it: Coast.jsx. Where: shores.js. Afterwards: afterCoast.js
import { Vector3 } from 'three'
import { G, emit, toast } from '../../game/store.js'
import { HOME } from '../../home/state.js'
import { ACT, startAct, blip } from '../../act.js'
import { TALK, WEATHER, talkActor, periodAt } from '../../talk/state.js'
import { line } from '../../talk/chats/pick.js'
import { castSite } from '../../game/castSites.js'
import { THIRD } from '../../world/thirdBuoy.js'
import { WATERFALL } from '../../world/zoneLayout.js'
import { harbourLift } from '../../world/harbourPlan.js'
import { summit } from '../../world/keeperTrail.js'
import { sanctuary } from '../../world/tideSanctuary.js'
import { R, ZONES, height, zv } from '../../world.js'
import { complete, deed, hands, told } from '../live.js'
import { HUMS, LIST, MAYOR, PRICE, SIGHTS, TAKEN, catches, find, freeToday, heard, hearOut, landed, letHome, mayorTonight, scratches, throwBack } from './afterCoast.js'
import { DOOR, LOW, face, later, paper, tell, watch } from './body.js'
import { HOLD, carry, letGo } from './poses.js'
import { SITES } from './sites.js'
import { OUT } from './shores.js'
import { busy, talkAt } from './scenes.js'

const P = () => window.__player, over = id => told(id).done != null, now = () => periodAt(window.__rot?.a ?? .4)
const says = (key, text, feel, ms = 4600) => { toast(text, null, ms, key); window.__tpAudio?.recall?.(key, feel) }
const by = (n, at, more) => ({ n, at, ...more })
/** a talk at a place: the screen dims while everybody takes their place, and she stands there too */
const there = (r, at, places, shot, more) => talkAt(r, places, { soft() { P().n.copy(at.stand || at.n); P().h = 0; face(at.at) }, shot: () => { window.__camBehind?.(); return shot }, ...more })
const PIER = { back: .3, side: .85, up: .62, ahead: .45, lookUp: -.02, fov: 40 }, ROCKS = { back: -.5, side: -1.1, up: .55, ahead: .2, lookUp: .1, fov: 42 }, WADING = { back: .1, side: 1, up: .5, ahead: .25, lookUp: .25, fov: 42 }
const DOCK = { back: -1.2, side: 1.6, up: .95, ahead: .6, lookUp: .05, fov: 46 }, BOW = { back: .1, side: -.75, up: .87, ahead: .35, lookUp: .08, fov: 46, alone: true }, HOOKS = { back: 1, side: -.1, up: .55, ahead: .4, lookUp: .24, fov: 40 }, COUNTER = { back: 1, side: -.8, up: .6, ahead: .35, lookUp: .24, fov: 44 }, GATE = { back: .85, side: .55, up: .55, ahead: .5, lookUp: .3, fov: 42 }, SHORE = { back: .95, side: .45, up: .72, ahead: .7, lookUp: .02, fov: 42 }

/** the page that is being read now, in the story `id`, begins with these words */
export const saying = (id, words) => !!TALK.open && TALK.lines?.story?.id === id && !!TALK.lines.pages[TALK.page]?.startsWith(words)

// ---------- something that happens for a while, and that Coast.jsx draws ----------
/** { what, t: seconds since it began, long, ... } */
export const SHOW = { on: null }
export function show(what, long, more) { SHOW.on = { what, t: 0, long, ...more }; return SHOW.on }
/** the camera watches it from `shot` until it is over, or until she walks off */
const film = shot => { window.__camBehind?.(); window.__camShot = SHOW.on.shot = shot; SHOW.on.from = P().n.clone() }
const cut = on => { if (on.shot && window.__camShot === on.shot) window.__camShot = null; on.shot = null }
const mayor = (kind, more) => { const long = { take: 9, lamp: 9, visit: 10 }[kind] || 8.6; show('mayor', long, { kind, ...more }); for (const s of [1.6, long - 1.8]) later(() => blip('water'), s) }

// ---------- letting somebody go ----------
const KINDS = { pier: 'mackerel', rocks: 'flounder', sea: 'puffer' }
function goodbye(r, at) {
  const where = r.step.deed.split(' ')[1]
  letGo(); face(at.at); if (where !== 'sea') { HOLD.what = 'bucket'; HOLD.who = KINDS[where]; later(() => { HOLD.who = null }, .6); startAct('storyPour', { dur: 2.5, sound: false }); later(() => { HOLD.what = null }, 2.5) }
  show('margaret', 7, { kind: KINDS[where], place: r.step.deed }); if (where !== 'sea') film(where === 'rocks' ? ROCKS : PIER); later(() => blip(where === 'rocks' ? 'dip' : 'fish'), 1.1)
  if (where === 'rocks') later(() => blip('fish'), 4.6)
  later(() => { if (complete(r)) tell(r.step, 'fish') }, where === 'rocks' ? 5.2 : 4.4)
}

export const DO = {
  board: { verb: 'Stand', name: 'on the good board', icon: 'fish', act(r, at) { if (!busy()) there(r, at, { angler: by(at.jiro, at.at) }, DOCK) } },
  bow: { verb: r => r.step.with === 'fishwife' ? 'Look' : 'Rub down', name: r => r.step.with === 'fishwife' ? 'at the name' : 'the bow', icon: r => r.step.with === 'fishwife' ? 'look' : 'hand', act(r, at) {
    if (busy()) return
    const both = r.step.with === 'fishwife'
    there(r, at, { fisherman: by(at.gonta, at.at), ...both && { fishwife: by(at.oharu, at.at) } }, BOW, !both && { before() { startAct('craft', { dur: 1.8, sound: false }); for (const s of [.2, .7, 1.2]) later(() => blip('craft'), s); return new Promise(done => later(done, 1.7)) } })
  } },
  margaret: { verb: 'Let go', name: 'Margaret', icon: 'fish', act: goodbye },
  bottle: { verb: r => r.step.letter ? 'Open' : 'Let go', name: 'the bottle', icon: r => r.step.letter ? 'note' : 'hand', act(r, at) {
    face(at.at)
    if (!r.step.letter) { letGo(); show('bottle', 8, { place: r.step.deed }); later(() => blip('dip'), .7); later(() => { if (complete(r)) tell(r.step, 'look') }, 4.2); return }
    startAct('pick', { dur: 1.2, sound: 'pick' })
    later(() => paper({ done: set => complete(r, set), letter: r.step.letter, asks: r.step.asks, tell: [r.step.tell], over() { face(at.at); startAct('cast', { dur: 1.1, sound: false }); show('bottle', 7, { place: r.step.deed }); film(SHORE); later(() => blip('dip'), 1.9) } }), .9)
  } },
  heron: { verb: 'Show', name: 'the heron', icon: 'look', act(r, at) {
    face(at.at); startAct('place', { dur: 2.6, sound: false }); show('heron', 7.4); film(WADING); later(() => blip('dip'), 3.6); later(() => { if (complete(r)) tell(r.step, 'look') }, 5)
  } },
  hook: { verb: 'Wait', name: 'with Nagi', icon: 'clock', act(r, at) { if (!busy()) there(r, at, { nagi: by(at.nagi, at.at) }, HOOKS) } },
  counter: { verb: r => r.step.when?.on ? 'Stand' : 'Hum', name: r => r.step.when?.on ? 'in the queue' : 'Jiro’s middle', icon: 'music', act(r, at) {
    if (busy()) return
    const last = !!r.step.when?.on
    there(r, at, { mio: by(at.mio, at.n), ...last ? { angler: by(at.jiro, at.at) } : { nagi: by(at.nagi, at.at) } }, COUNTER, !last && { before() { hum(2); return new Promise(done => later(done, 3)) } })
  } },
  post: { verb: 'Meet', name: 'Tanabe', icon: 'note', act(r, at) { if (!busy()) there(r, at, { postman: by(at.at.clone(), at.n) }, GATE) } },
}

// ---------- the tune ----------
/** the beginning is Mio's, the middle is Jiro's, and the end is what she shouts */
const TUNE = [[0, 0], [2, .36], [4, .72], [7, 1.1], [5, 1.72], [4, 2], [7, 2.3], [9, 2.62], [12, 3], [7, 3.9], [9, 4.1], [12, 4.35], [12, 4.75]]
export const tune = { until: 0 }
/** how much of it: 1 as Mio has it, 2 as far as Jiro goes, 3 to the end */
export function hum(parts, quiet, from) {
  const long = [0, 1.9, 3.6, 5.2][parts]; tune.until = performance.now() + long * 1000
  if (!quiet) startAct('storyListen', { dur: long, sound: false })
  for (const [note, s] of TUNE) if (s < long - .1) later(() => window.__tpAudio?.fx?.('tune', { rate: 2 ** ((note - 7) / 12), ...from && { source: from, range: 7 } }), s)
}
/** Jiro has it on his flute: his hands follow it (characters/rig/moment.js) */
function flute(parts) { const o = talkActor('angler'); if (o?.ready && o.n) { hum(parts, true, o.n); o.spell = { pose: 'flute', until: tune.until + 500 } } }

// ---------- what a reply does, beside what it says ----------
Object.assign(hands, {
  fly(_, x) { mayor(x.fly) },
  tie(_, x) { startAct('craft', { dur: 1.6, sound: false }); TIED.thread = x.tie },
  paint(_, x) { startAct('craft', { dur: 2, sound: false }); for (const s of [0, .5, 1]) later(() => blip('craft'), s); TIED.paint = x.paint },
  hum(_, x) { hum(x.hum) },
  lamp() { TIED.dark = performance.now() + 2600; blip('spark'); startAct('storyUp', { dur: 1.6, ease: .3, sound: false }) },
})
/** what she has chosen in a talk that isn't over yet, and the lamp at Nagi's stall while it is out */
export const TIED = { thread: null, paint: null, rub: null, hung: false, dark: 0 }

// ---------- every frame ----------
let said = null, clock = 0, gone = null
const BEND = new Vector3()
/** the pages that something happens on: each once, when it is turned to */
const TURNS = [
  ['mayor', 'Before he goes down', () => mayor('lamp')],
  ['mayor', 'Something big and slow comes up, and takes', () => mayor('take', { mine: TIED.thread || told('mayor').set.thread || 'red' })],
  ['biscuit', 'You rub down', () => { TIED.rub = [1, 0] }], ['biscuit', 'Under the green', () => { TIED.rub = [3, 0] }], ['biscuit', 'Then there’s a bit', () => { TIED.rub = [4, 1] }],
  ['biscuit', 'Easy. EASY', () => { TIED.rub = [4, 4] }], ['biscuit', 'There’s a lot of words', () => { TIED.rub = [4, 4] }],
  ['float', 'He hangs it on the end hook', () => { TIED.hung = true; blip('place') }],
  ['biscuit', 'It’s a very neat Biscuit', () => { show('gull', 12); later(() => window.__tpAudio?.wildlife?.('gull'), .9) }],
  ['tune', 'He plays it.', () => flute(2)],
  ['tune', 'He’s in the queue, humming', () => hum(2, true)],
  ['last', 'He’s nearly at the bend', () => { gone = 0; show('letter', 9) }],
]
/** what she carries about, for as long as a story has put it into her hands */
function inHand() {
  const p = P(), free = !HOME.inside && !HOME.alt && !p?.sailing && !p?.rowing && !p?.marketSeat && !G.ui.fish && !busy()
  const what = !free ? null : TAKEN(G.s) || ['margaret pier', 'margaret rocks', 'margaret sea'].some(deed) ? 'bucket' : deed('bottle sea') ? 'bottle' : null
  if (what === 'bucket') HOLD.who = TAKEN(G.s) || KINDS[Object.keys(KINDS).find(k => deed('margaret ' + k))]
  if (what && !ACT.kind && !TALK.open && !SHOW.on && HOLD.what == null) carry(what)
  else if (!what && ['bucket', 'bottle'].includes(HOLD.what) && ACT.kind === 'storyCarry') letGo()
}
/** on the way out she stops hearing things, one after another */
const FADES = [3.9, 4.6, 5.3]
function outward() {
  const r = P()?.sailing && deed('bottle sea'); if (!r) return void (said = null)
  said ??= 0; const far = OUT(P().n)
  if (said < FADES.length && far > FADES[said]) { toast(line(r.step.walk[said++]).text, 'sfx', 4200) }
}
export function tick(dt) {
  const { on } = SHOW; if (on) { if ((on.t += dt) > on.long) SHOW.on = null; if (on.shot && (!SHOW.on || on.from.distanceTo(P().n) * R > .3)) cut(on) }
  const page = TALK.open && TALK.lines?.story ? TALK.lines.pages[TALK.page] : null
  if (page !== tick.page) { tick.page = page; if (page) for (const [id, words, go] of TURNS) if (saying(id, words)) go() }
  if (gone != null) { // Tanabe goes on with his round
    const o = talkActor('postman'), { scene } = o || {}; gone += dt
    if (!scene || gone > 5) { if (scene) scene.pace = 0; gone = null } else { const { at, bend } = SITES.post; scene.n.lerpVectors(at, bend, Math.min(1, gone / 5)).normalize(); scene.at = BEND.copy(bend).addScaledVector(bend, .2).sub(at).add(bend).clone().normalize(); scene.pace = 1 }
  }
  if (!TALK.open && !busy()) Object.assign(TIED, { thread: null, paint: null, rub: null, hung: false })
  if ((clock += dt) > .4) { quay(clock); evening(clock); clock = 0; inHand(); outward(); lookout(); THIRD.out = over('buoy'); WATER.spot = TAKEN(G.s) && !HOME.inside && !SHOW.on ? castSite(P()) || null : null; if (over('float') && told('float').set.from == null) told('float').set.from = catches(G.s) }
}
/** the bucket goes where she goes, so that any water will do */
export function near() { const p = P(), { bucket, quay } = SITES; bucket.n.copy(p.n); bucket.pos.copy(p.n).multiplyScalar(R + height(p.n) + (p.h || 0)); quay.n.copy(bucket.n); quay.pos.copy(bucket.pos) }
/** nothing else to do until it is over */
export const showing = () => !!SHOW.on && !['gull', 'letter'].includes(SHOW.on.what)
/** and no button floats in front of it, unless she's at the helm */
G.watching = () => showing() && !P()?.sailing
/** the boat stays at the pier on a day when somebody is going to rub it down */
G.boatStays = () => !!deed('bow')
/** the boat is out with the buoys: then there is no bow to look at */
const moored = () => !P()?.harbour?.fishing

// ---------- once a story is over ----------
const LOOK = { quiet: true, verb: 'Look', name: 'near the water', icon: 'look', act(_, at) {
  face(at.at); G.s.taken.mayor = G.s.day; startAct('storyListen', { dur: 2, sound: false }); mayor('visit', { mine: told('mayor').set.thread || 'red' }); film(DOCK)
  later(() => toast(MAYOR[G.s.day % MAYOR.length], 'fish', 5000), 4)
} }
const FREE = { quiet: true, verb: 'Buy', name: 'the one that goes home', icon: 'fish', act(_, at) {
  const who = throwBack(G.s); if (!who) return toast(`She’s ${PRICE} coins.`, 'coin', 2800)
  face(at.at); startAct('pick', { item: 'fish', sound: 'bag' }); says('fishwife', who.said, 'happy'); emit()
} }
const READ = { quiet: true, verb: 'Read', name: 'Mina’s list', icon: 'note', act(_, at) { face(at.at); startAct('door', { sound: 'page' }); later(() => paper({ tell: LIST(told('buoy').set) }), .3) } }
const MINE = { quiet: true, verb: 'Look', name: 'at your hook', icon: 'look', act(_, at) { face(at.at); watch({ ...LOW, up: .4, lookUp: .2 }, 3); startAct('storyUp', { dur: 1.6, ease: .3, sound: 'pick' }); toast(scratches(landed(G.s)), 'fish', 5000) } }
const BELL = { quiet: true, sea: true, verb: 'Ring', name: 'the bell', icon: 'sfx', act() { ring(); toast(SIGHTS[G.s.day % SIGHTS.length], 'sfx', 4600) } }
export const BUOY = { rung: 0 }
export function ring(vol = 1) { BUOY.rung = performance.now(); window.__tpAudio?.fx?.('buoy_bell', { source: THIRD.n, range: 9, vol }) }
const HUM = { quiet: true, last: true, verb: 'Hum', name: 'it from the top', icon: 'music', act() {
  if (performance.now() < tune.until) return
  const { who } = QUAY; if (!who) return
  QUAY.still = -25; hum(3); const first = hearOut(G.s); later(() => { says(who, ...HUMS[who]); if (first) { window.__sb?.Fr.addHearts(G.s.friends, 'mio', .25, G.s.day); emit() } }, 5.2)
} }
/** she has stood still on the boards for a moment, and somebody is near enough to hear it: they'll do the next bit */
const QUAY = { at: new Vector3(), still: 0, who: null }
function quay(dt) {
  const n = P()?.n; if (!n || !over('tune')) return
  if (QUAY.at.distanceTo(n) * R > .03) { QUAY.at.copy(n); QUAY.still = Math.min(0, QUAY.still) } else QUAY.still += dt
  let d = 2.4; QUAY.who = null
  if (QUAY.still > 1.5 && performance.now() > tune.until && !TALK.open && !P().sailing && !HOME.inside && harbourLift(n) > 0) for (const key in HUMS) { const o = talkActor(key), far = o?.ready && o.n ? o.n.distanceTo(n) * R : 9; if (far < d) { d = far; QUAY.who = key } }
}
/** on a still evening he plays all of it, and it ends. He waits a good while before he plays it again */
const PLAYS = { wait: 6 }
if (globalThis.window?.__stories) Object.assign(window.__stories, { show: SHOW, quay: QUAY, plays: PLAYS }) // for tests and pictures
function evening(dt) {
  if (!over('tune') || now() !== 'evening' || TALK.open || !['clear', 'cloudy'].includes(WEATHER.kind)) return
  const o = talkActor('angler'); if (!o?.ready || !o.n || o.scene || o.w.talking || !P() || HOME.inside || o.n.distanceTo(P().n) * R > 5 || o.n.distanceTo(SITES.board.n) * R > 2.5) return
  if ((PLAYS.wait -= dt) < 0) { PLAYS.wait = 70; flute(3) }
}
const close = (key, d) => { const o = talkActor(key); return !!(o?.ready && o.n) && o.n.distanceTo(P().n) * R < d }
export const AFTER = {
  board: () => mayorTonight(G.s, now()) && ['lily', null, LOOK],
  list: () => over('buoy') && ['list', null, READ],
  hooks: () => over('float') && !deed('hook') && ['hooks', null, MINE],
  buoy: () => over('buoy') && ['bell', null, BELL],
  quay: () => QUAY.who && ['hum', null, HUM],
  bucket: () => TAKEN(G.s) && WATER.spot && ['home', null, HOME_AGAIN],
  tray: () => freeToday(G.s) && close('fishwife', 1.5) && ['buy', null, FREE],
}
/** the water in front of her while there is somebody in the bucket: any water will do */
export const WATER = { spot: null }
const HOME_AGAIN = { quiet: true, sea: true, verb: 'Let go', name: 'Margaret', icon: 'fish', act() {
  const { spot } = WATER, kind = TAKEN(G.s); if (!spot) return
  WATER.spot = null; face(spot.n); show('margaret', 7, { kind, spot })
  if (!P().sailing && !P().rowing) { letGo(); HOLD.what = 'bucket'; HOLD.who = kind; later(() => { HOLD.who = null }, .6); startAct('storyPour', { dur: 2.5, sound: false }); later(() => { HOLD.what = null }, 2.5); film(PIER) }
  later(() => blip('fish'), 1.1)
  later(() => { const text = letHome(G.s, spot.zone); if (text) { toast(text, 'fish', 4800); window.__sb?.Fr.addHearts(G.s.friends, 'fishwife', .25, G.s.day); emit() } }, 4)
} }
/** the day after she let one go, the fish there come to have a look at her (world/Shoal.jsx) */
G.fishHeard = zone => heard(G.s, zone)
/** what is worth a line on Mina's list */
const FINDS = Object.entries({ falls: WATERFALL?.foot, peak: summit, ruin: sanctuary.n, giant: zv(ZONES.giant).normalize() }).filter(x => x[1])
function lookout() {
  const n = P()?.n; if (!n || HOME.inside || !over('buoy') || TALK.open) return
  for (const [id, at] of FINDS) if (n.distanceTo(at) * R < 1.5 && find(G.s, id)) { toast('That’s one for Mina’s list.', 'write', 3600); emit() }
}
/** not every place is there all the time: the boat goes out */
export const ready = place => place !== 'bow' || moored()
