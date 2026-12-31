import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute, BufferGeometry, Mesh, PerspectiveCamera, Scene, Vector3 } from 'three'
import { createResidency } from '../../src/memory/residency.js'
import { visualGeometry, visualRecord } from '../../src/memory/visual.js'

function geometry() {
  return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(6144), 3))
}

function world(t) {
  const scene = new Scene()
  const runtime = createResidency(scene, { trim: () => 0 }, true)
  t.after(() => runtime.dispose())
  const input = { camera: new PerspectiveCamera(), planet: scene, position: new Vector3(0, 0, -1), speed: 0 }
  function place(g, visible = false) {
    const mesh = new Mesh(g)
    mesh.userData.memoryRegion = 'home'
    mesh.visible = visible
    scene.add(mesh)
    return mesh
  }
  return { place, scan(now) {
    runtime.update(now, .016, input)
    runtime.afterFrame()
    return runtime.snapshot()
  } }
}

test('shared geometry is checked once per scan, and later visible owners still protect it', t => {
  const { place, scan } = world(t)
  const g = geometry()
  place(g)
  const second = place(g, true)
  const position = g.attributes.position
  let reads = 0
  Object.defineProperty(g.attributes, 'position', { get() { reads++; return position } })
  assert.equal(scan(0).tracked, 0)
  assert.equal(reads, 1)
  visualGeometry(g)
  position.onUploadCallback()
  reads = 0
  assert.equal(scan(500).tracked, 1)
  assert.equal(reads, 1)
  assert.equal(scan(7000).releases, 0)
  second.visible = false
  assert.equal(scan(7500).releases, 0)
  assert.equal(scan(13500).releases, 1)
})

test('an unmanaged geometry can borrow a new index or attribute between scans', t => {
  const { place, scan } = world(t)
  const first = visualGeometry(geometry().setIndex([0, 1, 2]))
  const second = visualGeometry(geometry())
  for (const g of [first, second]) {
    place(g)
    g.attributes.position.onUploadCallback()
  }
  const other = geometry()
  place(other)
  place(other)
  assert.equal(scan(0).tracked, 2)
  other.setIndex(first.index)
  other.setAttribute('normal', second.attributes.position)
  assert.equal(scan(6500).releases, 0)
  assert.equal(visualRecord(first).borrowed, true)
  assert.equal(visualRecord(second).borrowed, true)
})
