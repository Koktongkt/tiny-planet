import test from 'node:test'
import assert from 'node:assert/strict'
import { breeze, fireHeat, sunStrength, curtainPoint, curtainPull, lampPress, leafWave, logLift, logPush, turnToFire } from '../../src/home/household.js'

test('closed curtains meet, open curtains mirror and both stay on the rail', () => {
  const pt = (side, u, v, open) => {
    let xyz
    curtainPoint({ setXYZ(i, x, y, z) { xyz = [x, y, z] } }, 0, u, v, side, open, 0)
    return xyz
  }
  for (const v of [0, .25, .5, 1]) {
    assert.ok(pt(1, 0, v, 0)[0] <= 0)
    assert.ok(pt(1, 0, v, 1)[0] > .16)
    for (const k of [0, .5, 1]) assert.equal(pt(1, 1, v, k)[0], -pt(-1, 1, v, k)[0])
  }
  assert.equal(pt(1, 1, 0, 1)[1], .45)
  assert.equal(curtainPull(.3), 0)
  assert.equal(curtainPull(1.3), 1)
})

test('switch pressure, leaf response and log transfer finish cleanly', () => {
  assert.ok(lampPress(.42) > .98)
  assert.equal(lampPress(1.15), 0)
  assert.equal(leafWave(-.2), 0)
  assert.ok(leafWave(.12) > 0)
  assert.equal(leafWave(2), 0)
  assert.equal(logLift(1), 1)
  assert.equal(turnToFire(1), 0)
  assert.equal(turnToFire(1.68), 1)
  assert.equal(logPush(1.68), 0)
  assert.equal(logPush(2.35), 1)
})

test('stove stays cold without fuel, warms gradually, and dies away', () => {
  assert.equal(fireHeat(0, 0, 1), 0)
  assert.ok(fireHeat(1, 0, .05) < .2)
  const level = fps => {
    let h = 0
    for (let i = 0; i < fps; i++) h = fireHeat(1, h, 1/fps)
    return h
  }
  assert.ok(level(30) > .95)
  assert.ok(Math.abs(level(30) - level(120)) < 1e-6)
  assert.ok(fireHeat(.05, 1, 1) < .2)
  assert.equal(fireHeat(0, 1, .05), 0)
})

test('sunlight responds to clouds and rain, the curtain stays still when shut', () => {
  const noon = { day: 1, night: 0 }
  assert.equal(sunStrength(noon), 1)
  assert.equal(sunStrength({day: 0, night: 1}), 0)
  assert.ok(sunStrength({...noon, rain: 1}) < .05)
  assert.ok(sunStrength({...noon, kind: 'cloudy'}) < .6)
  assert.equal(Math.abs(breeze(39, 0)), 0)
  for (let i = 0; i < 90; i++) assert.ok(Math.abs(breeze(i, 1)) <= .4)
})
