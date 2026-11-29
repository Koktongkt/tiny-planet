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
