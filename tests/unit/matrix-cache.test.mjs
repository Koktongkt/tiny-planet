// Matrix cache: unchanged objects skip the rebuild, any change (or a moved parent) still gives the same
// world matrices as stock three.js.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { installMatrixCache } from '../../src/matrixCache.js'

installMatrixCache(THREE.Object3D)

const close = (a, b) => a.elements.forEach((v, i) => assert.ok(Math.abs(v - b.elements[i]) < 1e-12, `element ${i}: ${v} vs ${b.elements[i]}`))
function expected(o) { // stock world matrix, built by hand from the chain
  const m = new THREE.Matrix4().compose(o.position, o.quaternion, o.scale)
  return o.parent ? new THREE.Matrix4().multiplyMatrices(expected(o.parent), m) : m
}
function tree() {
  const scene = new THREE.Scene(), planet = new THREE.Group(), prop = new THREE.Mesh(), leaf = new THREE.Object3D()
  scene.add(planet); planet.add(prop); prop.add(leaf)
  prop.position.set(1, 2, 3); leaf.position.set(0, 1, 0); leaf.rotation.set(0.2, 0.4, 0.1); leaf.scale.setScalar(2)
  scene.updateMatrixWorld()
  return { scene, planet, prop, leaf }
}

test('an unchanged object keeps its matrices and is not marked dirty', () => {
  const { scene, leaf } = tree()
  const before = leaf.matrixWorld.clone()
  leaf.updateMatrix()
  assert.equal(leaf.matrixWorldNeedsUpdate, false)
  scene.updateMatrixWorld()
  close(leaf.matrixWorld, before)
})

test('moving, rotating or scaling an object updates it and its children', () => {
  const { scene, prop, leaf } = tree()
  prop.position.x = 5; scene.updateMatrixWorld(); close(leaf.matrixWorld, expected(leaf))
  prop.rotation.y = 1.1; scene.updateMatrixWorld(); close(leaf.matrixWorld, expected(leaf))
  prop.scale.set(1, 3, 1); scene.updateMatrixWorld(); close(leaf.matrixWorld, expected(leaf))
  leaf.quaternion.set(0, 0, Math.sin(0.3), Math.cos(0.3)); scene.updateMatrixWorld(); close(leaf.matrixWorld, expected(leaf))
})

test('a turning planet still carries every descendant', () => {
  const { scene, planet, leaf } = tree()
  planet.rotation.y = 0.7; planet.updateMatrixWorld()
  close(leaf.matrixWorld, expected(leaf))
  scene.updateMatrixWorld(); close(leaf.matrixWorld, expected(leaf))
})

test('a newly added child gets its world matrix on the next update', () => {
  const { scene, prop } = tree()
  const kid = new THREE.Object3D(); kid.position.set(0, 0, 4); prop.add(kid)
  scene.updateMatrixWorld()
  close(kid.matrixWorld, expected(kid))
})

test('getWorldPosition and lookAt still work', () => {
  const { prop, leaf } = tree()
  prop.position.y = -2
  const p = leaf.getWorldPosition(new THREE.Vector3())
  const e = new THREE.Vector3().setFromMatrixPosition(expected(leaf))
  assert.ok(p.distanceTo(e) < 1e-12)
  leaf.lookAt(0, 0, 0); leaf.updateWorldMatrix(true, false); close(leaf.matrixWorld, expected(leaf))
})

test('installing twice is harmless', () => {
  const fn = THREE.Object3D.prototype.updateMatrix
  installMatrixCache(THREE.Object3D)
  assert.equal(THREE.Object3D.prototype.updateMatrix, fn)
})
