// The baker's two tables in the square: placement on the sphere and the table meshes (src/world/bakeryTables.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { R } from '../../src/world.js'
import { tableSpot, TABLE_TOP, TABLE_R, BAKER_SIZE, kneadTableGeo, breadTableGeo } from '../../src/world/bakeryTables.js'

const anchor = new THREE.Vector3(0.3, 0.9, 0.2).normalize()
const toward = new THREE.Vector3(0.1, 0.95, 0.35).normalize()

test('tableSpot puts the table dist away from the anchor, towards the square', () => {
  const { n, fwd } = tableSpot(anchor, toward, 0.1)
  assert.ok(Math.abs(n.angleTo(anchor) * R - 0.1) < 1e-4, 'distance along the surface')
  assert.ok(n.angleTo(toward) < anchor.angleTo(toward), 'on the square side of the baker')
  assert.ok(Math.abs(fwd.dot(n)) < 1e-6, 'fwd is tangent')
  const back = anchor.clone().addScaledVector(n, -anchor.dot(n)).normalize()
  assert.ok(fwd.dot(back) > 0.999, 'working side faces the baker')
})

test('table meshes are coloured, sit at TABLE_TOP and stay light', () => {
  assert.ok(TABLE_R > 0 && TABLE_R < 0.02)
  assert.ok(BAKER_SIZE > 1 && BAKER_SIZE < 1.5, 'Kiko: a little taller than the player, shorter than Gonta')
  for (const g of [kneadTableGeo(), breadTableGeo()]) {
    assert.ok(g.attributes.position && g.attributes.color)
    g.computeBoundingBox()
    const top = g.boundingBox.max.y
    assert.ok(top >= TABLE_TOP - 0.03 && top <= TABLE_TOP + 0.08 * BAKER_SIZE, `top ${top} vs ${TABLE_TOP}`)
    assert.ok(g.boundingBox.min.y >= -0.001, 'stands on the ground')
    const tris = (g.index ? g.index.count : g.attributes.position.count) / 3
    assert.ok(tris < 6000, `${tris} triangles`)
  }
})
