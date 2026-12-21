import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {forestMonkey,monkeyRoster} from '../../src/world/forestMonkey.js'

test('monkey coats share rigid geometry within each coat and own their poses',()=>{
  for(const kind of ['silver','capuchin']){
    const a=forestMonkey(kind),b=forestMonkey(kind)
    const tail=m=>m.root.getObjectByName('tail')
    assert.equal(tail(a).children[0].geometry,tail(b).children[0].geometry)
    a.pose(.7)
    assert.notEqual(tail(a).rotation.y,tail(b).rotation.y)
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

import {Vector3} from 'three'
import {branchRoute} from '../../src/world/monkeyBranches.js'

for(const coat of ['silver','capuchin']){
  test(coat+' contacts stay planted during straight steps, climbs and hangs',()=>{
    const {root,move}=forestMonkey(coat)
    const paw=root.getObjectByName('hand-1').position
    for(const mode of ['walk','run','climb']){
      const axis=mode==='climb'?'y':'z'
      move(0,{mode})
      const initial=paw[axis]
      for(const d of [5,10,20,30]){
        move(d/300,{mode,distance:d})
        assert.ok(Math.abs(initial-paw[axis]-d)<1e-6)
        if(mode==='climb')assert.ok(Math.abs(Math.hypot(paw.x,180-paw.z-14)-90)<1e-6)
        else assert.equal(paw.y,12)
      }
    }
    move(0,{mode:'hang'})
    const grip=paw.clone()
    move(.42,{mode:'hang'})
    assert.ok(grip.equals(paw))
  })

  test(coat+' recovers its original pose without disturbing other instances',()=>{
    const m=forestMonkey(coat),other=forestMonkey(coat)
    const head=o=>o.root.getObjectByName('head')
    const initial=head(m).position.clone()
    for(const mode of ['walk','run','balance','jump','climb','hang']){
      for(const hz of [30,60]){
        for(let i=0;i<=hz;i++){
          const t=i/hz
          m.move(t,{mode,distance:300*t,phase:t})
          m.root.updateMatrixWorld(true)
          m.root.traverseVisible(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
        }
      }
      assert.ok(initial.equals(head(other).position))
      m.pose(0)
      assert.ok(initial.equals(head(m).position))
      assert.equal(m.root.getObjectByName('travel').visible,false)
      assert.equal(m.root.getObjectByName('tail').visible,true)
    }
  })
}

test('jump reserves the destination, releases the origin and supports cancellation',()=>{
  const route=branchRoute(),a=new Vector3(),b=new Vector3(.38,.02,0),out=new Vector3()
  assert.ok(route.reserve('B',a))
  assert.equal(route.leap('B',a,new Vector3(1,0,0)),null)
  const jump=route.leap('B',a,b)
  assert.equal(route.reserve('D',b),false)
  assert.equal(route.reserve('D',b.clone()),false)
  jump.sample(.34,out)
  assert.ok(out.y>.14)
  jump.sample(.68,out)
  assert.ok(out.equals(b))
  const back=route.leap('B',b,a)
  back.cancel()
  assert.ok(route.reserve('D',a))
  assert.equal(route.reserve('D',b),false)
  assert.equal(route.reserve('D',b.clone()),false)
})
