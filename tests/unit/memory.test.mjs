import test from 'node:test'
import assert from 'node:assert/strict'
import { createRegistry } from '../../src/memory/registry.js'
import { createMonitor } from '../../src/memory/monitor.js'
import { createMemoryManager } from '../../src/memory/index.js'
import { startupPolicy, takeJob } from '../../src/memory/scheduler.js'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'
import { MeshBasicMaterial, SphereGeometry, BoxGeometry, Matrix4, BufferAttribute, BufferGeometry } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { staticPart, mergeStaticParts } from '../../src/memory/staticBatch.js'
import { bodyMesh, bodyWorkspace, releaseBodyWorkspace } from '../../src/memory/bodyMesh.js'

const phone = { touch: true, inside: true, oldWorld: false, query: new URLSearchParams() }
test('indoor touch policy respects debug overrides, desktop and outdoor starts', () => {
  assert.equal(startupPolicy(phone).mobile, true)
  for (const override of [{ touch: false }, { inside: false }, { oldWorld: true },
    { query: new URLSearchParams('fastboot=0') }, { query: new URLSearchParams('fastboot') }]) {
    assert.equal(startupPolicy({ ...phone, ...override }).mobile, false)
  }
})
test('critical work first, then closest queued villager using current positions', () => {
  const queue = [-2,-1,0,1,2,3].map(prio => ({ prio }))
  const distances = [4,2,2,1]
  const next = () => takeJob(queue, i => distances[i]).prio
  assert.deepEqual([next(),next(),next(),next()], [-2,-1,3,1])
  distances[0] = .1
  assert.deepEqual([next(),next()], [0,2])
})
test('shared resource outlives an owner and is disposed exactly once', () => {
  const cache = createRegistry()
  let disposed = 0
  const make = () => ({ dispose() { disposed++ } })
  const a = cache.acquire('first', 'key', make)
  assert.equal(cache.acquire('first', 'key', make), a)
  assert.equal(cache.acquire('second', 'key', make), a)
  cache.releaseOwner('first')
  assert.equal(disposed, 0)
  cache.release('second', 'key')
  cache.release('second', 'key')
  assert.equal(disposed, 1)
  assert.equal(cache.size, 0)
  assert.throws(() => cache.acquire('first', 'broken', () => { throw Error('build') }))
  assert.equal(cache.size, 0)
})
test('scratch expires after the final villager and cannot be retained by a later bake', () => {
  const manager = createMemoryManager()
  manager.start({ ...phone, query: new URLSearchParams('memory') })
  let releases = 0
  const get = () => manager.scratch('test', () => ({}), () => releases++)
  const a = get()
  manager.stage('ready', 1)
  assert.equal(a, get())
  manager.stage('villagers', 2)
  assert.equal(get(), null)
  assert.equal(releases, 1)
  assert.deepEqual(manager.snapshot().map(row => row.resources), [1, 0])
})
test('monitor reports missing heap counters honestly and retains only bounded snapshots', () => {
  const m = createMonitor(() => undefined, 2)
  for (const k of ['js','ready','villagers']) m.record(k, 10, 0)
  m.snapshot()[0].stage = 'changed'
  assert.deepEqual(m.snapshot().map(row => [row.stage,row.heapBytes]), [['ready',null],['villagers',null]])
})
test('reusing the marching cubes workspace preserves every generated vertex', () => {
  for (const res of [36,40]) {
    const create = () => new MarchingCubes(res, new MeshBasicMaterial(), false, false, 90000)
    const sample = (mc, x) => {
      mc.reset()
      mc.addBall(x,.4,.5,1,8)
      mc.update()
      assert.ok(mc.count > 0)
      return mc.positionArray.slice(0, mc.count * 3)
    }
    const shared = create(), fresh = create()
    const first = sample(shared, .3)
    const second = sample(shared, .6)
    assert.notDeepEqual(first, second)
    assert.deepEqual(second, sample(fresh, .6))
    assert.deepEqual(first, sample(shared, .3))
  }
})

test('smaller body scratch preserves the original positions and indices, even on overflow and reuse', t => {
  for (const res of [36, 40, 44, 80]) {
    const full = new MarchingCubes(res, new MeshBasicMaterial(), false, false, 90000)
    const compact = bodyWorkspace(res)
    if (res <= 44) assert.ok(compact.positionArray.byteLength < full.positionArray.byteLength / 6)
    if (res === 80) assert.ok(compact.positionArray.byteLength < full.positionArray.byteLength / 2)
    const sample = (mc, x) => {
      mc.reset()
      mc.addBall(x, .4, .5, 1, 8)
      mc.addBall(.49, .6, .5, .8, 9)
    }
    sample(full, .4)
    full.update()
    const pos = full.positionArray.slice(0, full.count * 3)
    for (let i = 0; i < pos.length; i++) pos[i] = pos[i] * .23 + (i % 3 === 1 ? .2 : 0)
    const original = mergeVertices(new BufferGeometry().setAttribute('position', new BufferAttribute(pos, 3)), 1e-6)
    const compare = mc => {
      sample(mc, .4)
      const body = bodyMesh(mc, .23, .2)
      assert.ok(mc.count > 0)
      assert.notEqual(body.attributes.position.array.buffer, mc.positionArray.buffer)
      sample(mc, .6)
      mc.update()
      assert.deepEqual(body.attributes.position.array, original.attributes.position.array)
      assert.deepEqual(body.index.array, original.index.array)
      body.dispose()
      releaseBodyWorkspace(mc)
    }
    compare(compact)
    if (res === 36) {
      const warning = t.mock.method(console, 'warn', () => {})
      compare(bodyWorkspace(res, 4))
      assert.match(warning.mock.calls[0].arguments[0], /buffers too small/)
      warning.mock.restore()
    }
    original.dispose()
    releaseBodyWorkspace(full)
  }
})

test('compact static batches preserve the exact expanded triangle stream and source data', () => {
  const sphere = new SphereGeometry(.4, 32, 16)
  const flat = new BoxGeometry().toNonIndexed()
  const original = sphere.attributes.position.array.slice()
  const build = compact => mergeStaticParts([sphere, flat, sphere].map((source,i) => {
    const part = staticPart(source, compact)
    const n = part.attributes.position.count
    part.setAttribute('color', new BufferAttribute(new Float32Array(n * 3).fill(.4 * i), 3))
    part.setAttribute('aKind', new BufferAttribute(new Float32Array(n).fill(i % 2), 1))
    return part.applyMatrix4(new Matrix4().makeRotationY(.5*i).multiply(new Matrix4().makeScale(.6,1,1.5)))
  }))
  const old = build(false), compact = build(true), expanded = compact.toNonIndexed()
  assert.ok(compact.attributes.position.count < old.attributes.position.count)
  for (const name of Object.keys(old.attributes)) {
    assert.deepEqual(expanded.attributes[name].array, old.attributes[name].array, name)
  }
  assert.deepEqual(sphere.attributes.position.array, original)
  assert.equal(flat.index, null)
})
