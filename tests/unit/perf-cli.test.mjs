import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../perf/budget.mjs', import.meta.url))
function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tp-perf-cli-'))
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }))
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8', env: { ...process.env, GITHUB_STEP_SUMMARY: '', PW_CHROMIUM: '/nonexistent-browser' } })
  return { cwd, run }
}

test('startup-only gate enforces the real entry chunk without Chromium', t => {
  const { cwd, run } = fixture(t)
  const { targetKB, failKB } = JSON.parse(fs.readFileSync(new URL('../perf/budget.json', import.meta.url))).startup
  const oversizedBytes = (failKB + 1) * 1024
  fs.mkdirSync(path.join(cwd, 'dist/assets'), { recursive: true })
  fs.writeFileSync(path.join(cwd, 'dist/index.html'), '<script type="module" src="./assets/index-entry.js"></script>')
  fs.writeFileSync(path.join(cwd, 'dist/assets/index-lazy.js'), randomBytes(oversizedBytes))
  const entry = path.join(cwd, 'dist/assets/index-entry.js')
  fs.writeFileSync(entry, 'console.log("tiny planet")')
  assert.equal(run('--startup-only').status, 0)
  fs.writeFileSync(entry, randomBytes(Math.floor((targetKB + failKB) / 2) * 1024))
  assert.equal(run('--startup-only').status, 0)
  assert.equal(JSON.parse(fs.readFileSync(path.join(cwd, 'perf-report.json'))).warns.length, 1)
  fs.writeFileSync(entry, randomBytes(oversizedBytes))
  assert.equal(run('--startup-only').status, 1)
  assert.equal(JSON.parse(fs.readFileSync(path.join(cwd, 'perf-report.json'))).fails.length, 1)
})

test('startup-only requires a build; invalid device/view selections do not pass silently', t => {
  const { run } = fixture(t)
  assert.equal(run('--startup-only').status, 1)
  for (const args of [['--only', 'tablet'], ['--only'], ['--view', 'home'], ['--only', 'mobile', '--view', 'orbit'], ['--startup-only', '--only', 'desktop']]) {
    const result = run(...args)
    assert.equal(result.status, 2, result.stderr)
    assert.match(result.stderr, /Invalid budget selection/)
  }
})
