import {galleries,total} from './exhibitions.js'

// Keys are stable save identifiers. Thresholds are always rounded up.
import {rows} from './museumGoods.js'
export const tiers=[25,50,100]
export const goal=(g,p)=>Math.ceil(g.items.length*p/100)
export const collectionSize=galleries.reduce((n,g)=>n+g.items.length,0)
export const collected=s=>galleries.reduce((n,g)=>n+total(s,g),0)
export const prizes=Object.entries(rows).flatMap(([gallery,row])=>row.map(([id,name,art,type,needs],i)=>({id,name,art,type,needs,gallery,percent:gallery==='patron'?100:tiers[i]})))
export const byPrize=id=>prizes.find(p=>p.id===id)
export const earned=(s,p)=>!!s.unlocked['prize:'+p.id]
export const availablePrize=(s,p)=>{
 if(p.gallery==='patron')return collected(s)===collectionSize
 const g=galleries.find(x=>x.id===p.gallery)
 return total(s,g)>=goal(g,p.percent)
}
// Earned but not claimed yet, in one gallery or anywhere.
export const readyPrizes=(s,gallery)=>prizes.filter(p=>(!gallery||p.gallery===gallery)&&!earned(s,p)&&availablePrize(s,p))
export const nextPrize=(s,g)=>prizes.find(p=>p.gallery===g.id&&!availablePrize(s,p))
export const made=(s,p)=>!!s.unlocked['made:'+p.id]
export const ownedPrize=(s,p)=>earned(s,p)&&(!p.needs||made(s,p))
export const equipped=(s,p)=>p.type==='outfit'?s.personal.outfit===p.id:s.unlocked['wear:'+p.type]===p.id
export const canSpend=(s,cost)=>Object.entries(cost).every(([k,n])=>s.inv[k]>=n&&!s.satchel.favourites.includes(k))
function grant(s,p){
 if(p.type==='decor')s.inv['museum_'+p.id]=(s.inv['museum_'+p.id]||0)+1
}
export function claimPrize(s,id){
 const p=byPrize(id)
 if(!p||earned(s,p)||!availablePrize(s,p))return false
 s.unlocked['prize:'+id]=true
 if(!p.needs)grant(s,p)
 return true
}
export function makePrize(s,id){
 const p=byPrize(id)
 if(!p?.needs||!earned(s,p)||!canSpend(s,p.needs)||(p.type!=='decor'&&made(s,p)))return false
 for(const [k,n] of Object.entries(p.needs))if(!(s.inv[k]-=n))delete s.inv[k]
 s.unlocked['made:'+id]=true
 grant(s,p)
 return true
}
export function wearPrize(s,id){
 const p=byPrize(id)
 if(!p||!ownedPrize(s,p)||['decor','plaque'].includes(p.type))return false
 if(p.type==='outfit')s.personal.outfit=equipped(s,p)?'denim':id
 else if(equipped(s,p))delete s.unlocked['wear:'+p.type]
 else s.unlocked['wear:'+p.type]=id
 return true
}
