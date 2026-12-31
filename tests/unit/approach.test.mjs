import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute, BufferGeometry, Group, Mesh, PerspectiveCamera, Scene, Vector3 } from 'three'
import { createResidency } from '../../src/memory/residency.js'
import { visualGeometry, visualRecord } from '../../src/memory/visual.js'
import { region } from '../../src/world/regions.js'

const at = name => new Vector3().copy(region(name))
const normal = (n, east) => n.clone().applyAxisAngle(new Vector3(0, 1, 0), east)
function fixture(t, touch = true) {
  const scene = new Scene(), planet = new Group(), camera = new PerspectiveCamera()
  planet.rotation.set(.22, -.87, .53)
  scene.add(planet)
  const runtime = createResidency(scene, { trim: () => 0 }, touch)
  t.after(() => runtime.dispose())
  const input = { planet, camera, position: at('village'), speed: 0 }
  function place(n, region = 'village', geometry) {
    const g = geometry || visualGeometry(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(6144), 3)))
    const mesh = new Mesh(g)
    mesh.position.copy(n).multiplyScalar(10.4)
    mesh.userData.memoryRegion = region
    mesh.visible = false
    planet.add(mesh)
    if (!geometry) visualRecord(g).releases = 1
    return mesh
  }
  function scan(now, dt = .016) {
    scene.updateMatrixWorld()
    camera.position.copy(input.position).multiplyScalar(12).applyMatrix4(planet.matrixWorld)
    runtime.update(now, dt, input)
    const list = scene.children.filter(o => o.visible && o.isMesh).map(o => o.geometry)
    runtime.afterFrame()
    return list
  }
  return { input, place, scan, runtime }
}

test('choose the approaching placement after all owners, even with a stale rider heading', t => {
  const { input, place, scan } = fixture(t)
  const start = input.position.clone()
  const behind = place(normal(start, -.15)), rest = place(start)
  const shared = place(normal(start, -.25))
  place(normal(start, .15), 'village', shared.geometry)
  assert.deepEqual(scan(0), [rest.geometry])
  // Train position changes while the seated character's walk speed stays zero.
  input.position.copy(normal(start, .05))
  assert.deepEqual(scan(500), [shared.geometry])
  input.position.copy(normal(start, -.015))
  assert.deepEqual(scan(1000), [behind.geometry])
  input.overview = true
  assert.deepEqual(scan(1500), [])
  input.overview = false
  input.position.copy(start)
  assert.deepEqual(scan(2000), [rest.geometry])
  input.target = normal(start, .15)
  rest.visible = true
  assert.deepEqual(scan(2500), [shared.geometry])
  assert.equal(shared.visible, false)
})

test('prioritise the next rail stop, map lake to lakeside, then honour all vetoes', t => {
  const { input, place, scan } = fixture(t)
  const local = place(input.position)
  const lake = place(at('lake'), 'lakeside'), forest = place(at('forest'), 'forest')
  input.trainTo = 'lake'
  assert.deepEqual(scan(0), [lake.geometry])
  input.trainTo = 'forest'
  input.trainNext = 'lake'
  input.position.copy(at('lake'))
  assert.deepEqual(scan(500), [lake.geometry])
  place(at('lake'), 'lakeside', lake.geometry).visible = true
  input.trainNext = 'forest'
  assert.deepEqual(scan(1000), [forest.geometry])
  const borrowed = new BufferGeometry().setAttribute('normal', forest.geometry.attributes.position)
  place(at('lake'), 'lakeside', borrowed)
  assert.deepEqual(scan(1500), [local.geometry])
  input.lock = true
  assert.deepEqual(scan(2000), [])
})

test('reserve all upload bytes, never spend past the ceiling or pre-upload first-use models', t => {
  const { input, place, scan, runtime } = fixture(t, false)
  const live = place(input.position)
  live.visible = true
  const state = visualRecord(live.geometry)
  state.uploaded = true
  state.bytes = 192 * 1048576 - 49152
  const cold = place(input.position)
  visualRecord(cold.geometry).releases = 0
  const large = place(input.position)
  visualRecord(large.geometry).bytes = 65536
  const list = [.18, .04, .11, -.06, .22].map(d => place(normal(input.position, d)).geometry)
  assert.deepEqual(scan(0), [list[1], list[3]])
  state.bytes = 0
  assert.deepEqual(scan(750), [large.geometry, list[1], list[3], list[2]])
  runtime.visibility(true, 800)
  assert.deepEqual(scan(1500), [])
  runtime.visibility(false, 1800)
  scan(2250)
  scan(3000, .08)
  scan(3750, .08)
  assert.deepEqual(scan(4500, .08), [])
  assert.equal(runtime.snapshot().policy.pause, true)
})
