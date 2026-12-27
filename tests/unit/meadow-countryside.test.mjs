import './_dom-stub.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {Matrix4,Quaternion} from 'three'
import {countryside} from '../../src/world/countryside.js'
import {compose} from '../../src/props/kit.js'
import {R,pathDir} from '../../src/world.js'
import {COUNTRYSIDE,MEADOW_PATHS,MILL_APPROACH,MILL_WALK,HOLLOWS,KITE_STAKE,MILL_BENCH,pathGrass,yardWear,millYard,inField} from '../../src/world/meadowLayout.js'
import {perchOf} from '../../src/meadow/meadowHomes.js'
import {rounds} from '../../src/npc/millFamily.js'
import {BLOCKERS,addBlockers,depth} from '../../src/world/blockers.js'

addBlockers('countryside',COUNTRYSIDE)
const fixtures=BLOCKERS.filter(b=>b.kind==='countryside')
test('countryside leaves the road, trail centres, yard and rest spots open',()=>{
  const road=Array.from({length:460},(_,i)=>pathDir(4.18+i*.0032))
  assert.deepEqual(fixtures.map(b=>b.what),['millSign','kiteSign','millHay','ridgeHay','oldCart'])
  for(const b of fixtures){
    for(const plan of Object.values(rounds))for(const [,a,c] of plan)for(const stop of [a,c])
      assert.ok(depth(b,stop.n,.085)<0,b.what+' '+stop.act)
    for(const n of road)assert.ok(depth(b,n,.32)<0,b.what+' road')
    for(const n of [...Object.values(MEADOW_PATHS).flat(),...MILL_APPROACH,...MILL_WALK])
      assert.ok(depth(b,n,.16)<0,b.what+' path')
    for(const n of [...HOLLOWS,KITE_STAKE,MILL_BENCH.n])assert.ok(depth(b,n,.52)<0,b.what+' rest')
  }
})
test('grass stays low on trails, mill approach meets the road and the yard',()=>{
  for(const path of Object.values(MEADOW_PATHS)){
    for(const n of path){
      assert.ok(pathGrass(n)<=.35)
    }
  }
  assert.ok(MILL_APPROACH[0].angleTo(pathDir(4.68))*R<.06)
  for(const n of MILL_APPROACH)assert.ok(yardWear(n)>.9 && pathGrass(n)===0)
  assert.ok(MILL_APPROACH.at(-1).angleTo(MILL_WALK[3])*R<.01)
})
test('new paths and scenery affect less than a fifth of the meadow',()=>{
  let total=0,changed=0
  for(let x=-8.5;x<=8.5;x+=.15)for(let y=-8.5;y<=8.5;y+=.15){
    const {n}=millYard(x,y)
    if(!inField(n))continue
    total++
    if(pathGrass(n)<1 || fixtures.some(b=>depth(b,n,.2)>0))changed++
  }
  assert.ok(changed/total<.2,changed/total)
})

test('soft trails retain grass and the three resting hollows stay clear of props',()=>{
  assert.equal(HOLLOWS.length,3)
  for(const path of Object.values(MEADOW_PATHS)){
    const mid=path[Math.floor(path.length/2)]
    assert.ok(pathGrass(mid)>.3 && pathGrass(mid)<.4)
  }
})
test('rolled bales, cart and signs share one finite scenery batch',()=>{
  const frame=({n,fwd})=>({position:n.clone().multiplyScalar(R),
    quaternion:new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(n.clone().cross(fwd),n,fwd))})
  const group=compose(k=>countryside(k,frame))
  let calls=0,triangles=0
  group.traverse(o=>{
    if(!o.isMesh)return
    calls++
    const g=o.geometry
    assert.ok(g.attributes.position.array.every(Number.isFinite))
    triangles+=(g.index?.count??g.attributes.position.count)/3
  })
  assert.ok(calls>0 && calls<=3,calls)
  assert.ok(triangles<30000,triangles)
})
test('a bird lands on top of the hay, not inside the stack or between two bales',()=>{
  // countryside.js: the middles of the bales, across and up, .166 in radius
  const piles={millHay:[[-.174,.153],[.174,.153],[0,.435]],ridgeHay:[[-.174,.153],[.174,.153]]}
  for(const [what,bales] of Object.entries(piles)){
    const b=COUNTRYSIDE.find(c=>c.what===what),{n,lift}=perchOf(what)
    const across=n.clone().sub(b.n).dot(b.n.clone().cross(b.fwd))*R
    const near=Math.min(...bales.map(([x,y])=>Math.hypot(across-x,lift-y)-.166))
    assert.ok(Math.abs(near)<.005,what+' '+near)
  }
})
