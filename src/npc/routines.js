import {installForestDays} from './forestDays.js'
import {merchants} from './harbourLife.js'
import {draft as harbourPreview,east as marketDock,west as keeperDock,stalls as harbourStalls} from '../world/harbourPlan.js'
import {reach as reviewCoast} from '../world/coastReview.js'
import {fieldPlan} from '../world/lakeField.js'
import {yuiPlan} from './yuiFamily.js'
import {teaVisitDays} from './teaHost.js'
import {teaGuestSeat,teaService,teaTable} from '../world/teaHouse.js'
import {ROWS,laneSpot,rowSpot,bundSpot,gateSpot,gaugeSpot} from '../world/paddyChores.js'
import {scarecrowWorkSpot,scarecrowSite} from '../world/millLayout.js'
import {farmDayPlans} from './farmDays.js'
import {farmPoint,hutSeats,hutNormal} from '../world/farmHut.js'
// Townsfolk data: who walks where, and each villager's day plan (morning / day / evening / night).
// buildWalkers / buildNewWalkers draw from the shared seeded rnd(), so App calls them at the same point of its
// module setup as before (moving the call would reshuffle every later random placement).
import * as THREE from 'three'
import { dir, R, rnd, around, pathDir, PADDIES, ZONES, LAKE_W } from '../world.js'
import { PEOPLE } from '../peopleData.js'
import { VILLAGERS } from '../villagers.js'
import { Zc, LAKE_DOCK_B } from '../zones.jsx'
import { VILLAGE } from '../world/village.js'
import { SLOTS, spot, slotPoint } from '../world/square.js'
import { BAKER_SPOTS, TABLE_GAP, tableSpot, bakeryTables } from '../world/bakeryTables.js'
import { OLD_WORLD } from '../world/flag.js'
import { HARBOUR_FOLK, RUIN_WATCH, TERRACE_FOLK } from '../world/zoneLayout.js'
import { CART_BURNER } from '../world/cartBurner.js'
import { HOME_S } from '../home/yard.js'
import { CAST_SCALE } from '../art/chibi/castScale.js'
// the reworked harbour's folk spots (world/zoneLayout.js): the bay moved, so its pier and quays did too
const HF = OLD_WORLD ? null : HARBOUR_FOLK
const RW = OLD_WORLD ? { stand: around(Zc.ruins, 0.25 / R, 4.0), day: around(Zc.ruins, 0.32 / R, 3.2) } : RUIN_WATCH // the ruins visitor's spots
export const SHIRTS = ['#e86f5a', '#5f8fc4', '#f2b84b', '#8cc084', '#c97b9a', '#f6ead2']
// townsfolk: path walkers, pacers and idlers built from the procedural Person
export const tangentAt = (n, b = 0) => { const e1 = new THREE.Vector3(0, 1, 0).cross(n).normalize(); const e2 = new THREE.Vector3().crossVectors(n, e1); return e1.multiplyScalar(Math.cos(b)).addScaledVector(e2, Math.sin(b)) }
// the miller girl's carrying line by the mills: it used to run through the first windmill's base (centred in it, 1.4
// either way); now it is the clear stretch beside it (docs/blocking-framework.md, checked by __planAudit)
const MILL_LINE = () => { const tan = tangentAt(Zc.mills, 1.0); return { n: around(Zc.mills, 0.06, 1.0).addScaledVector(tan, 0.77 / R).normalize(), tan, range: 0.6 } }
export function buildWalkers() {
  const W = [], P_ = PEOPLE
  const pathers = [1, 2, 3, 6, 7, 10, 4, 9, 5, 11]
  pathers.forEach((k, i) => W.push({ cfg: P_[k], mode: 'path', t0: (i / pathers.length) * Math.PI * 2 + rnd() * 0.3, sp: (0.045 + rnd() * 0.025) * (i % 2 ? -1 : 1) * (P_[k].elder ? 0.6 : 1), off: (rnd() - 0.5) * 0.1 }))
  const sq = around(VILLAGE, 0.0, 0)
  ;[2, 7, 5].forEach((k, j) => { const n = around(sq, 0.9 / R, j * 2.1); W.push({ cfg: P_[k], mode: 'idle', n, fwd: sq.clone().sub(n), wave: j === 1 }) })
  const pier = around(Zc.harbour, 0.22 * 1.35, 1.6)
  W.push(HF ? { cfg: P_[8], mode: 'pace', n: HF.quay.n, tan: HF.quay.tan, range: HF.quay.range, w: 0.25 } : { cfg: P_[8], mode: 'pace', n: pier, tan: tangentAt(pier, 0.4), range: 0.9, w: 0.25 })
  W.push(HF ? { cfg: P_[10], mode: 'pace', n: HF.west.n, tan: HF.west.tan, range: HF.west.range, w: 0.2 } : { cfg: P_[10], mode: 'pace', n: around(Zc.harbour, 0.22 * 1.45, 3.0), tan: tangentAt(Zc.harbour, 1.2), range: 1.2, w: 0.2 })
  W.push({ cfg: { ...P_[8], top: '#d9655b', hat: 'straw', hatC: '#e2c27a', name: 'angler' }, mode: 'idle', n: (() => { const sh = around(Zc.lake, 0.2 * 1.06, LAKE_DOCK_B); const f = Zc.lake.clone().addScaledVector(sh, -sh.dot(Zc.lake)).normalize(); return sh.clone().addScaledVector(f, 1.15 / R).normalize() })(), fwd: Zc.lake.clone(), lift: () => 0, dock: true })
  W.push({ cfg: P_[3], mode: 'pace', n: around(Zc.terraces, 0.07, 0.5), tan: tangentAt(Zc.terraces, 0.5), range: 0.8, w: 0.18 })
  W.push({ cfg: { ...P_[4], name: 'planter' }, mode: 'pace', ...(OLD_WORLD ? { n: around(Zc.terraces, 0.11, 2.5), tan: tangentAt(Zc.terraces, 2.0), range: 0.6 } : TERRACE_FOLK.planter), w: 0.12 })
  W.push({ cfg: P_[9], mode: 'idle', n: RW.stand, fwd: Zc.ruins.clone(), look: -0.35 })
  W.push({ cfg: P_[6], mode: 'pace', ...MILL_LINE(), w: 0.35 })
  W.push({ cfg: P_[1], mode: 'pace', n: around(Zc.giant, 1.6 / R, 0.5), tan: tangentAt(Zc.giant, 2.0), range: 0.7, w: 0.3 })
  W.push({ cfg: P_[11], mode: 'pace', n: around(Zc.giant, 1.75 / R, 0.8), tan: tangentAt(Zc.giant, 2.0), range: 0.4, w: 0.3 })
  return W
}
// Villager life: each walker has a schedule by time of day (morning / day / evening / night). A plan entry picks
// how they move (route speed, pacing, or going to an anchor spot) and what they do there (st.act: sit, stretch,
// hoe, sweep, fish, chat, look, carry). Path walkers stroll at different speeds by period and stop now and then
// to look around or stretch. While she talks to one, they stop and turn to her.
export const SQ = around(VILLAGE, 0.0, 0)
export const sqSpot = OLD_WORLD ? (d, b) => around(SQ, d / R, b) : spot
// the market square (world/square.js): spots sit in the open ring between the well and the stalls (d 0.8-1.2)
export const BENCH = { n: SLOTS.bench.n, fwd: null }; BENCH.fwd = SQ.clone().sub(BENCH.n)
// the square's second bench (Mr. Tanabe's occasional break): a seat x along it, and a point in front of it to face
export const BENCH2 = SLOTS.bench2
export const bench2Seat = (x) => { const nn = BENCH2.n.clone().normalize(), f = BENCH2.fwd.clone().addScaledVector(nn, -BENCH2.fwd.dot(nn)).normalize(), side = new THREE.Vector3().crossVectors(nn, f); return nn.addScaledVector(side, x / R).addScaledVector(f, 0.005 / R).normalize() }
export const BENCH2_FRONT = BENCH2.n.clone().addScaledVector(BENCH2.fwd.clone().addScaledVector(BENCH2.n, -BENCH2.fwd.dot(BENCH2.n)).normalize(), 1 / R).normalize() // 1 unit in front
export const benchSeat = (x) => { const nn = BENCH.n.clone().normalize(), f = BENCH.fwd.clone().addScaledVector(nn, -BENCH.fwd.dot(nn)).normalize(), side = new THREE.Vector3().crossVectors(nn, f); return nn.addScaledVector(side, x / R).addScaledVector(f, 0.005 / R).normalize() }
export const CHAT_A = sqSpot(0.85, 2.75), CHAT_B = CHAT_A.clone().addScaledVector(tangentAt(CHAT_A, 0.3), 0.34 / R).normalize()
export const SWEEP = sqSpot(0.95, 4.35)
// the baker's work spots: kneading (the oven side) and selling; her tables stand on the square side of each
const bakery = SLOTS.kiko
// Keep the L at the front-left corner, with its open end facing the storefront.
const prepTop = slotPoint(bakery, -.697, .455)
const breadTop = slotPoint(bakery, -.467, .605)
const prepSide = slotPoint(bakery, -.467, .455)
const breadSide = slotPoint(bakery, -.467, .36)
const prep = tableSpot(prepTop, prepSide, TABLE_GAP)
const sale = tableSpot(breadTop, breadSide, TABLE_GAP)
export const OVEN = OLD_WORLD ? sqSpot(...BAKER_SPOTS.oven) : prep.n
export const STALL = OLD_WORLD ? sqSpot(...BAKER_SPOTS.stall) : sale.n
const bakeryFacing = OLD_WORLD ? SQ : breadTop
export const BAKERY_FRONT = OLD_WORLD ? sqSpot(...BAKER_SPOTS.front) : slotPoint(bakery, -.06, .445)
function counter(kind, n, worker) {
  const fwd = worker.clone().projectOnPlane(n).normalize()
  return { kind, n, fwd, side: new THREE.Vector3().crossVectors(n, fwd).normalize() }
}
export const BAKERY_TABLES = OLD_WORLD ? bakeryTables(OVEN, STALL, SQ) : [
  counter('knead', prepTop, OVEN), counter('bread', breadTop, STALL),
]
// fwd: a unit tangent direction, or {at: point} to face a point
export const A = (n, at, act, extra) => ({ n, at, act, ...extra })
// Hana's day: she walks between a few spots and stays a while at each, so her own idle moves get time to play (sniff,
// pick, twirl, bounce, the butterfly) and, on the longer stays, the life layer sits her down on the grass to rest.
// Flower spots are on the grass just off the path where it passes the village; the others are in the square.
// 'look' is one of her rest acts (HANA_MOTION.restActs), so standing at a spot still counts as idle for her moves.
function hanaPlan() {
  const onPath = (t, side) => { const p = pathDir(t).normalize(), q = pathDir(t + 0.01).normalize(), tan = q.sub(p).normalize(), sd = new THREE.Vector3().crossVectors(p, tan); return p.addScaledVector(sd, side / R).normalize() }
  // a flower patch beside the path (t along the path, side off it): she stands there facing out over the grass
  const patch = (t, side) => ({ n: onPath(t, side), face: onPath(t, side * 5) })
  const F1 = patch(0.42, 0.24), F2 = patch(0.48, -0.26), F3 = patch(0.38, -0.3) // each > 0.6 clear of houses, yards, trees (checked with ?at=hana: __hanaSpots())
  const S1 = sqSpot(0.95, 1.55), S2 = sqSpot(1.0, 5.55) // the village square, clear of the bench, stalls and the chat spot
  const look = (n, face, dur, extra) => A(n, face, 'look', { dur, stage: 'idle', ...extra })
  const flowers = (F, dur, extra) => look(F.n, F.face, dur, extra)
  return {
    morning: [flowers(F2, 34), flowers(F1, 30, { drift: 0.3 }), flowers(F3, 36)],
    day: [flowers(F1, 30), browse(SLOTS.fuku,.36,.91,'grandma',22), browse(SLOTS.oharu,-.18,.78,'fishwife',14), flowers(F2, 32), flowers(F3, 40), look(S2, SQ, 24, { drift: 0.25 })],
    evening: [look(S1, SQ, 36), flowers(F1, 26), browse(SLOTS.kiko,-.18,.83,'baker',22), look(S2, SQ, 34)],
    night: look(S2, SQ, 60),
  }
}

// Daikichi the noodle cook (chibi): his clay stove stands at his stall all the time and he walks to it to cook. The
// rest of his day varies: out front looking round for customers (and waving at passers-by), or strolling the square
// with his spatula in hand. The stove sits STOVE_AHEAD in front of where he cooks; it matches STOVE_Z (0.205) in
// ChibiDaikichi.jsx times the scale he is drawn at, so his wok lands on its ring.
export const DAIKICHI_SCALE = CAST_SCALE.daikichi // head top 0.55 in the game (KT)
// Spots checked clear of houses, colliders and the path with ?at=cook: __cookSpots() / __cookFind() (and away from the
// bench, the chat spot, Kiko's tables and work spots, the laundry line and Hana's square spots)
export const COOK = (() => {
  const cart = SLOTS.daikichi
  const scale = HOME_S * cart.scale
  const socket = slotPoint(cart, CART_BURNER.x * scale, CART_BURNER.z * scale)
  // Stand behind the side burner, facing parallel to the cart’s serving front.
  const n = OLD_WORLD ? slotPoint(cart, -.10, .64)
    : tableSpot(socket, socket.clone().sub(cart.fwd), .205 * DAIKICHI_SCALE).n
  const fwd = (OLD_WORLD ? slotPoint(cart, -.10, 1.2) : socket.clone()).projectOnPlane(n).normalize()
  const stove = n.clone().addScaledVector(fwd, 0.205 * DAIKICHI_SCALE / R).normalize()
  return { n, fwd, stove, tout: slotPoint(cart, -.47, 1.05),
    strollA: slotPoint(cart, -.61, .77), strollB: slotPoint(cart, .47, .91) }
})()
function cookPlan() {
  const cook = (dur) => A(COOK.n, COOK.stove, 'cook', { dur, stage: 'cook', snap: true })
  const tout = (dur, extra) => A(COOK.tout, SQ, 'tout', { dur, stage: 'tout', ...extra })
  const stroll = (n, dur) => A(n, SQ, 'tout', { dur, stage: 'stroll', tool: 'spatula' }) // walks over with the spatula, looks round there
  return {
    morning: [cook(58), tout(14), stroll(COOK.strollA, 12), cook(46), tout(12, { tool: 'spatula' })],
    day: [cook(66), tout(16), stroll(COOK.strollB, 12), cook(52), tout(14, { tool: 'spatula' }), stroll(COOK.strollA, 10)],
    evening: [cook(58), tout(18), stroll(COOK.strollB, 10), cook(42)],
    night: [tout(16), cook(42)], // late-night noodles
  }
}
function browse(slot,x,z,host,dur){
  return A(slotPoint(slot,x,z),slot.n,'look',{stage:'browse',host,dur})
}
export const TANABE_STOPS=[
  browse(SLOTS.kiko,-.12,.82,'baker',18),
  null, // his usual bench break
  browse(SLOTS.fuku,-.22,.90,'grandma',18),
  browse(SLOTS.oharu,.22,.77,'fishwife',16),
  null
]
export function buildNewWalkers({ chibiCook = false, pilotDock = false } = {}) {
  const W = [], by = z => VILLAGERS.filter(v => v.zone === z)
  const SPEEDS = { morning: 1.15, day: 1, evening: 0.72, night: 0.5 }
  const STALL2 = COOK.tout, SWEEP2 = slotPoint(SLOTS.daikichi, -.60, 1.24)
  const cook = VILLAGERS.find(v => v.name === 'cook')
  if (cook && chibiCook) W.push({ cfg: cook, key: cook.name, mode: 'anchor', plan: cookPlan() })
  else if (cook) W.push({ cfg: { ...cook, hold: { R: 'broom' } }, key: cook.name, mode: 'anchor', plan: { morning: [A(SWEEP2, SQ, 'sweep', { drift: 0.16, dur: 22, stage: 'sweep' }), A(STALL2, SQ, 'sell', { dur: 18, stage: 'sell' })], day: [A(STALL2, SQ, 'sell', { dur: 26, stage: 'sell' }), A(STALL2, SQ, 'eat', { dur: 10, stage: 'eat' })], evening: [A(SWEEP2, SQ, 'sweep', { drift: 0.16, dur: 18, stage: 'sweep' }), A(STALL2, SQ, 'sell', { dur: 14, stage: 'sell' })], night: A(STALL2, SQ, 'sit', { stage: 'rest' }) } })
  by('path').filter(c => c.name !== 'cook').forEach((cfg, i, a) => W.push({ cfg, key: cfg.name, mode: 'path', t0: (i / a.length) * Math.PI * 2 + rnd() * 0.3, sp: (0.045 + rnd() * 0.025) * (i % 2 ? -1 : 1) * (cfg.age === 'elder' ? 0.55 : cfg.age === 'kid' ? 1.25 : 1), off: (rnd() - 0.5) * 0.1,
    speeds: SPEEDS, pause: { every: 22 + i * 4.3, len: 4.5 + (i % 3), act: i % 3 === 1 ? 'stretch' : 'look' } }))
  // Hana (the basket girl) potters about instead of walking the loop. Her path entry above is still built first, so the
  // shared rnd() sequence (and every later random placement) is unchanged; then it is swapped for her day plan.
  const hi = W.findIndex(x => x.cfg.name === 'basket girl'); if (hi >= 0) W[hi] = { cfg: W[hi].cfg, key: W[hi].key, mode: 'anchor', plan: hanaPlan() }
  const teaBreak = A(teaGuestSeat.n,teaTable,'sit',{bench:teaGuestSeat.bench,
    stage:'drinkTea',host:'yukata lady',snap:true,dur:16,teaSeat:true}) // App.jsx teaStop: whichever stool is free
  if (!OLD_WORLD) {
    const host=W.find(w=>w.key==='yukata lady')
    const serve=A(teaService,teaTable,'teaIdle')
    Object.assign(host,{mode:'anchor',teaHost:true,plan:{morning:serve,day:serve,evening:serve,night:serve}})
  }
  const [gma, gpa, bak] = by('square')
  const front = BENCH.n.clone().addScaledVector(BENCH.fwd, 1).normalize() // a point in front of the bench
  const seat = (x, extra) => A(benchSeat(x), front, 'sit', { ...extra, bench: BENCH.n, snap: true })
  const seedStall = SLOTS.fuku
  const counter = slotPoint(seedStall, .08, .72)
  const seedlings = slotPoint(seedStall, -.57, .53)
  const serve = dur => A(counter, SQ, 'sell', { dur, stage: 'sell' })
  const checkSeedlings = dur => A(seedlings, seedStall.n, 'look', { dur, stage: 'look' })
  const elderTeaBreak = key => OLD_WORLD ? {} : {
    ...teaVisitDays[key], teaVisit:true, singleTeaBreak:true, marketVisit:[teaBreak],
  }
  W.push({ cfg: gma, key: gma.name, ...elderTeaBreak(gma.name), mode: 'anchor', plan: {
    morning: [checkSeedlings(24), serve(46)],
    day: [serve(56), checkSeedlings(22), A(slotPoint(seedStall,.18,1.18), SQ, 'look', { dur: 14 })],
    evening: [serve(35), seat(-.165, { dur: 17, sitTalk: .45, stage: 'chat' }), checkSeedlings(18)],
    night: A(counter, SQ, 'look', { stage: 'rest' })
  } })
  W.push({ cfg: gpa, key: gpa.name, ...elderTeaBreak(gpa.name), mode: 'anchor', plan: { morning: A(sqSpot(1.07, OLD_WORLD ? 2.52 : 2.7), SQ, 'stretch'), day: [A(CHAT_B, CHAT_A, 'chat', {seed:1.7,dur:78}), browse(SLOTS.daikichi,-.24,.94,'cook',22)], evening: seat(0.165, { sitTalk: -0.45 }), night: seat(0.165) } })
  const knead = dur => A(OVEN, OLD_WORLD ? SQ : prepTop, 'knead', {dur, stage:'knead'})
  const sellBread = dur => A(STALL, bakeryFacing, 'sell', {dur, stage:'sell'})
  W.push({ cfg: bak, key: bak.name, mode: 'anchor', plan: {
    morning: [knead(54), sellBread(34)],
    day: [sellBread(48), knead(36), A(BAKERY_FRONT, SQ, 'greet', {dur:10})],
    evening: [knead(28), sellBread(40), A(BAKERY_FRONT, SQ, 'eat', {dur:12})],
    night: A(BAKERY_FRONT, SQ, 'look', {stage:'rest'})
  } })
  const [fm, fw, sg, db] = by('harbour'), pier = around(Zc.harbour, 0.22 * 1.35, 1.6)
  const pierEnd = HF ? HF.pierEnd : pier.clone().addScaledVector(tangentAt(pier, 0.4), 0.7 / R).normalize(), pierSeat = HF ? HF.pierSeat : pier.clone().addScaledVector(tangentAt(pier, 0.4), -0.5 / R).normalize(), sea = HF ? HF.sea : pier.clone().addScaledVector(tangentAt(pier, 0.4 + 1.57), 1 / R).normalize()
  W.push({ cfg: { ...fm, hold: { R: 'rod' } }, key: fm.name, mode: 'anchor', plan: { morning: A(pierEnd, sea, 'fish', { stage: 'fish' }), day: [A(pierEnd, sea, 'fish', { dur: 26, stage: 'fish' }), A(pierSeat, sea, 'eat', { dur: 14, stage: 'eat' })], evening: [A(pierSeat, sea, 'look', { dur: 18, stage: 'mend' }), A(pierEnd, sea, 'fish', { dur: 14, stage: 'fish' })], night: A(pierSeat, sea, 'sit', { stage: 'rest' }) } })
  W.push({ cfg: fw, key: fw.name, mode: 'pace', ...(HF ? { n: HF.quay.n, tan: HF.quay.tan, range: HF.quay.range } : { n: around(Zc.harbour, 0.22 * 1.2, 2.3), tan: tangentAt(Zc.harbour, 2.3), range: 0.5 }), w: 0.16, carry: true, work: { act: 'chat', on: 6, off: 9, periods: ['day', 'evening'] } })
  if(HF){
    const [gonta,oharu]=W.slice(-2)
    // Two dry standing places by the pier, clear of the house and the harbour collider.
    const shoreward=sea.clone().projectOnPlane(pierEnd).normalize().negate()
    const quay=harbourPreview ? marketDock.at(.71,.30) : reviewCoast ? dir(-.765,1.902) : pierEnd.clone().addScaledVector(shoreward.clone().applyAxisAngle(pierEnd,4.73),.84/R).normalize()
    const dockGuest=harbourPreview ? marketDock.at(.71,.04) : reviewCoast ? dir(-.787,1.895) : quay.clone().addScaledVector(shoreward.applyAxisAngle(pierEnd,3.78),.245/R).normalize()
    const stall=SLOTS.oharu, counter=slotPoint(stall,-.08,.44), delivery=slotPoint(stall,.165,.44)
    const work=A(counter,stall.n,'sell',{stage:'fishCounter'})
    const close=A(counter,stall.n,'sell',{stage:'fishCounter',dur:12})
    const home=A(quay,sea,'look',{stage:'rest'})
    const meet=(n,at)=>A(n,at,'look',{stage:'catchExchange',exchange:true})
    oharu.mode='anchor'; oharu.fishRoute=true
    oharu.plan={morning:[meet(quay,dockGuest),work], day:work,
      evening:[meet(counter,delivery),close,home], night:home}
    gonta.fishRoute=true
    gonta.plan.morning=[meet(dockGuest,quay),gonta.plan.morning]
    gonta.eveningDelivery=[meet(delivery,counter),gonta.plan.evening[0]]
    oharu.quietEvening=[close,home]
  }
  if(harbourPreview){
    // Stagger browsing and shore stops. The two approach the stalls from the open deck.
    const fish=A(marketDock.at(-.55,.16),harbourStalls[0].n,'look',{dur:18})
    const catchTray=A(marketDock.at(.54,.17),harbourStalls[1].n,'look',{dur:14})
    const landing=A(keeperDock.at(.32,-.22),marketDock.n,'look',{dur:34})
    const tide=A(marketDock.at(-.81,-.24),keeperDock.n,'play',{dur:13})
    W.push(
      {cfg:sg,key:sg.name,mode:'anchor',plan:{morning:landing,day:[fish,landing],evening:[landing,fish],night:landing}},
      {cfg:db,key:db.name,mode:'anchor',plan:{morning:tide,day:[catchTray,tide],evening:[tide,catchTray],night:A(marketDock.at(.135,1.65),marketDock.n,'look')}})
  } else {
    W.push({ cfg: sg, key: sg.name, mode: 'pace', ...(HF ? { n: HF.west.n, tan: HF.west.tan, range: HF.west.range } : { n: around(Zc.harbour, 0.22 * 1.45, 3.0), tan: tangentAt(Zc.harbour, 1.2), range: 1.2 }), w: 0.2, work: { act: 'look', on: 6, off: 10, periods: ['evening', 'night'] } })
    W.push({ cfg: db, key: db.name, mode: 'pace', ...(HF ? { n: HF.east.n, tan: HF.east.tan, range: HF.east.range } : { n: around(Zc.harbour, 0.22 * 1.3, 2.7), tan: tangentAt(Zc.harbour, 2.0), range: 0.6 }), w: 0.45, speeds: { morning: 1.3, day: 1.15, evening: 0.9, night: 0.5 }, carry: true, work: { act: 'play', on: 5, off: 11, periods: ['morning', 'day', 'evening'] } })
  }
  // Dock() is flat in the shore frame. Use its deck plane and stand
  // one plank back from the posts, clear of the barrel and lantern.
  const ang = by('lake')[0], shore = around(Zc.lake, ZONES.lake.r * 1.06, LAKE_DOCK_B)
  const dockForward = Zc.lake.clone().projectOnPlane(shore).normalize()
  const deck = pilotDock ? { up: shore, radius: R + LAKE_W + .12 + .025/2 + .003 } : null
  const dockN = shore.clone().addScaledVector(dockForward, deck ? .855/deck.radius : 1.15/R).normalize()
  W.push({ cfg: ang, key: ang.name, mode: 'anchor', dock: true, deck, plan: { morning: A(dockN, Zc.lake, 'fish'), day: A(dockN, Zc.lake, 'fish'), evening: A(dockN, Zc.lake, 'fish'), night: A(dockN, Zc.lake, 'look') } })
  const [fa, fwf] = by('terraces')
  if (!OLD_WORLD) {
    for(const [i,cfg] of [fa,fwf].entries()){
      const seat=hutSeats[i]
      const rest=A(seat.n,seat.approach,'sit',{bench:hutNormal,stage:'rest',snap:true,sitTalk:i?-.22:.22,dur:32})
      const work=(k,row,act,dur)=>{
        const p=PADDIES[k], y=(row-2)*.32, edge=.87*Math.sqrt(1-y*y)
        const at=farmPoint(p.x+p.width*(edge-.07),p.y+y*p.depth)
        return A(farmPoint(p.x+p.width*(edge+.06),p.y+y*p.depth),at,act,{dur,stage:act==='hoe'?'tend':act==='look'?'survey':act})
      }
      // Chores spread over all four terraces (world/paddyChores.js): hoeing and harvesting stand in the water between
      // the rows, bund and water checks on the banks, at the gauges and at the spill gaps between terraces.
      const chore=(spot,act,dur)=>A(spot.n,spot.at,act,{dur,entry:spot.entry,stage:act==='hoe'?'tend':act})
      const hoe=(k,lane,x)=>chore(laneSpot(k,lane,x),'hoe',13)
      const rice=(k,lane,x,row)=>chore(rowSpot(k,lane,x,row),'inspectRice',8.5)
      const cut=(k,x,lane=.48)=>chore(rowSpot(k,lane,x,ROWS[3]),'harvest',14)
      const bund=(k,t)=>chore(bundSpot(k,t),'inspectBund',8.5)
      const water=spot=>chore(spot,'checkWater',8.5)
      const survey=work(i+1,2,'look',12)
      // The day's work follows the rice year (npc/farmDays.js); `plan` stays as the old fixed round (lineups, checks).
      const days=farmDayPlans({survey,rest,scarecrow:A(scarecrowWorkSpot,scarecrowSite,'repairScarecrow',{dur:7,stage:'repairScarecrow'})})
      W.push({cfg,key:cfg.name,mode:'anchor',farm:true,homeRow:survey.n,farmDay:days(i),
        repairRound:i?null:[survey,A(scarecrowWorkSpot,scarecrowSite,'repairScarecrow',{dur:7,stage:'repairScarecrow'})],
        marketVisit:i?[teaBreak,browse(SLOTS.kiko,-.12,.82,'baker',13),browse(SLOTS.fuku,-.22,.90,'grandma',14),
          browse(SLOTS.daikichi,-.24,.94,'cook',13),browse(SLOTS.oharu,.06,.85,'fishwife',14)]:null,
        ...teaVisitDays['farm wife'],plan:i ? {
          morning:[bund(2,.70),water(gaugeSpot(1)),rice(2,-.16,-.30,0),rice(1,.16,.42,ROWS[3]),survey,cut(2,-.25),bund(1,2.55),water(gateSpot(2,-1))],
          day:[rice(3,-.16,.20,-.32),cut(1,.30),water(gateSpot(3)),bund(0,1.95),rice(0,.16,-.35,0),survey,bund(3,-2.3),rest],
          evening:rest,night:rest,
        } : {
          morning:[bund(1,-.42),hoe(0,.16,.45),water(gaugeSpot(0)),hoe(1,-.48,-.40),survey,bund(2,-2.45),cut(1,-.35),hoe(3,.16,.35)],
          day:[hoe(2,-.16,-.42),water(gateSpot(1,-1)),bund(3,.55),cut(2,.30),hoe(0,-.48,-.30),survey,bund(0,-1.1),hoe(1,.16,.50),rest],
          evening:rest,night:rest,
        }})
    }
  } else {
    const rowA = around(Zc.terraces, 0.07, 0.5), rowB = around(Zc.terraces, 0.1, 1.4), hut = around(Zc.terraces, 0.13, 3.3)
    W.push({ cfg: { ...fa, hold: { R: 'hoe' } }, key: fa.name, mode: 'anchor', plan: { morning: [A(rowA, Zc.terraces, 'hoe', { dur: 22, stage: 'tend' }), A(rowB, Zc.terraces, 'hoe', { dur: 22, stage: 'tend' })], day: [A(rowB, Zc.terraces, 'hoe', { dur: 20, stage: 'tend' }), A(hut, Zc.terraces, 'eat', { dur: 16, stage: 'eat' })], evening: [A(rowA, Zc.terraces, 'look', { dur: 18, stage: 'survey' }), A(hut, Zc.terraces, 'sit', { dur: 14, stage: 'rest' })], night: A(hut, Zc.terraces, 'sit', { stage: 'rest' }) } })
    W.push({ cfg: fwf, key: fwf.name, mode: 'pace', ...(OLD_WORLD ? { n: around(Zc.terraces, 0.11, 2.5), tan: tangentAt(Zc.terraces, 2.0), range: 0.6 } : TERRACE_FOLK.planter), w: 0.12, work: { act: 'hoe', on: 7, off: 5, periods: ['morning', 'day'] } })
  }
  const sch = by('ruins')[0], rs = RW.stand
  const meetIshi = A(CHAT_A, CHAT_B, 'look', {stage:'visiting',host:'grandpa',dur:75})
  W.push({ cfg: sch, key: sch.name, ...teaVisitDays.scholar, mode: 'anchor', teaVisit:!OLD_WORLD, marketVisit: [...(OLD_WORLD ? [] : [teaBreak]),meetIshi, browse(SLOTS.fuku,.42,.76,'grandma',22), meetIshi, browse(SLOTS.daikichi,-.59,1.12,'cook',22)], plan: !OLD_WORLD ? fieldPlan() : { morning: A(rs, Zc.ruins, 'stretch'), day: A(RW.day, Zc.ruins, 'look'), evening: A(rs, Zc.ruins, 'look'), night: A(rs, Zc.ruins, 'look') } })
  const mg=by('mills')[0]
  const family=!OLD_WORLD && chibiCook && [{key:'genji',cfg:{...fa,name:'genji',zone:'mills'}},{cfg:mg,key:mg.name}]
  if(family){
    let pending
    const load=()=>pending??=import('./millFamily.js').then(({millWalkers})=>{
      const plans=millWalkers(browse(SLOTS.kiko,.13,.91,'baker',12),sqSpot(.95,1.55))
      family.forEach((w,i)=>Object.assign(w,plans[i]))
    })
    family.forEach(w=>{w.loadMill=load})
    W.push(family[1])
  }else W.push({ cfg: mg, key: mg.name, mode: 'pace', ...MILL_LINE(), w: 0.35, speeds: { morning: 1.2, day: 1, evening: 0.8, night: 0.4 }, carry: true, work: { act: 'stretch', on: 4, off: 12, periods: ['evening'] } })
  const [bs, td] = by('giant')
  W.push({ cfg: bs, key: bs.name, mode: 'pace', n: around(Zc.giant, 1.6 / R, 0.5), tan: tangentAt(Zc.giant, 2.0), range: 0.7, w: 0.3, work: { act: 'look', on: 5, off: 8, periods: ['morning', 'day', 'evening', 'night'] }, follow: td.name /* when Momo goes off to the square she goes with him, a few steps behind (App.jsx) */ })
  const play1 = around(Zc.giant, 1.75 / R, 0.8), play2 = around(Zc.giant, 1.95 / R, 1.3), napN = around(Zc.giant, 1.45 / R, 0.4)
  // every other day he spends the middle of the day in the village square (his sister trails along): he looks at the
  // bread at Kiko's, the seedlings at Grandma Fuku's and the noodles at Daikichi's cart, chatting with each (the
  // shopkeeper pairs up with him: npc/marketCompany.js), and plays by the well in between. Stall spots sit beside the
  // ones Hana, Tanabe, Ishikawa and Hoshino use, at other times of day or a step along.
  const S1 = sqSpot(0.95, 1.55)
  const squareTrip = [browse(SLOTS.kiko, -.27, .87, 'baker', 20), A(S1, SQ, 'play', { dur: 22, stage: 'play' }), browse(SLOTS.fuku, .28, .96, 'grandma', 20),
    browse(SLOTS.daikichi, -.33, 1.0, 'cook', 20), A(S1, SQ, 'play', { dur: 16, stage: 'play' })]
  W.push({ cfg: td, key: td.name, mode: 'anchor', marketVisit: squareTrip, visitEvery: 2, visitOn: 1, plan: { morning: [A(play1, Zc.giant, 'play', { dur: 14, stage: 'play' }), A(play2, Zc.giant, 'play', { dur: 12, stage: 'play' })], day: [A(play2, Zc.giant, 'play', { dur: 14, stage: 'play' }), A(napN, Zc.giant, 'nap', { dur: 24, stage: 'nap' })], evening: [A(play1, Zc.giant, 'play', { dur: 12, stage: 'play' }), A(napN, Zc.giant, 'eat', { dur: 12, stage: 'eat' })], night: A(napN, Zc.giant, 'nap', { stage: 'nap' }) } })
  if(!OLD_WORLD && chibiCook){
    W.push({key:'yui',cfg:{...bs,name:'Yui'},mode:'anchor',familyChild:true,plan:yuiPlan})
    W.push(family[0])
  }
  installForestDays(W)
  if(harbourPreview)for(const {key,work,door,rig,height} of merchants){
    W.push({key,cfg:{name:key,zone:'harbour'},mode:'anchor',vendor:[key,rig,height,''],
      plan:{morning:work,day:work,evening:work,night:door}})
  }
  return W
}
export const RATE = { toddler: 12, kid: 10.5, teen: 9, adult: 8, elder: 6 }
export const STATIC_ACTS = new Set(['sit', 'stretch', 'hoe', 'sweep', 'fish', 'chat', 'look', 'knead', 'sell', 'eat', 'nap', 'play', 'wave', 'greet', 'cook', 'tout'])
// where ?view=lineup lines everyone up (meadow)
export const LINEUP = around(Zc.meadow, 0.1, 2.4)
