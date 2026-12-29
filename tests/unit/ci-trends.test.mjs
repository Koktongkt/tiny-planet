import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { summarize, markdown, history } from '../../tools/ci-trends.mjs'

test('parallel jobs count once and incomplete evidence never looks like zero usage', () => {
  const memory = Object.fromEntries(['startup','journey','regions','lifecycle'].map((s,i) =>
    [s, { metrics: { peakMiB: 490 + i, settledMiB: 420 + i } }]))
  const { views } = JSON.parse(readFileSync(new URL('../perf/budget.json', import.meta.url)))
  const renders = {}
  for (const [device, scenes] of Object.entries(views)) {
    const report = {}
    for (const scene of Object.keys(scenes)) {
      report[device + '.' + scene] = { calls: scene === 'house' ? 9 : 5, tris: scene === 'home' ? 20 : 10,
        stability: { settled: scene !== 'forest' } }
    }
    renders[device] = { report }
  }
  const jobs = [
    { started_at: '2026-12-29T01:00Z', completed_at: '2026-12-29T01:08Z' },
    { started_at: '2026-12-29T01:03Z', completed_at: '2026-12-29T01:10Z' },
    { started_at: '2026-12-29T01:10Z', completed_at: null },
  ]
  const row = summarize(memory, renders, jobs)
  assert.deepEqual(row, { seconds: 600, peak: 493, settled: 420, desktop: [9,20], mobile: [9,20], unsettled: 2 })
  delete memory.regions
  delete renders.mobile.report['mobile.home']
  const partial = summarize(memory, renders, [])
  assert.equal(partial.peak, null)
  assert.equal(partial.unsettled, null)
  assert.match(markdown([partial]), /— \| — \| 420 \| 9 \/ 20 \| — \| —/)
})

test('only scheduled history rolls forward, past expired artifacts and up to six older nights', () => {
  assert.deepEqual(history('org/game', () => '{"workflow_runs":[]}'), [])
  const previous = [7,6,5,4,3,2,1].map(number => ({ number }))
  const calls = []
  function command(...args) {
    calls.push(args)
    if (args[0] === 'api') return '{"workflow_runs":[{"id":8,"run_attempt":1},{"id":7,"run_attempt":2}]}'
    if (args[2] === '8') throw Error('expired')
  }
  assert.deepEqual(history('org/game', command, () => previous), previous.slice(0,6))
  assert.match(calls[0][1], /event=schedule&status=completed/)
  assert.ok(calls[2].includes('ci-trends-2'))
})
