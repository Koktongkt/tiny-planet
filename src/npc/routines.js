// Who walks where. This puts everybody in order; each day is written in npc/villagers/, the places are in npc/spots.js.
// buildWalkers / buildNewWalkers draw from the shared seeded rnd(), so App calls them at the same point of its module setup
// as ever (moving the call would reshuffle every later random placement).
//
// A plan has a stop, or a list of stops, for each part of the day (morning / day / evening / night). A stop says where
// they stand, what they face and what they do there (`act`). Path walkers stroll at different speeds by period and stop
// now and then to look around or stretch. While she talks to one, they stop and turn to her.
import { rnd, around } from '../world.js'
import { VILLAGERS } from '../villagers.js'
import { Zc } from '../zones.jsx'
import { OLD_WORLD } from '../world/flag.js'
import { woodland } from '../world/forestLayout.js'
import { forestRounds } from './forestDays.js'
import { days, jiro, yui, sellers } from './villagers/index.js'
import { millFamily } from './villagers/genjiSuzu.js'
import { ownDays } from './villagers/renSota.js'
import { oldDays } from './villagers/oldWorld.js'
export * from './spots.js'
export { TANABE_STOPS } from './villagers/tanabe.js'
export { buildWalkers } from './villagers/oldWorld.js'

const ORDER = ['square', 'harbour', 'lake', 'terraces', 'ruins', 'mills', 'giant']
const SPEEDS = { morning: 1.15, day: 1, evening: 0.72, night: 0.5 }
export function buildNewWalkers({ chibiCook = false, pilotDock = false } = {}) {
  const from = z => VILLAGERS.filter(v => v.zone === z), person = name => VILLAGERS.find(v => v.name === name)
  const dayOf = { ...days, angler: () => jiro(pilotDock), ...OLD_WORLD || !woodland || !chibiCook ? oldDays(chibiCook, woodland) : null }
  // Everyone from the road draws a stroll, whether or not they have a day of their own, so the shared rnd() stays in step.
  const road = from('path').filter(c => c.name !== 'cook').map((cfg, i, a) => ({ mode: 'path', t0: (i / a.length) * Math.PI * 2 + rnd() * 0.3, sp: (0.045 + rnd() * 0.025) * (i % 2 ? -1 : 1) * (cfg.age === 'elder' ? 0.55 : cfg.age === 'kid' ? 1.25 : 1), off: (rnd() - 0.5) * 0.1,
    speeds: SPEEDS, pause: { every: 22 + i * 4.3, len: 4.5 + (i % 3), act: i % 3 === 1 ? 'stretch' : 'look' } }))
  const W = [person('cook'), ...from('path').filter(c => c.name !== 'cook'), ...ORDER.flatMap(from)].map((cfg, i) => {
    const { hold, ...day } = dayOf[cfg.name]?.() ?? road[i - 1] ?? {}
    return { cfg: hold ? { ...cfg, hold } : cfg, key: cfg.name, ...day }
  })
  // Later arrivals go at the end: greetings and pauses are timed from a person's place in the list.
  if (!OLD_WORLD && chibiCook) {
    const [genji] = millFamily([{ key: 'genji', cfg: { ...person('farmer'), name: 'genji', zone: 'mills' } }, W.find(w => w.key === 'miller girl')])
    W.push({ key: 'yui', cfg: { ...person('big sister'), name: 'Yui' }, ...yui() }, genji)
  }
  if (!OLD_WORLD) W.push(...sellers())
  for (const w of W) {
    if (woodland && forestRounds[w.key]) w.forestRound = forestRounds[w.key]
    if (!OLD_WORLD && (w.key === 'cap boy' || w.key === 'tall teen')) ownDays(w)
  }
  return W
}
export const RATE = { toddler: 12, kid: 10.5, teen: 9, adult: 8, elder: 6 }
export const STATIC_ACTS = new Set(['sit', 'stretch', 'hoe', 'sweep', 'fish', 'chat', 'look', 'knead', 'sell', 'eat', 'nap', 'play', 'wave', 'greet', 'cook', 'tout'])
// where ?view=lineup lines everyone up (meadow)
export const LINEUP = around(Zc.meadow, 0.1, 2.4)
