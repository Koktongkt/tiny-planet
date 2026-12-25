// Lazy read model. The boot-time item table and the seeded placement order stay untouched.
import { ITEMS, TOOLS, DECOR, DRAWER_ITEMS } from '../game/items.js'
import '../game/itemsE.js'
import '../game/itemsF.js'
import { FISH_TEXT } from '../game/itemsC.js'
import { SPAWNS, RECIPES, NEEDS_TOOL } from '../game/recipes.js'
import { FORAGE } from '../game/forageTable.js'
import { DONATABLE, RELICS } from '../systems/collection.js'
import { FISH, FISH_IDS, habitats } from '../systems/fish.js'
import { CROP } from '../systems/garden.js'
import { FOOD } from '../systems/buffs.js'
import { SUMMER_ONLY } from '../systems/seasonMode.js'
import { PREFS, reactionTo } from '../systems/friendship.js'
import { gestureOf } from '../game/actItems.js'

export const references = ['mushroom','flower','wood','berries','shell','rice','honey','crystal']
const sources = new Map()
function source(id, kind, location, count, condition) {
  if (!ITEMS[id]) throw Error('Unregistered source item ' + id)
  if (!sources.has(id)) sources.set(id, [])
  sources.get(id).push({kind, location, count, condition})
}
// A firefly row is a night's allowance. She catches one that is flying past (liveCatch.js).
for (const [zone,id,n,mode] of SPAWNS) source(id, id === 'firefly' ? 'flying' : 'spot', zone, n, mode)
for (const f of FORAGE) source(f.id, 'seasonal', f.zone, f.n, f.season.join('/') + (f.rain ? ' ×' + f.rain + ' wet' : ''))
for (const id of ['mushroom','wood','moss','acorn','pinecone']) source(id,'showcase','forest',1)
for (const id of ['moonleaf','lavender','sunpetal']) source(id,'garden bed','Ume')
for (const id of [...RELICS,'clay']) source(id,'excavate','Keeper sites')
for (const id of ['crystal','skyseed']) source(id,'picnic chest','cliff')
for (const id of FISH_IDS) source(id,'catch',FISH[id].spots.join('/'))
for (const id of ['coin','skyseed','seedpack']) source(id,'errand','village')
for (const id of ['skyseed','seedpack']) source(id,'friendship','village')
source('seedpack','starter','garden',2)
source('wool','sheep','meadow')
source('water','bucket','wells')
source('honey','hive','bee farm',undefined,'dry weather')
source('wax','hive','bee farm',1,'first harvest of the day')
source('persimmon','shake and pick','bee farm')
source('coin','honey sale','bee farm')
for (const [crop,c] of Object.entries(CROP)) {
  for (const [id] of c.yields) source(id,'grow',crop)
  if (c.bonus) source(c.bonus[0],'seed return',crop)
}
export const inputs = r => r.needs.flatMap(([k]) => typeof k === 'string' ? [k] : k.any)
const ids = rows => rows.map(r => r.id)
function entry([id, item]) {
  const base = item.base || id
  const from = sources.get(id) || []
  const recipes = RECIPES.filter(r => r.makes === base)
  const uses = ids(RECIPES.filter(r => inputs(r).includes(id)))
  const actions = []
  if (FOOD[base]) actions.push('eat')
  if (DONATABLE.includes(id)) actions.push('donate')
  if (DECOR.includes(id)) actions.push('place')
  if (DRAWER_ITEMS.has(id)) actions.push('drawer')
  if (Object.values(CROP).some(c => c.seed === id)) actions.push('plant')
  if (uses.length) actions.push('ingredient')
  if (['moonleaf','sunpetal','lavender'].includes(id)) actions.push('remedy')
  if (id === 'coin') actions.push('train fare')
  if (id === 'persimmon') actions.push('feed monkey')
  if (id === 'honey') actions.push('sell jar')
  if (id === 'firefly') actions.push('release')
  if (!TOOLS.includes(id) && id !== 'bridgekit') actions.push('gift')
  const lovedBy = actions.includes('gift') ? Object.keys(PREFS).filter(k => reactionTo(k,id)==='love') : []
  const spot = from.some(s => ['spot','flying','seasonal','showcase'].includes(s.kind))
  const gesture = id === 'fish' ? 'cast' : id === 'water' ? 'water' :
    spot || id === 'honey' ? gestureOf(id) : null
  const storage = TOOLS.includes(id) ? 'tools' : id === 'bridgekit' ? 'unlocked.bridge' : 'inv'
  return [id, { ...item, id, base, from, storage, gesture, lovedBy, tool: NEEDS_TOOL[id], recipes: ids(recipes), uses, actions }]
}
export const catalogue = Object.fromEntries(Object.entries(ITEMS).map(entry))
// Journal records are distinct from the single spendable item.
export const species = FISH_IDS.map(id => ({
  ...FISH[id], id, name: FISH_TEXT[id].name,
  awards: [id],
  inSeason: !SUMMER_ONLY || FISH[id].season === 'any' || FISH[id].season.includes('summer'),
  hasHabitat: FISH[id].spots.some(zone => habitats.includes(zone))
}))
