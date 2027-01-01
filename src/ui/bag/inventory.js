import {optionsFor} from '../../game/fishStock.js'
import { SUMMER_ONLY } from '../../systems/seasonMode.js'
import { meals } from '../../kitchen/meals.js'
import { byOutput, output, places, retired, worksite } from '../../making/projects.js'
import art from './finds.json' with {type:'json'}
import plans from '../../collections/islandPlan.json' with {type:'json'}
import { catalogue, species } from '../../collections/catalogue.js'
import { FORAGE, RELICS } from '../../systems/collection.js'
import { FISH_TEXT } from '../../game/itemsC.js'
import { PROFILES } from '../../talk/profiles.js'
import { insects } from '../../collections/insects.js'
import { furnishings } from '../../systems/museumGoods.js'

export const finds = Object.keys(art)
export const fieldGuide=[...new Set([...finds,...species.map(f=>f.id),...Object.keys(insects)])]
const links = new Map()
const fish = Object.fromEntries(species.map(f => [f.id,f]))
const planned = Object.fromEntries([...plans,...retired].map(r => [r.id,r.name]))
// Use the same plan-to-stack names as the workshop and stove. A Skyberry is edible
// straight from the garden, but only a prepared dish or drink goes on the Food shelf.
const mealPlans = new Map(meals.flatMap(r => [[r.id, r], [r.makes, r]]))
export const foodKind = id => typeof id === 'string' ? mealPlans.get(id.replace(/_perfect$/, ''))?.category || null : null
export function outputId(id) {
  if (id.endsWith('_perfect') && foodKind(id)) return mealPlans.get(id.slice(0,-8)).makes + '_perfect'
  return mealPlans.get(id)?.makes || output(id)
}
const alternatives = ids => [...new Set(optionsFor(ids).flatMap(i => [i, outputId(i)]))]
export const name = id => furnishings[id]?.name || insects[id]?.name || art[id]?.name || catalogue[id]?.name || planned[id] || (id.endsWith('_perfect') && 'Perfect '+name(id.slice(0,-8))) || id.replaceAll('_',' ')
export const person = id => PROFILES[id]?.name || id
export const carried = (s,id) => s.inv[id] || Number(!!s.tools[id])
export const known = (s,id) => !!(s.seen[id] || s.fish[id]?.count || carried(s,id) || s.personal.drawer[id] || s.journal.forage?.[id] != null || s.journal.relics?.[id] != null)
export const discovered = (s,id) => s.satchel.first[id] ?? s.fish[id]?.firstDay ?? s.journal.forage?.[id]?.firstDay ?? s.journal.relics?.[id]?.firstDay
export const book = plans.map(r=>({...r,icon:r.id}))
// The bench once had a recipe list of its own ("live-soup"). A save may still track one of those.
const plansByKey = new Map(book.map(r => [r.id,r]))
for (const r of book) if (!plansByKey.has(outputId(r.id))) plansByKey.set(outputId(r.id),r)
const old={jam_sky:'skyjam',soup_veg:'veg'}
export function recipeById(id='') {
  if (typeof id !== 'string') return
  if (id.startsWith('live-')) id = old[id.slice(5)] || id.slice(5)
  if (id.endsWith('_perfect') && foodKind(id)) id = id.slice(0,-8)
  return plansByKey.get(id)
}
export function uses(r,id) {
  const lesson = r.study?.[0] || r.gift?.[1]
  return r.needs.some(([ids])=>alternatives(ids).includes(id)) || !!lesson && (lesson===id || outputId(lesson)===id)
}
export function relatedTo(id) {
  id=catalogue[id]?.base || id.replace(/_perfect$/,'')
  if(!links.has(id)) links.set(id,book.filter(r=>uses(r,id)||r.icon===id||outputId(r.icon)===id))
  return links.get(id)
}
// Recount after a nested craft or storage transfer. The page remembers the
// requested amount and possible sources, never a second copy of the inventory.
export const withStock = (s, row) => ({
  ...row,
  have: row.options.reduce((n, id) => n + carried(s, id), 0),
  stored: row.options.reduce((n, id) => n + (s.personal.drawer[id] || 0), 0)
})
export function checklist(s,r) {
  return r.needs.map(([ids,need])=>{
    const options=alternatives(ids).filter(i=>ids!=='fish'||!s.satchel.favourites.includes(i))
    return withStock(s, {options,label:[ids].flat().map(name).join(' or '), need, id:options.find(i=>carried(s,i)) || options[0] || 'fish'})
  })
}
export function unlock(r) {
  if(r.quest) return r.quest.join(' · ')
  if(r.gift) return 'Give '+name(r.gift[1])+' to '+r.gift[0]
  if(r.study) return r.study[1]+' · '+name(r.study[0])
  return 'Discover each ingredient.'
}
const includes = (list,id) => list.split(' ').includes(id)
export function group(id) {
  if(foodKind(id))return 'Food'
  const c=catalogue[id]
  if(furnishings[id]||c?.cat==='decor')return 'Furniture'
  const p=byOutput.get(id)
  if(p)return ({'Furniture & decor':'Furniture','Processing':'Materials','Tools & equipment':'Tools','Gardening':'Materials'})[p.category]||'Keepsakes'
  if(fish[id] || id==='fish')return 'Fish'
  if(c?.cat==='tool')return 'Tools'
  if(RELICS.includes(id)||['treasure','keepsake'].includes(c?.cat)||includes('keepsake inscription ceramic message monkey_cache',id))return 'Keepsakes'
  if(includes('birch_sap rice wheat gold_wheat tea spring_tea fragrant_rice bamboo_shoot gold_shoot ginger onion yuzu turnip carrot honey nectar wild_honey water salt seaweed clam lotus_root water_nut strawberry apricot prize_fruit persimmon apple gold_apple skyberry shelf_mushroom cloudberry',id))return 'Ingredients'
  if(includes('wood birch_log birch_bark hay wool soft_fleece wax gold_comb flax feather bamboo stone pebble clay river_stone driftwood glass rare_glass mineral reed shell pearl spiral_shell rare_shell ancient_shell',id))return 'Materials'
  return 'Foraging'
}
export function section(id) {
  if(insects[id])return 'Wildlife'
  if(fish[id])return 'Fish'
  if(includes('mushroom moon_fungus chanterelle bonnet shelf_mushroom ring_dust',id)) return 'Fungi'
  if(includes('crystal moon_crystal pebble stone mineral river_stone clay',id))return 'Minerals'
  if(group(id)==='Keepsakes')return 'Relics'
  if(['Lighthouse coast','Harbour and lighthouse','Sandy coast'].includes(art[id]?.zone))return 'Shoreline'
  if(includes('wool soft_fleece honey wild_honey gold_comb wax firefly feather eggshell',id))return 'Wildlife'
  if(Object.values(FORAGE).some(ids=>ids.includes(id)))return 'Seasonal'
  return 'Flora & field'
}
// Use real map names for the old Guide labels. A seasonal entry's art sheet lists
// its season in the zone column, so get its location from the spawn table instead.
const zones = { meadow: 'Windmill Meadow', forest: 'Camphor Forest', terraces: 'Rice farm', village: 'Village', 'Golden Meadow': 'Windmill Meadow', 'Rice terraces': 'Rice farm' }
function habitat(id, source) {
  if (id === 'water') return 'Village well'
  if (id === 'skyseed') return 'Village errands'
  const label = art[id]?.zone
  const zone = ['Spring','Summer','Autumn','Winter'].includes(label) || id === 'berries' || id === 'herbs'
    ? source?.location : label || source?.location
  return zones[zone] || zone
}
export function info(id) {
  if(insects[id])return {...insects[id],where:zones[insects[id].where] || insects[id].where,rare:false,loved:[],actions:[]}
  if(furnishings[id])return {rare:true,where:'Lakeside Museum',when:'',text:'Place this reward in your cottage.',loved:[],actions:['place']}
  const meal=mealPlans.get(id.replace(/_perfect$/,''))
  if(meal&&!catalogue[id])return {rare:false,where:'Cottage stove',when:'',text:meal.purpose,loved:[],actions:['eat']}
  const made=byOutput.get(id)
  if(made&&!catalogue[id])return {rare:false,where:worksite(made.station),when:'',text:made.purpose,loved:[],actions:places.has(id)?['place']:[]}
  const item=catalogue[id], f=fish[id], source=item?.from[0]
  const season=Object.keys(FORAGE).find(k=>FORAGE[k].includes(id))
  const when=f ? [SUMMER_ONLY?'any':f.season,f.time,f.weather==='rain'&&f.time.includes('night')?'during or after rain':f.weather].filter(x=>x!=='any').join(' · ') :
    // The square's bucket and the farm's fruit trees are available all year.
    includes('water persimmon',id)?'All seasons':
    includes('spring_tea gold_shoot catkin eggshell',id)?'Spring':includes('clam seaweed rare_shell pearl rare_glass message',id)?'Low tide':
    includes('moon_fungus moon_crystal ring_dust',id)?'Night':includes('chanterelle blue_lotus',id)?'Rain':
    includes('nectar prize_fruit',id)?'Dry daylight':season || (['shore','base','edge'].includes(source?.condition)?'':source?.condition)
  const rare=item?.actions.includes('donate') || ['rare','legend'].includes(f?.rarity) ||
    includes('sand_dollar white_heather ring_dust gold_apple eggshell silver_leaf chanterelle moon_fungus ancient_seed monkey_cache gold_wheat four_leaf blue_bloom prize_fruit spring_tea fragrant_rice gold_shoot blue_lotus ancient_shell rare_shell rare_glass pearl message keepsake moon_crystal gold_comb soft_fleece',id)
  const note=art[id]?.note
  const text=FISH_TEXT[id]?.desc || (note?.length>15?note:item?.desc)
  return {rare,where:f?.spots.join(' / ') || habitat(id, source) || (item?.recipes.length?'Crafted':'Island'),
    when:when ? when.replaceAll(',',', ').replace(/^./,x=>x.toUpperCase()) : (art[id]?'All seasons':''),text, loved:item?.lovedBy.map(person) || [], actions:places.has(id)?[...new Set([...(item?.actions||[]),'place'])]:item?.actions || []}
}
