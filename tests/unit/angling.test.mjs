import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {FISH_IDS,FISH,newReel,fishStep,reelDt,REEL} from '../../src/systems/fish.js'
import {makeWaterView} from '../../src/art/fish/waterView.js'

function advance(s,seconds,hold=false,hz=60){
  for(let i=0;i<seconds*hz;i++)fishStep(s,reelDt(s.state,1/hz),typeof hold==='function'?hold(s):hold)
}
test('missed dip, premature hold, short touch, easing and excess strain',()=>{
  const miss=newReel('koi',0)
  advance(miss,7,true)
  assert.equal(miss.state,'slipped')
  const s=newReel('tuna',0)
  advance(s,3.8)
  assert.equal(s.state,'bite')
  s.pressed=true
  advance(s,.1)
  assert.equal(s.state,'reel')
  advance(s,.7,true)
  const before=s.tension
  advance(s,.2,false)
  assert.ok(s.tension<before)
  advance(s,8,true)
  assert.equal(s.state,'slipped')
})
test('every species can land manually and in Quiet, at touch and desktop frame rates',()=>{
  for(const id of FISH_IDS)for(const hz of [20,60,120])for(const quiet of [true,false]){
    const s=newReel(id,930)
    s.quiet=quiet
    advance(s,16,x=>x.state==='bite'?!quiet:x.state==='reel'&&(quiet||x.tension<.65),hz)
    assert.equal(s.state,'caught',id)
    assert.ok(s.t>=REEL.landingS)
    assert.equal(s.prog,1)
  }
})
test('the same float can host every species, water effects detach and shared meshes survive',()=>{
  const float=new Group(),arm=new Group(),grip=new Vector3(.01,-.05,0)
  arm.position.set(.03,.21,-.44)
  for(const id of FISH_IDS){
    const size=FISH[id].size[1],view=makeWaterView(id,size),s=newReel(id,0,size)
    let nudges=0
    s.quiet=true
    for(let i=0;i<650;i++){
      const last=s.nibble
      fishStep(s,1/60,s.state==='reel')
      if(last===0&&s.nibble>0)nudges++
      view.draw(float,s,0,arm,grip)
    }
    assert.equal(nudges,2)
    assert.equal(float.children.length,1)
    const body=float.children[0].children[0]
    assert.equal(body.visible,true)
    if(size>=55){
      const handle=float.children[0].children.find(c=>c.geometry?.type==='CylinderGeometry')
      const socket=arm.localToWorld(new Vector3(-grip.x,grip.y,grip.z))
      assert.ok(handle.localToWorld(new Vector3(0,-.5,0)).distanceTo(socket)<1e-6)
    }
    assert.ok(body.geometry.attributes.position.count>0)
    body.geometry.addEventListener('dispose',()=>assert.fail('borrowed geometry released'))
    view.dispose()
    assert.equal(float.children.length,0)
  }
})
