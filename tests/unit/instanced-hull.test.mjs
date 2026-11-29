import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { hullMirror } from '../../src/hull.js'

const entry = (on) => { const mesh = new THREE.Object3D(), hull = new THREE.Object3D(); if (!on) mesh.layers.disable(0); return { mesh, hull } }
test('hullMirror copies the close mesh visibility to its outline hull', () => {
  const off = entry(false); hullMirror(off); assert.equal(off.hull.layers.isEnabled(0), false)
  const on = entry(true); on.hull.layers.disable(0); hullMirror(on); assert.equal(on.hull.layers.isEnabled(0), true)
})
test('hullMirror ignores entries without a hull', () => { const e = { mesh: new THREE.Object3D() }; assert.doesNotThrow(() => hullMirror(e)) })

import { wantsClusters, inkFadeEntry } from '../../src/hull.js'
test('review fix: sets can opt into clustering below the default threshold', () => {
  assert.equal(wantsClusters(159), false); assert.equal(wantsClusters(160), true)
  assert.equal(wantsClusters(159, 1), true); assert.equal(wantsClusters(0, 1), false)
})
test('review fix: instanced plant outlines are not faded by the character-ink pass', () => {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uT: { value: 0.0075 } } })
  assert.equal(inkFadeEntry(new THREE.InstancedMesh(new THREE.BufferGeometry(), mat, 1)), null)
  const shared = inkFadeEntry(new THREE.Mesh(new THREE.BufferGeometry(), mat)); assert.equal(shared.shared, true); assert.equal(shared.base, 0.0075)
  const parent = new THREE.Mesh(), mid = new THREE.Group(), hull = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { thickness: { value: 0.01 } } }))
  parent.add(mid); mid.add(hull); const e = inkFadeEntry(hull); assert.equal(e.p, parent); assert.equal(e.base, 0.01)
})

import { bucketByDir } from '../../src/hull.js'
test('trees: coarse clustering buckets items by the nearest of the given directions', () => {
  const dirs = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0)]
  const items = [[2, 0.1, 0], [3, -0.2, 0.1], [-1, 0, 0]].map(p => ({ pos: new THREE.Vector3(...p) }))
  const b = bucketByDir(items, dirs); assert.equal(b[0].length, 2); assert.equal(b[1].length, 1)
})

import { clusterRad } from '../../src/hull.js'
test('review fix: a cluster of tall trees widens its horizon radius by how far their tops show over it', () => {
  const c = new THREE.Vector3(0, 0, 1), it = { pos: new THREE.Vector3(0, 0, 10), s: 1 }
  assert.ok(clusterRad([it], c, 0.5, 10) < 0.35)
  assert.ok(clusterRad([it], c, 5.4, 10) > 0.8, 'tall giant must stay visible past the horizon')
})
