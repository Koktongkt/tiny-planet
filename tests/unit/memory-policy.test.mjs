import assert from 'node:assert/strict'
import test from 'node:test'
import { assess, markdown } from '../perf/memory-policy.mjs'
import { options } from '../perf/memory-check.mjs'
import { waypoints } from '../perf/mobile-memory.mjs'

const MB = 1048576
function fixture(suite = 'startup') {
  const samples = [], checks = []
  function add(name, extra) {
    samples.push({ name, heapMiB: 380, inside: false, ...extra })
    checks.push({ name, villagers: 26, baked: 26, calls: 151, triangles: 282000, peakBytes: 550 * MB,
      contextLosses: 0, lost: false, missing: [] })
  }
  const run = { suite, samples, health: { errors: [], checks, navigations: 1, browser: 'test' } }
  if (suite === 'regions') {
    add('room', { collect: true, geometryBytes: 250 * MB, castBytes: 73 * MB })
    for (const i of [1, 2]) for (const place of ['village','meadow','forest','harbour','home']) add(place + '-' + i, { collect: true })
    add('returned', { collect: true, gl: { peakBytes: 150 * MB, allocatedBytes: 235 * MB, freedBytes: 100 * MB },
      residency: { releases: 300, actorReleases: 86, warmups: 0 } })
    run.visuals = [{ pass: true }, { pass: true }]
  } else if (suite === 'lifecycle') {
    run.lifecycle = { laps: 4, wardrobeTextureDeltas: [0, 0, 0, 0] }
    for (let i = 1; i <= 4; i++) {
      for (const step of ['wardrobe','photo','door','meadow','forest','skiff']) add(step + '-' + i)
      add('room-' + i, { inside: true, collect: true, boat: 'ashore', outfit: 'denim', villagers: 26,
        geometryBytes: 251 * MB })
    }
  } else {
    add('ready', { progress: '100%', baked: 0, collect: false })
    add('retained-ready', { progress: '100%', baked: 0, collect: true, heapMiB: 330 })
    add('reveal', { inside: true })
    add('door')
    add('settled', { baked: 26 })
    add('retained-settled', { collect: true })
    if (suite === 'journey') {
      run.waypoints = waypoints
      for (const i of [1, 2]) {
        add('inside-' + i, { inside: true })
        add('outside-' + i)
      }
      for (const name of [...waypoints, 'camera-turn', 'orbit', 'follow', 'bike', 'train', 'alight',
        'rain', 'night', 'season', 'day', 'resume']) add(name)
    }
    run.marks = { measurements: [{ name: 'ready', heapMiB: 380 }],
      geometry: { models: 26, sceneBytes: 251 * MB, castBytes: 73 * MB } }
  }
  checks.push({ ...checks.at(-1), name: 'complete' })
  return run
}

test('each kept heap and geometry budget accepts equality and independently rejects excess', () => {
  const run = fixture(), at = name => run.samples.find(s => s.name === name)
  at('retained-ready').heapMiB = 345 // kept at Continue (KT, 25 Dec 2026)
  at('retained-settled').heapMiB = 445 // kept outside (KT, 25 Dec 2026)
  run.health.checks[1].peakBytes = 600 * MB
  run.marks.geometry.sceneBytes = 265 * MB // the scene limit (raised from 260 for the north wood, 21 Dec 2026)
  run.marks.geometry.castBytes = 78 * MB
  assert.ok(assess(run).passed)
  for (const [obj, key, expected] of [
    [at('retained-ready'), 'heapMiB', 'retainedReadyMiB'], [at('retained-settled'), 'heapMiB', 'settledMiB'],
    [run.health.checks[1], 'peakBytes', 'peakMiB'], [run.marks.geometry, 'castBytes', 'castMiB'],
    [run.marks.geometry, 'sceneBytes', 'sceneMiB'],
  ]) {
    const prior = obj[key]
    obj[key]++
    const r = assess(run)
    assert.ok(!r.passed && r.failures.length === 1 && r.failures[0].startsWith(expected), expected)
    obj[key] = prior
  }
  run.marks.measurements[0].heapMiB = 601
  assert.equal(assess(run).passed, false)
})

test('memory awaiting collection is reported and bounded only by the peak', () => {
  const run = fixture()
  for (const name of ['ready', 'reveal', 'door', 'settled']) {
    const row = run.samples.find(s => s.name === name)
    row.heapMiB = 599
    assert.deepEqual(assess(run).failures, [], name)
    row.heapMiB = 601
    assert.deepEqual(assess(run).failures, ['peakMiB exceeded 600'], name)
    row.heapMiB = 380
  }
  run.samples[0].heapMiB = 476
  assert.equal(assess(run).metrics.startupMiB, 476)
  assert.equal(assess(run).metrics.gameplayMiB, 380)
})

test('the overnight suites still bound what longer play keeps', () => {
  for (const [suite, name] of [['regions', 'meadow-1'], ['lifecycle', 'room-3']]) {
    const run = fixture(suite), rows = suite === 'regions' ? [run.samples.find(s => s.name === name)] : run.samples
    for (const row of rows) row.heapMiB = 515
    assert.ok(assess(run).passed, suite)
    for (const row of rows) row.heapMiB = 516
    assert.deepEqual(assess(run).failures, ['keptMiB exceeded 515'], suite)
  }
})

test('startup cannot pass without a kept reading at Continue', () => {
  const at = run => run.samples.find(s => s.name === 'retained-ready')
  for (const change of [run => { run.samples = run.samples.filter(s => s !== at(run)) }, run => { at(run).collect = false },
    run => { at(run).progress = '95%' }, run => { at(run).baked = 1 }]) {
    const run = fixture()
    change(run)
    assert.throws(() => assess(run))
  }
})

test('the journey requires both repeat exits, all eleven views, travel and resume', () => {
  const run = fixture('journey')
  assert.equal(new Set(waypoints).size, 11)
  assert.ok(assess(run).passed)
  for (const { name } of run.samples) {
    const samples = run.samples.filter(row => row.name !== name)
    assert.throws(() => assess({ ...run, samples }), /Missing checkpoint/)
  }
})

test('invalid telemetry, stale frames, incomplete models, context loss and reloads cannot pass', () => {
  for (const change of [
    r => { r.samples[0].heapMiB = null }, r => { r.health.navigations++ },
    r => { r.health.checks.pop() }, r => { r.samples.pop() }, r => r.health.errors.push('crash'),
    r => { r.health.checks[1].contextLosses++ }, r => { r.health.checks[1].calls = 0 },
    r => { r.health.checks[2].baked-- }, r => { r.health.checks[1].missing.push('npc') },
    r => { r.health.checks[2].unfinishedInView = 'visible npc' },
    r => { r.marks.geometry.models-- }, r => { r.samples.find(s => s.name === 'reveal').inside = false },
    r => { r.samples[0].progress = '95%' }, r => { r.samples[0].baked++ }, r => { r.samples[0].collect = true },
    r => { r.suite = 'journey' },
  ]) {
    const run = fixture()
    change(run)
    assert.throws(() => assess(run))
  }
})

test('live GL peak is bounded separately from cumulative uploads and requires actual release and visual evidence', () => {
  const run = fixture('regions'), row = run.samples.at(-1)
  assert.ok(assess(run).passed)
  row.gl.peakBytes = 161 * MB
  assert.equal(assess(run).passed, false)
  row.gl.peakBytes = 150 * MB
  row.residency.actorReleases = 0
  assert.throws(() => assess(run), /release/)
  row.residency.actorReleases = 2
  run.visuals[1].pass = false
  assert.throws(() => assess(run), /image/)
})

test('a temporary spike in retained storage or a wardrobe leak fails even if the last return is clean', () => {
  const run = fixture('lifecycle')
  assert.ok(assess(run).passed)
  const mid = run.samples.find(s => s.name === 'room-2')
  mid.heapMiB += 9
  mid.geometryBytes += 2 * MB
  run.lifecycle.wardrobeTextureDeltas[1] = 1
  assert.equal(assess(run).failures.length, 3)
})

test('trend comparisons and command line options cannot override budgets or silently skip coverage', () => {
  const run = fixture()
  run.baseline = { commit: 'abc', metrics: { retainedReadyMiB: 351 } }
  run.samples.find(s => s.name === 'retained-ready').heapMiB = 346
  const r = assess(run)
  assert.deepEqual(r.delta, { retainedReadyMiB: -5 })
  assert.equal(r.passed, false)
  assert.match(markdown({ ...r, suite: run.suite }), /retainedReadyMiB .*345 .* -5.00/)
  assert.equal(options([]).suite, 'startup')
  assert.equal(options(['--suite', 'lifecycle', '--laps', '6']).laps, 6)
  for (const args of [['--suite', 'foo'], ['--laps', '5'], ['--suite', 'lifecycle', '--laps', '2'],
    ['--suite','journey','--reference-dir','images'], ['--skip-visuals']]) assert.throws(() => options(args))
})
