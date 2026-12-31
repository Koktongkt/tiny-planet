import test from 'node:test'
import assert from 'node:assert/strict'
import { BackSide, Group, Mesh, Points, Scene, ShaderMaterial, SkinnedMesh, InstancedMesh } from 'three'
import { horizonLists, inkFadeEntry, listsStale, meshesReleased, setOccluded } from '../../src/hull.js'
import { distribution, summarize, walkingLegs } from '../perf/walking.mjs'

test('revisits preserve the original legs and report multiple paths within one frame', () => {
  const original = ['home', 'terraces', 'grove', 'forest', 'harbour']
  assert.deepEqual(walkingLegs(true), [...original, 'forest', 'grove', 'forest'])
  assert.deepEqual(walkingLegs(false), original)
  const row = { busy: 75, interval: 80, heapMiB: 340, calls: 250, tris: 1000000 }
  const slow = { who: 'villager', obstacles: 102, waypoints: 6, ms: 61 }
  const rows = [row, { ...row, paths: [{ ...slow, ms: 4 }, slow] }, row]
  assert.deepEqual(summarize(rows, true).routing, {
    count: 2, ms: { p50: 4, p95: 61, p99: 61, worst: 61, over50: 1 }, slowest: slow,
  })
  assert.equal(summarize([row], false).routing, undefined)
  assert.equal(summarize(rows, false).frameMs.worst, 80)
})

test('preserve single-frame stalls and distinguish simulated time from rendered intervals', () => {
  const values = Array.from({ length: 100 }, (_, i) => i + 1)
  assert.deepEqual(distribution(values.reverse()), { p50: 50, p95: 95, p99: 99, worst: 100, over50: 50 })
  assert.equal(values[0], 100)
  assert.throws(() => distribution([]))
  assert.throws(() => distribution([NaN]))
  const rows = values.map(busy => ({ busy, interval: 120, heapMiB: 123, calls: 100, tris: 400 }))
  assert.equal(summarize(rows, true).frameMs, undefined)
  assert.equal(summarize(rows, false).frameMs.worst, 120)
})

test('one traversal matches the separate planet and scene lists, even after a costume swap', () => {
  const scene = new Scene(), holder = new Group(), planet = new Group(), prop = new Mesh()
  const shader = uniforms => new ShaderMaterial({ side: BackSide, uniforms })
  const ink = new Mesh(undefined, shader({ thickness: { value: .004 } }))
  const body = new SkinnedMesh(undefined, shader({ uT: { value: .005 } }))
  const outside = new Mesh(undefined, shader({ uT: { value: .001 } }))
  scene.add(outside, holder)
  holder.add(planet)
  planet.add(prop, new Points(), body, new InstancedMesh(undefined, undefined, 1))
  prop.add(new Group().add(ink))
  const lists = horizonLists()
  function check() {
    const meshes = [], outlines = []
    planet.traverse(o => {
      if ((o.isMesh || o.isPoints) && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry) meshes.push(o.id)
    })
    scene.traverse(o => { if (inkFadeEntry(o)) outlines.push(o.id) })
    lists.refresh(planet)
    assert.deepEqual(lists.meshes.map(o => o.id), meshes)
    assert.deepEqual(lists.ink.map(h => h.o.id), outlines)
  }
  check()
  const line = lists.ink.find(h => h.o === ink)
  ink.material.uniforms.thickness.value = line.cur = .002
  planet.remove(body)
  const state = {}
  assert.ok(listsStale(state, 10, 1, false))
  assert.ok(!listsStale(state, 10, 5, false))
  meshesReleased()
  assert.ok(listsStale(state, 10, 9, false))
  check()
  assert.equal(lists.ink.find(h => h.o === ink).base, .004)
  assert.ok(listsStale(state, 10, 241, false))
  assert.ok(listsStale(state, 11, 245, false))
  assert.ok(listsStale(state, 11, 246, true))
})

test('repeated occlusion respects other layers and pre-existing hidden state', () => {
  const owned = new WeakSet(), mesh = new Mesh()
  mesh.layers.set(5)
  setOccluded(mesh, owned, true)
  setOccluded(mesh, owned, false)
  assert.equal(mesh.layers.mask, 32)
  mesh.layers.enable(0)
  setOccluded(mesh, owned, true)
  setOccluded(mesh, owned, true)
  assert.equal(mesh.layers.mask, 32)
  mesh.layers.enable(0)
  setOccluded(mesh, owned, true)
  assert.equal(mesh.layers.mask, 32)
  setOccluded(mesh, owned, false)
  assert.equal(mesh.layers.mask, 33)
})

test('walking reports synchronous template misses separately from idle preparation and hits', () => {
  const row = { busy: 8, heapMiB: 400, calls: 230, tris: 1000000, interval: 18 }
  const rows = [{ ...row, field: [
    { phase: 'prepare', item: 'lotus', ms: 4.8, built: true },
    { phase: 'borrow', item: 'lotus', ms: .1, built: false },
  ] }, row, { ...row, field: [{ phase: 'borrow', item: 'ancient_shell', ms: 9.2, built: true }] }]
  assert.deepEqual(summarize(rows, false).field, {
    coldBuilds: 1, prepared: 1, worstBorrowMs: 9.2, worstPrepareMs: 4.8,
  })
  assert.equal(summarize([row], true).field, undefined)
})
