import recipes from './islandPlan.json' with {type:'json'}
import {FISH_IDS} from '../game/fishTable.js'

const alias={onigiri:'ball',grilledfish:'grill',acorn_cookie:'cookie',teacup:'cup',honey_persimmon:'hp',pine_tea:'pine',seedpack:'packet',fluff_pillow:'pillow',wool_scarf:'scarf',crystal_lamp:'crylamp',shard_charm:'charm'}
export const planKey=id=>{const base=id.replace(/_perfect$/,'');return alias[base]||base}
export const goals={tart:2,loaf:1,goldbowl:4,hotpot:1,bream:1,springcup:2,satchel:1,pier:3,harbourbowl:2}
export const giftQuests={tart:'jam',satchel:'basket',bream:'mack'}
const byId=new Map(recipes.map(r=>[r.id,r]))
const basic=recipes.filter(r=>!r.gift&&!r.study&&!r.quest)
export function lessons(notify=()=>{},save){
 const known=new Set(),seen=new Set(),counts=new Map()
 const flags=save?.unlocked||{}
 let restoring=true
 for(const r of recipes)if(flags['plan:'+r.id])known.add(r.id)
 for(const id of Object.keys(goals)){
   const prefix='lesson:'+id+':'
   counts.set(id,new Set(Object.keys(flags).filter(k=>flags[k]&&k.startsWith(prefix)).map(k=>k.slice(prefix.length))))
 }
 const award=r=>{
  if(!r||known.has(r.id))return
  known.add(r.id)
  flags['plan:'+r.id]=true
  if(!restoring)notify(r)
 }
 function find(id){
   if(seen.has(id))return
   seen.add(planKey(id));seen.add(id)
   if(FISH_IDS.includes(id))seen.add('fish')
   for(const r of basic)if(!known.has(r.id)&&r.needs.every(([ids])=>[ids].flat().some(i=>seen.has(i))))award(r)
 }
 const book={
  known,seen,find,recipes,
  gift(person,item){
   for(const r of recipes)if(r.gift?.[0]===person&&r.gift[1]===planKey(item))award(r)
  },
  // A donated specimen can be studied at the desk. A fish in a tank
  // is not proof of a release or a koi photo.
  donation(id){if(!FISH_IDS.includes(id))this.study(id)},
  study(id){award(recipes.find(r=>r.study?.[0]===id))},
  count(id){return known.has(id)?goals[id]:counts.get(id)?.size||0},
  progress(id,token){
   if(!counts.has(id)||known.has(id)||token==null)return
   const set=counts.get(id)
   set.add(String(token))
   flags['lesson:'+id+':'+token]=true
   if(set.size>=goals[id])award(byId.get(id))
  },
  catchFish(id,where,period,serial){
   find(id)
   if(where==='lake')this.progress('pier',serial)
   if(id==='catfish'&&period==='evening')this.progress('hotpot',serial)
  }
 }
 if(save){
   for(const source of [save.seen,save.inv,save.personal?.drawer,save.tools])
     for(const [id,value] of Object.entries(source||{}))if(value)find(id)
   for(const [id,record] of Object.entries(save.fish||{}))if(record.count){
     find(id)
   }
   for(const [id,day] of Object.entries(save.museum?.donated||{})){
     if(day!=null)book.donation(id)
   }
   // The bench once took fireflies for its lantern. Anyone who has held one keeps the pattern.
   if(save.seen?.firefly)book.study('firefly')
 }
 restoring=false
 return book
}

// Quiet, shared recipe dots last for this session only. Restored lessons do not fire awards.
const unread = new WeakMap()
export const newPlan = (s,id) => unread.get(s)?.has(id) || false
export const openPlan = (s,id) => unread.get(s)?.delete(id)

// The field and social systems load independently. Whichever registers first
// owns the getter. Rebuild its lesson index only when the save changes.
export function attachFieldBook(G,onLearn){
  if(Object.hasOwn(G,'fieldBook'))return
  let owner,book
  Object.defineProperty(G,'fieldBook',{configurable:true,get(){
    if(owner!==G.s){
      owner=G.s
      const recent=new Set()
      unread.set(owner,recent)
      book=lessons(r=>{recent.add(r.id);onLearn?.(r)},owner)
    }
    return book
  }})
}
