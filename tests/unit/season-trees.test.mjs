import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { classify, patchSurface } from '../../src/art/season/patch.js'
import { S_FRAG_COLOR } from '../../src/art/season/glsl.js'
import { SU } from '../../src/art/season/hooks.js'
import { TREE_IDS, TREE_KIND, treeGeo, treeMaterial, treeOutline } from '../../src/art/trees/kit.js'

const mesh = (m) => new THREE.InstancedMesh(treeGeo('treeFir', 2).body, m, 1)
test('season: tree crowns are classified by kind, masked; outlines left alone', () => {
  for (const id of TREE_IDS) assert.deepEqual(classify(mesh(treeMaterial(id))), { kind: TREE_KIND[id], masked: true }, id)
  assert.equal(classify(mesh(treeOutline('treePuffy'))), null)
})
test('season: only the leaves take the season colour and snow (bark and fruit keep theirs)', () => {
  const m = patchSurface(treeMaterial('treePersimmon'), { kind: 'leaf', masked: true, cap: true })
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.toon.vertexShader, fragmentShader: THREE.ShaderLib.toon.fragmentShader }
  m.onBeforeCompile(sh)
  assert.match(sh.vertexShader, /varying float vLeafMask;/); assert.match(sh.vertexShader, /vLeafMask = leafMask;/)
  assert.equal((sh.vertexShader.match(/attribute float leafMask;/g) || []).length, 1)
  assert.match(sh.fragmentShader, /mix\(sBase, diffuseColor\.rgb, vLeafMask\)/)
  const k = m.customProgramCacheKey(); SU.uSeason.value.set(0, 0, 0, 1); assert.equal(m.customProgramCacheKey(), k)
})
test('season: sakura blossoms on every tree in spring (no per-instance pick)', () => {
  assert.ok(S_FRAG_COLOR.sakura); assert.ok(!/step\(h,/.test(S_FRAG_COLOR.sakura))
})
