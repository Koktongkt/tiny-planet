import {optionsFor} from '../game/fishStock.js'
import plans from '../collections/islandPlan.json' with {type:'json'}
import {recordGain} from '../ui/bag/records.js'
import {resolveCook} from '../game/cook/logic.js'
import {notePerfect} from '../systems/perfectLog.js'
import {FOOD,BUFFS,eat} from '../systems/buffs.js'
import {RESTORE,eatRestore} from '../systems/energy.js'

const keys={ball:'onigiri',grill:'grilledfish',cookie:'acorn_cookie',hp:'honey_persimmon',cup:'teacup',pine:'pine_tea'}
const has=(ids,id)=>ids.split(' ').includes(id)
function method(r){
  const k=r.id
  if(r.station==='Bakery oven')return 'Bake'
  if(r.category==='Drinks')return has('iced berrycup apricup skyjuice redcup applecup',k)?'Chill':'Brew'
  if(has('grill fritter ayuplate charplate stir toast pancakes shelf_grill pine_nuts',k))return 'Sear'
  if(has('cookie mochi ball dumpling',k))return 'Shape'
  if(k==='hp')return 'Drizzle'
  return 'Simmer'
}
export const meals=plans.filter(r=>['Meals & snacks','Drinks'].includes(r.category)).map(r=>({
  ...r,makes:keys[r.id]||r.id,method:method(r),drink:r.category==='Drinks'
}))
export const menu=new Map(meals.map(r=>[r.makes,r]))
export const dishFor=id=>menu.get(id?.replace(/_perfect$/,''))
export const cold=r=>['Chill','Drizzle'].includes(r.method)
export function steps(r){
  const m=r.method,k=r.id
  const prep=has('baked_apple applecup apple_jam shelf_grill mushroom_pie',k)?'Slice':m==='Bake'||has('dumpling cookie mochi',k)?'Knead':k==='pancakes'?'Stir':k==='clam_chowder'?'Chop':k==='ball'?'Shape rice':has('veg stir carp hotpot',k)?'Chop':
    has('hp toast yuzucup apricup gingercup',k)?'Slice':has('cup matcha wildcup',k)?'Grind':m==='Sear'?'Season':'Rinse'
  const action=({Simmer:'Stir',Bake:'Bake',Brew:'Brew',Chill:'Mix',Sear:has('grill ayuplate charplate shelf_grill',k)?'Grill':'Flip',Shape:'Press',Drizzle:'Drizzle'})[m]
  return ['Lay out',prep,action,r.drink?'Pour':m==='Bake'?'Lift out':has('mochi hp',k)?'Finish':'Garnish','Serve']
}
// Only register the additional stacks during a kitchen session in the review world.
export function registerMeals(items){
  const undo=[]
  function define(table,key,value){
    if(Object.hasOwn(table,key))return
    table[key]=value
    undo.push(()=>delete table[key])
  }
  for(const r of meals){
    const id=r.makes
    const boost=has('fritter ball grill ayuplate charplate mack toast stir iced porridge noodles',r.id)?'swift':
      has('jam skyjam tart loaf matcha skyjuice redcup pearice goldbowl bream',r.id)?'lucky':'cozy'
    define(FOOD,id,[boost,r.drink?120:150])
    define(RESTORE,id,r.drink?20:r.method==='Bake'?30:32)
    define(items,id,{name:r.name,cat:'food',desc:r.purpose})
    define(items,id+'_perfect',{name:'Perfect '+r.name,cat:'food',desc:r.purpose,base:id,perfect:true})
  }
  return ()=>undo.reverse().forEach(fn=>fn())
}
export function benefit(id){
  const base=dishFor(id)?.makes
  const f=FOOD[base]
  return f?{...BUFFS[f[0]],duration:f[1],energy:eatRestore(0,id)}:null
}
export function ingredients(s,r){
  return r.needs.map(([ids,need])=>{
    const options=optionsFor(ids).filter(id=>ids!=='fish'||!s.satchel.favourites.includes(id))
    const have=options.reduce((n,k)=>n+(s.inv[k]||0),0)
    return {options,need,have,fish:ids==='fish',id:options.find(k=>s.inv[k])||options[0]||'fish'}
  })
}
export function learnedMeal(s,r){
  if(s.unlocked['plan:'+r.id])return true
  if(r.gift||r.study||r.quest)return false
  return ingredients(s,r).every(row=>row.options.some(id=>s.seen[id]||s.inv[id]>0))
}
// The bench outside always managed these with a camp kettle. The rest need the stove or the oven.
const simple=new Set('ball soup jam skyjam veg cup cookie pine hp'.split(' '))
export const cooksHere=(r,{atStove=false,atBench=false}={})=>!!(atStove||(atBench&&simple.has(r.id)))
export function blocked(s,r,{sample=false,atStove=true,atBench=false}={}){
  if(!meals.includes(r))return 'Unknown recipe'
  if(!sample&&!learnedMeal(s,r))return 'Recipe locked'
  if(!cooksHere(r,{atStove,atBench}))return 'Visit the stove'
  if(ingredients(s,r).some(x=>x.have<x.need))return 'Missing ingredients'
  return ''
}
// Pay for one dish out of a copy of the bag. Rows can share an ingredient, so count them together.
function debitFor(s,r,batch){
  const debit={}
  for(const {options,need} of ingredients(s,r)){
    let left=need*batch
    for(const k of options){
      const n=s.inv[k]||0
      if(!Number.isSafeInteger(n)||n<0)return null
      const take=Math.min(n-(debit[k]||0),left)
      if(take>0){debit[k]=(debit[k]||0)+take;left-=take}
    }
    if(left)return null
  }
  return debit
}
/** how many portions the bag has ingredients for */
export function portions(s,r){
  let n=Math.min(...ingredients(s,r).map(row=>Math.floor(row.have/row.need)))
  while(n>0&&!debitFor(s,r,n))n--
  return n
}
/** one timed cook makes the whole batch, so a well-timed taste makes every portion perfect */
export function beginMeal(s,r,access={},batch=1){
  if(blocked(s,r,access)||!Number.isSafeInteger(batch)||batch<1||batch>portions(s,r))return null
  let active=true
  const auto=s.settings.autoCook===true
  return {
    auto,batch,
    cancel(){active=false},
    finish({perfect=false,skip=false}={}){
      if(!active)return null
      active=false
      if(blocked(s,r,access))return null
      const debit=debitFor(s,r,batch)
      if(!debit)return null
      for(const [key,count] of Object.entries(debit)){
        s.inv[key]-=count
        if(!s.inv[key])delete s.inv[key]
      }
      const result=resolveCook(r,{perfect,via:auto?'auto':skip?'skip':'play'})
      const id=result.item
      s.inv[id]=(s.inv[id]||0)+batch
      recordGain(s,id)
      s.seen[id]=true
      s.seen[r.makes]=true
      s.crafted+=batch
      if(result.perfect)notePerfect(s,id,s.day)
      return result
    }
  }
}
export function eatSample(s,id,now){
  if(!dishFor(id)||!(s.inv[id]>0)||!FOOD[dishFor(id).makes])return false
  if(!--s.inv[id])delete s.inv[id]
  s.energy=eatRestore(s.energy,id)
  return eat(s.buffs,id,now)
}
