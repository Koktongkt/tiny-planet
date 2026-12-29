// Keep the shared checklist and the job names used for merge verification aligned.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from 'js-yaml'
import { required } from '../../tools/ci-browser-results.mjs'

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const ci = load(read('.github/workflows/ci.yml'))
const pages = load(read('.github/workflows/pages.yml'))
const { jobs } = ci

test('all editor entry points reach the A–F checklist through the shared project instructions', () => {
  // agent-docs also checks the individual editor imports and Cursor activation.
  for (const file of ['AGENTS.md', 'README.md', 'docs/README.md']) {
    const prefix = file.startsWith('docs/') ? '' : 'docs/'
    assert.ok(read(file).includes('](' + prefix + 'ci-architecture.md#ci-and-deployment-checklist)'), file)
  }
  const guide = read('docs/ci-architecture.md')
  const section = guide.split(/^## CI and deployment checklist$/m)[1]?.split(/^## /m)[0] ?? ''
  assert.deepEqual([...section.matchAll(/^\| ([A-F]) \| .+/gm)].map(m => m[1]), [...'ABCDEF'])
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
