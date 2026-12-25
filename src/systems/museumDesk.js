import {DONATABLE,donate} from './collection.js'
import {galleries,seasonFor} from './exhibitions.js'
import {SUMMER_ONLY} from './seasonMode.js'
import {FISH_IDS} from '../game/fishTable.js'

export const originals=[...new Set([...DONATABLE,...galleries.filter(g=>!['water','life'].includes(g.id)).flatMap(g=>g.items)])]
export const eligible=(s,id)=>originals.includes(id)&&s.museum.donated[id]==null&&s.inv[id]>0&&!s.satchel.favourites.includes(id)
export const offers=s=>originals.filter(id=>eligible(s,id))
export function handOver(s,id,give){
 return eligible(s,id)&&!!give(id)
}
// One of everything he can take. Returns the ids that were really handed over.
export const giveAll=(s,give)=>offers(s).filter(id=>handOver(s,id,give))
export function acceptOriginal(s,id){
 if(!eligible(s,id))return false
 if(DONATABLE.includes(id))return donate(s.museum,id,s.inv,s.day)
 if(!--s.inv[id])delete s.inv[id]
 s.museum.donated[id]=s.day
 return true
}
// The summer lock and field-review-only sources would otherwise block completion.
// Trade local material for a physical specimen. Never create fish or sightings.
const trades={ceramic:'clay',inscription:'shard',mineral:'stone',moon_crystal:'crystal',pebble:'stone',river_stone:'clay',camphor:'wood',silver_leaf:'pinecone',clover:'herbs',lotus:'reed',blue_lotus:'moonleaf',spiral_shell:'shell',rare_shell:'shell',clam:'shell',seaweed:'reed',glass:'driftwood',rare_glass:'driftwood',pearl:'shell'}
export function tradeCost(s,id){
 if(!originals.includes(id)||FISH_IDS.includes(id)||s.museum.donated[id]!=null||s.inv[id]>0||s.personal.drawer[id]>0)return null
 const item=SUMMER_ONLY&&seasonFor(id)&&seasonFor(id)!=='summer'?'flower':trades[id]
 return item?[item,2]:null
}
export function exchange(s,id){
 const cost=tradeCost(s,id)
 if(!cost||!(s.inv[cost[0]]>=cost[1])||s.satchel.favourites.includes(cost[0]))return false
 if(!(s.inv[cost[0]]-=cost[1]))delete s.inv[cost[0]]
 s.inv[id]=1
 if(s.satchel.first[id]==null)s.satchel.first[id]=s.day
 s.seen[id]=true
 return true
}
