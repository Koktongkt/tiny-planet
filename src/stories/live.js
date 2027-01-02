// The stories in the running game (lazy, after systems/live.js): fetches the files that are wanted, answers the talk box, and
// keeps what she did in the save (G.s.stories). The rules are pure, in rules.js. Guide: docs/characters/village-stories.md
import * as THREE from 'three'
import { G, add, emit, toast, DAY_HOOKS } from '../game/store.js'
import { SB } from '../systems/live.js'
import { PROFILES } from '../talk/profiles.js'
import { ITEMS } from '../game/items.js'
import { TALK, dailySkyKind, periodAt, talkActor, weatherFor } from '../talk/state.js'
import { isRainDay, rainWindow } from '../systems/weather.js'
import { coastDay } from '../npc/dayChoice.js'
import { next } from './things/calendar.js'
import { forCrown, forecast, inCrown, teaOnBoard, weaveIn } from './things/after.js'
import { cards, files } from './index.js'
import { answerStory, openStory } from './talk.js'
import * as R from './rules.js'
import { guide, pages } from './guide.js'
import { PLACES } from '../minimap/places.js'
import { R as PLANET } from '../world.js'
import { tell } from '../ui/glass/questNews.js'

export const defs = {}
const HEART = .5, BESIDE = 2.6 // a finished chapter, in hearts; how near two people are to be together, in world units
const S = () => G.s
const hearts = key => S().friends.list[key]?.hearts || 0
const a = new THREE.Vector3(), b = new THREE.Vector3()
const near = (npc, key) => { const o = talkActor(key); return !!(npc?.obj && o?.ready && o.obj?.visible) && npc.obj.getWorldPosition(a).distanceTo(o.obj.getWorldPosition(b)) < BESIDE }
const indoors = o => !!(o?.inMuseum || o?.st && (o.st.millHidden || o.st.forestHidden || o.st.quayHidden)) // the walker's own marks (App.jsx)
/** indoors for the night, or as good as: at their own door, with her standing in the way of it */
const atHome = key => { const o = talkActor(key), door = doors[key]; return !!(o?.st?.forestHidden || o?.scene || door && o?.n && o.n.distanceTo(door) * PLANET < 1) }
const comes = name => { const a = window.__rot?.a ?? .4, period = periodAt(a); return next(name, coastDay(period, a, S().day), period) }
export const about = npc => ({ at: place => !!npc?.n && !!floors[place]?.(npc.n), on: comes, home: atHome, period: periodAt(window.__rot?.a ?? .4), weather: weatherFor(S().day || 0), hour: SB.now() % 1440 / 60, stage: npc?.stage, away: !!npc?.away, indoors: indoors(npc), hearts, near: key => near(npc, key) })

/** the files of the stories that may begin or are under way */
export function load(wanted = R.offered(S(), cards)) {
  for (const { id } of wanted) if (!(id in defs)) {
    defs[id] = null
    files[id]().then(m => { defs[id] = m.default; emit() }, () => { delete defs[id] })
  }
}
export const cardOf = id => cards.find(c => c.id === id)
/** what this villager has for her this minute: the note over their head, and the first thing they say */
export const waiting = npc => R.talkFor(S(), cards, defs, npc.key, about(npc))
/** what she can do at a place now (`gate`, `ribbon mill`, a guest's cup), or null */
export const deed = place => R.deedFor(S(), cards, defs, place, key => about(key && talkActor(key)))
/** the guests who sit a little longer, because she is about to pour for them */
export const staying = () => R.staying(S(), cards, defs, key => about(key && talkActor(key)))
/** the things on her shelf: [{ id, who, thing, set, keep }]; `keep` comes with the story's own file */
export const shelf = () => R.kept(S(), cards).map(c => ({ ...c, set: told(c.id).set, keep: defs[c.id]?.keep }))
/** how far a story is, and what she chose in it */
export const told = id => R.entryOf(S(), id)

// ---------- where things are, for the quest guide ----------
const placeOf = n => PLACES.reduce((best, p) => p.n.angleTo(n) < best.n.angleTo(n) ? p : best).name
const USUAL = { masaru: 'village', mitsuki: 'beefarm', koharu: 'beefarm' } // these two farms and the shop only wake when she is near
export const doors = {} // villager -> where they stand at their own door (./things)
export const floors = {} // a place somebody has to be on by now, not still on the way to it (./things): name -> (n) => boolean
export const spots = {} // deed -> { n, place }, from the things themselves (./things)
export const hands = {}, starts = {} // what a reply does beside what it says, and what follows a talk at once (things/play.js)
G.whereIs = ({ with: key, deed, at }) => {
  if (deed) return spots[deed] || null
  const o = talkActor(key), p = PLACES.find(p => p.id === (at || USUAL[key]))
  if (o?.n && !indoors(o)) return { n: o.n, place: placeOf(o.n) }
  return p ? { n: p.n, place: p.name } : null
}
const aboutKey = key => about(talkActor(key) || { away: true }) // Masaru and the bee farm two are not there at all until she is near
G.storyGuide = T => guide(S(), cards, defs, aboutKey, T)
G.storyPages = T => { load(cards.filter(c => told(c.id).done != null)); return pages(S(), cards, defs, aboutKey, T) } // finished ones are fetched when the journal lists them

export function complete(r, set, given) {
  const card = cardOf(r.id), def = defs[r.id], fresh = !R.begun(S().stories[r.id]), out = R.finish(S(), r.id, def, r.n, set, given)
  if (!out) { const [short] = R.lacks(S(), r.step); if (short) toast(`Need ${short[1]} more · ${ITEMS[short[0]].name}`, short[0], 3200); return null }
  const thanks = out.chapter ? chapter(card, def) : []
  load(); said(card, def, fresh, out, thanks); emit()
  return out
}
/** the quest card opens by itself: she has taken a story up, or a part of it is done (ui/glass/questNews.js) */
function said(card, def, fresh, { chapter, over }, [from, ...gift]) {
  const kind = over ? 'end' : chapter && gift.length ? 'part' : fresh ? 'start' : chapter ? 'part' : null; if (!kind) return
  const { ch } = told(card.id), then = chapter && def.chapters[ch], nights = then && (then.nights || 1)
  tell({ id: card.id, kind, title: card.title, who: from || card.who, ...then && { line: then.after && told(then.after[0]).ch < then.after[1] ? then.wait : `${nights > 1 ? `In ${nights} days` : 'Tomorrow'}: ${then.steps[0].todo}` }, from, gifts: gift.length ? [gift] : [], part: ch, parts: def.chapters.length, ...over && { keep: def.keep.what, at: card.wall ? 'wall' : 'shelf' } })
}
/** hearts for a finished chapter, what it teaches, and a thank-you from their own hands -> [who, item, how many] */
function chapter(card, def) {
  const { ch } = told(card.id), done = def.chapters[ch - 1]
  SB.Fr.addHearts(S().friends, card.who, HEART, S().day)
  if (done.learn) for (const part of ['jam', 'top']) G.fieldBook?.progress(done.learn, 'story ' + part)
  if (done.thanks) add(done.thanks[1], done.thanks[2], true)
  if (ch < def.chapters.length) return done.thanks || []
  const { wear, gives } = def.keep
  if (wear) S().unlocked['wear:' + wear[0]] = wear[1]
  if (gives) S().unlocked[gives.key] = true
  return []
}
/** a gift that goes into a story's own thing: a new flower for the crown */
G.storyGift = (key, id) => { if (key === 'basket girl' && forCrown(S(), id)) weaveIn(S(), id) }

let called = null
/** a talk that begins at a place: `r` from deed() */
export function begin(npc, r) { called = r; TALK.start?.(npc); called = null }
TALK.stories = {
  open(npc) { const r = called || waiting(npc); if (r) window.__tpAudio?.warm?.(); return r && openStory(PROFILES[npc.key], r, S()) },
  answer(lines, i) {
    const next = answerStory(lines, i), reply = lines.replies?.[i]; if (!next) return null
    if (next.story.later) R.postpone(S(), next.story.id)
    for (const does in hands) if (reply[does]) hands[does](next, reply)
    return next
  },
  end({ story }) {
    if (story.later) return
    const r = R.openSteps(defs[story.id], told(story.id)).find(x => x.n === story.n)
    if (r && complete({ ...r, id: story.id }, story.set, story.given)) starts[r.step.starts]?.()
  },
}
load()
DAY_HOOKS.push(() => { load(); emit() })
/** the tea she named, for the stool at the tea house (game/World.jsx) */
G.teaOnBoard = () => teaOnBoard(S())
/** Suzu on tomorrow's sky. She tested it, so it is always right. */
function tomorrow(key) { const day = S().day + 1, rain = isRainDay(day); window.__sbSay?.(key, { line: forecast(rain ? 'rain' : dailySkyKind(day), (6 + rainWindow(day)[0]) % 24) }) }
/** the flowers in her crown beside the first five (Wear.jsx) */
G.inCrown = () => inCrown(S())
window.__stories = { tomorrow, cards, defs, waiting, deed, complete, told, load, R, spots, floors }
emit() // the world side (World.jsx) waits for this file
