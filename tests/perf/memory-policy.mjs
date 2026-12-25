// All limits are test assertions. This module is never imported by the game.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const config = JSON.parse(readFileSync(new URL('./memory-budget.json', import.meta.url)))
const { limits, milestoneC, villagers } = config
const mib = bytes => bytes / 1048576
export const suites = ['startup', 'journey', 'regions', 'lifecycle']
const travel = ['camera-turn', 'orbit', 'follow', 'bike', 'train', 'alight', 'rain', 'night', 'season', 'day', 'resume']
const early = new Set(['ready', 'retained-ready', 'reveal', 'door'])

// Treat missing checkpoints and unsupported counters as failures. Never turn a
// null reading into zero or compare an accidental fastboot against Continue.
function positive(n, label) {
  assert.ok(Number.isFinite(n) && n > 0, 'Missing or invalid ' + label)
  return n
}
const max = list => Math.max(...list)
const spread = list => max(list) - Math.min(...list)

export function assess({ suite, samples, health, marks, lifecycle, visuals, baseline, waypoints, laps = 4 }) {
  assert.ok(suites.includes(suite) && samples.length, 'Missing memory suite or samples')
  assert.equal(health.navigations, 1, 'Unexpected page navigation')
  assert.deepEqual(health.errors, [])
  assert.equal(health.checks.at(-1)?.name, 'complete', 'Run incomplete')
  const checked = new Set()
  for (const c of health.checks) {
    assert.ok(c.lost === false && !c.unfinishedInView && c.contextLosses === 0 && c.baked === villagers && c.villagers === villagers &&
      c.calls > 0 && c.triangles > 0 && c.missing.length === 0, 'Incomplete frame at ' + c.name)
    positive(c.peakBytes, c.name + ' heap monitor')
    checked.add(c.name)
  }
  const rows = new Map(samples.map(s => [s.name, s]))
  assert.equal(rows.size, samples.length, 'Duplicate memory checkpoint')
  const metrics = {}
  const at = name => {
    const row = rows.get(name)
    assert.ok(row, 'Missing checkpoint ' + name)
    if (!early.has(name)) assert.ok(checked.has(name), 'Unchecked scene ' + name)
    return row
  }
  const heaps = samples.map(s => positive(s.heapMiB, s.name + ' heap'))
  metrics.peakMiB = max([...heaps, ...health.checks.map(c => mib(c.peakBytes))])
  // Uncollected heap: reported, but bounded only by the peak. How much of it awaits collection
  // depends on when the browser last cleaned up, so identical builds differ by 100 MiB or more.
  // The player can move on reveal. Include that frame and the immediate exit
  // even if background model preparation is still in progress.
  const gameplay = samples.filter(s => s.name !== 'ready' && s.name !== 'retained-ready')
  metrics.gameplayMiB = positive(max(gameplay.map(s => s.heapMiB)), 'gameplay heap')

  if (suite === 'startup' || suite === 'journey') {
    assert.ok(at('retained-settled').collect)
    assert.equal(at('ready').collect, false, 'Continue requires a reading before forced collection')
    assert.equal(at('ready').baked, 0)
    assert.equal(at('ready').progress, '100%')
    assert.equal(at('reveal').inside, true)
    assert.equal(at('door').inside, false)
    assert.equal(at('settled').baked, villagers)
    assert.equal(marks.geometry.models, villagers)
    const kept = at('retained-ready')
    assert.ok(kept.collect && kept.progress === '100%' && kept.baked === 0, 'Continue requires a kept reading')
    metrics.retainedReadyMiB = kept.heapMiB
    metrics.startupMiB = at('ready').heapMiB
    metrics.revealMiB = at('reveal').heapMiB
    metrics.exitMiB = at('door').heapMiB
    metrics.settledMiB = at('retained-settled').heapMiB
    metrics.peakMiB = max([metrics.peakMiB, ...marks.measurements.map(s => positive(s.heapMiB, s.name))])
    metrics.castMiB = mib(positive(marks.geometry.castBytes, 'villager geometry'))
    metrics.sceneMiB = mib(positive(marks.geometry.sceneBytes, 'scene geometry'))
    if (suite === 'journey') {
      for (const name of ['inside-1', 'outside-1', 'inside-2', 'outside-2', ...waypoints, ...travel]) {
        assert.equal(at(name).inside, name.startsWith('inside-'), 'Unexpected location at ' + name)
      }
    }
  } else if (suite === 'regions') {
    const room = at('room'), end = at('returned')
    for (const lap of [1, 2]) for (const name of ['village', 'meadow', 'forest', 'harbour', 'home']) at(name + '-' + lap)
    assert.ok(end.residency?.releases > 0 && end.residency.actorReleases > 0 && end.gl.freedBytes > 0,
      'Did not exercise hidden geometry and actor releases')
    assert.ok(visuals.length === 2 && visuals.every(v => v.pass === true), 'Missing or failed image comparison')
    metrics.roomMiB = room.heapMiB
    metrics.returnedMiB = end.heapMiB
    metrics.sceneMiB = mib(positive(room.geometryBytes, 'scene geometry'))
    metrics.castMiB = mib(positive(room.castBytes, 'villager geometry'))
    metrics.glPeakMiB = mib(positive(end.gl.peakBytes, 'peak WebGL buffers'))
    metrics.glUploadedMiB = mib(positive(end.gl.allocatedBytes, 'cumulative WebGL buffers'))
    metrics.glFreedMiB = mib(end.gl.freedBytes)
    metrics.releases = end.residency.releases
    metrics.warmups = end.residency.warmups
  } else {
    assert.equal(lifecycle.laps, laps)
    assert.equal(lifecycle.wardrobeTextureDeltas.length, laps)
    const returns = []
    for (let i = 1; i <= laps; i++) {
      for (const step of ['wardrobe','photo','door','meadow','forest','skiff']) at(step + '-' + i)
      const row = at('room-' + i)
      assert.ok(row.collect && row.inside && !row.busy && !row.photo && !row.sailing && row.boat === 'ashore' &&
        row.outfit === 'denim' && row.villagers === villagers, 'Incomplete return ' + i)
      positive(row.geometryBytes, 'return geometry')
      returns.push(row)
      metrics['lap' + i + 'MiB'] = row.heapMiB
    }
    metrics.sceneMiB = mib(max(returns.map(r => r.geometryBytes)))
    // Test every post-warmup return. A final GC must not hide a spike earlier in the run.
    metrics.heapGrowthMiB = spread(returns.map(r => r.heapMiB))
    metrics.geometryGrowthMiB = mib(spread(returns.map(r => r.geometryBytes)))
    metrics.wardrobeGrowth = max(lifecycle.wardrobeTextureDeltas)
  }
  // Longer play has no Continue or settled checkpoint: bound everything it keeps instead.
  if (suite === 'regions' || suite === 'lifecycle') {
    metrics.keptMiB = positive(max(samples.filter(s => s.collect).map(s => s.heapMiB)), 'kept heap')
  }
  const reference = baseline?.metrics ?? milestoneC[suite]
  const failures = [], delta = {}
  for (const [key, value] of Object.entries(metrics)) {
    assert.ok(Number.isFinite(value), 'Invalid measurement ' + key)
    if (key in limits && value > limits[key]) failures.push(key + ' exceeded ' + limits[key])
    if (Number.isFinite(reference[key])) delta[key] = +(value - reference[key]).toFixed(2)
  }
  return { metrics, limits, delta, reference: baseline?.commit || milestoneC.commit, browser: health.browser,
    passed: failures.length === 0, failures }
}

export function markdown(report) {
  const safe = text => String(text).replace(/[^a-z0-9 .,:_+/-]/gi, ' ').trim()
  const lines = ['## Mobile memory · ' + report.suite + ' · ' + (report.passed ? 'Passed' : 'Failed'), '']
  for (const failure of report.failures) lines.push('- ' + safe(failure))
  if (report.metrics) {
    lines.push('', 'Chromium ' + safe(report.browser) + ' · iPhone 13 emulation · changes from ' + safe(report.reference).slice(0,12),
      '', '| Metric | Measured | Limit | Change |', '| --- | ---: | ---: | ---: |')
    for (const [key, value] of Object.entries(report.metrics)) {
      const d = report.delta[key]
      lines.push('| ' + key + ' | ' + value.toFixed(2) + ' | ' + (report.limits[key] ?? '—') +
        ' | ' + (d === undefined ? '—' : (d > 0 ? '+' : '') + d.toFixed(2)) + ' |')
    }
    lines.push('', 'retainedReadyMiB, settledMiB and keptMiB are read after collection. startupMiB, gameplayMiB and peakMiB include memory awaiting it.',
      'Heap, scene and WebGL counters overlap. Total iPhone memory requires device testing.')
  }
  return lines.join('\n') + '\n'
}
