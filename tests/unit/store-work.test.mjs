import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D,Vector3} from 'three'
import {jobs,shopContact,shopClock,storeTravel,ledgerStart,serveItem,counterJar} from '../../src/animation/storeWork.js'
import {cues,duration} from '../../src/animation/masaru.js'

// Probe the prop targets independently. check-masaru also checks solved palms
// against those targets on both meshes, using the complete browser rig.
function sample(name,t){
  const station=new Object3D()
  const parts={}
  for(const key of 'box broom dust sign tray jarL jarR pack flapL flapR string knot'.split(' ')){
    parts[key]=new Object3D()
    station.add(parts[key])
  }
  parts.dust.add(new Object3D())
  const st={shop:{name,t,station,parts,yaw:0},phase:t,move:1,contacts:0,contactError:0}
  const arms={root:new Object3D(),upR:new Object3D(),upL:new Object3D()}
  const targets={}
  shopContact(arms,{},st,(_b,_s,side,goal)=>{targets[side]=goal.clone();return goal})
  return {parts,targets,count:st.contacts}
}
test('10A opens the sun sign before bringing the tray forward',()=>{
  const a=sample('opening',0),b=sample('opening',1.65),c=sample('opening',5)
  assert.equal(a.parts.sign.rotation.y,Math.PI)
  assert.equal(b.parts.sign.rotation.y,0)
  assert.ok(c.parts.tray.position.z>b.parts.tray.position.z)
})
test('10B keeps both grips separated along the same rotating broom',()=>{
  for(let i=0;i<120;i++){
    const {parts,targets,count}=sample('sweep',i/20)
    assert.equal(count,2)
    for(const side of ['L','R'])assert.ok(Math.abs(parts.broom.worldToLocal(targets[side]).x)<1e-8)
    assert.ok(targets.L.y>targets.R.y+.05)
    assert.ok(parts.dust.children[0].position.y>=0)
  }
})
test('10C lifts one jar at a time and sets each on the shelf',()=>{
  const a=sample('restock',1.3).parts,b=sample('restock',3.95).parts,c=sample('restock',6).parts
  assert.ok(a.jarR.position.y>.28&&a.jarL.position.y===.233)
  assert.ok(b.jarL.position.y>.28&&b.jarR.position.y===.251)
  assert.equal(c.jarR.position.y,c.jarL.position.y)
  assert.equal(c.jarR.position.x,-c.jarL.position.x)
})
test('10D finishes straightening both labels before stepping back',()=>{
  const {parts,count}=sample('straighten',3)
  assert.equal(count,0)
  assert.equal(Math.abs(parts.jarL.rotation.y)+Math.abs(parts.jarR.rotation.y),0)
  assert.equal(Math.abs(storeTravel('straighten',3)),0)
  assert.ok(storeTravel('straighten',5)<-.08)
})
test('10E counts three goods before opening the book',()=>{
  const xs=[.35,.99,1.63].map(t=>sample('inventory',t).targets.R.x)
  assert.ok(xs[0]>xs[1]&&xs[1]>xs[2])
  assert.equal(shopClock('inventory',2),0)
})
test('10F folds both edges before tying, lifting and setting the parcel down',()=>{
  const a=sample('wrap',1.6).parts,b=sample('wrap',3).parts,c=sample('wrap',5.75)
  assert.equal(a.flapL.rotation.z,-Math.PI)
  assert.equal(a.flapR.rotation.z,0)
  assert.equal(b.flapR.rotation.z,Math.PI)
  assert.ok(b.knot.scale.x<.01&&c.parts.knot.scale.x===1)
  assert.equal(c.count,2)
  assert.ok(c.parts.pack.position.y>sample('wrap',7).parts.pack.position.y)
})
test('10G supports the goods before the customer takes ownership',()=>{
  assert.equal(sample('serve',.5).count,0)
  assert.equal(sample('serve',1.75).count,1)
  assert.equal(counterJar(new Vector3(),3).y,.225)
})
test('10H delivery travels with two grips at a controlled pace',()=>{
  for(let i=0;i<120;i++){
    const t=i/20
    if(t<5.56)assert.equal(sample('delivery',t).count,2)
    assert.ok(storeTravel('delivery',t+.05)-storeTravel('delivery',t)<.0064)
  }
})
test('10I closes the sign and makes space for the final accounts',()=>{
  const a=sample('closing',0).parts,b=sample('closing',3).parts
  assert.ok(b.tray.position.x<a.tray.position.x&&b.sign.position.x>a.sign.position.x)
  assert.equal(b.sign.rotation.y,Math.PI)
})
for(const name of Object.keys(ledgerStart))test(name+' finishes both lines and returns both tools',()=>{
  const end=shopClock(name,jobs[name])
  assert.ok(Math.abs(end-duration.ledger)<1e-8)
  const at=t=>cues('ledger',shopClock(name,ledgerStart[name]+t))
  assert.ok(at(3.6).stroke<.42&&at(3.6).write===1)
  assert.ok(at(5.2).stroke>.58&&at(5.2).write===1)
  assert.equal(at(end).book+at(end).pen,0)
})
test('10G item follows the receiving palm on a rotated station',()=>{
  const station=new Object3D(),goods=new Object3D()
  station.add(goods)
  station.rotation.y=.7
  station.position.set(2,1,3)
  const right=station.position.clone().addScalar(.25)
  serveItem({station,name:'serve',t:4,parts:{goods}},right)
  assert.ok(station.localToWorld(goods.position.clone()).distanceTo(right)<1e-8)
})

test('10G jar slides along the counter until Nagi lifts it',()=>{
  const a=counterJar(new Vector3(),1.5),b=counterJar(new Vector3(),3.25)
  assert.equal(a.y,.199+.026)
  assert.equal(a.y,b.y)
  assert.ok(b.z>a.z&&b.z+.021<.217)
})
test('10H hands release only after the box is set on the wood',()=>{
  const before=sample('delivery',5.55),after=sample('delivery',6)
  assert.equal(before.count,2)
  assert.equal(after.count,0)
  assert.ok(before.parts.box.position.distanceTo(after.parts.box.position)<1e-8)
  assert.ok(Math.abs(after.parts.box.position.y-.049-.199)<1e-8)
})
