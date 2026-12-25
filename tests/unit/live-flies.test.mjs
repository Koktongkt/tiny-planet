import './_dom-stub.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { R, height } from '../../src/world.js'
import { addSwarm, nearestFly, follow, reachTo, LOW, HIGH } from '../../src/world/liveFlies.js'
import { createDrift } from '../../src/art/season/drift.js'
import { lessons } from '../../src/collections/fieldLessons.js'
import { insects, noteInsect } from '../../src/collections/insects.js'
import { known, discovered, section, info } from '../../src/ui/bag/inventory.js'
import { fresh, migrate } from '../../src/save/schema.js'

const her = new Vector3(.2, .9, .3).normalize(), side = new Vector3(1, 0, 0).projectOnPlane(her).normalize()
const spot = (along, lift) => { const n = her.clone().addScaledVector(side, along / R).normalize(); return n.multiplyScalar(R + height(n) + lift) }
function swarm(flies) {
  const gone = new Set()
  return { size: flies.length, gone, at: (i, out) => { if (gone.has(i)) return -1; out.copy(flies[i][0]); return flies[i][1] },
    hide: (i, on) => { on ? gone.add(i) : gone.delete(i) } }
}
test('only a lit fly at hand height and within reach is offered, the closest first', () => {
  const s = swarm([[spot(.1, HIGH + .2), 1], [spot(.12, LOW / 2), 1], [spot(.05, .3), .1], [spot(.4, .3), 1], [spot(.2, .3), .8], [spot(.9, .3), 1]])
  const hit = { pos: new Vector3() }, off = addSwarm(s)
  assert.equal(nearestFly(her, .5, hit), hit)
  assert.equal(hit.i, 4)
  assert.ok(Math.abs(hit.d - .2) < .01)
  s.hide(4, true)
  assert.equal(follow(hit, her), false)
  assert.equal(nearestFly(her, .5, hit).i, 3)
  s.hide(4, false)
  assert.equal(nearestFly(her, .5, hit).i, 4)
  off()
  assert.equal(follow(hit, her), false, 'a swarm that has gone cannot be followed')
  assert.equal(nearestFly(her, .5, hit), null)
  assert.equal(reachTo(spot(0, HIGH + .1), her), Infinity)
})
test('a drifting firefly can be taken out of the summer air and put back', () => {
  const d = createDrift({ count: 350 }), flies = d.flies({ current: { matrixWorld: new Matrix4() } }), out = new Vector3()
  const U = d.material.uniforms
  U.uSeason.value.set(0, 1, 0, 0); U.uNight.value = 1; U.uRain.value = 0; d.object.visible = true
  flies.ready()
  const lit = Array.from({ length: flies.size }, (_, i) => i).filter(i => flies.at(i, out) >= 0)
  assert.ok(lit.length > 5 && lit.length < 200, String(lit.length))
  flies.hide(lit[0], true)
  assert.equal(flies.at(lit[0], out), -1)
  assert.ok(flies.at(lit[1], out) >= 0)
  flies.hide(lit[0], false)
  assert.ok(flies.at(lit[0], out) >= 0)
  U.uNight.value = 0
  assert.ok(lit.every(i => flies.at(i, out) < 0), 'none by day')
})
test('an old save that has held a firefly keeps the lantern pattern', () => {
  const s = fresh(); assert.ok(!lessons(() => {}, s).known.has('lantern'))
  s.seen.firefly = true
  assert.ok(lessons(() => assert.fail('no notice while restoring'), s).known.has('lantern'))
  assert.ok(s.unlocked['plan:lantern'])
})
test('a netted insect fills its field guide page and never enters the bag', () => {
  let s = fresh(); s.day = 3
  for (const id of Object.keys(insects)) {
    assert.ok(!known(s, id))
    assert.equal(noteInsect(s, id), true); assert.equal(noteInsect(s, id), false)
    s = migrate(JSON.parse(JSON.stringify(s)))
    assert.ok(known(s, id)); assert.equal(discovered(s, id), 3); assert.equal(s.inv[id], undefined)
    assert.equal(section(id), 'Wildlife'); assert.deepEqual(info(id).actions, [])
  }
})
