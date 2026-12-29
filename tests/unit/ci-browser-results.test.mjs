import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isolatedChanges, identity, verifiedRun, required } from '../../tools/ci-browser-results.mjs'

const tree = '1'.repeat(40), base = '2'.repeat(40), head = '3'.repeat(40)
const header = `tree ${tree}\nparent ${base}\nparent ${head}\nauthor CI\n\nMessage\nparent ${tree}`

test('merge proof covers the exact tree, ordered parents and built files even in a shallow clone', t => {
  const dir = mkdtempSync(join(tmpdir(), 'tiny-planet-ci-'))
  t.after(() => rmSync(dir, { recursive: true }))
  assert.equal(identity(header, dir), null)
  mkdirSync(join(dir, 'assets'))
  const file = join(dir, 'assets', 'app.js')
  writeFileSync(file, 'first')
  const id = identity(header, dir)
  assert.equal(id.head, head)
  assert.equal(id.base, base)
  assert.deepEqual(identity(header.replace('Message', 'Merged'), dir), id)
  assert.equal(identity(`tree ${tree}\nparent ${head}`, dir), null)
  assert.equal(identity(header.replace('author CI', `parent ${tree}`), dir), null)
  assert.notEqual(identity(header.replace(tree, head), dir).proof, id.proof)
  assert.notEqual(identity(header.replace(base, head), dir).proof, id.proof)
  assert.notEqual(identity(header.replace(head, base), dir).proof, id.proof)
  writeFileSync(file, 'other')
  assert.notEqual(identity(header, dir).proof, id.proof)
})

const repo = 'owner/game'
const lookup = ({ run, marker, jobs } = {}) => verifiedRun({ head, proof: 'same' }, repo, async path => {
  if (path === `workflows/ci.yml/runs?event=pull_request&head_sha=${head}&per_page=1`) {
    const repository = { full_name: repo }
    return { workflow_runs: [{ id: 123, status: 'completed', conclusion: 'success', head_sha: head,
      event: 'pull_request', head_repository: repository, repository, run_attempt: 1, ...run }] }
  }
  if (path === 'runs/123/artifacts?per_page=100') {
    return { artifacts: [{ name: 'startup-budget-1-same', expired: false, ...marker }] }
  }
  assert.equal(path, 'runs/123/attempts/1/jobs?per_page=100')
  return { jobs: jobs ?? required.map(name => ({ name, conclusion: 'success' })) }
})

test('reuse needs the latest successful same-repository PR and its unexpired proof', async () => {
  assert.equal(await lookup(), 123)
  for (const run of [{ head_repository: { full_name: 'fork/game' } }, { event: 'push' }, { head_sha: tree },
    { status: 'in_progress' }, { conclusion: 'cancelled' }, { run_attempt: 2 }]) {
    assert.equal(await lookup({ run }), undefined)
  }
  for (const marker of [{ expired: true }, { name: 'startup-budget-1-other' }]) {
    assert.equal(await lookup({ marker }), undefined)
  }
  assert.equal(await verifiedRun({ head }, repo, async () => ({ workflow_runs: [] })), undefined)
})

test('no individual check, shard, view or memory job can be missing or skipped', async () => {
  assert.equal(new Set(required).size, 11)
  for (const name of required) {
    const jobs = required.filter(n => n !== name).map(n => ({ name: n, conclusion: 'success' }))
    assert.equal(await lookup({ jobs }), undefined)
    jobs.push({ name, conclusion: 'skipped' })
    assert.equal(await lookup({ jobs }), undefined)
  }
})

test('only a complete list of isolated guides and unit specs may bypass browser checks', () => {
  const safe = ['README.md', 'docs/characters/example.md', 'tests/unit/walk.test.mjs']
  assert.ok(isolatedChanges(safe))
  assert.equal(isolatedChanges([]), false)
  for (const path of ['src/game.js', 'src/README.md', 'tests/unit/timing.mjs', 'tests/unit/fixtures/test.json',
    'docs/guide.js', 'tests/smoke/game.spec.js', 'package-lock.json', '.github/workflows/ci.yml',
    'public/a.md', 'src/old.js\nREADME.md', 'docs/../src/app.md']) {
    assert.equal(isolatedChanges([...safe, path]), false, path)
  }
})
