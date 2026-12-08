import test from 'node:test'
import assert from 'node:assert/strict'
import { R, height, BRIDGES, deckHeight, bridgeLift, LANDING_TREAD } from '../../src/world.js'

test('the village bridge supports both sides of its raised deck and both entrance steps', () => {
  const b = BRIDGES[0], radius = R + height(b.c)
  for (const end of [-1, 1]) {
    const samples = [0, .3, .6].map(z => [end * z, deckHeight(b,z) + .0105])
    for (const step of [0,1]) samples.push([end * (b.L/2 + (step+.5)*LANDING_TREAD), b.landingTops[end<0?0:1][step]])
    for (const [z,y] of samples) for (const x of [-.21,0,.21]) {
      const n = b.c.clone().multiplyScalar(radius+y).addScaledVector(b.side,x).addScaledVector(b.tan,z).normalize()
      const floor = (R+height(n)+bridgeLift(n))*n.dot(b.c)-radius
      assert.ok(Math.abs(floor-y) < .001, `floor at (${x}, ${z})`)
    }
  }
})
