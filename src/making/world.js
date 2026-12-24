// Registered only for the isolated field review. Only materials in the bag are spent.
import { NEAR } from '../game/near.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { ITEMS } from '../game/items.js'
import { MILL_TABLE } from '../world/meadowLayout.js'
import { TABLE,pt } from '../beefarm/layout.js'
import { R,height } from '../world.js'
import { emit,setPanel } from '../game/store.js'
import { projects,stations,output,places,byOutput } from './projects.js'
import { model,release } from './stage.js'

import {registerMeals} from '../kitchen/meals.js'

const mill=['Windmill','Mill worktable','Spinning wheel','Sawmill']
const apiary=['Apiary table']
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
  const home={pos:L.bench.pos,stations:stations.filter(k=>!mill.includes(k)&&!apiary.includes(k)),id:'bench'}
  const open=(site,id)=>{G.ui.making={id:id||site.id,stations:site.stations};setPanel('workshop')}
  const near=({consider,pp})=>{
    for(const site of sites){
      const d=pp.distanceTo(site.pos)
      if(d<.66)consider({kind:'ext',id:'make-'+site.id,verb:'Make at',name:site.label,icon:site.icon,
        at:atPlanet(site.pos,.39),act:()=>open(site)},d,.66)
    }
  }
  NEAR.add(near)
  const cache=new Map()
  G.making={
    alt:{verb:'Workshop',key:'F',icon:'basket',act:()=>open(home)},
    cookbook(id='soup',atStove=G.near?.id?.startsWith?.('stove')===true){
      G.ui.kitchen={id,atStove}
      setPanel('kitchen')
    },
    browse(id){
      const site=sites.find(p=>'make-'+p.id===G.near?.id)||(G.near?.kind==='bench'?home:{stations:[],id:'bench'})
      open(site,id)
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
    complete(p){G.fieldBook.find(p.id);G.onActivity?.('craft');emit()}
  }
  return ()=>{
    NEAR.delete(near)
    delete G.making
    removeMeals()
    for(const k of created)delete ITEMS[k]
    for(const g of cache.values())release(g)
  }
}
