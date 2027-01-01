// Registered with the playable field. Only materials in the bag are spent.
import { noteActivity } from '../talk/state.js'
import { NEAR } from '../game/near.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { ITEMS } from '../game/items.js'
import { MILL_TABLE } from '../world/meadowLayout.js'
import { TABLE,pt } from '../beefarm/layout.js'
import { R,height } from '../world.js'
import { emit,setPanel } from '../game/store.js'
import { projects,benchStations,millStations as mill,apiaryStations as apiary,output,places,byOutput } from './projects.js'
import { model,release } from './stage.js'

import {registerMeals,dishFor} from '../kitchen/meals.js'
import { dishOf,standing } from './ready.js'

export function registerWorkshop(G,L){
  const removeMeals=registerMeals(ITEMS)
  const created=[]
  for(const p of projects){
    const k=output(p.id)
    if(ITEMS[k])continue
    ITEMS[k]={name:p.name,cat:places.has(k)?'decor':p.category==='Tools & equipment'?'tool':'keepsake',desc:p.purpose}
    created.push(k)
  }
  const outside=(n,stations,id,label,icon)=>({pos:n.clone().multiplyScalar(R+height(n)),stations,id,label,icon})
  const sites=[outside(MILL_TABLE.n,mill,'flour','the mill','wheat'),outside(pt(TABLE.x,TABLE.y),apiary,'syrup','the apiary','honey')]
  // The home bench is the one place to make things: crafting and simple cooking share its menu.
  const home={pos:L.bench.pos,stations:benchStations,id:'bench'}
  const open=(site,id,go=0)=>{G.ui.making={id:id||site.id,stations:site.stations,list:!id,go};setPanel('workshop')}
  const near=({consider,pp})=>{
    for(const site of sites){
      const d=pp.distanceTo(site.pos)
      if(d<.66)consider({kind:'ext',id:'make-'+site.id,verb:'Make at',name:site.label,icon:site.icon,
        at:atPlanet(site.pos,.39),act:()=>open(site)},d,.66)
    }
  }
  NEAR.add(near)
  const cache=new Map()
  const siteHere=()=>sites.find(p=>'make-'+p.id===G.near?.id)||(G.near?.kind==='bench'?home:{stations:[],id:'bench'})
  const stoveHere=()=>G.near?.id?.startsWith?.('stove')===true&&G.near.id!=='stove-log'
  G.making={
    bench:()=>open(home),
    // `go` starts that many straight away: the recipe page already asked how many.
    cookbook(id,atStove=stoveHere(),go=0){
      G.ui.kitchen={id:id||'soup',atStove,atBench:G.near?.kind==='bench',list:!id,go}
      setPanel('kitchen')
    },
    browse(id,go=0){open(siteHere(),id,go)},
    standing:id=>standing(G.s,id,{atStove:stoveHere(),atBench:G.near?.kind==='bench',stations:siteHere().stations}),
    make(id,go=0){
      if(dishOf(id))this.cookbook(dishOf(id).id,stoveHere(),go)
      else this.browse(id,go)
    },
    // From the journal's record of a recipe to the page that makes it.
    recipe(r){
      const dish=dishFor(({jam_sky:'skyjam',soup_veg:'veg'})[r.id]||r.makes)
      if(dish)this.cookbook(dish.id)
      else this.browse(byOutput.get(r.makes)?.id)
    },
    object(item){
      if(!places.has(item))return null
      if(!cache.has(item)){
        const p=byOutput.get(item)
        const size=['bench','table','shelf','case','quilt','rug','curtain'].includes(p.id)?.35:.2
        cache.set(item,model(p.id,size))
      }
      return cache.get(item).clone()
    },
    complete(p){noteActivity('craft',p.name.toLowerCase());G.fieldBook.find(p.id);G.onActivity?.('craft');emit()}
  }
  return ()=>{
    NEAR.delete(near)
    delete G.making
    removeMeals()
    for(const k of created)delete ITEMS[k]
    for(const g of cache.values())release(g)
  }
}
