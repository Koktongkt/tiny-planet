// Run the same checks locally and in Actions. The legacy measurement scripts
// still work on their own, without any CI overrides or generated baselines.
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { measureMobile, waypoints } from './mobile-memory.mjs'
import { regions } from './region-memory.mjs'
import { repeatPlay } from './memory-lifecycle.mjs'
import { assess, markdown, suites } from './memory-policy.mjs'

export function options(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: {
    suite: { type: 'string', default: 'startup' }, out: { type: 'string' },
    baseline: { type: 'string' }, 'reference-dir': { type: 'string' },
    laps: { type: 'string' },
  } })
  const { suite, baseline } = values
  assert.ok(suites.includes(suite), 'Expected one of ' + suites.join(', '))
  assert.ok(positionals.length <= 1, 'Pass only one preview URL')
  const url = new URL(positionals[0] || 'http://127.0.0.1:4173/')
  assert.ok(['http:', 'https:'].includes(url.protocol), 'Expected a preview URL')
  assert.ok(!values['reference-dir'] || suite === 'regions', 'Image references are for the regions suite')
  assert.ok(values.laps === undefined || suite === 'lifecycle', 'Extra laps are for the lifecycle suite')
  const laps = Number(values.laps ?? 4)
  assert.ok(Number.isSafeInteger(laps) && laps >= 4, 'Run at least four lifecycle laps')
  return { suite, base: url.href, out: values.out || join('memory-results', suite),
    baseline, referenceDir: values['reference-dir'], laps }
}

const read = path => JSON.parse(readFileSync(path, 'utf8'))
function previous(suite, path) {
  if (!path) return
  const old = read(path)
  assert.ok(old.suite === suite && old.passed === true && old.version === 1 && old.metrics,
    'Expected a passing baseline from the same suite and report version')
  return old
}

export function results(suite, out, baseline, laps) {
  const file = name => read(join(out, name + '.json'))
  return assess({
    suite, baseline, laps, waypoints, samples: file('samples'), health: file('health'),
    marks: ['startup', 'journey'].includes(suite) ? file('marks') : null,
    visuals: suite === 'regions' ? ['home', 'village'].map(view => file(view + '-diff')) : [],
    lifecycle: suite === 'lifecycle' ? file('lifecycle') : null,
  })
}

async function main({ base, suite, out, baseline, laps, referenceDir }) {
  const prior = previous(suite, baseline)
  mkdirSync(out, { recursive: true })
  const save = report => {
    writeFileSync(join(out, 'summary.json'), JSON.stringify(report, null, 2) + '\n')
    writeFileSync(join(out, 'summary.md'), markdown(report))
  }
  const start = { suite, version: 1, commit: process.env.GITHUB_SHA || 'local', passed: false }
  save({ ...start, failures: ['Run incomplete. Check the test log and partial samples.'] })
  let report
  try {
    if (suite === 'regions') await regions(base, out, { visuals: true, referenceDir })
    else if (suite === 'lifecycle') await repeatPlay(base, out, { laps, suite: true })
    else await measureMobile(base, out, { suite })
    report = { ...start, ...results(suite, out, prior, laps) }
  } catch (err) {
    save({ ...start, failures: [String(err.message).slice(0, 600)] })
    throw err
  }
  save(report)
  console.log(markdown(report))
  if (!report.passed) process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(options(process.argv.slice(2)))
}
