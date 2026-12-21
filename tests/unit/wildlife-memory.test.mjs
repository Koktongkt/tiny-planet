import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { memory } from '../../src/memory/index.js'
import { visualRecord } from '../../src/memory/visual.js'
import { meadowModel, spreadWing } from '../../src/meadow/meadowWildlife.js'
import { forestSquirrel } from '../../src/world/forestSquirrel.js'
import { cloudSheep } from '../../src/meadow/cloudSheep.js'
import { hulls } from '../../src/animals/profiles.js'
import { makeGull } from '../../src/world/gull.js'
import { shoreCrab } from '../../src/world/tideCrabs.js'
import { ownHarbourModels } from '../../src/world/harbourResources.js'
import { MAT, SHADOW } from '../../src/props/kit.js'

const meshes = (root, name) => root.getObjectByName(name).children.filter(n => n.isMesh)
const part = (root, name) => meshes(root, name)[0].geometry
const start = () => memory.start({ touch: true, inside: true, query: new URLSearchParams() })

test('rigid wildlife uses adaptive ink on the actual model variants', () => {
  start()
  try {
    const models = [
      ['smallMammal', meadowModel('rabbit')], ['smallMammal', meadowModel('alert')],
      ['smallMammal', forestSquirrel().root], ['sheep', cloudSheep()],
      ['songbird', meadowModel('song')], ['songbird', meadowModel('flight')],
      ['gull', makeGull().root], ['crab', shoreCrab().root],
    ]
    for (const [kind, model] of models) {
      const gains = new Set()
      model.traverse(mesh => {
        const u = mesh.material?.uniforms
        if (!u?.uT) return
        assert.equal(u.uT.value, hulls[kind].width, kind)
        assert.equal(u.uInkStudy.value.y, 1, kind)
        gains.add(u.uInkGain.value)
      })
      assert.ok(gains.has(1), kind)
      if (['smallMammal', 'sheep', 'gull'].includes(kind)) assert.ok(gains.has(.8), kind)
    }
  } finally { memory.disposeWorld() }
})

test('rabbit variants share only matching art and keep the original ink omissions', () => {
  start()
  try {
    const folded = meadowModel('rabbit'), alert = meadowModel('alert')
    assert.notEqual(folded.getObjectByName('head'), alert.getObjectByName('head'))
    assert.equal(part(folded, 'head'), part(alert, 'head'))
    assert.equal(part(folded, 'ear-1'), part(alert, 'ear-1'))
    assert.notEqual(part(folded, 'ear1'), part(alert, 'ear1'))
    const [body, outline] = meshes(folded, 'body')
    assert.equal(body.geometry, outline.geometry)
    assert.notEqual(body.material, outline.material)
    const [face, ink] = meshes(folded, 'head')
    assert.ok(face.geometry.index.count > ink.geometry.index.count)
    assert.ok(visualRecord(face.geometry))
    folded.getObjectByName('head').visible = false
    assert.ok(alert.getObjectByName('head').visible)
  } finally { memory.disposeWorld() }
})

test('flight reuses the songbird while preserving independent wing, eye and bill poses', () => {
  start()
  try {
    const bird = meadowModel('bird'), flight = meadowModel('flight'), song = meadowModel('song')
    assert.equal(part(bird, 'body'), part(flight, 'body'))
    assert.equal(part(bird, 'body'), part(song, 'body'))
    assert.equal(part(bird, 'eye1'), part(song, 'eye1'))
    assert.notEqual(part(bird, 'wing1'), part(flight, 'wing1'))
    const wing = spreadWing(1)
    assert.equal(part(wing, 'primary10'), part(flight, 'primary10'))
    wing.rotation.z = 0
    assert.ok(flight.getObjectByName('wing1').rotation.z > .8)
    assert.equal(song.getObjectByName('bill').rotation.x, -.44)
    assert.ok(bird.getObjectByName('bill').rotation.x > 0)
  } finally { memory.disposeWorld() }
})

test('shore and event animals outlive individual batches and release only once at world teardown', () => {
  start()
  const a = shoreCrab(), b = shoreCrab(), gull = makeGull()
  const first = root => root.getObjectByProperty('isMesh', true).geometry
  const art = first(a.root)
  assert.equal(art, first(b.root))
  a.pose(1, 1)
  assert.notEqual(a.root.children[0].position.y, b.root.children[0].position.y)
  let disposed = 0, borrowed = 0
  const observe = () => { borrowed++ }
  for (const m of [MAT, SHADOW]) m.addEventListener('dispose', observe)
  for (const g of [art, first(gull.root), part(meadowModel('bird'), 'body')]) {
    g.addEventListener('dispose', () => { disposed++ })
  }
  try {
    ownHarbourModels([a.root, b.root])()
    memory.stage('villagers', 1)
    assert.equal(disposed, 0)
    memory.disposeWorld()
    memory.disposeWorld()
    assert.equal(disposed, 3)
    assert.equal(borrowed, 0)
    start()
    assert.notEqual(first(shoreCrab().root), art)
  } finally {
    memory.disposeWorld()
    for (const m of [MAT, SHADOW]) m.removeEventListener('dispose', observe)
  }
})
