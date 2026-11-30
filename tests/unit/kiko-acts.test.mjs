// Kiko's own work poses (src/art/chibi/kikoActs.js): applied through the character's ext.act hook, which blends each
// target in with the act weight w via mix(bone, axis, value).
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { knead, KNEAD_CYCLE } from '../../src/art/chibi/kikoActs.js'

const NAMES = ['root', 'chest', 'head', 'upL', 'upR', 'foL', 'foR']
const bones = () => Object.fromEntries(NAMES.map(n => [n, new THREE.Object3D()]))
const mixer = w => (o, k, v) => { o.rotation[k] += (v - o.rotation[k]) * w }
const rots = B => NAMES.flatMap(n => ['x', 'y', 'z'].map(k => B[n].rotation[k]))

test('knead at weight 0 leaves every bone alone', () => {
  const B = bones(); knead(B, mixer(0), 0.7)
  assert.deepEqual(rots(B), new Array(NAMES.length * 3).fill(0))
})

test('knead: a push-fold-turn cycle on the dough, both hands together', () => {
  const pushes = [], arms = []
  for (let i = 0; i <= 36; i++) {
    const t = (i / 36) * KNEAD_CYCLE, B = bones(), r = knead(B, mixer(1), t)
    assert.equal(r.mood, 'focus')
    pushes.push(r.push)
    assert.ok(B.upL.rotation.x < 0 && B.upR.rotation.x < 0, 'arms forward')
    assert.ok(Math.abs(B.upL.rotation.x - B.upR.rotation.x) <= 0.05, 'hands together')
    for (const v of rots(B)) assert.ok(Math.abs(v) <= 1.4, `rotation ${v}`)
    arms.push(B.upR.rotation.x)
  }
  assert.ok(Math.max(...pushes) - Math.min(...pushes) >= 0.8, 'the dough goes from round to pressed flat')
  assert.ok(Math.min(...pushes) >= 0 && Math.max(...pushes) <= 1)
  const atPress = arms[pushes.indexOf(Math.max(...pushes))], atRest = arms[pushes.indexOf(Math.min(...pushes))]
  assert.ok(atPress < atRest, 'the arms reach further forward on the press')
})
