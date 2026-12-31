import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { R } from '../../src/world.js'
import { addBlockers, clearBlockers, blockersNear, pushOut } from '../../src/world/blockers.js'
import { forestContact } from '../../src/world/forestContact.js'

const at = (x, y = 0) => new Vector3(Math.sin(x / R), y / R, Math.cos(x / R)).normalize()
const circle = (x, r) => ({ n: at(x), r: r / R })
const kind = 'forest-contact-test'

function compare(resolve, n, pad) {
  const expected = n.clone(), actual = n.clone()
  assert.equal(resolve(actual), pushOut(expected, { who: 'pet', pad }))
  assert.deepEqual(actual.toArray(), expected.toArray())
  return actual
}

test('the second and third pushes can reach blockers beyond the initial search', t => {
  t.after(() => clearBlockers(kind))
  // Listed backwards, so the last obstacle pushes on pass one, the middle
  // on pass two, and the first on pass three. Only the last starts nearby.
  addBlockers(kind, [circle(1.48, .018), circle(1.325, .12), circle(-.06, 1.36)])
  const start = at(0)
  assert.equal(blockersNear(start).filter(b => b.kind === kind).length, 1)
  for (const pad of [.05, .077]) {
    const actual = compare(forestContact(pad), start, pad)
    assert.ok(start.angleTo(actual) * R > 1.53)
  }
})

test('forest contacts match the full scan on turns, jumps and registered scenery changes', t => {
  t.after(() => clearBlockers(kind))
  const squirrel = forestContact(.05), rabbit = forestContact(.077)
  function check(n) {
    compare(squirrel, n, .05)
    compare(rabbit, n, .077)
  }
  check(at(0))
  addBlockers(kind, [circle(0, .1)], { who: ['villager'] })
  check(at(0))
  addBlockers(kind, [circle(.18, .12), circle(-1, .09), circle(5.2, .17)])
  check(at(0)) // Only the rabbit touches the new circle.
  addBlockers(kind, [{ n: at(1), fwd: new Vector3(1, 1, 0), hw: .37, hd: .12 }], { who: ['pet'] })
  for (const x of [0, .59999, .60001, .99, 5.2, -1, 0]) check(at(x))
  for (let i = 0; i < 360; i++) check(at(1.72 * Math.sin(i * .041), .17 * Math.cos(i * .09)))
  check(at(1))
  clearBlockers(kind)
  check(at(1))
})
