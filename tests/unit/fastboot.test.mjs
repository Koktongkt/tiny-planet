// ?fastboot is a test-only override. The default desktop indoor gate waits for every
// villager bake. The staged touch policy is covered by memory.test.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fastBootOn, indoorReadyStages, deferVillagerBakes, withFastBoot } from '../../src/boot.js'

const FULL = ['criticalIdle', 'edgeveg', 'dog', 'villagers', 'ground', 'shore', 'veg', 'game', 'talk', 'systems', 'panelsB', 'panelsC', 'worldB', 'season', 'train']

test('with no fastboot flag the desktop indoor reveal gate is unchanged', () => {
  assert.equal(fastBootOn(''), false)
  assert.equal(fastBootOn('?enter&nosave&t=day'), false)
  assert.equal(fastBootOn('?fastboot=0'), false)
  assert.deepEqual(indoorReadyStages({ fastboot: false, oldWorld: false, vegOld: false, gameOn: true }), FULL)
  assert.equal(deferVillagerBakes({ fastboot: false, loaderUp: true, nextPrio: 0 }), false)
  assert.equal(deferVillagerBakes({ fastboot: false, loaderUp: true, nextPrio: 3 }), false)
})

test('?fastboot reveals before the villager bakes and leaves every other gate', () => {
  assert.equal(fastBootOn('?fastboot'), true)
  assert.equal(fastBootOn('?enter&nosave&fastboot'), true)
  assert.equal(fastBootOn('?enter&fastboot=1'), true)
  const stages = indoorReadyStages({ fastboot: true, oldWorld: false, vegOld: false, gameOn: true })
  assert.deepEqual(stages, FULL.filter(n => n !== 'villagers'))
  assert.equal(deferVillagerBakes({ fastboot: true, loaderUp: true, nextPrio: 0 }), true)
  assert.equal(deferVillagerBakes({ fastboot: true, loaderUp: true, nextPrio: 21 }), true)
  assert.equal(deferVillagerBakes({ fastboot: true, loaderUp: false, nextPrio: 0 }), false)
  assert.equal(deferVillagerBakes({ fastboot: true, loaderUp: true, nextPrio: -1 }), false)
})

test('the smoke boot helper adds fastboot only when the URL starts indoors', () => {
  assert.equal(withFastBoot('?enter&nosave&t=day'), '?enter&nosave&t=day&fastboot')
  assert.equal(withFastBoot('?enter'), '?enter&fastboot')
  assert.equal(withFastBoot('?enter&nosave&t=day&out&at=village'), '?enter&nosave&t=day&out&at=village')
  assert.equal(withFastBoot('?enter&nosave&t=day&at=home'), '?enter&nosave&t=day&at=home')
  assert.equal(withFastBoot('?enter&nosave&t=day&view=orbit&nogame'), '?enter&nosave&t=day&view=orbit&nogame')
  assert.equal(withFastBoot('?enter&fastboot'), '?enter&fastboot')
})
