import './_dom-stub.mjs'
import { Vector3 } from 'three'
import { DOG_CFG } from '../../src/pets/dogConfig.js'
import { CAT_CFG } from '../../src/pets/catConfig.js'
import { CALICO_CFG } from '../../src/pets/calicoConfig.js'
import { makeFlock } from '../../src/meadow/cloudFlock.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { catalogue } from '../../src/animals/catalogue.js'
import { animalDirectory } from '../../tools/animal-guide.mjs'
import { hulls, footprints, hopperLength, butterflySpan } from '../../src/animals/profiles.js'
import { shelter, forestAwake, roofDaylight, birdMorning, gullWeather, dragonflyWeather,
  fishJumpWeather, duckDay, gatheringDay, insectHeight } from '../../src/animals/encounters.js'
import { bodyRadius } from '../../src/physics/actorSpace.js'
import { FISH, fishFor } from '../../src/game/fishTable.js'
import { FISH_ART } from '../../src/art/fish/art.js'
import { buildFishGeometry } from '../../src/art/fish/geometry.js'
import { fishHullGeometry, fishInkMaterial } from '../../src/art/fish/material.js'
import { dragonflyModel } from '../../src/world/dragonflyModel.js'
import { family, duckPose } from '../../src/world/duckFamily.js'
import { newBrood } from '../../src/world/duckRoutine.js'
import { newPond } from '../../src/world/pondRoutine.js'

const file = name => new URL('../../' + name, import.meta.url)
const read = name => readFileSync(file(name), 'utf8').replaceAll('\r\n','\n')

test('the directory covers resident roles and each catch, with working sources and checks', () => {
  const ids = new Set(catalogue.map(a => a.id))
  assert.equal(ids.size, catalogue.length)
  for (const id of ['pip','mochi','kinako','sheep','rabbit','squirrel','songbird','visitor','chaseBird','skyBird',
    'gull','crab','duck','duckling','frog','turtle','dragonfly','butterfly','grasshopper','firefly','pondFish','jumpFish']) {
    assert.ok(ids.has(id), id)
  }
  for (const a of catalogue) {
    for (const key of ['name','habitat','look','motion','behaviour','interaction','space','conditions','owner','test']) {
      assert.ok(a[key]?.trim(), a.id + ' needs ' + key)
    }
    if (a.radius) assert.ok(a.contact > 0)
    if (!a.hull) assert.ok(['silhouette','prop','modelled','wing','glow','swim'].includes(a.finish), a.id)
    for (const path of [a.model, a.motion, a.routine, ...a.related]) assert.ok(existsSync(file('src/' + path)), path)
    assert.ok(existsSync(file('tests/unit/' + a.test + '.test.mjs')), a.test)
  }
  for (const key of Object.keys(hulls)) assert.ok(catalogue.some(a => a.finish === key), key)
  assert.equal(read('docs/animal-directory.md'), animalDirectory(), 'Run node tools/animal-guide.mjs')
})

test('B pets and Option 1 wildlife use scale-specific warm ink and unchanged contacts', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(hulls).map(([id,h]) => [id, h.width])), {
    pet:.0019, sheep:.0019, smallMammal:.001475, songbird:.00092, gull:.00145,
    crab:.0011, duck:.0017, duckling:.00118, turtle:.00162, frog:.00128, dragonfly:.00087,
  })
  for (const [id,h] of Object.entries(hulls)) assert.equal(h.colour, id==='dragonfly'?'#544039':'#4a3a35')
  for (const id of ['visitor','chaseBird','songbird']) assert.equal(catalogue.find(a => a.id===id).hull, hulls.songbird)
  assert.deepEqual(footprints, {dog:.142,cat:.102,sheep:.168,smallSheep:.128,bird:.044,duck:.081})
  for (const [name, value] of Object.entries(footprints)) assert.equal(bodyRadius[name], value)
  assert.equal(butterflySpan, .056)
  assert.equal(hopperLength, .045)
})

test('companions retain distinct coats, proportions and stride profiles', () => {
  assert.deepEqual([DOG_CFG, CAT_CFG, CALICO_CFG].map(p => [p.col.main,p.head,p.legH,p.stride]), [
    ['#e07f30',.072,.056,.055], ['#f0cc98',.075,.05,.045], ['#f7ead5',.064,.055,.045],
  ])
  assert.equal(DOG_CFG.tail.ring,.031)
  assert.equal(CAT_CFG.tail.seg,.019)
  assert.equal(CALICO_CFG.tail.seg,.015)
  assert.equal(CALICO_CFG.coat,'calico')
  assert.notEqual(CALICO_CFG.col,CAT_CFG.col)
  assert.notEqual(CALICO_CFG.tail,CAT_CFG.tail)
})

test('the four sheep keep independent actions, staggered clocks and distinct shelter slots', () => {
  const flock = Array.from({length:4}, () => ({n:new Vector3(), f:new Vector3()}))
  const step = makeFlock(flock)
  assert.equal(new Set(flock.map(s => s.elapsed)).size,4)
  step(.01,10)
  assert.equal(new Set(flock.map(s => s.elapsed)).size,4)
  const morning = flock.map(s => s.home.clone()), distinct = () => new Set(flock.map(s => s.home.toArray().join(','))).size
  assert.equal(distinct(),4)
  flock[0].held = true
  const pause = flock[0].elapsed
  // Each hears the rain in her own second or two. A held sheep waits, then follows once she is let go.
  for (let i = 0; i < 40; i++) step(.05,10,true)
  assert.equal(flock[0].elapsed,pause)
  assert.ok(flock[0].home.equals(morning[0]) && flock.slice(1).every((s,i) => !s.home.equals(morning[i + 1])))
  flock[0].held = false
  step(.05,10,true)
  assert.ok(!flock[0].home.equals(morning[0]))
  assert.equal(distinct(),4)
  assert.ok(new Set(flock.map(s => s.action)).size > 1)
  step(.01,10,false)
  assert.ok(flock.every(s => s.drying))
})

test('habitats keep independent weather, light and rare encounter thresholds', () => {
  const sky = {day:1, night:0, rain:0, wet:0, kind:'clear'}
  assert.ok(forestAwake(sky) && roofDaylight(sky) && dragonflyWeather(sky) && fishJumpWeather(sky))
  assert.equal(forestAwake({...sky, night:.6}), false)
  assert.equal(roofDaylight({...sky, night:.45}), false)
  assert.equal(forestAwake({...sky, night:.45}), true)
  for (const kind of ['drizzle','rain','storm']) {
    const wet = {...sky, kind}
    assert.ok(shelter(wet) && !forestAwake(wet) && !roofDaylight(wet))
    assert.equal(duckDay(6, 1, shelter(wet)), false)
  }
  assert.ok(gullWeather(.08) && !gullWeather(.081))
  assert.ok(!dragonflyWeather({...sky,wet:.82}) && !dragonflyWeather({...sky,day:.46}))
  assert.ok(!dragonflyWeather({...sky,rain:.1}) && fishJumpWeather({...sky,rain:.1}))
  assert.ok(!fishJumpWeather({...sky,rain:.5}) && !fishJumpWeather({...sky,day:.4}))
  assert.ok(birdMorning(2,'morning',.09) && !birdMorning(1,'morning',0) && !birdMorning(2,'morning',.1))
  assert.ok(duckDay(6,.35,false) && !duckDay(7,1,false) && !duckDay(6,.349,false))
  assert.deepEqual(Array.from({length:48},(_,i)=>i).filter(gatheringDay), [6,22,38])
})

test('a landing, a flutter and a family turn never share the same pose state', () => {
  assert.equal(insectHeight(true,.5,.21,.1,2), .13)
  assert.ok(Math.abs(insectHeight(true,1,.42,.1,1)-.085) < 1e-10)
  assert.ok(insectHeight(false,.5,1.1,.1,1) > .39)
  assert.deepEqual(family.map(a => [a.lag,a.lane,a.size]), [[0,0,.78],[.282,.066,.49],[.503,-.064,.46],[.734,.025,.47]])
  const a = newBrood(), b = newBrood()
  a.birds.forEach((bird,i) => duckPose(bird,i,1.35))
  assert.equal(new Set(a.birds.map(bird => bird.bob)).size,4)
  assert.ok(b.birds.every(bird => bird.bob === undefined))
  const pond = newPond()
  pond.hop = 1
  assert.equal(newPond().hop, -Infinity)
})

test('both dragonfly palettes keep transparent wings and independent hinges', () => {
  const insects = [dragonflyModel(0), dragonflyModel(1)]
  for (const insect of insects) {
    assert.equal(insect.wings.length,4)
    assert.equal(insect.outline.uniforms.uT.value, .00087)
    for (const wing of insect.wings) {
      let membranes = 0
      wing.traverse(o => { if (o.material?.transparent && !o.material.depthWrite) membranes++ })
      assert.ok(membranes > 0)
    }
  }
  const other = insects[1].wings[0].rotation.x
  insects[0].wings[0].rotation.x += 1
  assert.equal(insects[1].wings[0].rotation.x,other)
})

test('each fish keeps its own geometry, ink mask, habitats and catch calendar', () => {
  const fish = catalogue.filter(a => a.fish)
  assert.deepEqual(fish.map(a=>a.id), FISH.map(f=>f.id))
  assert.deepEqual(new Set(fish.map(a=>a.id)), new Set(Object.keys(FISH_ART)))
  const models = new Set()
  for (const a of fish) {
    for (const quality of ['hi','lo']) {
      const geo = buildFishGeometry(a.id, quality)
      assert.equal(geo, buildFishGeometry(a.id, quality))
      assert.equal(geo.userData.id, a.id)
      assert.ok(geo.attributes.position.array.every(Number.isFinite))
      const ink = fishHullGeometry(geo)
      assert.equal(ink, fishHullGeometry(geo))
      assert.ok(ink.attributes.position.count > 0 && ink.attributes.position.count < geo.attributes.position.count)
      models.add(geo)
    }
    const first = (v, fallback) => v === 'any' ? fallback : v[0]
    const {season, time, weather, spots} = a.fish
    const ctx = { season:first(season,'spring'), period:first(time,'day'), weather:weather === 'any' ? 'clear' : weather }
    for (const spot of ['lake','river','harbour']) assert.equal(fishFor({...ctx,spot}).includes(a.fish),spots.includes(spot))
    if (weather !== 'any') assert.ok(!fishFor({...ctx,spot:spots[0],weather:weather === 'rain' ? 'clear' : 'rain'}).includes(a.fish))
  }
  assert.equal(models.size, fish.length * 2)
  assert.equal(fishInkMaterial().uniforms.uInk.value.getHexString(),'4a3a35')
})
