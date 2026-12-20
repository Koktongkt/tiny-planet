import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferGeometry, DynamicDrawUsage, Group, Mesh, PerspectiveCamera, Scene, SphereGeometry, Vector3 } from 'three'
import { createMemoryManager } from '../../src/memory/index.js'
import { createPressure } from '../../src/memory/pressure.js'
import { createRegions, nearDestination, readiness } from '../../src/memory/regions.js'
import { visualGeometry, visualRecord } from '../../src/memory/visual.js'
import { createResidency } from '../../src/memory/residency.js'
import { orbitDetail } from '../../src/world/orbitDetail.js'
import { region } from '../../src/world/regions.js'

const dir = id => new Vector3().copy(region(id))
const home = new Vector3(.0456, .408, .912).normalize()
const meshGeo = () => visualGeometry(new SphereGeometry(.16, 42, 32))
const upload = geometry => geometry.attributes.position.onUploadCallback()

function fixture(t, touch = true) {
  const scene = new Scene(), planet = new Group(), camera = new PerspectiveCamera()
  const registry = createMemoryManager(), runtime = createResidency(scene, registry, touch)
  const gate = new Group(), geo = meshGeo(), mesh = new Mesh(geo)
  scene.add(planet)
  planet.add(gate)
  gate.userData.memoryRegion = 'forest'
  gate.add(mesh)
  gate.visible = false
  camera.position.copy(home).multiplyScalar(12)
  upload(geo)
  t.after(() => { runtime.dispose(); registry.disposeWorld() })
  const input = { camera, planet, position: home, speed: 0, lock: false, overview: false }
  function tick(now, dt = .016) {
    scene.updateMatrixWorld()
    runtime.update(now, dt, input)
  }
  return { registry, input, gate, scene, planet, camera, mesh, geo, tick, runtime }
}

test('eight continuous regions prepare from camera, path, heading, train, sailing and overview', () => {
  const regions = createRegions()
  const forest = dir('forest'), harbour = dir('harbour')
  const first = regions.update(home, null, 0)
  assert.equal(Object.keys(first).length, 8)
  assert.equal(first.home, 'active')
  assert.equal(first.forest, 'dormant')
  assert.equal(regions.update(home, null, 0, null, forest).forest, 'prepared')
  assert.equal(regions.update(home, null, 0, harbour).harbour, 'prepared')
  assert.equal(regions.update(home, null, 0, null, null, 'forest').forest, 'prepared')
  assert.equal(nearDestination(forest, 'forest'), true)
  assert.equal(nearDestination(harbour, 'forest'), false)
  assert.equal(regions.update(home, null, 0, null, null, null, true).harbour, 'prepared')
  const start = forest.clone().applyAxisAngle(new Vector3(0, 1, 0), 1.05)
  const heading = forest.clone().projectOnPlane(start).normalize()
  assert.equal(regions.update(start, heading, 0).forest, 'distant')
  assert.equal(regions.update(start, heading, 1).forest, 'prepared')
  assert.ok(Object.values(regions.update(home, null, 0, null, null, null, false, true)).every(v => v === 'active'))
  assert.equal(readiness(.2, false, 'active'), 'active')
  assert.equal(readiness(.2, false, 'prepared'), 'prepared')
  assert.equal(readiness(1.12, false, 'distant'), 'distant')
  assert.equal(readiness(1.12, false, 'dormant'), 'dormant')
})

test('private uploads retire once and warm on the room layer with an unchanged CPU fallback', t => {
  const { scene, camera, tick, runtime, input, geo, mesh } = fixture(t)
  const positions = geo.attributes.position.array.slice()
  tick(0)
  tick(5800)
  assert.equal(runtime.snapshot().releases, 0)
  tick(6500)
  tick(8000)
  assert.equal(runtime.snapshot().releases, 1)
  assert.equal(visualRecord(geo).uploaded, false)
  camera.layers.set(5)
  input.target = dir('forest')
  tick(9000)
  const proxy = scene.children.find(o => o.isMesh && o.visible)
  assert.equal(proxy.geometry, geo)
  assert.ok(proxy.layers.test(camera.layers))
  assert.equal(proxy.material.visible, false)
  assert.equal(mesh.geometry, geo)
  assert.deepEqual(geo.attributes.position.array, positions)
  upload(proxy.geometry)
  runtime.afterFrame()
  assert.equal(runtime.snapshot().warmups, 1)
  assert.equal(proxy.visible, false)
  assert.notEqual(proxy.geometry, geo)
  runtime.dispose()
  assert.equal(proxy.parent, null)
})

test('any visible, unscoped or separately borrowed copy vetoes release, regardless of order', t => {
  const { tick, planet, geo, gate, runtime } = fixture(t)
  const outside = new Mesh(geo)
  planet.add(outside)
  const other = meshGeo()
  gate.add(new Mesh(other))
  const borrowed = new BufferGeometry().setAttribute('position', other.attributes.position)
    .setAttribute('normal', other.attributes.normal)
  planet.add(new Mesh(borrowed))
  upload(other)
  tick(0)
  tick(7000)
  outside.visible = false
  tick(14000)
  assert.equal(runtime.snapshot().releases, 0)
  outside.removeFromParent()
  tick(15000)
  tick(22000)
  assert.equal(runtime.snapshot().releases, 1)
  assert.equal(visualRecord(other).uploaded, true)
  const next = new SphereGeometry(.16, 42, 32)
  next.setIndex(other.index)
  visualGeometry(next)
  assert.equal(visualRecord(next).borrowed, true)
  const dynamic = new SphereGeometry(.16, 42, 32)
  dynamic.attributes.position.setUsage(DynamicDrawUsage)
  assert.equal(visualRecord(visualGeometry(dynamic)), undefined)
})

test('camera transitions and app suspension restart retention without aging active actors', t => {
  const { gate, mesh, geo, input, runtime, tick } = fixture(t)
  gate.userData = { memoryActor: true }
  gate.position.copy(dir('forest')).multiplyScalar(10.4)
  const location = gate.position.clone()
  tick(0)
  input.lock = true
  tick(7000)
  input.lock = false
  tick(8000)
  input.overview = true
  tick(16000)
  input.overview = false
  tick(20000)
  runtime.visibility(true, 21000)
  tick(120000)
  runtime.visibility(false, 130000)
  tick(130001, 90)
  assert.equal(runtime.snapshot().releases, 0)
  tick(134000)
  assert.equal(runtime.snapshot().actorReleases, 1)
  assert.deepEqual(gate.position, location)
  assert.equal(mesh.parent, gate)
  assert.equal(mesh.geometry, geo)
  gate.visible = true
  upload(geo)
  tick(135000)
  tick(154000)
  assert.equal(runtime.snapshot().releases, 1)
})

test('pressure prioritises scratch, then expired caches and only then invisible buffers', t => {
  const { registry, gate, geo, runtime, tick } = fixture(t)
  const events = []
  registry.onTrim('first', () => { throw Error('old handler') })
  registry.onTrim('first', phase => { events.push(phase); return 128 })
  geo.addEventListener('dispose', () => events.push('release'))
  tick(0)
  tick(7000)
  assert.deepEqual(events, ['scratch', 'expired', 'release'])
  assert.equal(runtime.snapshot().trimmedBytes, 256)
  gate.visible = true
  registry.disposeWorld()
  assert.equal(registry.trim('scratch', 8000), 0)
  const phone = createPressure(true), desktop = createPressure(false)
  assert.ok(phone.policy.retain < desktop.policy.retain)
  assert.ok(phone.policy.warm < desktop.policy.warm)
  assert.equal(phone.sample(70 * 1048576, 16, false).warm, 0)
  assert.equal(desktop.sample(70 * 1048576, 16, false).pause, false)
  for (let i = 0; i < 8; i++) phone.sample(0, 33, false)
  assert.equal(phone.policy.pause, false)
  for (let i = 0; i < 3; i++) phone.sample(0, 60, false)
  assert.equal(phone.policy.pause, true)
})

test('expired orbit indices release independently of their restored close meshes', () => {
  const detail = orbitDetail(), mesh = new Mesh(new SphereGeometry(.14, 64, 48).toNonIndexed()), original = mesh.geometry
  detail.reduce(mesh)
  const far = mesh.geometry
  assert.notEqual(far, original)
  const bytes = far.index.array.byteLength
  let released = 0
  far.addEventListener('dispose', () => {
    assert.equal(far.attributes.position, undefined)
    released++
  })
  assert.equal(detail.trim(500, 50), 0)
  detail.restore(500)
  assert.equal(detail.trim(540, 50), 0)
  assert.equal(detail.trim(560, 50), bytes)
  assert.equal(mesh.geometry, original)
  assert.ok(mesh.geometry.attributes.position)
  assert.equal(released, 1)
  original.dispose()
  assert.equal(released, 1)
})
