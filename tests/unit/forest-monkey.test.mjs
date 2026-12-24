import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {forestMonkey,monkeyRoster} from '../../src/world/forestMonkey.js'
import {makePose} from '../../src/world/monkeyRig.js'
import {act} from '../../src/world/monkeyActs.js'
import {makeGait,gait,WALK} from '../../src/world/monkeyMoves.js'
import {Vector3} from 'three'

const spot={o:new Vector3(),f:new Vector3(0,0,1),n:new Vector3(0,1,0),gaze:null}
test('monkey coats share rigid geometry within each coat and own their poses',()=>{
  for(const kind of ['silver','capuchin']){
    const a=forestMonkey(kind),b=forestMonkey(kind),P=makePose()
    const tail=m=>m.root.getObjectByName('brush')
    assert.equal(tail(a).children[0].geometry,tail(b).children[0].geometry)
    for(const [m,s] of [[a,.7],[b,1.9]]){act(P,'look',spot,s,4,0,kind==='silver');m.set(P,.05,s)}
    assert.ok(tail(a).quaternion.angleTo(tail(b).quaternion)>1e-3)
  }
})
test('one silver visitor across dry windows and return visits',()=>{
  const visit=monkeyRoster(),dry={night:0,rain:0}
  const days=Array.from({length:28},(_,i)=>visit(i,dry)).filter(Boolean)
  assert.equal(days.length,4)
  assert.equal(new Set(days).size,1)
  assert.equal(visit(4,{...dry,kind:'drizzle'}),null)
  assert.equal(visit(4,{...dry,night:1}),null)
  assert.equal(visit(4,dry),days[0])
})
test('Silver wraps the tail to sit and trails it to walk, and keeps the same planted gait',()=>{
  const m=forestMonkey('silver'),P=makePose(),G=makeGait(),at=new Vector3(),see=n=>m.root.getObjectByName(n).visible
  act(P,'contemplate',spot,2,8,4,true);m.set(P,.05,0)
  assert.ok(see('tail')&&!see('brush'))
  for(let i=0;i<60;i++){at.z+=.01;gait(P,G,(a,b,out)=>out.set(at.x+b,0,at.z+a),spot.f,spot.n,.01,WALK);m.set(P,.05,i*.05)}
  assert.ok(!see('tail')&&see('brush'))
  assert.equal(forestMonkey('capuchin').root.getObjectByName('tail'),undefined)
})
test('a few steps away the same monkey is drawn with under half the triangles, part for part',()=>{
  const count=m=>{let n=0;m.root.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});return n}
  for(const kind of ['capuchin','silver']){
    const m=forestMonkey(kind),box=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.getSize(new Vector3())},parts=[]
    m.root.traverse(o=>{if(o.isMesh)parts.push([o,box(o)])})
    const full=count(m);m.far(true);assert.ok(count(m)<full*(kind==='silver'?.52:.45),`${kind} ${count(m)} of ${full}`)
    for(const [o,size] of parts)assert.ok(box(o).distanceTo(size)<size.length()*.12+2,o.parent.name)
    m.far(false);assert.equal(count(m),full)
  }
})
