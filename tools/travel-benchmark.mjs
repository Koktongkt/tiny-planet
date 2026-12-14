// Offline probe using the existing lockfile. No Rapier imports in the client.
import {createRequire} from 'node:module'
import {Vector3} from 'three'
import {pushOut} from '../src/world/blockers.js'
import {R} from '../src/world.js'
const rapier=createRequire(import.meta.url)('@dimforge/rapier3d-compat')
await rapier.init()
const world=new rapier.World({x:0,y:0,z:0})
const control=world.createCharacterController(.001)
const actor=world.createCollider(rapier.ColliderDesc.capsule(.12,.065).setTranslation(0,.19,0))
const list=[]
for(let i=0;i<12;i++){
  const x=.17+i*.3
  list.push({n:new Vector3(Math.sin(x/R),Math.cos(x/R),0),r:.1/R})
  world.createCollider(rapier.ColliderDesc.cylinder(.3,.1).setTranslation(x,.2,0))
}
world.step()
const target=new Vector3(),delta={x:.01,y:0,z:0}
const opts={list,pad:.065,who:'villager'}
function custom(){
  target.set(Math.sin(.01/R),Math.cos(.01/R),0)
  pushOut(target,opts)
  return target.x*R
}
function sweep(){
  control.computeColliderMovement(actor,delta)
  return control.computedMovement().x
}
for(const run of [custom,sweep]){
  const samples=[]
  for(let j=0;j<12;j++){
    const start=performance.now()
    for(let i=0;i<2400;i++)run()
    if(j>1)samples.push((performance.now()-start)/100)
  }
  console.log(run.name,run(),'units;',samples.sort((a,b)=>a-b)[5],'ms per 24 queries')
}
world.free()
