// Keep the shared checklist and the job names used for merge verification aligned.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from 'js-yaml'
import { required } from '../../tools/ci-browser-results.mjs'
import { balance, verify } from '../../tools/full-smoke.mjs'

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const ci = load(read('.github/workflows/ci.yml'))
const pages = load(read('.github/workflows/pages.yml'))
const { jobs } = ci

test('all editor entry points reach the A–K checklist through the shared project instructions', () => {
  // agent-docs also checks the individual editor imports and Cursor activation.
  for (const file of ['AGENTS.md', 'README.md', 'docs/README.md']) {
    const prefix = file.startsWith('docs/') ? '' : 'docs/'
    assert.ok(read(file).includes('](' + prefix + 'ci-architecture.md#ci-and-deployment-checklist)'), file)
  }
  const guide = read('docs/ci-architecture.md')
  const section = guide.split(/^## CI and deployment checklist$/m)[1]?.split(/^## /m)[0] ?? ''
  assert.deepEqual([...section.matchAll(/^\| ([A-K]) \| .+/gm)].map(m => m[1]), [...'ABCDEFGHIJK'])
  for (const title of ['Before opening a PR', 'Before merging', 'After merging', 'When changing this framework']) {
    assert.ok(section.includes('### ' + title), title)
  }
})

test('A and D cover checkout recovery and independent Pages deployment', () => {
  for (const job of [...Object.values(jobs), pages.jobs.build]) {
    const checkout = job.steps.find(s => s.uses?.startsWith('actions/checkout@'))
    assert.equal(checkout['timeout-minutes'], 4)
    assert.equal(Number(checkout.env.GIT_HTTP_LOW_SPEED_LIMIT), 1024)
    assert.equal(Number(checkout.env.GIT_HTTP_LOW_SPEED_TIME), 45)
  }
  assert.deepEqual(pages.on.push.branches, ['main'])
  assert.ok('workflow_dispatch' in pages.on && !('pull_request' in pages.on))
  assert.equal(pages.jobs.deploy.needs, 'build')
  assert.ok(pages.jobs.deploy.steps.some(s => s.uses?.startsWith('actions/deploy-pages@')))
})

function shardNames(job, counts) {
  const matrix = job.strategy.matrix.include
  const names = []
  for (const [project, total] of Object.entries(counts)) {
    const shards = matrix.filter(m => m.project === project)
    assert.deepEqual(shards.map(m => m.shard).sort((a,b) => a-b), Array.from({length:total}, (_,i) => i+1))
    assert.ok(shards.every(m => m.total === total))
  }
  for (const row of matrix) names.push(job.name.replace(/\$\{\{ matrix\.(\w+) \}\}/g, (_, k) => row[k]))
  return names
}

test('B–E cover every routine browser job in the verification and change selection rules', () => {
  const smoke = jobs['essential-smoke'], render = jobs['critical-render'], memory = jobs['mobile-memory']
  const names = ['check', ...shardNames(smoke, { desktop: 4, mobile: 2 })]
  for (const row of render.strategy.matrix.include) {
    names.push(render.name.replace(/\$\{\{ matrix\.(\w+) \}\}/g, (_, k) => row[k]))
  }
  names.push(memory.name.replace('${{ matrix.suite }}', 'startup'))
  assert.deepEqual(names.sort(), [...required].sort())
  const command = smoke.steps.find(s => s.run?.includes('test:smoke')).run
  for (const flag of ['--grep @quick', '--workers=1', '--fully-parallel', '--shard=${{ matrix.shard }}/${{ matrix.total }}']) {
    assert.ok(command.includes(flag), flag)
  }
  assert.ok(jobs.check.steps.some(s => s.run === 'node tools/ci-browser-results.mjs'))
  for (const job of [smoke, render, memory]) {
    assert.equal(job.needs, 'check')
    assert.ok(job.if.includes("needs.check.outputs.skip_browser != 'true'"))
  }
})

test('F retains scheduled, manual and extended PR checks', () => {
  assert.ok(ci.on.schedule.some(s => s.cron === '17 19 * * *'))
  assert.ok('workflow_dispatch' in ci.on)
  shardNames(jobs['full-smoke'], { desktop: 8, mobile: 2 })
  const suites = jobs['mobile-memory'].strategy.matrix.suite
  for (const name of ['startup','journey','regions','lifecycle']) assert.ok(suites.includes('"' + name + '"'))
  for (const condition of [jobs['full-smoke'].if, jobs['full-render'].if, suites]) {
    for (const trigger of ["'schedule'", "'workflow_dispatch'", '[full regression]']) assert.ok(condition.includes(trigger))
  }
  assert.ok(jobs['installed-app'].if.includes('[full regression]'))
})

test('G and H use the verified list for each full runner, including new and renamed tests', () => {
  const job = jobs['full-smoke']
  const rows = job.strategy.matrix.include
  assert.equal(rows.length, 10)
  const command = job.steps.find(s => s.run?.includes('tools/full-smoke.mjs')).run
  assert.match(command, /full-smoke\.mjs \$\{\{ matrix.project \}\} \$\{\{ matrix.shard \}\} \$\{\{ matrix.total \}\} "\$RUNNER_TEMP\/selected.txt"/)
  assert.match(command, /--workers=1 --forbid-only --test-list "\$RUNNER_TEMP\/selected.txt"/)
  assert.doesNotMatch(command, /--grep|--shard/)
  const names = ['small', 'long', 'new', 'medium']
  const weights = { small: 20, long: 400, medium: 200, removed: 500 }
  const bins = balance(names, 2, weights)
  assert.deepEqual(bins.map(b => b.seconds), [400, 400])
  verify(names, bins.flatMap(b => b.tests))
  for (const bad of [names.slice(1), [...names, 'extra'], ['small', 'long', 'new', 'new']]) {
    assert.throws(() => verify(names, bad), /Missing, extra or duplicate/)
  }
  assert.throws(() => verify(['same', 'same'], ['same', 'same']), /ambiguous/)
})

test('J keeps the installed app on exactly the full regression triggers', () => {
  const app = jobs['installed-app']
  assert.equal(app.if, jobs['full-smoke'].if)
  assert.equal(app.if, jobs['full-render'].if)
  assert.match(app.if, /head.repo.full_name == github.repository/)
  assert.ok(app.steps.some(s => s.run === 'xvfb-run -a node tests/perf/installed-app.mjs'))
})

test('K reports after full checks without deciding their outcome', () => {
  const job = jobs.trends
  assert.deepEqual(job.needs, ['check', 'full-smoke', 'full-render', 'mobile-memory', 'installed-app'])
  assert.match(job.if, /needs.full-smoke.result != 'skipped'/)
  assert.equal(job['continue-on-error'], true)
  assert.deepEqual(job.permissions, { contents: 'read', actions: 'read' })
  assert.ok(job.steps.some(s => s.run === 'node tools/ci-trends.mjs'))
  assert.equal(job.steps.at(-1).with.path, 'ci-trends.json')
})

test('full rendering covers each configured scene exactly once and feeds the trend report', async () => {
  const { renderReports } = await import('../../tools/ci-trends.mjs')
  const { views } = JSON.parse(read('tests/perf/budget.json'))
  const files = {}, expected = [], seen = []
  for (const [device, scenes] of Object.entries(views)) {
    for (const view of Object.keys(scenes)) expected.push(device + '.' + view)
  }
  for (const { device, view, label } of jobs['full-render'].strategy.matrix.include) {
    const report = {}
    for (const name of view ? [view] : Object.keys(views[device])) {
      const key = device + '.' + name
      report[key] = key
      seen.push(key)
    }
    files['reports/full-render-' + label + '/perf-report.json'] = { report }
  }
  assert.deepEqual(seen.sort(), expected.sort())
  const renders = renderReports(path => files[path])
  for (const key of expected) assert.equal(renders[key.split('.')[0]].report[key], key)
})

test('desktop profiling is additive and requires a same-repo PR opt-in', () => {
  const job = jobs['render-profile']
  assert.match(job.if, /github\.event_name == 'pull_request'/)
  assert.ok(job.if.includes('github.event.pull_request.head.repo.full_name == github.repository'))
  assert.ok(job.if.includes('[render profile]'))
  assert.deepEqual(job.strategy.matrix.view, ['forest', 'orbit'])
  assert.ok(job.steps.some(s => s.run === 'node tests/perf/profile-desktop.mjs ${{ matrix.view }}'))
  assert.ok(job.steps.some(s => s.with?.path === 'profile-${{ matrix.view }}.json'))
})

test('the Keeper candidate and captures stay isolated from release checks', () => {
  const job = jobs['keeper-review']
  assert.ok(job.if.includes("github.event_name == 'pull_request'"))
  assert.ok(job.if.includes('github.event.pull_request.head.repo.full_name == github.repository'))
  assert.ok(job.if.includes('[keeper review]'))
  assert.deepEqual(job.strategy.matrix.review, ['budget','zoom'])
  assert.equal(job.needs, 'check')
  for (const [key, other] of Object.entries(jobs)) {
    if (key !== 'keeper-review') assert.ok(!JSON.stringify(other).includes('keeper-review.patch'))
  }
})
