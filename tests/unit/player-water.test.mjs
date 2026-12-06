import test from 'node:test'
import assert from 'node:assert/strict'
import {R, BRIDGES, JUMPS, streamAcross} from '../../src/world.js'
import {entersWater} from '../../src/world/playerWater.js'
import {pondBank,pondForward} from '../../src/world/bakeryPondSite.js'

test('the bakery pond blocks a whole step across it, while an old wet spawn can leave',()=>{
  const bank=d=>pondBank.clone().addScaledVector(pondForward,d/R).normalize()
  assert.ok(entersWater(bank(.55),bank(-.55)))
  assert.ok(!entersWater(pondBank,bank(.55)))
  assert.ok(!entersWater(bank(.55),bank(.50)))
})
test('open river crossings block movement and bridge decks remain traversable',()=>{
  for(const site of JUMPS){
    assert.ok(entersWater(streamAcross(site.c,1,.55),streamAcross(site.c,-1,.55)))
  }
  for(const b of BRIDGES){
    const approach=s=>b.c.clone().addScaledVector(b.tan,s*(b.L/2+.04)/R).normalize()
    assert.equal(entersWater(approach(-1),approach(1)),false)
  }
})
