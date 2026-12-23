import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,MeshBasicMaterial} from 'three'
import {dressHeritage} from '../../src/art/train/heritage.js'

for(const wheelAspect of [1,1.6/1.92])for(const touch of [false,true])test('enclosed train fits the review envelope and restores all five cars, touch='+touch+", wheelAspect="+wheelAspect,()=>{
  const cars=Array.from({length:5},()=>new Group().add(new Group()))
  const original=cars.map(c=>c.children[0])
  const body=new MeshBasicMaterial(),glow=new MeshBasicMaterial()
  const skin=dressHeritage(cars,{body,glow},{touch,wheelAspect,upperScale:1.20})
  let disposed=0
  assert.equal(skin.calls,6)
  assert.ok(skin.tris<(touch?9000:24000))
  for(const car of cars){
    assert.equal(car.children[0].visible,false)
    for(const m of car.children.slice(1)){
      assert.ok(m.userData.artC)
      m.geometry.addEventListener('dispose',()=>disposed++)
      const p=m.geometry.attributes.position
      for(let j=0;j<p.count;j++){
        const x=Math.abs(p.getX(j)),y=p.getY(j),z=Math.abs(p.getZ(j))
        assert.ok(x<=.108*1.20 && y>=-.00501 && y<.366)
        // Only centreline drawbars span the car-to-car gap.
        assert.ok(z<=.207001 || (x<.014 && y<.06 && z<(wheelAspect===1 ? .223 : .232)))
      }
    }
  }
  const coaches=cars.slice(1).map(c=>c.children[1].geometry.attributes.position.count)
  assert.equal(new Set(coaches).size,4)
  skin.restore()
  assert.equal(disposed,6)
  cars.forEach((c,i)=>{
    assert.equal(c.children.length,1)
    assert.equal(c.children[0],original[i])
    assert.ok(original[i].visible)
  })
  body.dispose();glow.dispose()
})
