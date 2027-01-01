import test from 'node:test'
import assert from 'node:assert/strict'
import { R, around, PADDIES } from '../../src/world.js'
import { canopyCover, cricketPhrase, nightInsects, spillAt } from '../../src/audio/habitats.js'
import { fieldLoop } from '../../src/audio/fieldLoop.js'
import { beePan } from '../../src/audio/bees.js'
import { beeHomes } from '../../src/beefarm/rhythm.js'
import { BIRCHES, GROVE } from '../../src/world/birchGrove.js'
import { APPLE_TREES } from '../../src/world/orchardLayout.js'
import { farmPoint, paddleRelease } from '../../src/world/millLayout.js'
import { OUTLET_X, outletPool } from '../../src/world/paddyInspections.js'
import { kiteTension } from '../../src/world/meadowBloom.js'
import { pawContact, leaveGround } from '../../src/pets/pipMotion.js'
import { effectLayer } from '../../src/audio/layers.js'
import { priority } from '../../src/audio/spatial.js'

test('15 colonies pause independently without raising the local ceiling', () => {
  const patterns = new Set()
  for (let i=0;i<15;i++) {
    const samples = Array.from({length:120},(_,k)=>cricketPhrase(k/10,i))
    assert.equal(Math.min(...samples),0)
    assert.equal(Math.max(...samples),1)
    patterns.add(samples.join())
  }
  assert.equal(patterns.size,15)
  const grove = Array.from({length:120},(_,k)=>nightInsects(GROVE,{},1,0,k/10))
  assert.ok(grove.some(g=>g.phrase===0) && grove.some(g=>g.phrase===1))
  assert.ok(grove.every(g=>g.insects===grove[0].insects))
})

test('a rest mutes in place, leaving the habitat releases the voice', async () => {
  let loads=0, stops=0, level
  const ctx={currentTime:0, createGain:()=>({connect(){},gain:{setTargetAtTime(v){level=v}}}),
    createBufferSource:()=>({connect(){},start(){},stop(){stops++},playbackRate:{setTargetAtTime(){}}})}
  const bed=fieldLoop(ctx,{},null,.02,async()=>{loads++;return {duration:4,length:100}})
  await bed.update(1)
  bed.update(1,0,1,0)
  assert.equal(level,0)
  assert.equal(stops,0)
  await bed.update(1)
  assert.equal(level,.02)
  assert.equal(loads,1)
  bed.update(0)
  assert.equal(stops,1)
  bed.dispose()
})

test('tree cover, water and hive direction follow actual site geometry', () => {
  for(const tree of [BIRCHES[0],APPLE_TREES[0]]) assert.equal(canopyCover(tree.n),.72)
  for(const p of PADDIES.slice(0,-1)) assert.ok(spillAt(farmPoint(OUTLET_X,outletPool(p))).gain>.179)
  assert.equal(spillAt(GROVE),null)
  const n=around(beeHomes[0].n,.8/R,0)
  const side=beePan(n,[1,0,0])
  assert.ok(Math.abs(side)>.001)
  assert.equal(side,-beePan(n,[-1,0,0]))
})

test('paddle exits skip most passes, line tension needs a release and a cooldown', () => {
  const wheel={}
  let hits=0
  for(let i=0;i<13;i++)for(const phase of [.2,.5,.9,.04])if(paddleRelease(wheel,phase)) hits++
  assert.equal(hits,3)
  const kite={L:1,on:true,loop:-1}
  assert.equal(kiteTension(kite,0,0,0),true)
  assert.equal(kiteTension(kite,4,0,1),false)
  assert.equal(kiteTension(kite,5,0,0),false)
  assert.equal(kiteTension(kite,6,1,0),true)
  assert.equal(kiteTension(kite,7,0,0),false)
  assert.equal(kiteTension(kite,8,1,0),false)
})

test('Pip needs an actual touchdown and incidental contacts yield to player sounds', () => {
  const foot={stance:true}, st={loco:true,speed:2,feet:{legs:[foot]}}
  assert.equal(pawContact(st),false)
  foot.stance=false
  assert.equal(pawContact(st),false)
  foot.stance=true
  assert.equal(pawContact(st),true)
  assert.equal(pawContact(st),false)
  leaveGround(st,{})
  assert.equal(pawContact(st),false)
  for (const id of ['paws','landing','fur','branch_flex','leaf_rustle','paddle']) {
    assert.equal(effectLayer(id),id==='paddle'?'ambience':'animals')
    assert.ok(priority(id)<priority('chop'))
  }
})
