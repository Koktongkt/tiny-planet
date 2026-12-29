import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { gardenBudget } from '../perf/garden-budget.mjs'

const script = fileURLToPath(new URL('../perf/budget.mjs', import.meta.url))
const limits = JSON.parse(fs.readFileSync(new URL('../perf/budget.json', import.meta.url)))

function build(cwd) {
  const dist = path.join(cwd, 'dist'), assets = path.join(dist, 'assets')
  fs.mkdirSync(assets, { recursive: true })
  fs.writeFileSync(path.join(dist, 'index.html'), '<script type="module" src="./assets/index-entry.js"></script>')
  fs.writeFileSync(path.join(dist, 'garden.html'), '<script type="module" crossorigin src="./assets/garden-a_B.js"></script>')
  const write = (name, content) => fs.writeFileSync(path.join(assets, name), content)
  write('index-entry.js', 'console.log("tiny planet")')
  write('garden-a_B.js', `import './helper-z.js'
    new Worker(new URL("" + new URL("garden.worker-XY.js", import.meta.url).href, import.meta.url))
    const retry = () => import('./scene-local.js')`)
  write('garden.worker-XY.js', 'import("./scene-1_a.js")')
  write('scene-1_a.js', 'export { shared } from "./helper-z.js"')
  write('helper-z.js', 'export const shared = true')
  return { dist, assets, write }
}

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'tp-perf-cli-'))
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }))
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8', env: { ...process.env, GITHUB_STEP_SUMMARY: '', PW_CHROMIUM: '/nonexistent-browser' } })
  return { cwd, run }
}

test('startup-only gate enforces the real entry chunk without Chromium', t => {
  const { cwd, run } = fixture(t)
  const { targetKB, failKB } = limits.startup
  const oversizedBytes = (failKB + 1) * 1024
  const { assets, write } = build(cwd)
  write('index-lazy.js', randomBytes(oversizedBytes))
  const entry = path.join(assets, 'index-entry.js')
  assert.equal(run('--startup-only').status, 0)
  fs.writeFileSync(entry, randomBytes(Math.floor((targetKB + failKB) / 2) * 1024))
  assert.equal(run('--startup-only').status, 0)
  assert.equal(JSON.parse(fs.readFileSync(path.join(cwd, 'perf-report.json'))).warns.length, 1)
  fs.writeFileSync(entry, randomBytes(oversizedBytes))
  assert.equal(run('--startup-only').status, 1)
  assert.equal(JSON.parse(fs.readFileSync(path.join(cwd, 'perf-report.json'))).fails.length, 1)
})

test('garden budget follows the shipped worker and counts shared modules once', t => {
  const { cwd, run } = fixture(t)
  const { dist, assets, write } = build(cwd)
  const large = 'export const data = "' + randomBytes(limits.garden.failKB * 1024).toString('base64') + '"'
  write('scene-local.js', large)
  write('garden-unrelated.js', large)
  const files = ['garden-a_B.js', 'helper-z.js', 'garden.worker-XY.js', 'scene-1_a.js']
  const bytes = files.map(file => gzipSync(fs.readFileSync(path.join(assets, file)), { level: 9 }).length)
  assert.equal(gardenBudget(dist).kb, bytes.reduce((a, b) => a + b, 0) / 1024)
  write('scene-1_a.js', large)
  const oversized = run('--startup-only')
  assert.equal(oversized.status, 1, oversized.stdout)
  assert.match(oversized.stdout, /garden worker path .*FAIL/)
  write('garden.worker-XY.js', 'import("./scene-missing.js")')
  const missing = run('--startup-only')
  assert.equal(missing.status, 1, missing.stdout)
  assert.match(missing.stdout, /Cannot measure garden worker path: .*scene-missing/)
})

test('garden budget rejects missing and ambiguous startup paths', t => {
  const { cwd } = fixture(t)
  const { dist, write } = build(cwd)
  write('garden.worker-XY.js', 'import("./scene-1_a.js"); import("./second.js")')
  assert.throws(() => gardenBudget(dist), /worker scene import/)
  write('garden-a_B.js', 'import("./scene-local.js")')
  assert.throws(() => gardenBudget(dist), /garden worker/)
  fs.writeFileSync(path.join(dist, 'garden.html'), '<main></main>')
  assert.throws(() => gardenBudget(dist), /driver script/)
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
