import {Builder,mkOutline} from '../props/kit.js'
import {makeFind,studies} from './finds.js'
import {fieldAsset} from './fieldSet.js'
const ink=mkOutline(.00135,'#4a3a35')
const bank=new Set(['shell','driftwood','clay','reed'])
const rocks=new Set(['crystal','stone','glowmoss','coin','shard'])
const plant=new Set(['wheat','gold_wheat','clover','flax','four_leaf','strawberry','ginger','onion','camphor','blue_bloom','spring_tea','fragrant_rice','herbs','flower','tea','rice','bamboo','bamboo_shoot','gold_shoot','reed','catkin','fluff','sunflower','snowdrop'])
const sizes={wheat:2.65,gold_wheat:2.72,flax:2.25,clover:2.1,strawberry:2.2,lotus:2.12,blue_lotus:2.18,bamboo_shoot:2.18,gold_shoot:2.16,onion:2.04,wood:1.44,driftwood:1.65,acorn:1.28,berries:1.77,mushroom:1.46,rice:1.96,reed:2.05,flower:2.24,herbs:2.3,fluff:2.34,bamboo:2.05,tea:1.84,firefly:.54,coin:1.08}
function base(item){
 const k=new Builder({},{lo:true}),sand=bank.has(item),stone=rocks.has(item)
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
 return k.bake(null,{shadow:false,outlineMaterial:ink})
}
export function artBank(){
 const models=new Map()
 function retire(item,m){
   // The eight original studies belong to the shared prop kit.
   for(const child of m.base.children)child.geometry.dispose()
   if(!m.original)for(const child of m.find.children)child.geometry.dispose()
   models.delete(item)
 }
 return {
  borrow(item){
   if(!models.has(item)){
    const original=!!studies[item],find=original?makeFind(item):fieldAsset(item)
    const size=sizes[item]||1.52
    find.scale.multiplyScalar(size)
    find.position.y=item==='firefly'?.16:item==='berries'?.037:item==='rice'?.019:.004
    find.traverse(o=>{if(o.isMesh&&!o.userData.outline)o.receiveShadow=true})
    models.set(item,{find,base:base(item),original,users:0})
   }
   const m=models.get(item)
   m.users++
   return {find:m.find.clone(),base:m.base.clone(),soft:plant.has(item)||item==='berries'}
  },
  release(item,r){
   if(!r.find)return
   r.find.removeFromParent()
   r.base.removeFromParent()
   r.find=r.base=null
   const m=models.get(item)
   if(m&&!--m.users)retire(item,m)
  },
  dispose(){
   for(const [item,m] of models)retire(item,m)
  }
 }
}
