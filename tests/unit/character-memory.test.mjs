import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, BufferAttribute, Color, Group, Mesh, ShaderMaterial, SphereGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { accessoryBall, costumeBatch } from '../../src/characters/rig/costume.js'
import { createLods } from '../../src/characters/rig/lifetime.js'
import { applySurface } from '../../src/art/chibi/surface.js'
import { memory } from '../../src/memory/index.js'

// Reference the previous expanded draw stream, including intentionally absent ink.
function expanded(entries, ink) {
  return mergeGeometries(entries.filter(([, , outlined = true]) => !ink || outlined).map(([source, tint]) => {
    const g = source.index ? source.toNonIndexed() : source.clone()
    g.deleteAttribute('uv')
    if (!ink) {
      const rgb = new Color(tint).toArray()
      const colors = new Float32Array(g.attributes.position.count * 3)
      for (let i = 0; i < colors.length; i += 3) colors.set(rgb, i)
      g.setAttribute('color', new BufferAttribute(colors, 3))
    }
    return g
  }))
}

test('indexed costume pieces preserve every triangle, normal, colour seam and ink exclusion', () => {
  const bead = new SphereGeometry(1, 20, 14).scale(.02, .014, .018)
  const trim = new BoxGeometry().toNonIndexed()
  const entries = [[bead, '#f8cdaa'], [trim, '#e0614f', false], [bead, '#5b86c0']]
  const first = costumeBatch(entries, new ShaderMaterial(), new ShaderMaterial())
  assert.equal(first.children.length, 2)
  first.children.forEach(({ geometry }, i) => {
    const original = expanded(entries, i === 1)
    const rendered = geometry.toNonIndexed()
    assert.ok(geometry.attributes.position.count < original.attributes.position.count)
    for (const [name, attr] of Object.entries(original.attributes)) {
      assert.deepEqual(rendered.attributes[name].array, attr.array, name)
    }
  })
  const next = costumeBatch(entries, new ShaderMaterial(), new ShaderMaterial())
  const x = bead.attributes.position.getX(0)
  first.children[0].geometry.attributes.position.setX(0, 1)
  assert.equal(next.children[0].geometry.attributes.position.getX(0), x)
  assert.equal(first.children[1].geometry.attributes.position.getX(0), x)
  assert.equal(bead.attributes.position.getX(0), x)
  assert.equal(trim.index, null)
})

test('rig replacement detaches retired detail nodes and applies current visibility to replacements', () => {
  const lods = createLods()
  const old = new Group(), next = new Group()
  const ref = lods.ref(1)
  ref(old)
  lods.update(1)
  assert.equal(old.visible, false)
  ref(null)
  ref(next)
  assert.equal(next.visible, false)
  lods.update(0)
  assert.equal(next.visible, true)
  assert.equal(old.visible, false)
})

test('cel finishes are shared by source and role until the last rig releases them, ink stays private', () => {
  const source = new ShaderMaterial({ uniforms: { uShadeTint: { value: new Color() }, uColor: { value: new Color() } } })
  const ink = new ShaderMaterial({ uniforms: { uT: { value: .004 }, uCol: { value: new Color() } } })
  const actor = () => new Group().add(new Mesh(undefined, source), new Mesh(undefined, ink))
  const a = actor(), b = actor(), before = memory.resources.size
  const releaseA = applySurface(a, 1, 1), releaseB = applySurface(b, 1, 1.2)
  const shared = a.children[0].material
  let disposals = 0
  shared.addEventListener('dispose', () => disposals++)
  assert.equal(shared, b.children[0].material)
  assert.notEqual(a.children[1].material, b.children[1].material)
  assert.notEqual(a.children[1].material.uniforms.uT.value, b.children[1].material.uniforms.uT.value)
  releaseA()
  assert.equal(disposals, 0)
  assert.equal(a.children[0].material, source)
  assert.equal(b.children[0].material, shared)
  releaseB()
  assert.equal(disposals, 1)
  assert.equal(memory.resources.size, before)
})

test('the cast borrows a single immutable accessory until world shutdown', () => {
  const ball = accessoryBall(), second = accessoryBall()
  assert.equal(ball, second)
  const firstX = ball.attributes.position.getX(0)
  second.clone().translate(1, 0, 0)
  assert.equal(ball.attributes.position.getX(0), firstX)
  let releases = 0
  ball.addEventListener('dispose', () => releases++)
  memory.disposeWorld()
  assert.equal(releases, 1)
})
