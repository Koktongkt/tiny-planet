import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { classify, patchOutlineScale, unpatch } from '../../src/art/season/patch.js'
import { SU } from '../../src/art/season/hooks.js'
import { S_SCALE } from '../../src/art/season/glsl.js'
import { plantMaterial, plantOutline, bushGeo } from '../../src/art/vegetation/kit.js'

const mesh = (mat) => new THREE.InstancedMesh(bushGeo(2).body, mat, 1)
test('classify kit plants by their season kind', () => {
  assert.deepEqual(classify(mesh(plantMaterial(1, false, 'grass'))), { kind: 'grass', wet: true })
  assert.deepEqual(classify(mesh(plantMaterial(0.35, false, 'leaf'))), { kind: 'leaf' })
  assert.deepEqual(classify(mesh(plantMaterial(1.6, true, 'flower'))), { kind: 'flower' })
  assert.deepEqual(classify(mesh(plantOutline(1.6, 'flower'))), { kind: 'flower', outline: true })
  assert.equal(classify(mesh(plantOutline(1, 'grass'))), null)
  assert.equal(classify(mesh(plantOutline(1, 'leaf'))), null)
})
test('wildflower outline folds with its flower (season scale, shared uniform)', () => {
  const m = plantOutline(1.6, 'flower'), key0 = m.customProgramCacheKey()
  patchOutlineScale(m, 'flower')
  const sh = { uniforms: { ...m.uniforms }, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader }
  m.onBeforeCompile(sh)
  assert.ok(sh.vertexShader.includes(S_SCALE.flower))
  assert.ok(!sh.vertexShader.includes('// @season-scale'))
  assert.equal(sh.uniforms.uSeason, SU.uSeason)
  const k = m.customProgramCacheKey(); assert.notEqual(k, key0)
  SU.uSeason.value.set(0, 0, 1, 1) // a season change is a uniform write: same program key
  assert.equal(m.customProgramCacheKey(), k)
  unpatch(m); assert.equal(m.customProgramCacheKey(), key0)
})
import { PLANT_KIND } from '../../src/art/vegetation/kit.js'
test('bushes follow the grass seasons, never the tree crowns\' spring sakura (bright greens turned white)', () => {
  assert.equal(PLANT_KIND.vegBush, 'grass'); assert.equal(PLANT_KIND.vegFlowerBush, 'grass')
  assert.ok(!Object.values(PLANT_KIND).includes('leaf'))
})
