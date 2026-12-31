import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { memory } from '../../src/memory/index.js'
import { artBank } from '../../src/collections/fieldArt.js'
import { fieldAsset, fields } from '../../src/collections/fieldSet.js'

function start(t) {
  memory.start({ touch: true, inside: false, oldWorld: false, query: new URLSearchParams() })
  t.after(() => memory.disposeWorld())
}

test('compact field builds match all original painted vertices, indices, ink and dimensions', t => {
  start(t)
  for (const id of Object.keys(fields)) {
    const before = fieldAsset(id), after = fieldAsset(id, false, true)
    assert.deepEqual(after.userData, before.userData, id)
    assert.equal(after.children.length, before.children.length)
    for (const [i, prev] of before.children.entries()) {
      const next = after.children[i]
      assert.equal(next.material, prev.material)
      assert.deepEqual(next.geometry.index?.array, prev.geometry.index?.array, id)
      assert.deepEqual(next.geometry.userData, prev.geometry.userData, id)
      for (const k of Object.keys(prev.geometry.attributes)) {
        const bits = g => new Uint32Array(g.attributes[k].array.buffer)
        assert.deepEqual(bits(next.geometry), bits(prev.geometry), id + ' ' + k)
      }
      prev.geometry.dispose()
      next.geometry.dispose()
    }
  }
})

function field(t) {
  start(t)
  const work = [], jobs = new Map()
  const bank = artBank((item, phase, ms, built) => work.push([item, phase, built]), true)
  const request = globalThis.requestIdleCallback, cancel = globalThis.cancelIdleCallback
  let n = 0
  globalThis.requestIdleCallback = fn => { jobs.set(++n, fn); return n }
  globalThis.cancelIdleCallback = id => jobs.delete(id)
  t.after(() => {
    bank.dispose()
    if (request) globalThis.requestIdleCallback = request
    else delete globalThis.requestIdleCallback
    if (cancel) globalThis.cancelIdleCallback = cancel
    else delete globalThis.cancelIdleCallback
  })
  function idle(ms = 15) {
    assert.equal(jobs.size, 1)
    const [id, fn] = jobs.entries().next().value
    jobs.delete(id)
    fn({ timeRemaining: () => ms })
  }
  return { bank, work, jobs, idle }
}

test('the latest approach wins, with one idle build step at a time and synchronous fallback', t => {
  const { bank, work, idle } = field(t)
  bank.approach('lotus')
  bank.approach('reed')
  idle(1)
  assert.equal(work.length, 0)
  bank.approach('lotus')
  bank.approach('ancient_shell')
  idle()
  assert.equal(bank.needs('ancient_shell'), true)
  bank.approach('ancient_shell')
  idle()
  assert.equal(bank.needs('ancient_shell'), false)
  const shell = bank.borrow('ancient_shell')
  bank.approach('lotus')
  idle()
  const lotus = bank.borrow('lotus')
  const reed = bank.borrow('reed')
  assert.ok(shell.find && shell.base && lotus.find && lotus.base && reed.find && reed.base)
  assert.deepEqual(work, [
    ['ancient_shell', 'prepare', true], ['ancient_shell', 'prepare', true],
    ['ancient_shell', 'borrow', false], ['lotus', 'prepare', true],
    ['lotus', 'borrow', true], ['reed', 'borrow', true],
  ])
  for (const [id, loan] of [['ancient_shell', shell], ['lotus', lotus], ['reed', reed]]) bank.release(id, loan)
  const freed = memory.trim('expired', 0)
  assert.ok(freed > 0 && freed <= 1152 * 1024)
})

test('revisit reuses only immutable data, trim and teardown protect active loans', t => {
  const { bank, jobs, work } = field(t)
  const first = bank.borrow('lotus'), geo = first.find.children[0].geometry
  first.find.rotation.z = 3
  let released = 0
  geo.addEventListener('dispose', () => released++)
  bank.release('lotus', first)
  const second = bank.borrow('lotus'), third = bank.borrow('lotus')
  assert.equal(work.at(-1)[2], false)
  assert.equal(second.find.children[0].geometry, geo)
  assert.notEqual(second.find.rotation.z, 3)
  assert.notEqual(second.base, third.base)
  bank.release('lotus', second)
  bank.approach('reed')
  memory.trim('expired', 0)
  assert.equal(jobs.size, 0)
  assert.equal(released, 0)
  bank.release('lotus', third)
  bank.approach('ancient_shell')
  bank.dispose()
  assert.equal(jobs.size, 0)
  assert.equal(released, 1)
  assert.equal(memory.trim('expired', 0), 0)
})

test('shared studies wait for a real placement and only bank-owned bytes are reclaimed', t => {
  const { bank, work, idle } = field(t)
  for (const id of ['mushroom','wood','berries','flower','rice','honey','shell','crystal']) {
    assert.equal(bank.needs(id), false)
    bank.approach(id)
    idle()
  }
  assert.equal(work.length, 0)
  const loan = bank.borrow('rice')
  let bytes = 0
  for (const { geometry: g } of loan.base.children) {
    bytes += g.index?.array.byteLength || 0
    for (const attr of Object.values(g.attributes)) bytes += attr.array.byteLength
  }
  assert.ok(bytes > 0)
  bank.release('rice', loan)
  assert.equal(memory.trim('expired', 0), bytes)
})

test('oversize, expired and competing speculative builds do not loop at a boundary', t => {
  const { bank, idle, work } = field(t)
  let now = 100
  t.mock.method(performance, 'now', () => now)
  bank.approach('sea_holly')
  idle()
  assert.equal(bank.needs('sea_holly'), false)
  assert.equal(memory.trim('expired', now), 0)
  for (const item of ['lotus', 'cloudberry']) {
    bank.approach(item)
    idle()
    bank.approach(item)
    idle()
  }
  assert.equal(bank.needs('lotus'), false)
  assert.equal(bank.needs('cloudberry'), false)
  assert.equal(work.length, 5)
  now += 3000
  bank.approach(null)
  assert.equal(memory.trim('expired', now), 0)
  assert.equal(bank.needs('cloudberry'), false)
  const loan = bank.borrow('cloudberry')
  assert.ok(loan.find && loan.base)
  bank.release('cloudberry', loan)
  memory.trim('expired', now)
  assert.equal(bank.needs('cloudberry'), true)
})
