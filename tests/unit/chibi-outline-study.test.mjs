import { cullCharacterInk } from '../../src/hull.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Color, Group, Mesh, ShaderMaterial, Vector3 } from 'three'
import { configureInk, lineSteps, lineProfiles } from '../../src/art/chibi/outlineStudy.js'
import { applySurface } from '../../src/art/chibi/surface.js'

function hull() {
  return new ShaderMaterial({
    uniforms: { uCol: { value: new Color('#3b2621') }, uT: { value: 0.001 } },
    vertexShader: 'mv.xyz += n*uT*sil*under*crease;',
  })
}
test('the four outline settings keep the role ratios and leave face artwork outside the ink pass', () => {
  assert.deepEqual(Object.values(lineSteps), [0, 0.15, 0.25, 0.4])
  assert.deepEqual(Object.values(lineProfiles).map(([factor]) => factor * lineSteps.B), [0.25, 0.3, 0.3, 0.2])
  const original = hull()
  const hair = new Mesh(undefined, original)
  const face = new Mesh(undefined, new ShaderMaterial({ uniforms: { uGaze: { value: 0 } } }))
  const oldFace = face.material
  const root = new Group()
  hair.userData.surfaceRole = 'hair'
  root.add(hair, face)
  const controls = { value: new Vector3(0.25, 1, 640) }
  const undo = applySurface(root, 1, 1, controls)
  assert.equal(hair.material.uniforms.uInkStudy, controls)
  assert.equal(hair.material.uniforms.uInkGain.value, 1.2)
  assert.equal(face.material, oldFace)
  assert.equal(original.uniforms.uInkStudy, undefined)
  undo()
  assert.equal(hair.material, original)
})
test('head attenuation and crease weights survive the distance adjustment', () => {
  const material = hull()
  material.uniforms.uHeadInk = { value: new Vector3() }
  configureInk(material, 'body', { value: new Vector3() })
  assert.match(material.vertexShader, /smoothstep\(uHeadInk.x, uHeadInk.y, position.y\)/)
  assert.match(material.vertexShader, /weight\*sil\*under\*crease/)
  assert.throws(() => configureInk(new ShaderMaterial(), 'body', {}), /hull expansion/)
})

test('existing characters keep the 0.6 px cutoff, adaptive ink can recover from a zoom', () => {
  const o = new Mesh(undefined, hull())
  o.isSkinnedMesh = true
  const h = { o }
  cullCharacterInk(h, 0.6)
  assert.ok(o.layers.isEnabled(0))
  cullCharacterInk(h, 0.59)
  assert.ok(!o.layers.isEnabled(0))
  o.layers.enable(0)
  const controls = { value: new Vector3(0.25, 0, 640) }
  configureInk(o.material, 'body', controls)
  cullCharacterInk(h, 0.35)
  assert.ok(o.layers.isEnabled(0))
  cullCharacterInk(h, 0.14)
  assert.ok(!o.layers.isEnabled(0))
  controls.value.y = 1
  cullCharacterInk(h, 0.14)
  assert.ok(o.layers.isEnabled(0))
  cullCharacterInk(h, 0.03)
  assert.ok(!o.layers.isEnabled(0))
  cullCharacterInk(h, 1.2)
  assert.ok(o.layers.isEnabled(0))
  o.layers.disable(0)
  cullCharacterInk(h, 1.2)
  assert.ok(!o.layers.isEnabled(0), 'respect an independently hidden mesh')
})

test('cached character ink tolerates a replacement surface between horizon passes', () => {
  const o = new Mesh()
  cullCharacterInk({ o }, .01)
  assert.equal(o.layers.isEnabled(0), true)
  o.material.dispose()
  o.geometry.dispose()
})
