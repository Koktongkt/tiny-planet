// Pip round 10: his attention wanders instead of staring at her, his recorded voice sprite, and how loud he is by distance.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { nextGaze, gazePose } from '../../src/pets/gaze.js'
import { PIP_SPRITE, pipNear } from '../../src/audio/pip.js'
import { calicoAbout } from '../../src/pets/calicoState.js'

const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647

function share(pose, drowsy = false) {
  const rnd = seeded(); let gz = { mode: 'her', dur: 1.5 }, her = 0, all = 0, prev = null, repeats = 0
  for (let i = 0; i < 4000; i++) { gz = nextGaze(gz.mode, pose, drowsy, rnd); all += gz.dur; if (gz.mode === 'her') her += gz.dur; if (gz.mode === prev && prev !== 'away') repeats++; prev = gz.mode }
  return { her: her / all, repeats }
}
test('sitting, lying or panting he looks at her only part of the time (it was 100%)', () => {
  for (const p of ['sit', 'lie', 'pant']) { const s = share(p); assert.ok(s.her > 0.01 && s.her < 0.06, `${p}: ${s.her.toFixed(2)}`); assert.equal(s.repeats, 0, `${p}: no beat twice in a row`) }
})
test('no yawning or dozing mid-pant; dozing only lying down, likelier when drowsy', () => {
  const rnd = seeded(3), seen = (pose, drowsy) => { const m = {}; let g = { mode: 'her' }; for (let i = 0; i < 3000; i++) { g = nextGaze(g.mode, pose, drowsy, rnd); m[g.mode] = (m[g.mode] || 0) + 1 } return m }
  const pant = seen('pant'), sit = seen('sit'), lie = seen('lie'), drowsy = seen('lie', true)
  assert.ok(!pant.yawn && !pant.doze && !sit.doze); assert.ok(lie.doze > 0 && drowsy.doze > lie.doze * 1.5)
})
test('a glance at her turns his head; too far round, the head refuses the turn', () => {
  const g = { headYaw: 0, headPitch: 0, headTilt: 0, tailWag: 0, earBack: 0 }
  assert.equal(gazePose(g, { mode: 'her', t: 0.75, dur: 1.5 }, 0, 0.6), false); assert.ok(Math.abs(g.headYaw - 0.6) < 1e-9)
  assert.equal(gazePose(g, { mode: 'her', t: 0.75, dur: 1.5 }, 0, 2), true)
})
test('voice sprite: woofs, barks and a panting loop inside the file', () => {
  const S = PIP_SPRITE, end = S.pant.at + S.pant.len
  assert.equal(S.woof.first + S.woof.n, S.bark.first); assert.ok(S.pant.at >= (S.bark.first + S.bark.n) * S.slot)
  const bytes = statSync(new URL('../../src/audio/pip/pip.mp3', import.meta.url)).size
  assert.ok(bytes > 30000 && bytes < 120000, `sprite ${bytes} B`); assert.ok(end < 9.5)
  assert.ok(/PANT = \(2, 0\.2, 3\.8\)/.test(readFileSync(new URL('../../tools/pipsounds.py', import.meta.url), 'utf8')), 'pant loop window documented in the tool')
})
test('he is loudest beside her, fades with distance, and is muffled from indoors or orbit', () => {
  const at = (deg) => ({ x: Math.sin(deg * Math.PI / 180), y: Math.cos(deg * Math.PI / 180), z: 0 }), D = (deg) => ({ n: at(deg) })
  const L = { n: at(0) }
  assert.ok(pipNear(L, D(0)) > 0.99); assert.ok(pipNear(L, D(11)) < 0.6 && pipNear(L, D(11)) > 0.3) // ~2 units
  assert.equal(pipNear(L, D(45)), 0); assert.ok(pipNear({ ...L, inside: true }, D(0)) < 0.35); assert.equal(pipNear(L, null), 0)
})
test('Kinako can only be chased while she is down on the ground', () => {
  const C = (mode, x = {}) => ({ ready: true, n: {}, petTime: 0, mode, ...x })
  for (const m of ['out', 'watch', 'back', 'alert']) assert.ok(calicoAbout(C(m)), m)
  for (const m of ['nap', 'hopDown', 'hopUp', 'flee', 'perch']) assert.ok(!calicoAbout(C(m)), m)
  assert.ok(!calicoAbout(C('out', { petTime: 1 }))); assert.ok(!calicoAbout(C('out', { ready: false })))
})
