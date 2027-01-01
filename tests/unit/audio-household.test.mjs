import test from 'node:test'
import assert from 'node:assert/strict'
import {furniturePose, sampleFurniture} from '../../src/home/furniture.js'
import {handContact, furnitureContact} from '../../src/home/contacts.js'
import {createBucket, pullBucket, advanceBucket} from '../../src/world/wellBucket.js'
import {ACT, startAct} from '../../src/act.js'

function listen(t, inside) {
  const heard = [], original = globalThis.window
  globalThis.window = {__home: {inside}, __tpAudio: {fx(name, options) { heard.push([name, options?.source]) }}}
  t.after(() => { globalThis.window = original; ACT.kind = null })
  return heard
}

test('switch and garden contacts require the same action and room, even after interruption', t => {
  t.mock.timers.enable({apis:['setTimeout']})
  const heard = listen(t, true)
  startAct('lamp', {sound:false})
  handContact('lamp_click', 420)
  t.mock.timers.tick(419)
  assert.equal(heard.length, 0)
  t.mock.timers.tick(1)
  handContact('lamp_click', 420)
  startAct('curtain', {sound:false})
  handContact('curtain', 355)
  t.mock.timers.tick(355)
  window.__home.fade = .5
  handContact('fire_log', 100)
  t.mock.timers.tick(100)
  window.__home.inside = false
  window.__home.fade = 0
  const bed = {x:1,y:0,z:0}
  startAct('place', {sound:false})
  handContact('soil_touch', 285, bed)
  t.mock.timers.tick(300)
  handContact('water', 460, bed)
  window.__museum = {busy:true}
  t.mock.timers.tick(500)
  assert.deepEqual(heard, [['lamp_click',undefined], ['curtain',undefined], ['soil_touch',bed]])
})

test('one chair, cup or water contact per actual motion with no bath cut or idle-seat cue', () => {
  const hits = []
  function play(kind, release, end) {
    const p = furniturePose(kind, {yaw:0,h:.3}, 0, {release,free:true})
    for(let i=0;i<=end*30;i++){
      if(kind==='tableSit' && (i===60 || i===180))p.drinkAt=i/30
      sampleFurniture(p,i/30)
      furnitureContact(p,name=>hits.push([kind,name]))
      furnitureContact(p,name=>hits.push([kind,name]))
    }
  }
  play('tableSit',10,11)
  play('read',5,6)
  play('tea',2,5.4)
  play('bath',6,6)
  assert.deepEqual(hits, [
    ['tableSit','chair'],['tableSit','ceramic'],['tableSit','ceramic'],
    ['read','chair'],['tea','tea'],['tea','ceramic'],['bath','bath']
  ])
})

test('the two well rigs follow travel and share the lift with the existing player pour', t=>{
  const hits = listen(t, false)
  for(const miller of [false,true]){
    const b = createBucket(), source = {x:miller?1:0,y:0,z:miller?0:1}
    b.miller = miller
    for(const raising of [false,true]){
      assert.ok(pullBucket(b))
      assert.equal(pullBucket(b),false)
      let lifts = 0
      for(let i=0;i<100;i++)if(advanceBucket(b,.02,source))lifts++
      assert.equal(lifts,Number(raising))
    }
    const sequence = ['pulley','dip','pulley']
    if(miller)sequence.push('drip')
    assert.deepEqual(hits.splice(0),sequence.map(name=>[name,source]))
  }
  const b=createBucket()
  pullBucket(b)
  advanceBucket(b,2,{x:1})
  assert.equal(hits.length,0,'do not replay a missed descent after a pause')
})
