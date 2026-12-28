import plans from '../collections/islandPlan.json' with {type:'json'}
import { recordGain } from '../ui/bag/records.js'
// Birch planks are the same wooden plank, sawn from a birch log instead of branches.
export const output = id=>({birch_board:'board',packet:'seedpack',pillow:'fluff_pillow',scarf:'wool_scarf',crylamp:'crystal_lamp',charm:'shard_charm'})[id]||id
export const projects=plans.filter(r=>!['Meals & snacks','Drinks'].includes(r.category))
export const stations=[...new Set(projects.map(p=>p.station))]
// These station names are techniques grouped into three physical menus.
export const millStations=['Windmill','Mill worktable','Spinning wheel','Sawmill']
export const apiaryStations=['Apiary table']
export const benchStations=stations.filter(k=>!millStations.includes(k)&&!apiaryStations.includes(k))
export function worksite(station){
  if(millStations.includes(station))return 'the meadow mill table'
  if(apiaryStations.includes(station))return 'the apiary table'
  return 'the bench by your home'
}
// No longer made, but a save that owns one keeps it, with its name, picture and page.
// The landing net went with the net in fishing (KT, 26 Dec 2026).
export const retired=[{id:'net',name:'Landing net',category:'Tools & equipment',station:'Tackle bench',purpose:'A keepsake from her first days of fishing.'}]
// Where two patterns make one thing, the first is its own page.
export const byOutput=new Map([...projects,...retired].reverse().map(p=>[output(p.id),p]))
export const furnishings=projects.filter(p=>p.category==='Furniture & decor')
export const places=new Set(furnishings.map(p=>output(p.id)))
export function learned(s,r){
  if(s.unlocked['plan:'+r.id])return true
  if(r.study||r.gift||r.quest)return false
  return r.needs.every(([id])=>s.seen[output(id)]||s.inv[output(id)]>0)
}
export function check(s,r,location){
  if(!projects.includes(r))return 'Unknown project'
  if(location!==r.station)return 'Visit '+r.station
  if(!learned(s,r))return 'Pattern locked'
  if(s.tools[r.id])return 'Already owned'
  if(!r.needs.every(([id,n])=>Number.isSafeInteger(s.inv[output(id)])&&s.inv[output(id)]>=n))return 'Missing materials'
  return ''
}
// Tools are owned once. Everything else can be made in a batch.
export const single=r=>r.category==='Tools & equipment'&&r.id!=='basket'
export function most(s,r){
  const n=Math.min(...r.needs.map(([id,need])=>Math.floor((s.inv[output(id)]||0)/need)))
  return single(r)?Math.min(1,n):n
}
// Commit only at the end of the puff reveal. Recheck all materials on hand.
export function finish(s,r,location,batch=1){
  if(check(s,r,location)||!Number.isSafeInteger(batch)||batch<1||batch>most(s,r))return false
  const id=output(r.id)
  for(const [key,n] of r.needs){
    const k=output(key)
    s.inv[k]-=n*batch
    if(!s.inv[k])delete s.inv[k]
  }
  if(single(r))s.tools[id]=true
  else s.inv[id]=(s.inv[id]||0)+batch
  recordGain(s,id)
  s.seen[id]=true
  s.crafted+=batch
  return true
}
