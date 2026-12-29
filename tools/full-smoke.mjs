// Full regression only. Timings from run #659 are hints, never a test inventory.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const seconds = JSON.parse(readFileSync(new URL('./smoke-seconds.json', import.meta.url)))

export function balance(names, total, hints = seconds) {
  const bins = Array.from({ length: total }, () => ({ tests: [], seconds: 0 }))
  const weight = name => hints[name] ?? 180
  for (const name of [...names].sort((a, b) => weight(b) - weight(a))) {
    const bin = bins.reduce((a, b) => a.seconds <= b.seconds ? a : b)
    bin.tests.push(name)
    bin.seconds += weight(name)
  }
  return bins
}

export function verify(expected, actual) {
  assert.ok(expected.length && new Set(expected).size === expected.length, 'Empty or ambiguous test list')
  assert.deepEqual([...actual].sort(), [...expected].sort(), 'Missing, extra or duplicate smoke tests')
}

function list(project, ...args) {
  const output = execFileSync(process.execPath, ['node_modules/@playwright/test/cli.js', 'test',
    '--project=' + project, '--fully-parallel', '--workers=1', '--forbid-only', '--list', '--reporter=list', ...args],
  { encoding: 'utf8', env: { ...process.env, FORCE_COLOR: '0' } })
  const names = output.split('\n').map(s => s.trim()).filter(s => s.startsWith('[' + project + '] › '))
    .map(s => s.replace(/:\d+:\d+ › /, ' › '))
  assert.equal(names.length, Number(output.match(/^Total: (\d+) tests? in /m)?.[1]), 'Incomplete Playwright listing')
  return names
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , project, shard, total, file] = process.argv
  const all = list(project)
  const bins = balance(all, Number(total))
  verify(all, bins.flatMap(bin => bin.tests))
  const selected = bins[Number(shard) - 1]
  assert.ok(selected?.tests.length, 'Invalid or empty smoke shard')
  writeFileSync(file, selected.tests.join('\n') + '\n')
  verify(selected.tests, list(project, '--test-list', file))
  console.log(project, shard + '/' + total, selected.tests.length + '/' + all.length, 'tests, estimated', selected.seconds, 'seconds')
}
