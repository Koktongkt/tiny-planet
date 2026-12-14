import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {terrainSupport} from '../../src/physics/support.js'
import {familyFrame} from '../../src/animation/familyContact.js'
import {familyStop,familyAction} from '../../src/npc/yuiFamily.js'
import {yardSpots} from '../../src/world/farmYard.js'
import {scarecrowWorkSpot,scarecrowSite} from '../../src/world/millLayout.js'
import {R,height} from '../../src/world.js'

test('unequal scale and bank give independent foot and cane support',()=>{
  const g=terrainSupport((d,x)=>d*.2-x*.12,{x:.8,y:.5,z:.7},.04)
  g.distance=1.6
  assert.ok(Math.abs(g.height(.1,.04)-(.014-.00384)/.5)<1e-10)
  assert.ok(g.height(.1,-.095)>g.height(.1,-.04))
  assert.ok(Math.abs(g.pitch(.1)-(-Math.atan(.28)))<1e-10)
  assert.ok(Math.abs(g.roll(.1,.04)+Math.atan(.192))<1e-10)
})
const feet=n=>n.clone().multiplyScalar(R+height(n)+.005)
for(const [i,spot] of [...yardSpots.nursery,{n:scarecrowWorkSpot,at:scarecrowSite}].entries()){
  test('paired contact and interruption at farm stop '+i,()=>{
    const parent={key:i===2?'farmer':'farm wife',w:{},st:{},n:spot.n,farmStop:{...spot,act:i===2?'repairScarecrow':'pullSeedlings'}}
    const local={}
    const stop=familyStop(local,[parent],'day',0,1)
    const child={n:stop.n,st:{},w:{}}
    const frame=familyFrame()
    const a=feet(child.n), b=feet(parent.n)
    const mat=frame(a,b)
    assert.ok(mat)
    assert.ok(new Vector3(-.149,0,0).applyMatrix4(mat).distanceTo(a)<.008)
    assert.ok(new Vector3(.149,0,0).applyMatrix4(mat).distanceTo(b)<.008)
    assert.equal(frame(a.clone().multiplyScalar(1.02),b),null)
    familyAction(child,stop,local,[parent],1,.1,false)
    assert.ok(child.st.familyLink)
    assert.equal(child.st.familyLink,parent.st.familyLink)
    parent.w.talking=true
    familyAction(child,stop,local,[parent],2,.1,false)
    assert.equal(child.st.familyLink,null)
    assert.equal(parent.st.familyLink,null)
    assert.equal(parent.familyCue,null)
  })
}
