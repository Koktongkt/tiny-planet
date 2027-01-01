// One clue, on demand. Read the same spot keys, harvest days and windows as the
// world without creating a second layout, marking a discovery or rolling a catch.
import { bonus, extraDays, inWindow, plan, sources, spring, tidal } from '../../collections/fieldConditions.js'
import { forageSlot, growDays, stage } from '../../collections/fieldRules.js'
import { tableFish } from '../../game/fishStock.js'
import { FORAGE, FORAGE_BY_ID } from '../../game/forageTable.js'
import { SPAWNS } from '../../game/recipes.js'
import { candidates, FISH } from '../../systems/fish.js'
import { CROP } from '../../systems/garden.js'
import { canDig } from '../../systems/collection.js'
import { SUMMER_ONLY } from '../../systems/seasonMode.js'
import { afterRain, dayPos, isRainDay, rainWindow, seasonOf, SEASON_DAYS, SEASONS, weatherAt } from '../../systems/weather.js'
import { periodAt } from '../../talk/state.js'
import { ACTIVE_DIG_SITES, region } from '../../world/regions.js'
import { resting } from '../../world/birchWork.js'
import { ready as beachReady } from '../../world/beachWork.js'
import { ready as gladeReady } from '../../world/gladeWork.js'
import { ready as heatherReady } from '../../world/heatherWork.js'
import { triesLeft, hasHay } from '../../world/orchardWork.js'
import { fallen, hiveReady, HIVE_COUNT, TREE_COUNT, triesLeft as farmTries } from '../../beefarm/work.js'
import { known } from './inventory.js'

// Area keys identify a region for Focus. Never return a plant coordinate.
const areas = {
  forest: ['Camphor Forest', 'Among the trees'], meadow: ['Windmill Meadow', 'In open grassland'],
  beefarm: ['Bee farm', 'Among the hives and fruit trees'], terraces: ['Rice farm', 'By the paddies'],
  lake: ['Lake', 'Beside still water'], river: ['River', 'In flowing water'], falls: ['Waterfall', 'Near falling water'],
  harbour: ['Harbour', 'Along the coast'], lighthouse: ['Lighthouse', 'By the rocky coast'], sea: ['The Sea', 'Out on open water'],
  peak: ["Keepers' Peak", 'On rocky slopes'], cliff: ["Cliffs below Keepers' Peak", 'On rocky slopes'],
  ruins: ['Lake ruins', 'Near old stones'], museum: ['Museum', 'Near the fossil beds'],
  village: ['Village', 'Near the houses'], bridge: ['Village bridge', 'At a river crossing'],
  garden: ['Cottage garden', 'Close to home'], grove: ['Birch grove', 'Among pale trunks'],
  orchard: ['Apple orchard', 'Among the fruit trees'], glade: ['Toadstool glade', 'In a woodland clearing'],
  heather: ['Heather Rocks', 'On the open hillside'], coast: ['Windmill Meadow beach', 'On the sand'],
  coastVillage: ['Village beach', 'On the sand'], coastForest: ['Camphor Forest beach', 'On the sand'],
  coastSouth: ['Village Square shore', 'On the sand'], coastWest: ['Western shore', 'On the sand'],
}
const base = { gold_apple: 'apple', wax: 'honey', wild_honey: 'honey', gold_comb: 'honey', soft_fleece: 'wool',
  medicinal_bloom: 'moonleaf', birch_bark: 'birch_log', birch_sap: 'birch_log' }
export const sourceId = id => FISH[id] ? 'fish' : sources.dig.includes(id) ? 'shard' : base[id] || id
const at = (area, action, when = '', place = areas[area][0]) => ({ area, action, when, place })
const title = v => v[0].toUpperCase() + v.slice(1)
const some = (count, fn) => { for (let i = 0; i < count; i++) if (fn(i)) return true; return false }
const delay = (hint, s, n = 1, depleted = true) => ({
  ...hint, depleted, returnDay: s.day + n, availability: n === 1 ? 'Try again tomorrow' : 'Try again on day ' + (s.day + n + 1),
})
const daily = (hint, s, open) => open ? hint : delay(hint, s)
function conditions(s, env) {
  const phase = env.phase ?? s.clock.a, { u } = dayPos(phase), weather = weatherAt(s.day, u)
  const night = env.night == null ? Math.cos(phase) < -.15 : env.night > .5
  // FieldPass keeps damp spots open for the rest of the day after a soaking.
  const soaked = env.soaked ?? ((env.wet ?? weather.wet) > .5 || (isRainDay(s.day) && u * 24 > rainWindow(s.day)[0] + .75))
  return { phase, night, soaked, rain: env.rain ?? weather.rain, kind: env.kind ?? weather.kind,
    afterRain: env.afterRain ?? afterRain(phase), season: env.season ?? seasonOf(s.day), period: periodAt(phase), summerArchive: SUMMER_ONLY }
}

// Default beds for the save-only / off-world view. The live layout can omit
// blocked beds. Use the actual list where available.
const beds = new Map()
function add(sp) {
  if (!beds.has(sp.item)) beds.set(sp.item, [])
  beds.get(sp.item).push(sp)
}
for (const [zone, item, count, mode] of SPAWNS) {
  if (mode !== 'water') for (let i = 0; i < count; i++) add({ id: item + '-' + zone + '-' + i, item, zone, night: mode === 'night' })
}
for (const [i, item] of ['mushroom', 'wood', 'moss', 'acorn', 'pinecone'].entries()) add({ id: item + '-show-' + i, item, zone: 'forest' })
for (const [zone, line] of Object.entries(plan)) {
  for (const [i, item] of line.split(' ').entries()) add({ id: 'plus-' + item + '-' + i, item, zone, days: extraDays(item) })
}
for (const { id: item, zone, n, rain } of FORAGE) {
  for (let i = 0; i < Math.ceil(n * (rain || 1)); i++) add({ id: item + '-' + zone + '-' + i, item, zone, forage: i })
}

const fieldActions = {
  rice: 'Cut the grain along the banks', tea: 'Pick the tips beside the paddies', bamboo: 'Gather straw at the edge',
  wheat: 'Cut the grain near the mill', reed: 'Gather along the waterline', clay: 'Dig by the water',
  firefly: 'Catch a light in flight', mushroom: 'Look beneath the trees', shell: 'Comb the sand at the waterline',
  moon_fungus: 'Look among the trees', glowmoss: 'Search the old stones',
}
const search = { lake: 'Search the bank', harbour: 'Comb the waterline', coast: 'Comb the sand', cliff: 'Search the rocks',
  terraces: 'Look along the paddy banks', meadow: 'Gather in the grass', grove: 'Look under the birches',
  forest: 'Search the forest floor', ruins: 'Look near the old stones', village: 'Check the paths just outside the houses',
  beefarm: 'Look near the fruit trees' }

// fieldPlus splits the open sand between three beaches. Its harbour finds and
// fieldLayout's shells and driftwood alternate between the two banks. A live
// bed takes precedence over that original assignment after relocation.
const bay = region('harbour')
const sandySlots = ['coast', 'coast', 'coast', 'coast', 'coastVillage', 'coastVillage', 'coastForest', 'coastForest']
function fieldArea({ zone, id, item, n }) {
  if (zone === 'farm') return 'beefarm'
  if (zone !== 'coast' && zone !== 'harbour') return zone
  const slot = Number(id.slice(id.lastIndexOf('-') + 1))
  if (zone === 'coast') return sandySlots[slot] || zone
  const alternate = id.startsWith('plus-') || item === 'shell' || item === 'driftwood'
  const west = n ? Math.atan2(n.x, n.z) < bay.lon : alternate && slot % 2 === 0
  return west ? 'lighthouse' : 'harbour'
}

function field(s, id, c, spots) {
  const season = FORAGE_BY_ID[id]
  // Summer remains visible. A second, seven-day crop rotates in beside it.
  const special = spring.has(id) ? 'spring' : season?.season[0]
  const rotating = special && (!SUMMER_ONLY || special !== 'summer')
  const current = rotating ? seasonOf(s.day, false) : c.season
  let rows = id !== 'firefly' && spots?.filter(sp => sp.item === id)
  if (!rows?.length) rows = beds.get(id)
  if (season) rows = rows.filter(sp => forageSlot(sp.forage, season, s.day) < season.n)
  const state = sp => stage(sp, s.day, s.taken[sp.id], Number(c.soaked), c.phase)
  const ripe = rows.find(sp => state(sp) === 'ripe')
  const unpicked = ripe || rows.find(sp => state(sp) === 'covered')
  const returns = sp => s.taken[sp.id] + (sp.days || growDays(id))
  const bed = unpicked || rows.reduce((first, sp) => returns(sp) < returns(first) ? sp : first)
  const { zone, night } = bed
  const area = fieldArea(bed)
  const nightOnly = night || id === 'moon_fungus' || id === 'moon_crystal'
  const when = rotating ? title(special) : nightOnly ? 'Night' : tidal.has(id) || (!ripe && unpicked) ? 'Low tide'
    : id === 'chanterelle' || id === 'blue_lotus' ? 'After rain' : id === 'prize_fruit' || id === 'nectar' ? 'Dry daylight' : ''
  const hint = at(area, fieldActions[id] || search[zone] || search[area], when)
  if (!unpicked || (rotating && special !== current)) {
    const next = unpicked ? s.day : returns(bed)
    let n = next - s.day
    if (rotating) {
      const end = n + SEASONS.length * SEASON_DAYS
      while (n < end && seasonOf(s.day + n, false) !== special) n++
    }
    return delay(hint, s, n, !unpicked)
  }
  if (!ripe || (nightOnly && !c.night) || !inWindow(id, s.day, c.soaked, c.night, current, c.phase)) {
    hint.availability = nightOnly ? 'Come back after dark' : when === 'Low tide' ? 'Wait for the tide to fall'
      : when === 'After rain' ? 'Wait for a good soaking' : 'Try a dry day'
  }
  return hint
}

const catchable = (id, c) => candidates(FISH[id].spots[0], c).some(([key]) => key === id)
function tableCatch(s, c) {
  const allowed = k => k !== 'fish' && !s.satchel.favourites.includes(k)
  return tableFish.find(k => allowed(k) && catchable(k, c)) || tableFish.find(allowed)
}

// Old unidentified portions are usable in recipes, but cannot be caught again.
export function cookingFish(s, env = {}) {
  return tableCatch(s, conditions(s, env))
}

function fishing(s, id, c) {
  if (id === 'fish') {
    id = tableCatch(s, c)
    if (!id) return at(null, 'Unstar a cooking fish first', '', 'Favourites')
  }
  const { spots, season, time, weather } = FISH[id]
  const spotName = name => ({ sea: 'The Sea', rocks: 'Lighthouse rocks', falls: 'Waterfall pool' })[name] || title(name)
  const area = spots[0] === 'rocks' ? 'lighthouse' : spots[0]
  const when = [!SUMMER_ONLY && season !== 'any' && season.join(' or '), time !== 'any' && time.join(' or '),
    weather === 'rain' ? time.includes('night') ? 'during or after rain' : 'rain' : weather === 'clear' && 'clear weather'].filter(Boolean).join(' · ')
  const hint = at(area, area === 'sea' ? 'Cast from a stopped skiff' : 'Cast a fishing rod', when && title(when), spots.map(spotName).join(' or '))
  if (!s.tools.rod) hint.availability = 'Bring a fishing rod'
  else if (!catchable(id, c)) hint.availability = 'Try another time'
  return hint
}

// Counts are save slots. Unit tests compare them to the 3D layout without
// importing the scenery into the Guide.
const beaches = ['coast', 'coast', 'coastVillage', 'coastVillage', 'coastForest', 'coastForest', 'coastSouth', 'coastWest']
const picks = {
  heather: [6, heatherReady, 'heather', 'Pick sprigs between the rocks'],
  white_heather: [5, heatherReady, 'heather', 'Find the one pale bloom', 'Moves each morning'],
  cloudberry: [6, heatherReady, 'heather', 'Pick berries among the rocks'],
  beach_grass: [6, beachReady, 'coast', 'Gather from the dunes'],
  sea_holly: [6, beachReady, 'coast', 'Pick among the dunes'],
  sand_dollar: [8, beachReady, 'coast', 'Look along the sand', 'Moves each morning'],
  bonnet: [6, gladeReady, 'glade', 'Pick the lilac caps'],
  shelf_mushroom: [5, gladeReady, 'glade', 'Check logs and stumps'],
  ring_dust: [1, gladeReady, 'glade', 'Step inside the glowing ring', 'Night'],
}

// These rewards are determined by the first or second visit and the day.
// Never predict a random drop from a particular tree or dig site.
function extra(s, id, hint, source, visit) {
  let n = 0
  const used = s.taken['plus-reward-' + id] === s.day || (visit === 1 && s.taken['plus-first-' + source] === s.day)
  if (used) n++
  while (n < 10 && !bonus(source, s.day + n, visit).includes(id)) n++
  return n ? delay(hint, s, n, used) : hint
}

function special(s, id, c) {
  const { taken, day } = s
  if (picks[id]) {
    const [n, available, area, action, when] = picks[id]
    const slot = Array.from({ length: n }, (_, i) => i).find(i => available(taken, id, i, day, n))
    const region = area === 'coast' ? beaches[slot] || area : area
    const hint = daily(at(region, action, when), s, slot != null)
    if (!hint.depleted && id === 'ring_dust' && !c.night) hint.availability = 'Come back after dark'
    return hint
  }
  if (sources.birch.includes(id)) {
    const wait = Math.min(...Array.from({ length: 9 }, (_, i) => resting(taken, i, day)))
    const hint = at('grove', 'Chop a birch without a notch')
    return wait ? delay(hint, s, wait) : hint
  }
  if (id === 'hay') return daily(at('orchard', 'Pull a bundle from a bale'), s, some(6, i => hasHay(taken, i, day)))
  if (id === 'apple' || id === 'gold_apple') return daily(at('orchard', 'Shake a full-grown tree', id === 'gold_apple' ? 'Rare drop' : ''), s, some(7, i => triesLeft(taken, i, day)))
  if (id === 'persimmon') {
    if (fallen(taken, day).length) return at('beefarm', 'Pick up fallen fruit')
    return daily(at('beefarm', 'Shake a tree and check the grass'), s, some(TREE_COUNT, i => farmTries(taken, i, day)))
  }
  if (sources.apiary.includes(id)) {
    let hint = at('beefarm', id === 'honey' ? 'Gather from a full hive' : 'Gather the first jar of the day', 'Dry weather')
    if (id !== 'honey') hint = extra(s, id, hint, 'apiary', 1)
    if (!hint.returnDay && !some(HIVE_COUNT, i => hiveReady(taken, i, day))) return delay(hint, s)
    if (!hint.returnDay && c.rain > .35) hint.availability = 'Wait for the rain to ease'
    return hint
  }
  if (sources.flock.includes(id)) {
    const hint = at('meadow', id === 'wool' ? 'Brush an awake sheep' : 'Brush a second sheep', 'While the flock is awake')
    if (id === 'soft_fleece') return extra(s, id, hint, 'flock', 2)
    return daily(hint, s, some(4, i => taken['wool-sheep-' + i] !== day))
  }
  if (sources.remedy.includes(id)) {
    const hint = at('forest', id === 'medicinal_bloom' ? 'Gather from a second bed' : 'Pick from the herb beds', '', 'Ume’s garden')
    return id === 'medicinal_bloom' ? extra(s, id, hint, 'remedy', 2) : daily(hint, s, taken[id] !== day)
  }
  if (sources.dig.includes(id)) {
    const site = ACTIVE_DIG_SITES.find(d => canDig(s.dig, d.i, day))
    // The village site is by the river crossing, away from the market square.
    const area = site?.region === 'village' ? 'bridge'
      : site?.region === 'harbour' && site.lon < bay.lon ? 'lighthouse' : site?.region || 'ruins'
    const hint = at(area, 'Dig at the old stones', 'One dig per site each day')
    if (!site) return delay(hint, s)
    if (id === 'inscription' || id === 'ceramic') return extra(s, id, { ...hint, action: 'Dig at a second site' }, 'dig', 2)
    return hint
  }
  if (id === 'seedpack') return at('garden', 'Make at the bench or help a neighbour', '', 'Bench by your home')
  if (id === 'skyseed') return at('village', 'Help neighbours with errands', '', 'Village noticeboard')
  if (id === 'water') return at('village', 'Lower and raise the bucket with a watering can', '', 'Village well')
  if (id === 'butterfly' || id === 'grasshopper') return { ...at('meadow', 'Catch one when it settles', 'Daytime'), availability: c.night ? 'Come back in daylight' : '' }
  if (sources.garden.includes(id)) {
    const crop = id === 'skyberry' ? 'skyseed' : id
    const plots = s.garden.plots.filter(p => p.cropId === crop && p.stage !== 'withered')
    const hint = at('garden', crop === 'skyseed' ? 'Plant a sky seed and water daily' : 'Plant a seed packet and water daily', CROP[crop].days + ' watered days')
    if (plots.some(p => p.stage === 'ripe')) hint.availability = 'Ready to pick'
    else if (plots.length) hint.availability = 'Growing · ' + Math.max(...plots.map(p => p.grown)) + ' of ' + CROP[crop].days + ' days'
    return hint
  }
}

/** ReturnDay is the save's zero-based day. Action, timing and availability are
 * optional. Never leak an unknown name, silhouette or quantity into a clue. */
export function clue(s, id, env = {}) {
  const c = conditions(s, env)
  const hint = id === 'fish' || FISH[id] ? fishing(s, id, c) : special(s, id, c) || (beds.has(id) && field(s, id, c, env.spots))
  if (!hint) return null
  const hidden = id !== 'fish' && !known(s, id)
  const result = { hidden, area: hint.area, place: areas[hint.area]?.[1] || hint.place, action: '', when: '', availability: '', depleted: false, returnDay: null }
  if (s.satchel.guidance === 'natural') return result
  if (hidden && hint.depleted) return { ...result, place: hint.place, action: hint.action, when: hint.when }
  return { ...result, ...hint }
}
