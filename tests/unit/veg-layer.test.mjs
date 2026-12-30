import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { buildVeg, regionOf, mulberry32, PRESETS, VARIANTS } from '../../src/world/vegLayer.js'
import { coveGround } from '../../src/world/lakePlanting.js'
import { PLANT_KIND } from '../../src/art/vegetation/kit.js'

// a fake unit planet: forest cap at the north pole, a "peak" cap at the south pole, a forbidden cap on +x
const UP = new THREE.Vector3(0, 1, 0)
function around(c, d, b) { c = c.clone().normalize(); const e1 = new THREE.Vector3(0, 1, 0).cross(c); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0); e1.normalize(); const e2 = new THREE.Vector3().crossVectors(c, e1); return c.multiplyScalar(Math.cos(d)).addScaledVector(e1, Math.sin(d) * Math.cos(b)).addScaledVector(e2, Math.sin(d) * Math.sin(b)).normalize() }
const NO = new THREE.Vector3(1, 0, 0), BED = new THREE.Vector3(0, 0, 1)
const env = (o = {}) => ({ seed: 1, touch: false, dens: 1, LAWN: 1, K: 1, R: 1,
  regions: [{ id: 'forest', c: new THREE.Vector3(0, 1, 0), r: 0.6 }, { id: 'giant', c: new THREE.Vector3(0, 1, 0), r: 0.2 }, { id: 'peak', c: new THREE.Vector3(0, -1, 0), r: 0.6 }],
  place: (n, lift = 0, spin = 0) => { n = n.clone().normalize(); return { pos: n.clone(), q: new THREE.Quaternion().setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, spin)), n } },
  around, busy: (n) => n.angleTo(NO) < 0.5, clear: (n) => n.angleTo(NO) >= 0.5 && n.angleTo(BED) >= 0.3,
  verge: { pick: () => null, ok: () => true }, trees: [], houses: [], ...o })
const all = (sets) => sets.flatMap(s => s.items.map(it => ({ ...it, id: s.id })))

test('veg layer: deterministic per seed', () => {
  const a = all(buildVeg(env())), b = all(buildVeg(env())), c = all(buildVeg(env({ seed: 2 })))
  assert.ok(a.length > 500)
  assert.deepEqual(a.map(i => i.pos.toArray()), b.map(i => i.pos.toArray()))
  assert.notDeepEqual(a.slice(0, 20).map(i => i.pos.toArray()), c.slice(0, 20).map(i => i.pos.toArray()))
})
test('veg layer: placement filters are respected', () => {
  for (const it of all(buildVeg(env()))) { assert.ok(it.pos.angleTo(NO) >= 0.5); assert.ok(it.pos.angleTo(BED) >= 0.3) }
})
test('veg layer: regional mix', () => {
  const items = all(buildVeg(env())), inR = (c, r) => items.filter(i => i.pos.angleTo(c) < r)
  const forest = inR(new THREE.Vector3(0, 1, 0), 0.55), peak = inR(new THREE.Vector3(0, -1, 0), 0.55)
  assert.ok(forest.filter(i => i.id === 'vegFern').length / forest.length >= 0.35)
  assert.equal(peak.filter(i => i.id === 'vegTallGrass' || i.id === 'vegFern').length, 0)
})
test('veg layer: one lawn knob', () => {
  const n1 = all(buildVeg(env({ LAWN: 1 }))).length, n5 = all(buildVeg(env({ LAWN: 0.5 }))).length
  assert.ok(n5 / n1 > 0.4 && n5 / n1 < 0.6, `${n5} / ${n1}`)
})
test('veg layer: per-plant variation (uniform scale, variants; phones one variant)', () => {
  const sets = buildVeg(env())
  for (const it of all(sets)) assert.ok(it.s >= 0.8 && it.s <= 1.25)
  assert.ok(sets.filter(s => s.id === 'vegGrass').length >= 2)
  assert.equal(buildVeg(env({ touch: true })).filter(s => s.id === 'vegGrass').length, 1)
  assert.equal(VARIANTS.vegGrass.length, 2)
})
test('veg layer: sets carry kind, petals and sway', () => {
  for (const s of buildVeg(env())) { assert.equal(s.kind, PLANT_KIND[s.id]); assert.equal(s.petals, s.id === 'vegFlower'); assert.ok(s.sway > 0); assert.ok(s.items.length > 0) }
})
test('veg layer: verge, tree feet and house walls', () => {
  const T = new THREE.Vector3(0, 0, -1), H = new THREE.Vector3(-1, 0, 0)
  const sets = buildVeg(env({ LAWN: 0, verge: { pick: (rng) => around(new THREE.Vector3(0, -0.3, -1), rng() * 0.2, rng() * 6.28), ok: () => true }, trees: Array(20).fill(T), houses: [{ n: H, wall: (x, z) => around(H, Math.hypot(x, z), Math.atan2(z, x)) }] }))
  const ids = new Set(sets.map(s => s.id))
  for (const id of ['vegTallGrass', 'vegFern', 'vegBush']) assert.ok(ids.has(id), id)
})
test('regionOf: smallest containing region wins, else default', () => {
  const R = env().regions
  assert.equal(regionOf(new THREE.Vector3(0, 1, 0), R), 'giant')
  assert.equal(regionOf(around(new THREE.Vector3(0, 1, 0), 0.4, 0), R), 'forest')
  assert.equal(regionOf(new THREE.Vector3(1, 0, 0), R), 'default')
})
test('presets: mixes sum to 1, rng in [0,1)', () => {
  for (const [k, p] of Object.entries(PRESETS)) assert.ok(Math.abs(Object.values(p.mix).reduce((a, b) => a + b, 0) - 1) < 1e-9, k)
  const r = mulberry32(5); for (let i = 0; i < 1000; i++) { const x = r(); assert.ok(x >= 0 && x < 1) }
})

test('review fix: no plant stands inside solid things (houses, mills, zone props)', () => {
  const HOUSE = new THREE.Vector3(0, 0, -1)
  const items = all(buildVeg(env({ solid: (n) => n.angleTo(HOUSE) < 0.35 })))
  assert.ok(items.length > 500)
  for (const it of items) assert.ok(it.pos.angleTo(HOUSE) >= 0.35)
})
test('review fix: her own cottage gets no wall bushes (her yard has its own)', () => {
  const H = new THREE.Vector3(-1, 0, 0), wall = (x, z) => around(H, Math.hypot(x, z), Math.atan2(z, x))
  const own = all(buildVeg(env({ LAWN: 0, houses: [{ n: H, wall, own: true }] })))
  assert.equal(own.length, 0)
  assert.ok(all(buildVeg(env({ LAWN: 0, houses: [{ n: H, wall }] }))).length > 0)
})

test('lakeshore pockets use the shared flowers and grasses and respect clearings on both tiers', () => {
  for (const touch of [false, true]) {
    const lakeBank = { plants: coveGround(), ok: n => n.y < .2 }
    const items = all(buildVeg(env({ touch, dens: 0, lakeBank })))
    assert.deepEqual(new Set(items.map(i => i.id)), new Set(['vegFlower','vegGrass','vegTallGrass']))
    assert.ok(items.every(i => lakeBank.ok(i.n)))
  }
})
