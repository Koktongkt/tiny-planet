// Run from the repo root with node tests/perf/profile-desktop.mjs forest (or orbit).
import fs from 'node:fs'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { initProfile, startCapture, reconcile } from './render-profile.mjs'
import { installFrameProbe, sceneSettled } from './frame-sample.mjs'

const view = process.argv[2]
if (!['orbit', 'forest'].includes(view)) throw Error('Expected orbit or forest')
const { views } = JSON.parse(fs.readFileSync(new URL('./budget.json', import.meta.url)))
const outDir = 'dist/profile-' + view
// Preserve component names for attribution. No edits to the game or to its release build.
await build({ logLevel: 'error', build: { minify: false, outDir }, plugins: [{
  name: 'profile-desktop', enforce: 'pre',
  transform(source, id) {
    if (!id.endsWith('/src/App.jsx')) return
    const marker = 'window.__scene = scene'
    if (!source.includes(marker)) throw Error('Stats hook missing')
    return source.replace(marker, marker + '; window.__profileScene = { gl, batches: HCL, villagers: NPCS }')
  },
}] })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 4184, strictPort: true } })
let browser
const state = () => ({ ground: !!window.__groundReady, shore: !!window.__shoreReady,
  villagers: !!window.__loadMarks?.villagers, bakes: window.__bake?.count,
  calls: window.__calls, tris: window.__tris, frames: window.__profileFrames?.length })
try {
  browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  p.on('pageerror', error => { errors.push(error.message); console.error(error.message) })
  await p.addInitScript(initProfile)
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    window.__cb = []
    window.requestAnimationFrame = fn => raf(t => {
      const start = performance.now()
      try { fn(t) } finally { window.__cb.push(performance.now() - start) }
    })
  })
  await p.goto('http://127.0.0.1:4184/' + views.desktop[view])
  const wait = (fn, timeout) => p.waitForFunction(fn, null, { polling: 500, timeout })
  try {
    await wait(() => window.__loadMarks?.frame && !document.getElementById('ld') && window.__calls > 0, 300_000)
    await wait(() => window.__groundReady && window.__shoreReady && window.__loadMarks?.villagers, 45 * 60_000)
    console.log('Loaded', await p.evaluate(state))
    await p.evaluate(installFrameProbe, Infinity)
    await p.waitForFunction(sceneSettled, true, { timeout: 10 * 60_000, polling: 1000 })
    const stability = await p.evaluate(() => window.__settle)
    await p.evaluate(startCapture, 10)
    await wait(() => window.__profileFrames.length === 10, 10 * 60_000)
    const frames = await p.evaluate(() => window.__profileFrames)
    const result = { view, stability, errors, frames }
    fs.writeFileSync('profile-' + view + '.json', JSON.stringify(result))
    const totals = frames.map(reconcile)
    const ordinary = frames.filter(f => f.rows.every(r => r.pass !== 'shadow'))
    const refresh = frames.filter(f => !ordinary.includes(f))
    if (!ordinary.length || !refresh.length || errors.length) throw Error('Incomplete capture or page errors')
    for (const samples of [ordinary, refresh]) {
      const frame = samples.sort((a, b) => a.tris - b.tris)[Math.floor(samples.length / 2)]
      console.log(view, samples.length, 'frames', frame.calls, 'calls', frame.tris, 'triangles')
      console.table(totals[frames.indexOf(frame)])
    }
  } finally { console.log('Last status', await p.evaluate(state).catch(() => null)) }
} finally {
  await browser?.close()
  server.httpServer.close()
}
