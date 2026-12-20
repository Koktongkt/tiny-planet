import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { memory } from '../../src/memory/index.js'
import { createRain } from '../../src/art/weather/rain.js'
import { createDrift } from '../../src/art/season/drift.js'
import { SU } from '../../src/art/season/hooks.js'
import { keeperParticles } from '../../src/world/keeperParticles.js'
import { rockWaterline } from '../../src/world/keeperWaterline.js'
import { bakeShore, shoreWater } from '../../src/world/waterLook.js'
import { R, ZONES, zv } from '../../src/world.js'

function start(t) {
  memory.start({ touch: true, inside: true, oldWorld: false, query: new URLSearchParams() })
  t.after(() => memory.disposeWorld())
}

test('rain and seasonal particles share only deterministic data with matching presets', t => {
  start(t)
  const rain = SU.uRain.value, snow = SU.uSeason.value.w
  t.after(() => { SU.uRain.value = rain; SU.uSeason.value.w = snow })
  for (const [make, count] of [[createRain, 330], [createRain, 1100], [createDrift, 350], [createDrift, 700]]) {
    const a = make({ count }), b = make({ count })
    const ga = a.object.geometry, gb = b.object.geometry
    assert.equal(ga.attributes.aSeed.count, count)
    assert.notEqual(ga.attributes.aSeed, gb.attributes.aSeed)
    assert.equal(ga.attributes.aSeed.array, gb.attributes.aSeed.array)
    assert.notEqual(a.material.uniforms.uOff, b.material.uniforms.uOff)
    const anchor = { p: new THREE.Vector3(0, 10, 0) }
    SU.uRain.value = 1
    SU.uSeason.value.w = 0
    a.update(anchor)
    anchor.p.x = .2
    a.update(anchor)
    assert.ok(a.material.uniforms.uOff.value.length() > 0)
    assert.equal(b.material.uniforms.uOff.value.length(), 0)
    if (make === createRain) {
      assert.equal(ga.instanceCount, count)
      SU.uSeason.value.w = 1
      b.update(anchor)
      assert.equal(gb.instanceCount, 0)
      assert.equal(ga.instanceCount, count)
      assert.equal(b.object.visible, false)
    }
    ga.dispose(); gb.dispose(); a.material.dispose(); b.material.dispose()
  }
  const size = memory.resources.size
  createRain({ count: 11 })
  createDrift({ count: 123 })
  assert.equal(memory.resources.size, size, 'custom preview counts are never cached')
})

test('the four mist and mote sites share two materials with independent time, height and glow', t => {
  start(t)
  const state = { size: { height: 390 }, camera: new THREE.PerspectiveCamera(50) }
  const sky = { dusk: .55, night: .35 }
  let disposed = 0
  for (const kind of ['mist', 'motes']) {
    const sites = [0, 1, 2, 3].map(i => keeperParticles(kind, () => i, i === 3))
    const first = sites[0].object, mat = first.material, u = mat.uniforms
    mat.addEventListener('dispose', () => disposed++)
    for (const [i, site] of sites.entries()) {
      const { object } = site, a = object.geometry.attributes
      assert.equal(object.material, mat)
      assert.equal(a.seed.array, first.geometry.attributes.seed.array)
      assert.equal(a.position.count, kind === 'mist' ? 46 : 36)
      if (i) assert.notEqual(a.position.array, first.geometry.attributes.position.array)
      if (kind === 'mist') assert.equal(a.size.array, first.geometry.attributes.size.array)
      else assert.equal(a.position.getY(0), Math.fround(i + (i === 3 ? .06 : .02)))
      site.step(1 + i, state, sky, .22)
    }
    for (const i of [3, 0, 1, 3, 2]) {
      mat.uniformsNeedUpdate = false
      sites[i].object.onBeforeRender()
      assert.equal(mat.uniformsNeedUpdate, true)
      assert.equal(u.uTime.value, 1 + i)
      if (kind === 'mist') assert.equal(u.uAmt.value, (i === 3 ? .46 : .35) + .75 * sky.dusk + .25 * sky.night)
      else {
        assert.equal(u.uRise.value, i === 3 ? 1.26 : .75)
        assert.equal(u.uGlow.value, (i === 3 ? .55 : .35) + .65 * (1 - .22))
      }
    }
    sites.forEach(site => site.dispose())
  }
  assert.equal(disposed, 0)
  memory.disposeWorld()
  assert.equal(disposed, 2)
})

test('water caps share identical topology and pigments, preserving shore depth and independent reflections', t => {
  const cap = (n, angle) => new THREE.SphereGeometry(R, 96, 24, 0, Math.PI * 2, 0, angle)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n))
  const lake = zv(ZONES.lake), bay = zv(ZONES.harbour)
  const original = bakeShore(cap(lake, .33), p => p.clone().normalize())
  start(t)
  const a = bakeShore(cap(lake, .33)), b = bakeShore(cap(bay, .22))
  assert.deepEqual(a.attributes.aShore.array, original.attributes.aShore.array)
  assert.notEqual(a.index, b.index)
  assert.equal(a.index.array, b.index.array)
  assert.equal(a.attributes.uv.array, b.attributes.uv.array)
  assert.notEqual(a.attributes.position.array, b.attributes.position.array)
  const changed = cap(lake, .33)
  changed.attributes.uv.setX(1, .45)
  assert.notEqual(bakeShore(changed).attributes.uv.array, a.attributes.uv.array)
  const lakeU = shoreWater({ centre: lake }).uniforms
  const bayU = shoreWater({ centre: bay }).uniforms
  const seaU = shoreWater({ centre: new THREE.Vector3(0, -1, 0) }).uniforms
  assert.equal(lakeU.uSh, bayU.uSh)
  assert.equal(bayU.uLedges.value, seaU.uLedges.value)
  assert.notEqual(bayU.uRain, seaU.uRain)
  assert.notEqual(lakeU.uE1, bayU.uE1)
  assert.ok(lakeU.uBoat && !bayU.uBoat)
})

test('waterline clipping keeps the same emitted endpoints across repeated workspace use', () => {
  const geo = positions => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  const bank = geo([0,9,0, 0,11,0, 1,11,0])
  const water = geo([-2,10,-2, 2,10,-2, 0,10,2])
  const once = rockWaterline(bank, water).attributes.position
  assert.equal(once.count, 6)
  assert.equal(once.getY(0), Math.fround(10.004))
  assert.equal(once.getZ(0), Math.fround(-.006))
  assert.equal(once.getZ(1), Math.fround(.006))
  const twice = geo([...bank.attributes.position.array, ...bank.attributes.position.array])
  assert.deepEqual(rockWaterline(twice, water).attributes.position.array,
    new Float32Array([...once.array, ...once.array]))
})
