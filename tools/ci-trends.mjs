// Read only full-run evidence. No npm install, game imports or changes to gates.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const read = file => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
const { views } = read(new URL('../tests/perf/budget.json', import.meta.url))
const suites = ['startup', 'journey', 'regions', 'lifecycle']

export function renderReports(load) {
  const desktop = {}
  for (const view of Object.keys(views.desktop)) {
    const key = 'desktop.' + view
    desktop[key] = load(`reports/full-render-${key}/perf-report.json`).report?.[key]
  }
  return { desktop: { report: desktop }, mobile: load('reports/full-render-mobile/perf-report.json') }
}

export function summarize(memory, renders, jobs) {
  const finished = jobs.filter(j => j.started_at && j.completed_at && j.conclusion !== 'skipped')
  const seconds = finished.length ? (Math.max(...finished.map(j => Date.parse(j.completed_at))) -
    Math.min(...finished.map(j => Date.parse(j.started_at)))) / 1000 : null
  const peaks = suites.map(s => memory[s]?.metrics?.peakMiB)
  const row = { seconds, peak: peaks.every(Number.isFinite) ? Math.max(...peaks) : null,
    settled: memory.startup?.metrics?.settledMiB, unsettled: 0 }
  for (const [device, scenes] of Object.entries(views)) {
    const samples = Object.keys(scenes).map(scene => renders[device]?.report?.[device + '.' + scene])
    if (samples.some(s => !Number.isFinite(s?.tris) || !Number.isFinite(s?.calls) || !s.stability)) {
      row.unsettled = null
      continue
    }
    if (row.unsettled !== null) row.unsettled += samples.filter(s => !s.stability.settled).length
    row[device] = [Math.max(...samples.map(s => s.calls)), Math.max(...samples.map(s => s.tris))]
  }
  return row
}

export function markdown(rows) {
  const num = (v, divisor = 1) => Number.isFinite(v) ? (v / divisor).toFixed(divisor === 60 ? 1 : 0) : '—'
  const render = pair => pair ? pair.map(v => num(v)).join(' / ') : '—'
  return ['## Full regression · current run and recent nights', '',
    '| Run | Tests | Minutes | Peak heap MiB | Settled MiB | Desktop calls / tris | Mobile calls / tris | Unsettled |',
    '|---|---|---:|---:|---:|---:|---:|---:|',
    ...rows.map(r => `| [#${r.number}](${r.url}) | ${r.result} | ${num(r.seconds, 60)} | ${num(r.peak)} | ${num(r.settled)} | ${render(r.desktop)} | ${render(r.mobile)} | ${num(r.unsettled)} |`),
    '', 'Elapsed test time excludes initial queue and reporting. Peak covers four mobile suites. Settled is startup after collection. Rendering shows separate maxima across views. A dash means incomplete evidence.', ''].join('\n')
}

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', timeout: 20000 })
export function history(repo, runCommand = gh, load = read) {
  try {
    const runs = JSON.parse(runCommand('api', `repos/${repo}/actions/workflows/ci.yml/runs?event=schedule&status=completed&per_page=7`)).workflow_runs
    for (const run of runs) {
      try {
        runCommand('run', 'download', String(run.id), '--repo', repo, '--name', 'ci-trends-' + run.run_attempt, '--dir', 'previous')
        return load('previous/ci-trends.json').slice(0, 6)
      } catch { /* Older runs may predate reporting or have expired. */ }
    }
  } catch { console.log('::warning::Nightly history unavailable') }
  return []
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GITHUB_RUN_ID: id, GITHUB_REPOSITORY: repo, GITHUB_RUN_NUMBER: number, GITHUB_RUN_ATTEMPT: attempt,
    GITHUB_SHA: sha, GITHUB_STEP_SUMMARY: summary, RESULTS } = process.env
  const memory = Object.fromEntries(suites.map(s => [s,
    read(`reports/memory-${s}-${number}.${attempt}-${sha}/memory-results/${s}/summary.json`)]))
  const renders = renderReports(read)
  let jobs = []
  try { jobs = JSON.parse(gh('api', `repos/${repo}/actions/runs/${id}/jobs?per_page=100`)).jobs }
  catch { console.log('::warning::Job timings unavailable') }
  const result = Object.values(JSON.parse(RESULTS)).every(j => j.result === 'success') ? 'pass' : 'incomplete or failed'
  const current = { number, sha, url: `https://github.com/${repo}/actions/runs/${id}`, result, ...summarize(memory, renders, jobs) }
  const rows = [current, ...history(repo).filter(r => r.number !== number)]
  writeFileSync('ci-trends.json', JSON.stringify(rows, null, 2))
  appendFileSync(summary, markdown(rows))
}
