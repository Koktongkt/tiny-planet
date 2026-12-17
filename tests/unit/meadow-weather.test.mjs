import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {skyLight, bellStrike, awaken, awakening, pulseDuration} from '../../src/world/meadowWeather.js'
import {meadowAir} from '../../src/world/meadowAir.js'
import {meadowDestinations} from '../../src/world/meadowDestinations.js'

test('dawn mist and golden hour stay separate across days, including storms',()=>{
  for(const offset of [-2*Math.PI,0,2*Math.PI]){
    const morning=skyLight({},offset-1.4)
    assert.ok(morning.dawn>.9 && morning.gold===0 && morning.dew>.9)
    const sunset=skyLight({},offset+1.4)
    assert.ok(sunset.gold>.9 && sunset.dawn===0)
    assert.equal(skyLight({},offset+Math.PI).moon,1)
    assert.equal(skyLight({},offset+Math.PI,1).moon,0)
    assert.equal(skyLight({},offset-1.4,1).dawn,0)
  }
})
test('bell needs a nearby outdoor listener, strong gust and cooldown',()=>{
  assert.ok(bellStrike(18,0,1,1,true))
  for(const args of [[16,0,1,1,true],[18,0,.3,1,true],[18,0,1,3,true],[18,0,1,1,false]])
    assert.equal(bellStrike(...args),false)
})
test('compass pulse cannot be restarted mid-wave',()=>{
  assert.equal(awaken(0),true)
  assert.equal(awaken(3),false)
  assert.equal(awakening.start,0)
  assert.equal(awaken(pulseDuration),true)
})
test('air uses one batch with finite transforms and retires on rainy nights',()=>{
  const {mesh,update}=meadowAir()
  update(10,skyLight({},-1.4),.5,0,Infinity)
  assert.ok(mesh.visible && mesh.instanceMatrix.array.every(Number.isFinite))
  assert.ok(mesh.geometry.attributes.fade.array.some(a=>a>0))
  update(11,skyLight({},3,1),0,1,Infinity)
  assert.equal(mesh.visible,false)
  const {bell,tree,engraving}=meadowDestinations()
  assert.equal(bell.parent,tree)
  assert.ok(engraving.emissive.g>0)
})
