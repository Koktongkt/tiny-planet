import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3} from 'three'
globalThis.location={search:'?coast=D'}
const {R,height,SEA_W}=await import('../../src/world.js')
const {fishingBoat}=await import('../../src/world/fishingFleet.js')
const {compose,makeProp}=await import('../../src/props/kit.js')
const {hangingSign,pennants}=await import('../../src/world/wharfGoods.js')
const {coastGarden,coastTrees,stalls,cottages,boats,crossing,east,half,deckLevel,harbourPath,coastPosts}=await import('../../src/world/harbourPlan.js')
const {BLOCKERS,depth,addBlockers}=await import('../../src/world/blockers.js')
const {railOff}=await import('../../src/world/railway.js')
const goods=coastGarden.filter(o=>o.id.startsWith('quay-'))
addBlockers('props',[...coastGarden,...coastTrees.map(({n})=>({n,r:.14/R})),...stalls,...cottages,...coastPosts])
function bounds(group){
  const box=new Box3().setFromObject(group)
  assert.ok(!box.isEmpty())
  for(const mesh of group.children)for(const attr of Object.values(mesh.geometry.attributes))
    assert.ok(attr.array.every(Number.isFinite))
  return box
}
test('review assets fit the designated ground and deck footprints',()=>{
  assert.equal(goods.length,3)
  bounds(compose(hangingSign))
  bounds(compose(pennants))
  for(const o of goods){
    const box=bounds(makeProp(o.id,{shadow:false}))
    for(const v of [box.min,box.max]){
      assert.ok(Math.abs(v.x)*o.s<=o.hw&&Math.abs(v.z)*o.s<=o.hd,o.id+' size')
    }
    const side=o.n.clone().cross(o.fwd)
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
      const n=o.n.clone().multiplyScalar(R).addScaledVector(side,i*o.hw/4).addScaledVector(o.fwd,j*o.hd/4).normalize()
      assert.ok(o.deck?deckLevel(n,0)!==null:height(n)>SEA_W&&railOff(n)*R<-.31,o.id+' placement')
      for(const b of BLOCKERS)if(o.n!==b.n)assert.ok(depth(b,n,.02)<=0,o.id+' overlaps '+b.id)
    }
  }
})
test('walkway through the market stays open',()=>{
  for(let i=1;i<harbourPath.length;i++)for(let j=0;j<=45;j++){
    const p=harbourPath[i-1].clone().lerp(harbourPath[i],j/45).normalize()
    for(const b of BLOCKERS)if(b.id.startsWith('quay-'))assert.ok(depth(b,p,.13)<=0,b.id)
  }
})
test('two painted boats clear the quay, crossing and each other',()=>{
  assert.equal(boats.length,2)
  let total=0
  for(const [i,{n,fwd}] of boats.entries()){
    const box=bounds(fishingBoat(i===1))
    const side=n.clone().cross(fwd)
    total+=box.max.z
    for(const x of [box.min.x,box.max.x])for(const z of [box.min.z,0,box.max.z]){
      const p=n.clone().multiplyScalar(R+SEA_W-.05).addScaledVector(side,x).addScaledVector(fwd,z).normalize()
      assert.ok(crossing.every(c=>c.n.angleTo(p)*R>half+.06))
      assert.ok(p.dot(east.side)*R/p.dot(east.n)<east.minX-.05)
      assert.ok(height(p)<SEA_W)
    }
  }
  assert.ok(boats[0].n.angleTo(boats[1].n)*R>total+.08)
})
test('mooring lines follow the moving hull but stay fixed at each pile',async()=>{
  const {InstancedMesh,Matrix4,Vector3,Object3D}=await import('three')
  const {ties,channelMarker}=await import('../../src/world/fishingFleet.js')
  bounds(channelMarker('#d6533f'))
  for(const [i,at] of boats.entries()){
    const lines=new InstancedMesh(undefined,undefined,12)
    const boat=new Object3D()
    const update=ties(at,(i?[3,1]:[0,1]).map(j=>coastPosts[j].n),R+SEA_W-.05,R+east.level+.09,i===1)
    const point=(id,y)=>{
      const m=new Matrix4()
      lines.getMatrixAt(id,m)
      return new Vector3(0,y,0).applyMatrix4(m)
    }
    update(lines,boat)
    const fixed=[point(5,.5),point(11,.5)]
    const initial=point(0,-.5)
    boat.position.y=.012
    boat.rotation.set(.019,0,.029)
    update(lines,boat)
    assert.ok(point(0,-.5).distanceTo(initial)>.005)
    for(let j=0;j<2;j++){
      assert.ok(point(6*j+5,.5).distanceTo(fixed[j])<.001)
      for(let k=6*j;k<6*j+5;k++)assert.ok(point(k,.5).distanceTo(point(k+1,-.5))<.003)
    }
  }
})
test('finished platform, cabin glass and seafood trays bake without invalid vertices',async()=>{
  const {coastalWood}=await import('../../src/world/coastalWood.js')
  const {cabinPanes}=await import('../../src/world/fishingFleet.js')
  const {markers}=await import('../../src/world/harbourPlan.js')
  bounds(coastalWood())
  const panes=cabinPanes()
  bounds(panes)
  assert.equal(panes.children.length,1)
  bounds(makeProp('market-day-catch',{lit:true,quayside:true}))
  assert.equal(markers.length,2)
  for(const {n} of markers){
    assert.ok(height(n)<SEA_W)
    assert.ok(boats.every(b=>b.n.angleTo(n)*R>.85))
  }
})
