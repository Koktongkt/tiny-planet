// Perf budget gate. node tests/perf/budget.mjs [baseURL] [--only desktop|mobile] [--view NAME] [--startup-only]
// 1) world startup chunk and separate garden worker path (gzip): warn above targetKB, fail above failKB.
// 2) draw calls / triangles per key view with the follow camera snapped (window.__snap), median of 5 rendered
//    frames (90s safety timeout), against tests/perf/budget.json caps (+ tolerance for SwiftShader run-to-run drift).
//    FPS / JS ms are reported only.
// Writes perf-report.json and perf-report.md (CI uploads them / posts the table to the job summary).
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'
import { chromium, devices } from 'playwright'
import { FRAME_COUNT, FRAME_TIMEOUT_MS, installFrameProbe, sceneSettled, summarizeFrames, triangleLimit } from './frame-sample.mjs'
const B = JSON.parse(fs.readFileSync(new URL('./budget.json', import.meta.url)))
const args = process.argv.slice(2), base = args.find(a => /^https?:/.test(a)) || 'http://localhost:4173/'
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null
const view = args.includes('--view') ? args[args.indexOf('--view') + 1] : null
const startupOnly = args.includes('--startup-only')
if ((args.includes('--only') && !Object.hasOwn(B.views, only)) ||
    (args.includes('--view') && (!only || !Object.hasOwn(B.views[only], view))) ||
    (startupOnly && (args.includes('--only') || args.includes('--view')))) {
  console.error('Invalid budget selection: use --only desktop|mobile, optionally --view NAME, or --startup-only alone')
  process.exit(2)
}
// --shore coarse: measure with the drawn-on banks (?shore=coarse) instead of the carved ones
const shore = args.includes('--shore') ? args[args.indexOf('--shore') + 1] : null
const rows = [], fails = [], warns = []
// 1. independent startup budgets
function checkSize(label, kb, { targetKB, failKB }) {
  const result = kb > failKB ? 'FAIL' : kb > targetKB ? 'warn' : 'ok'
  rows.push(`| ${label} | ${kb.toFixed(2)} KiB gz | target ≤ ${targetKB}, fail > ${failKB} | ${result} |`)
  if (result === 'FAIL') fails.push(`${label} ${kb.toFixed(2)} KiB gz > ${failKB}`)
  if (result === 'warn') warns.push(`${label} ${kb.toFixed(2)} KiB gz > target ${targetKB}`)
}
let garden
const dist = path.resolve('dist/assets')
if (fs.existsSync(dist)) {
  // the entry chunk is the module script index.html loads (a lazy chunk could also be called index-*.js)
  const html = fs.existsSync(path.join(dist, '../index.html')) ? fs.readFileSync(path.join(dist, '../index.html'), 'utf8') : ''
  const f = (/assets\/(index-[\w-]+\.js)/.exec(html) || [])[1] || fs.readdirSync(dist).find(n => /^index-.*\.js$/.test(n))
  const kb = zlib.gzipSync(fs.readFileSync(path.join(dist, f)), { level: 9 }).length / 1024
  checkSize('startup chunk ' + f, kb, B.startup)
  try {
    const { gardenBudget } = await import('./garden-budget.mjs')
    garden = gardenBudget(path.dirname(dist))
    checkSize(`garden worker path (${Object.keys(garden.files).length} modules)`, garden.kb, B.garden)
  } catch (err) {
    fails.push('Cannot measure garden worker path: ' + err.message)
  }
} else if (startupOnly) fails.push('no dist/assets: build the game before checking the startup budget')
else warns.push('no dist/assets: startup chunk not checked')
const report = {}
function finish() {
  const md = ['| check | measured | budget | result |', '|---|---|---|---|', ...rows, '', ...warns.map(w => '- warn: ' + w), ...fails.map(f => '- **FAIL**: ' + f)].join('\n')
  fs.writeFileSync('perf-report.json', JSON.stringify({ report, garden, warns, fails }, null, 1)); fs.writeFileSync('perf-report.md', md + '\n')
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## Perf budget (' + (startupOnly ? 'startup only' : 'SwiftShader, camera snapped') + ')\n\n' + md + '\n')
  console.log(md)
  process.exit(fails.length ? 1 : 0)
}
if (startupOnly) finish()
// 2. views
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
for (const dev of ['desktop', 'mobile']) {
  if (only && only !== dev) continue
  for (const [v, qs] of Object.entries(B.views[dev])) {
    if (view && v !== view) continue
    const ctx = await browser.newContext(dev === 'mobile' ? devices['iPhone 13'] : { viewport: { width: 1280, height: 800 } })
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message))
    await p.addInitScript(() => { window.__snap = 1; window.__cb = []; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => { const s = performance.now(); try { f(t) } finally { window.__cb.push(performance.now() - s) } }) })
    let m, stability
    try {
      await p.goto(base + qs + (shore ? `&shore=${shore}` : ''))
      // House views pass ?fastboot, so the title lifts before the serial villager bakes. Allow the same 300 s for software GL startup as the smoke suite.
      await p.waitForFunction(() => window.__loadMarks?.frame && !document.getElementById('ld') && window.__calls > 0, null, { timeout: 300_000, polling: 500 })
      const outdoor = dev === 'desktop' && v !== 'house'
      if (outdoor) {
        // Give the idle queue its own deadline. Never certify a partial scene.
        await p.waitForFunction(() => window.__groundReady && window.__shoreReady && window.__loadMarks?.villagers,
          null, { timeout: 35 * 60_000, polling: 500 }).catch(async e => {
            const progress = await p.evaluate(() => [!!window.__groundReady, !!window.__shoreReady, window.__bake?.count])
            throw Error(`outdoor loading (ground, shore, bakes) ${progress}: ${e.message}`)
          })
        await p.evaluate(installFrameProbe, Infinity)
        // The final bake can block the renderer. Keep these first five
        // frames in the stability sample, including any shadow refresh.
        await p.waitForFunction(n => window.__samples.length >= n, FRAME_COUNT,
          { timeout: 6 * 60_000, polling: 500 })
      }
      const settled = await p.waitForFunction(sceneSettled, outdoor,
        { timeout: 180_000, polling: 1000 })
        .then(() => true, e => { if (e.name !== 'TimeoutError') throw e; return false })
      stability = { settled, ...await p.evaluate(() => window.__settle) }
      if (!settled) {
        const { ground, shore, villagers, readyPolls, polls, recent } = stability
        warns.push(`${dev}.${v}: unsettled after 180 s (ground ${ground}, shore ${shore}, villagers ${villagers}, ready ${readyPolls}/${polls} polls, calls/tris ${JSON.stringify(recent)}). Measured as is.`)
      }
      // Five rendered frames, not a 4s wall clock. At ~0.2 fps that window is one frame, so one spike fails the job.
      await p.evaluate(installFrameProbe, FRAME_COUNT)
      const ready = await p.waitForFunction(n => window.__samples && window.__samples.length >= n, FRAME_COUNT, { timeout: FRAME_TIMEOUT_MS, polling: 200 }).then(() => true, () => false)
      const samples = await p.evaluate(() => (window.__samples || []).map(s => ({ calls: s.calls, tris: s.tris, js: s.js, t: s.t })))
      m = { samples, ready }
    } catch (e) { errs.push('measure: ' + e.message.split('\n')[0]) }
    await ctx.close()
    const key = `${dev}.${v}`
    const stats = m && summarizeFrames(m.samples, FRAME_COUNT)
    if (!stats) {
      const n = m && m.samples ? m.samples.length : 0
      const why = [m && m.ready === false ? `timed out after ${FRAME_TIMEOUT_MS / 1000}s` : '', errs.join('; ')].filter(Boolean).join('; ') || 'no frames'
      fails.push(`${key}: ${n}/${FRAME_COUNT} rendered frames (${why})`)
      rows.push(`| ${key} | ${n}/${FRAME_COUNT} frames | | FAIL |`)
      continue
    }
    const { calls, tris, jsMs: js, fps } = stats
    const cap = { ...B.caps[dev][v === 'orbit' ? 'orbit' : 'walk'], ...(B.overrides[key] || {}) }
    const lim = { calls: Math.floor(cap.calls * (1 + B.tolerance.calls)), tris: triangleLimit(cap, B.tolerance.tris) }
    const bad = []
    if (calls > lim.calls) bad.push(`calls ${calls} > ${cap.calls}(+${B.tolerance.calls * 100}%)`)
    if (tris > lim.tris) bad.push(`tris ${tris} > ${lim.tris} (final limit)`)
    if (errs.length) bad.push('page errors: ' + errs.join('; ').slice(0, 300))
    const over = calls > cap.calls || tris > cap.tris
    if (bad.length) fails.push(`${key}: ${bad.join(', ')}`); else if (over) warns.push(`${key}: over cap within tolerance (calls ${calls}/${cap.calls}, tris ${tris}/${cap.tris})`)
    report[key] = { calls, tris, cap, stability, fps: +fps.toFixed(1), jsMs: +js.toFixed(2), errs }
    rows.push(`| ${key} | ${calls} calls, ${(tris / 1000).toFixed(0)}k tris | ≤ ${cap.calls}, ≤ ${(cap.tris / 1000).toFixed(0)}k${cap.failTris != null ? ` (fail above ${lim.tris})` : B.overrides[key] ? ' (override)' : ''} | ${bad.length ? 'FAIL' : !stability.settled ? 'unsettled' : over ? 'warn' : 'ok'} · ${fps.toFixed(1)} fps, ${js.toFixed(2)} ms JS/frame (info) |`)
    console.log(key, JSON.stringify(report[key]))
  }
}
await browser.close()
finish()
