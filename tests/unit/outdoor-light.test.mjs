import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { SQUARE_C } from '../../src/world/square.js'
import { outdoorSun } from '../../src/world/outdoorLight.js'
import { applyTo, TAU } from '../../src/systems/weather.js'

test('clock elevation is preserved at noon, sunset and night around the curved world', () => {
  const planet = { matrixWorld: new Matrix4().makeRotationY(.6) }
  const sun = new Vector3()
  for (const normal of [SQUARE_C, new Vector3(0,1,0), SQUARE_C.clone().negate(), new Vector3(0,-1,0)]) {
    const up = normal.clone().transformDirection(planet.matrixWorld)
    for (const [phase, elevation] of [[0,1/Math.hypot(1,.64)],[Math.PI/2,0],[Math.PI,-1/Math.hypot(1,.64)]]) {
      outdoorSun(sun,phase,planet,normal)
      assert.ok(Math.abs(sun.dot(up)-elevation)<1e-6)
    }
  }
})

test('cloud and peak rain attenuate cast shadows independently of the daylight clock', () => {
  for (const [day, strength] of [[4,1],[0,.42],[14,.035]]) {
    assert.ok(Math.abs(applyTo({},day*TAU+.35).sunShadowScale-strength)<1e-6)
  }
})
