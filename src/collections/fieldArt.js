import {Builder,mkOutline} from '../props/kit.js'
import {makeFind,studies} from './finds.js'
import {fieldAsset,bakeField} from './fieldSet.js'
import {memory} from '../memory/index.js'
const ink=mkOutline(.00135,'#4a3a35')
const bank=new Set(['shell','driftwood','clay','reed'])
const rocks=new Set(['crystal','stone','glowmoss','coin','shard'])
const plant=new Set(['wheat','gold_wheat','clover','flax','four_leaf','strawberry','ginger','onion','camphor','blue_bloom','spring_tea','fragrant_rice','herbs','flower','tea','rice','bamboo','bamboo_shoot','gold_shoot','reed','catkin','fluff','sunflower','snowdrop'])
const sizes={wheat:2.65,gold_wheat:2.72,flax:2.25,clover:2.1,strawberry:2.2,lotus:2.12,blue_lotus:2.18,bamboo_shoot:2.18,gold_shoot:2.16,onion:2.04,wood:1.44,driftwood:1.65,acorn:1.28,berries:1.77,mushroom:1.46,rice:1.96,reed:2.05,flower:2.24,herbs:2.3,fluff:2.34,bamboo:2.05,tea:1.84,firefly:.54,coin:1.08}
function base(item){
 const k=new Builder({},{lo:true,keepIndices:memory.active}),sand=bank.has(item),stone=rocks.has(item)
 const ball=(p,s,c)=>k.ball(s,p,c,{lo:true,out:false})
 if(item==='berries'){
  k.stick([.005,.092],[.006,.136,0],'#608641',{rot:[0,0,.16],out:false})
  k.leaf([.003,.158,0],.045,1.4,.46,'#8ebe55',{out:false})
  for(let i=0;i<8;i++){
   const a=i*2.4
   ball([Math.sin(a)*.072,.056+i%3*.021,Math.cos(a)*.061],[.065,.068,.067],['#46793f','#649342','#83ad49'][i%3])
   if(i%2===0)k.leaf([Math.sin(a)*.062,.116,Math.cos(a)*.05],.064,a,.7,'#a3c754',{out:false})
  }
 }else if(item==='rice'||item==='bamboo'||item==='reed'){
  for(let i=0;i<7;i++)k.stick([.004,.048+i%3*.012],[Math.sin(i)*.037,.017,Math.cos(i)*.036],item==='rice'||item==='bamboo'?'#be9641':'#749841',{rot:[0,0,Math.cos(i)*.27],out:false})
 }else if(plant.has(item)){
  k.clump([0,.004,0],6,.067,{name:'#508141',alt:'#92bc55',out:false})
 }else if(item!=='firefly'){
  for(let i=0;i<5;i++){
   const a=i*2.4,r=.045+i*.009
   ball([r*Math.sin(a),.002,r*Math.cos(a)],[.014+i*.002,.008+i*.002,.02],sand?['#cb9e74','#f2d498'][i%2]:stone?['#86898c','#b4aa98'][i%2]:['#668e3d','#9ba953'][i%2])
  }
  if(!sand&&!stone)k.clump([-.062,.004,-.032],4,.052,{out:false})
 }
 if(item!=='firefly')k.shadow(.245,.175,[0,.008,0])
 return bakeField(k,ink)
}
function buildFind(item,original){
 const find=original?makeFind(item):fieldAsset(item,false,memory.active)
 find.scale.multiplyScalar(sizes[item]||1.52)
 find.position.y=item==='firefly'?.16:item==='berries'?.037:item==='rice'?.019:.004
 find.traverse(o=>{if(o.isMesh&&!o.userData.outline)o.receiveShadow=true})
 return find
}
function bytes(group){
 let n=0
 if(group)for(const {geometry:g} of group.children){
  n+=g.index?.array.byteLength||0
  for(const k in g.attributes)n+=g.attributes[k].array.byteLength
 }
 return n
}
// Only the walking field holds unused templates. No poses, meshes attached
// to the scene, or pickup state are shared between placements.
const MAX_SPARE=1152*1024, KEEP_MS=2500
export function artBank(onWork,nearby=false){
 // Remember only item IDs until the next real loan. If a speculative build
 // expires or cannot fit, never rebuild it every frame at the same boundary.
 const models=new Map(),spare=new Map(),attempted=new Set()
 let held=0,next=null,pending=null,prepared=0
 function take(item,m){
  if(spare.delete(item)){
   held-=m.bytes
   if(m.prepared)prepared--
  }
 }
 function retire(item,m){
  take(item,m)
  // The eight original studies belong to the shared prop kit.
  if(m.base)for(const child of m.base.children)child.geometry.dispose()
  if(!m.original)for(const child of m.find.children)child.geometry.dispose()
  models.delete(item)
 }
 function park(item,m,warm){
  if(!nearby){retire(item,m);return}
  m.bytes=(m.original?0:bytes(m.find))+bytes(m.base)
  if(m.bytes>MAX_SPARE){retire(item,m);return}
  m.prepared=warm
  if(warm)prepared++
  m.until=performance.now()+KEEP_MS
  spare.set(item,m)
  held+=m.bytes
  // Give an approaching find priority over one we just left behind.
  if(spare.size>2||held>MAX_SPARE){
   for(const [key,idle] of spare)if(!idle.prepared){
    retire(key,idle)
    if(spare.size<=2&&held<=MAX_SPARE)return
   }
   for(const [key,idle] of spare){
    retire(key,idle)
    if(spare.size<=2&&held<=MAX_SPARE)return
   }
  }
 }
 function model(item,warm){
  const report=onWork||(nearby&&globalThis.__walkFieldWork)
  const start=report&&performance.now()
  let m=models.get(item)
  const cold=!m,built=!m?.base
  if(!m){
   const original=!!studies[item]
   m={find:buildFind(item,original),original,users:0}
   models.set(item,m)
  }else take(item,m)
  // A cold approach can use two idle turns. An actual borrower always
  // completes any missing parts synchronously before the same frame draws.
  if(!m.base&&(!warm||!cold))m.base=base(item)
  if(report)report(item,warm?'prepare':'borrow',performance.now()-start,built)
  return m
 }
 function prepare(deadline){
  pending=null
  const item=next
  next=null
  if(!item||document.hidden||deadline.timeRemaining()<8||!needs(item))return
  attempted.add(item)
  park(item,model(item,true),true)
 }
 function needs(item){
  // Shared studies stay with the world once made. Only a real placement
  // should create one, since a wrong turn cannot retire its geometry.
  if(studies[item])return false
  const m=models.get(item)
  return m?!m.base:prepared<2&&!attempted.has(item)
 }
 function clear(){
  if(pending!=null)globalThis.cancelIdleCallback(pending)
  pending=next=null
  const n=held
  for(const [item,m] of spare)retire(item,m)
  return n
 }
 const unregister=nearby&&memory.onTrim(models,phase=>phase==='expired'?clear():0)
 return {
  needs,
  approach(item){
   if(spare.size){
    const now=performance.now()
    for(const [key,m] of spare){
     if(now<m.until)break
     retire(key,m)
    }
   }
   next=item
   if(item&&pending==null)pending=globalThis.requestIdleCallback(prepare)
  },
  borrow(item){
   attempted.delete(item)
   const m=model(item,false)
   m.users++
   return {find:m.find.clone(),base:m.base.clone(),soft:plant.has(item)||item==='berries'}
  },
  release(item,r){
   if(!r.find)return
   r.find.removeFromParent()
   r.base.removeFromParent()
   r.find=r.base=null
   const m=models.get(item)
   if(m&&!--m.users)park(item,m,false)
  },
  dispose(){
   if(unregister)unregister()
   clear()
   attempted.clear()
   for(const [item,m] of models)retire(item,m)
  }
 }
}
