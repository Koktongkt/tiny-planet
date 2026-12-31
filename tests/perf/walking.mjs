// On-demand walking profile. Nothing in this module ships in the game.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { chromium, devices } from 'playwright'

export function walkingLegs(revisit) {
  const legs = ['home', 'terraces', 'grove', 'forest', 'harbour']
  if (revisit) legs.push('forest', 'grove', 'forest')
  return legs
}

export function distribution(values, timing = true) {
  assert.ok(values.length && values.every(n => Number.isFinite(n) && n >= 0))
  const a = [...values].sort((x, y) => x - y)
  const p = f => +a[Math.ceil(f * a.length) - 1].toFixed(2)
  return { p50: p(.5), p95: p(.95), p99: p(.99), worst: p(1), ...(timing ? { over50: a.filter(x => x > 50).length } : {}) }
}

// Work between animation callbacks can also hold up the next frame. Keep
// preparation separate from synchronous assembly during the world update.
function fieldWork(rows) {
  let coldBuilds = 0, prepared = 0, worstBorrowMs = 0, worstPrepareMs = 0
  for (const row of rows) for (const event of row.field || []) {
    if (event.phase === 'borrow') {
      if (event.built) coldBuilds++
      worstBorrowMs = Math.max(worstBorrowMs, event.ms)
    } else if (event.phase === 'prepare') {
      if (event.built) prepared++
      worstPrepareMs = Math.max(worstPrepareMs, event.ms)
    }
  }
  return { coldBuilds, prepared, worstBorrowMs, worstPrepareMs }
}

export function summarize(rows, cpu) {
  const summary = {
    frames: rows.length, busyMs: distribution(rows.map(r => r.busy)),
    peakHeapMiB: Math.max(...rows.map(r => r.heapMiB)),
    calls: distribution(rows.map(r => r.calls), false), triangles: distribution(rows.map(r => r.tris), false),
  }
  if (rows.some(r => r.field)) summary.field = fieldWork(rows)
  const paths = rows.flatMap(r => r.paths || [])
  if (paths.length) summary.routing = {
    count: paths.length, ms: distribution(paths.map(p => p.ms)),
    slowest: paths.reduce((a, b) => a.ms >= b.ms ? a : b),
  }
  if (!cpu) summary.frameMs = distribution(rows.map(r => r.interval))
  return summary
}

// Optional CPU diagnostic on software GL. Keep all game updates and render
// traversal, but suppress rasterization. Never use this mode for FPS or pixels.
function cpuOnly() {
  for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    WebGL2RenderingContext.prototype[k] = () => {}
  }
  const raf = requestAnimationFrame.bind(window)
  let previous, sim
  window.requestAnimationFrame = cb => raf(t => {
    if (!window.__walkReplay) return cb(t)
    if (t !== previous) {
      sim = previous == null ? t : sim + 1000 / 30
      previous = t
    }
    cb(sim)
  })
}

async function walk({ frames, cpu, legs, revisit }) {
  const w = window, p = w.__player, pace = w.__pace, gl = w.__scene.__r3f.root.getState().gl
  const step = () => new Promise(resolve => requestAnimationFrame(resolve))
  async function next(i) {
    let t
    do { t = await step() } while (pace.renders === i)
    if (pace.renders !== i + 1 || gl.getContext().isContextLost()) throw Error('Lost walk frame or context')
    return t
  }
  const start = p.n.clone(), facing = p.fwd.clone()
  const rows = [], routes = []
  w.__walkReplay = cpu
  for (const name of legs) {
    if (name === 'home') {
      p.n.copy(start)
      p.fwd.copy(facing)
    } else {
      const spot = w.__layout.spots.find(s => s.zone === name)
      const target = w.__home.GAME.Zc[name] || spot.n
      const pos = spot?.stand || spot?.n || target
      p.n.copy(pos).addScaledVector(pos.clone().set(0, 1, 0).cross(pos).normalize(), .05).normalize()
      p.fwd.copy(target).projectOnPlane(p.n).normalize()
    }
    p.target = null
    w.__camBehind()
    w.__snap = true
    for (let i = 0; i < 12; i++) await next(pace.renders)
    w.__snap = false
    const origin = p.n.clone(), first = rows.length, before = w.__residencySnapshot()
    let t = await next(pace.renders), busy = pace.busyMs
    const events = [], paths = []
    if (revisit) w.__walkRouteWork = (who, obstacles, waypoints, ms) =>
      paths.push({ who, obstacles, waypoints, ms })
    w.__walkFieldWork = (item, phase, elapsedMs, built) =>
      events.push({ item, phase, ms: +elapsedMs.toFixed(2), built })
    try {
      for (let i = 0; i < frames; i++) {
        w.__keys.w = i < Math.ceil(frames * .6)
        w.__keys.d = !w.__keys.w
        const now = await next(pace.renders)
        const { calls, triangles } = gl.info.render
        if (!calls || !triangles) throw Error('Empty scene at ' + name)
        rows.push({ busy: pace.busyMs - busy, interval: now - t, calls, tris: triangles,
          heapMiB: performance.memory.usedJSHeapSize / 1048576,
          ...(paths.length ? { paths: paths.splice(0) } : {}),
          ...(events.length ? { field: events.splice(0) } : {}) })
        t = now
        busy = pace.busyMs
      }
    } finally {
      delete w.__walkFieldWork
      if (revisit) delete w.__walkRouteWork
      w.__keys.w = w.__keys.d = false
    }
    const end = w.__residencySnapshot()
    const moved = origin.angleTo(p.n)
    if (!(moved > .0001)) throw Error('No movement at ' + name)
    routes.push({ name, first, moved, scans: end.scans - before.scans, releases: end.releases - before.releases })
  }
  return { rows, routes }
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    cpu: { type: 'boolean', default: false }, frames: { type: 'string', default: '180' },
    revisit: { type: 'boolean', default: false },
    out: { type: 'string', default: 'walking.json' },
  } })
  const frames = Number(values.frames), cpu = values.cpu
  const revisit = values.revisit, legs = walkingLegs(revisit)
  assert.ok(Number.isSafeInteger(frames) && frames >= 12 && frames <= 1800 && positionals.length <= 1)
  const url = new URL('?enter&nosave&t=day&out&at=home&memory', positionals[0] || 'http://127.0.0.1:4173/')
  const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined,
    args: ['--enable-precise-memory-info', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ ...devices['iPhone 13'], viewport: { width: 390, height: 664 } })
    const errors = []
    page.on('pageerror', err => errors.push(err.message))
    if (cpu) await page.addInitScript(cpuOnly)
    await page.goto(url.href, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__groundReady && window.__shoreReady && window.__loadMarks?.villagers &&
      !document.getElementById('ld') && window.__pace?.renders && window.__residencySnapshot && window.__calls,
    null, { polling: 500, timeout: 1200000 })
    const cdp = await page.context().newCDPSession(page)
    const kept = async () => {
      await cdp.send('HeapProfiler.collectGarbage')
      return page.evaluate(() => performance.memory.usedJSHeapSize / 1048576)
    }
    const beforeMiB = await kept()
    let timer
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error('Walking benchmark stalled')), 120000 + frames * legs.length * 10000)
    })
    const { rows, routes } = await Promise.race([page.evaluate(walk, { frames, cpu, legs, revisit }), timeout])
      .finally(() => clearTimeout(timer))
    const afterMiB = await kept()
    assert.deepEqual(errors, [])
    const report = { mode: cpu ? 'CPU replay, draws suppressed' : 'SwiftShader', browser: browser.version(),
      beforeMiB, afterMiB, ...summarize(rows, cpu), routes: routes.map(r => ({ ...r,
        ...summarize(rows.slice(r.first, r.first + frames), cpu) })) }
    console.log(JSON.stringify(report, null, 2))
    writeFileSync(values.out, JSON.stringify({ ...report, rows }) + '\n')
  } finally { await browser.close() }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
