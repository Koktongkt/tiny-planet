import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, ShaderMaterial, Color } from 'three'
import { finishEyes, applySurface } from '../../src/art/chibi/surface.js'

test('shared eye finish preserves gaze geometry, expression and individual iris palette', () => {
  const face = Object.freeze({
    glint: 0.53,
    linerScale: 0.77,
    iris: { mid: '#654428' },
    eyeDx: 0.005,
    eyeDy: 0.007,
    linerWing: true,
    irisHeight: 0.92,
  })
  const soft = finishEyes(face, 0.5)
  const full = finishEyes(face, 1)
  assert.equal(soft.glint, (face.glint + full.glint) / 2)
  assert.equal(full.glint, 0.68)
  assert.equal(full.linerScale, 0.88)
  for (const key of ['iris', 'eyeDx', 'eyeDy', 'linerWing', 'irisHeight']) assert.equal(face[key], full[key])
  assert.equal(full.hl2, 0)
})

test('per-role variants share the lights and geometry but never recolour the cached source', () => {
  const root = new Group()
  const cached = new ShaderMaterial({
    uniforms: { uShadeTint: { value: new Color() }, uColor: { value: new Color() } },
    fragmentShader: '// chibi-lighting\n// chibi-sheen',
  })
  const ink = new ShaderMaterial({ uniforms: { uCol: { value: new Color('#3b2621') }, uT: { value: 0.0042 } } })
  const hair = new Mesh(undefined, cached),
    prop = new Mesh(undefined, cached),
    line = new Mesh(undefined, ink)
  hair.userData.surfaceRole = 'hair'
  prop.userData.surfaceRole = 'prop'
  hair.add(line)
  root.add(hair, prop)
  const geo = hair.geometry
  applySurface(root, 0, 1)()
  assert.equal(hair.material, cached)
  const undo = applySurface(root, 1, 1.25)
  assert.equal(hair.geometry, geo)
  assert.equal(hair.material.uniforms.uShadeTint, cached.uniforms.uShadeTint)
  assert.equal(hair.material.defines.HEAD_PARTS, 1)
  assert.equal(prop.material.defines.HELD_ITEM, 1)
  assert.equal(cached.defines.HEAD_PARTS, undefined)
  assert.ok(Math.abs(line.material.uniforms.uT.value - 0.00188 / 1.25) < 1e-10)
  assert.equal(ink.uniforms.uT.value, 0.0042)
  assert.equal(ink.uniforms.uCol.value.getHexString(), '3b2621')
  undo()
  assert.equal(prop.material, cached)
  assert.equal(hair.material, cached)
  assert.equal(line.material, ink)
})
