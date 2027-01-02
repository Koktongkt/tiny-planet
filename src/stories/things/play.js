// What she does in the children's stories and Aiko's: race to the lamp, say please to a flower, call a beetle, take lids off
// jars, draw a face on a stone, write as the queen, dance a few steps. The same shape as the deeds in deeds.js, which offers them.
import { G, emit, toast } from '../../game/store.js'
import { handContact } from '../../home/contacts.js'
import { startAct, blip } from '../../act.js'
import { TALK, talkActor, periodAt } from '../../talk/state.js'
import { PROFILES } from '../../talk/profiles.js'
import { takeMarketSeat } from '../../world/marketSeat.js'
import { complete, deed, hands, starts } from '../live.js'
import { RULES, STEPS, addKin, inJars, kinToday, queenToday, stepsTonight } from './after.js'
import { DOOR, LOW, face, later, lift, paper, tell, watch } from './body.js'
import { LIDS, away, begin, takeOne } from './lids.js'
import { onIt, race } from './race.js'
import { SITES } from './sites.js'
import { busy, talkAt } from './scenes.js'

const says = (key, text, feel, ms = 4600) => { toast(text, null, ms, key); window.__tpAudio?.recall?.(key, feel) }
const names = { meadow: 'the poppy', forest: 'the wood bell', lake: 'the iris', rice: 'the milk vetch', bees: 'the daisy' }
let asked = null // the flower she has said please to
const P = () => window.__player
/** a talk at a place, after the screen has dimmed while everybody sits or stands where they should */
const there = (r, at, places, shot, more) => talkAt(r, places, { soft() { P().n.copy(at.stand || at.n); P().h = 0; face(at.at) }, shot: () => { if (at.aim) face(at.aim); window.__camBehind?.(); face(at.at); return shot }, ...more }) // `aim`: she looks at the thing, and the view goes past her
/** where to look for each Captain */
const CALL = { hat: { back: .62, side: .3, up: .5, ahead: .4, lookUp: .47, fov: 30 }, lamp: { back: .75, side: .36, up: .42, ahead: .4, lookUp: .62, fov: 32 }, bench: { back: .5, side: .5, up: .2, ahead: .36, lookUp: .03, fov: 30 } }
const JARS = { back: 1.1, side: .5, up: .9, ahead: .3, lookUp: .05, fov: 40 }, WALL = { back: 1.1, side: -.46, up: .95, ahead: .3, lookUp: 0, fov: 40 }, BOX = { back: 1.1, side: -.3, up: .85, ahead: .3, lookUp: .05, fov: 40 }

export const DO = {
  race: { verb: 'Race', name: 'Kenta to the lamp', icon: 'path', act(r) { if (!busy()) race((_, npc) => talkAt(r, { 'dock boy': { n: npc.n.clone(), at: P().n.clone() } })) } },
  box: { verb: 'Look', name: 'in Kenta’s box', icon: 'stone', act(r, at) { if (!busy()) there(r, at, { 'dock boy': { n: at.boy, at: at.n } }, BOX) } },
  wall: { verb: 'Visit', name: 'Goro’s wall', icon: 'stone', act(r, at) { if (!busy()) there(r, at, { toddler: { n: at.momo, at: at.n } }, WALL) } },
  flower: { verb: r => asked === r.step.deed ? 'Pick' : 'Say please to', name: r => names[r.step.deed.split(' ')[1]], icon: 'flower', act(r, at) {
    face(at.at)
    if (asked !== r.step.deed) { asked = r.step.deed; startAct('storyAsk', { dur: 1.3, sound: false }); emit(); return }
    asked = null; startAct('pick', { item: 'flower', dur: 1.5, sound: 'pick' }); later(() => { if (complete(r)) { blip('spark'); if (r.step.tell) tell(r.step, 'flower') } }, 1)
  } },
  captain: { verb: 'Call', name: '“Captain!”', icon: 'talk', act(r, at) {
    face(at.at); startAct('storyCall', { dur: 1.5, sound: false }); lift(r.step.deed, 5); watch(CALL[r.step.deed.split(' ')[1]] || LOW, 4.8); later(() => { if (complete(r)) tell(r.step, 'look') }, 3)
  } },
  jars: { verb: 'Visit', name: 'Sota’s jars', icon: 'look', act(r, at) { if (!busy()) there(r, at, { 'cap boy': { n: at.boy, at: at.at } }, JARS) } },
  lids: { verb: 'Take off', name: 'a lid', icon: 'hand', act(r, at) {
    if (busy()) return
    if (!LIDS.on) begin()
    face(at.at); watch(JARS, 4.5); startAct('pick', { dur: .8, sound: false }); takeOne(() => talkAt(r, { 'cap boy': { n: at.boy, at: at.at } }, { shot: () => JARS, after: .5 }))
  } },
  away: { verb: 'Watch', name: 'them go', icon: 'look', act(r, at) { if (busy()) return; face(at.at); away(); talkAt(r, { 'cap boy': { n: at.boy, at: at.at } }, { shot: () => ({ ...JARS, back: 1.25, lookUp: .26 }) }) } },
  parcel: { verb: 'Knock', name: 'on Aiko’s door', icon: 'gift', act(r, at) {
    if (busy()) return
    face(at.at); startAct('storyKnock', { dur: 1.3, sound: false }); for (const ms of [420, 660, 900]) handContact('knock', ms, at.at)
    talkAt(r, { mother: { n: at.at, at: at.n }, 'cap boy': { n: at.boy, at: at.at } }, { after: 1.4, shot: () => DOOR })
  } },
  desk: { verb: 'Write', name: 'as the queen', icon: 'write', act(r) { startAct('door', { sound: 'page' }); later(() => paper({ done: set => complete(r, set), asks: r.step.asks, letter: r.step.letter, writes: !!r.step.letter, tell: [r.step.tell] }), .45) } },
  hive: { verb: 'Post', name: 'the queen’s letter', icon: 'note', act(r, at) { face(at.at); startAct('place', { sound: 'page' }); later(() => { if (complete(r)) tell(r.step) }, .9) } },
}

// ---------- what a reply does, beside what it says (`draw`, `sit`, `dance` on a reply) ----------
Object.assign(hands, {
  /** she draws a face on the baby, and then the talk goes on */
  draw(lines) { later(() => TALK.turn?.(() => { G.ui.draw = { stone: 2, done: face => { lines.story.set.faces = { 2: face } } }; G.ui.panel = 'draw'; emit() }), .05) },
  sit() { const { seat, at } = SITES.wall; takeMarketSeat(P(), { n: seat, bench: seat, top: .1, fwd: at.clone().sub(seat).negate() }) },
  dance() { const o = talkActor('mother'); if (o?.scene) o.scene.pose = 'steps'; startAct('storyClap', { dur: 60, lock: 0, ease: .3, sound: false }) },
})
const go = place => { const r = deed(place); if (r) DO[place].act(r, SITES[place]) }
Object.assign(starts, { race: () => go('race'), lids: begin, away: () => go('away') })

// ---------- once a story is over ----------
const KIN = { quiet: true, verb: 'Add', name: 'a stone to the family', icon: 'stone', act(_, at) {
  const one = addKin(G.s); if (!one) return
  face(at.at); startAct('place', { sound: 'place' }); emit()
  later(() => { G.ui.draw = { stone: one.i, done: face => { const { set } = G.s.stories.goro; set.faces = { ...set.faces, [one.i]: face }; emit() }, over: () => says('toddler', one.said, 'happy') }; G.ui.panel = 'draw'; emit() }, .7)
} }
const PEEK = { quiet: true, verb: 'Look', name: 'in the jars', icon: 'look', act(_, at) { face(at.at); watch(LOW, 2.6); startAct('pick', { dur: 1.2, sound: false }); toast(inJars(G.s.day), 'look', 4600) } }
const DANCE = { quiet: true, verb: 'Dance', name: 'a few steps with Aiko', icon: 'music', act(_, at) {
  if (busy()) return
  G.s.taken.steps = G.s.day; const o = talkActor('mother'); if (!o) return
  const scene = { n: at.at, at: at.n, pose: 'steps' }; o.scene = scene; face(at.at); watch(DOOR, 7.6); startAct('storyDance', { dur: 7.4, sound: false })
  later(() => { says('mother', STEPS[G.s.day % STEPS.length], 'laugh'); window.__sb?.Fr.addHearts(G.s.friends, 'mother', .25, G.s.day); emit() }, 3.4); later(() => { if (o.scene === scene) o.scene = null }, 7.6)
} }
const SIGN = { quiet: true, verb: 'Read', name: 'the rules', icon: 'note', act() { startAct('door', { sound: 'page' }); later(() => paper({ tell: ['One. Walk soft.', 'Two. Don’t sit on a bee.', `Three. ${RULES[G.s.stories.queen.set.rule] || RULES.snacks}`] }), .3) } }
const QUEEN = { verb: 'Read', name: 'the queen’s post', icon: 'note', act(post) {
  startAct('door', { sound: 'page' })
  later(() => paper({ letter: [post.text], asks: [{ lead: 'Dear Koharu,', replies: post.replies.map(act => ({ act, set: {} })) }], tell: ['You put it back in the little door. It hums at you.'],
    done() { G.s.taken.queen = G.s.taken['queen:' + post.i] = G.s.day; window.__sb?.Fr.addHearts(G.s.friends, 'koharu', .25, G.s.day); emit(); return true } }), .3)
} }
export const AFTER = {
  wall: () => kinToday(G.s) && ['kin', null, KIN],
  jars: () => G.s.stories.club?.done != null && ['peek', null, PEEK],
  parcel: () => stepsTonight(G.s, periodAt(window.__rot?.a ?? .4)) && talkActor('mother') && ['steps', null, DANCE],
  sign: () => G.s.stories.queen?.done != null && ['sign', null, SIGN],
  hive: () => { const post = queenToday(G.s); return post && ['queen', post, QUEEN] },
}
/** Kenta again, any time she likes (the round button in his talk) */
export const raceAgain = () => !onIt(talkActor('dock boy').n) ? says('dock boy', 'On the PIER! It’s only a race if it’s on the pier! I’ll be there! I’ll be there FIRST!', 'happy') : race(first => {
  says('dock boy', first ? 'You WON! You actually WON! Shake hands! Both of them!' : ['I won! You were closer than last time. I counted.', 'I won! But only because I started first. And second.', 'I won! Best of a hundred?'][G.s.day % 3], first ? 'surprise' : 'laugh')
  if (first) { startAct('wave'); if (G.s.taken.race !== G.s.day) { G.s.taken.race = G.s.day; window.__sb?.Fr.addHearts(G.s.friends, 'dock boy', .25, G.s.day); emit() } }
}, G.s.day % 3 === 0)
