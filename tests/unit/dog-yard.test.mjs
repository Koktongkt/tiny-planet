import test from 'node:test'
import assert from 'node:assert/strict'
import { DOG_YARD, yardActivity, yardIntent } from '../../src/pets/dogYard.js'
import { DOG_RADIUS, fenceBlocked, insideYard } from '../../src/home/fence.js'
import { YARD, yardColliders } from '../../src/home/yard.js'

test('arrival options are varied and do not repeat consecutively', () => {
  const options = new Set([0, 0.4, 0.9].map(x => yardActivity(null, false, () => x)))
  assert.deepEqual(options, new Set(['yardSide', 'yardToBed', 'yardPlay']))
  for (const last of options) for (const x of [0, 0.4, 0.9]) assert.notEqual(yardActivity(last, false, () => x), last)
})
test('closed gate means stay and alternate activities; reopening means follow', () => {
  assert.equal(yardIntent(true, false, false, false), 'stay')
  assert.equal(yardIntent(true, false, false, true), 'follow')
  assert.equal(yardIntent(true, true, false, false), 'home')
  assert.equal(yardIntent(true, true, true, false), 'home')
  assert.equal(yardIntent(false, true, false, false), 'return')
  assert.equal(yardIntent(false, false, false, false), 'follow')
  assert.deepEqual(new Set([0, 0.4, 0.9].map(x => yardActivity(null, true, () => x))), new Set(['yardToBed', 'yardPlay', 'yardGate']))
  for (const last of ['yardToBed', 'yardPlay', 'yardGate']) for (const x of [0, 0.9]) assert.notEqual(yardActivity(last, true, () => x), last)
})
test('arrival and activity points are clear of the fence and solid props', () => {
  for (const p of [DOG_YARD.side, DOG_YARD.porch, DOG_YARD.gate, DOG_YARD.scarecrow, ...DOG_YARD.garden]) {
    assert.ok(insideYard(p), JSON.stringify(p))
    for (const [x,z,r] of yardColliders(false)) assert.ok(Math.hypot(p[0]-x,p[1]-z) > r + DOG_RADIUS, JSON.stringify(p))
  }
  assert.ok(DOG_YARD.side[0] > DOG_RADIUS * 3)
  assert.ok(Math.abs(DOG_YARD.side[1] - YARD.outZ) < 0.1)
  assert.ok(insideYard(DOG_YARD.bed))
  assert.ok(!fenceBlocked(DOG_YARD.porch,DOG_YARD.bed,false,DOG_RADIUS))
  assert.ok(fenceBlocked(DOG_YARD.gate,DOG_YARD.gateOut,false,DOG_RADIUS))
})

test('kennel has a real opening, an interior and solid side walls', async () => {
  await import('./_dom-stub.mjs')
  const THREE = await import('three')
  const { Builder, CATALOG } = await import('../../src/props/kit.js')
  await import('../../src/props/items/exterior.js')
  const d = CATALOG.dogHouse, k = new Builder({ ...d.pal }, {})
  d.build(k, { ...d.opts, bowl: false, bone: false })
  const mesh = new THREE.Mesh(k.geos().body, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
  const ray = (x,y) => new THREE.Raycaster(new THREE.Vector3(x,y,0.45),new THREE.Vector3(0,0,-1)).intersectObject(mesh)[0]
  assert.ok(ray(0, 0.13).distance > 0.5, 'opening must reach the rear wall')
  assert.ok(ray(0.135, 0.13).distance < 0.4, 'side/front wall must still be solid')
  const floor = new THREE.Raycaster(new THREE.Vector3(0,0.15,0.01),new THREE.Vector3(0,-1,0)).intersectObject(mesh)[0]
  assert.ok(floor && floor.point.y > 0.03, 'raised cushion lies inside the kennel')
})
