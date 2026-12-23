import recipes from './islandPlan.json' with {type:'json'}

// IDs of old dishes and gear map to design entries without changing saved stacks.
const alias={onigiri:'ball',grilledfish:'grill',acorn_cookie:'cookie',teacup:'cup',honey_persimmon:'hp',pine_tea:'pine',seedpack:'packet'}
const key=id=>alias[id]||id
export function lessons(notify=()=>{}){
 const known=new Set(),seen=new Set(),counts=new Map()
 const award=r=>{
  if(!r||known.has(r.id))return
  known.add(r.id)
  notify(r)
 }
 const find=id=>{
  seen.add(key(id));seen.add(id)
  for(const r of recipes)if(!r.gift&&!r.study&&!r.quest&&!known.has(r.id)&&r.needs.every(([ids])=>[ids].flat().some(i=>seen.has(i))))award(r)
 }
 const complete=id=>award(recipes.find(r=>r.quest&&r.id===id))
 return {
  known,seen,find,recipes,
  gift(person,item){
   for(const r of recipes)if(r.gift?.[0]===person&&r.gift[1]===key(item))award(r)
  },
  study(id){award(recipes.find(r=>r.study?.[0]===id))},
  // Quest progress is credited only by successful actions, never by opening a prompt.
  progress(id,token){
   const goals={tart:2,loaf:1,goldbowl:4,hotpot:1,bream:1,springcup:2,net:3,satchel:1,pier:3}
   if(!Object.hasOwn(goals,id)||known.has(id)||token==null)return
   if(!counts.has(id))counts.set(id,new Set())
   const set=counts.get(id);set.add(token)
   if(set.size>=goals[id])complete(id)
  },
  catchFish(id,where,period,serial){
   find(id);find('fish')
   this.progress('net',id)
   if(where==='lake')this.progress('pier',serial)
   if(id==='catfish'&&period==='evening')this.progress('hotpot',serial)
  }
 }
}
