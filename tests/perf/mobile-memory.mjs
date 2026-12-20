// Use the same script, browser and save against two separately served production builds.
// This samples the page JS heap, not total process, WebGL, worker or iOS memory.
import { chromium, devices } from 'playwright'
import { fresh } from '../../src/save/schema.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { track } from '../../src/world/peakLayout.js'
import { trailNormal } from '../../src/world/keeperTrail.js'
import { region } from '../../src/world/regions.js'
import { Vector3 } from 'three'
const [base = 'http://127.0.0.1:4173/', out = 'screenshots/memory'] = process.argv.slice(2)
const r = region('terraces'), centre = new Vector3(r.x, r.y, r.z)
const east = new Vector3(Math.cos(r.lon), 0, -Math.sin(r.lon)), north = centre.clone().cross(east)
const field = (x, y) => centre.clone().addScaledVector(east, x * r.r).addScaledVector(north, y * r.r).normalize()
const views = {
  terraces: [field(.3,-1.09), field(.15,.2)],
  peak: [trailNormal(-.27,1.32), trailNormal(0,-.2)],
  lookout: [track(3.18,.35), track(7.4,.28)],
  spring: [track(2.44,.01), track(2.6,1.66)]
}
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined,
  args: ['--enable-precise-memory-info', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] })
const page = await browser.newPage({ ...devices['iPhone 13'] })
const errors = []
page.on('pageerror', e => { errors.push(e.message); console.error(e) })
page.on('crash', () => errors.push('page crash'))
let navigations = 0
page.on('framenavigated', f => { if (f === page.mainFrame()) navigations++ })
page.setDefaultTimeout(600000)
const samples = []
async function sample(name) {
  const row = await page.evaluate(name => {
    const h = window.__home
    return { name, ms: Math.round(performance.now()), heapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
      baked: Object.keys(window.__loadMarks || {}).filter(k => k.startsWith('villager-')).length,
      inside: h?.inside, calls: window.__calls, triangles: window.__tris, progress: document.querySelector('#percent')?.textContent }
  }, name)
  samples.push(row)
  console.log(JSON.stringify(row))
  writeFileSync(out + '/samples.json', JSON.stringify(samples, null, 2))
}
async function shot(name) { await page.screenshot({ path: out + '/' + name + '.png', scale: 'css' }) }
const frames = n => page.evaluate(async n => { while (n-- > 0) await new Promise(r => requestAnimationFrame(r)) }, n)
try {
  await page.addInitScript(save => {
    if (window !== top) return
    localStorage.setItem('tinyplanet.save.v1', JSON.stringify(save))
    window.measurements = []
    const take = name => window.measurements.push({ name, ms: Math.round(performance.now()), heapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576) })
    for (const name of ['tp:title-live','tp:title-exit','tp:revealed']) addEventListener(name, () => take(name))
    const seen = new Set()
    const timer = setInterval(() => {
      for (const k of Object.keys(window.__loadMarks || {})) if (!seen.has(k)) { seen.add(k); take(k) }
      if (seen.has('villagers') && seen.has('ready')) clearInterval(timer)
    }, 100)
  }, fresh())
  await page.goto(new URL('?t=day', base).href, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('#go.on')
  assert.equal(await page.locator('#go').innerText(), 'Continue')
  await sample('ready')
  await shot('title')
  await page.locator('#go').tap()
  await page.waitForFunction(() => !document.getElementById('ld'))
  await sample('reveal')
  await shot('room')
  await page.evaluate(() => { window.__home.exit().then(() => { window.exitDone = true }) })
  await page.waitForFunction(() => window.exitDone)
  await sample('door')
  assert.deepEqual(await page.evaluate(() => {
    const h = window.__home
    return [h.inside, h.busy, h.iris, h.exitFrame]
  }), [false, false, null, null])
  await shot('door')
  await page.waitForFunction(() => window.__loadMarks.villagers)
  await frames(3)
  await sample('settled')
  await shot('outside')
  const marks = await page.evaluate(() => ({ measurements: window.measurements, marks: window.__loadMarks,
    release: performance.getEntriesByName('tp:garden-released')[0]?.startTime,
    regions: Object.keys(window.__home.GAME.Zc), zones: [...new Set(window.__layout.spots.map(s => s.zone))] }))
  const metrics = marks.measurements
  const reveal = metrics.filter(m => m.name === 'tp:revealed')
  assert.equal(reveal.length, 1)
  if (marks.marks.roomFrame) {
    assert.ok(marks.marks.roomFrame <= marks.marks.ready)
    for (const [key, when] of Object.entries(marks.marks)) {
      if (key.startsWith('villager-')) assert.ok(when >= reveal[0].ms, key)
    }
    assert.ok(marks.release <= metrics.find(m => m.name === 'tp:title-exit').ms + 1)
  }
  // Count distinct backing stores once, including geometry shared by outlines.
  marks.geometry = await page.evaluate(() => {
    const buffers = new Set()
    function add(o) {
      if (!o.geometry) return
      for (const a of [o.geometry.index, ...Object.values(o.geometry.attributes), o.instanceMatrix, o.instanceColor]) {
        const b = (a?.array || a?.data?.array)?.buffer
        if (b) buffers.add(b)
      }
    }
    const bytes = () => [...buffers].reduce((n,b) => n + b.byteLength, 0)
    for (const npc of window.__npcs) npc.obj?.traverse(add)
    const castBytes = bytes()
    window.__scene.traverse(add)
    return { castBytes, sceneBytes: bytes(), models: window.__npcs.length }
  })
  console.log(JSON.stringify(marks.geometry))
  writeFileSync(out + '/marks.json', JSON.stringify(marks, null, 2))
  for (let i = 1; i <= 2; i++) {
    await page.evaluate(() => window.__home.enter())
    await frames(2)
    await sample('inside-' + i)
    await page.evaluate(() => window.__home.exit())
    await frames(2)
    await sample('outside-' + i)
  }
  const route = process.env.MEMORY_VIEWS?.split(',') || ['village','terraces','peak','lookout','spring','cliff','meadow','forest','lake','museum','harbour']
  for (const region of route) {
    const ok = await page.evaluate(({id,pair}) => {
      const h = window.__home, p = h.P, z = h.GAME.Zc
      const spot = window.__layout.spots.find(s => s.zone === id)
      const target = pair ? p.n.clone().fromArray(pair[1]) : z[id] || spot?.n || (id === 'village' && h.GAME.village)
      if (!target?.isVector3) return false
      const pos = spot?.stand || spot?.n || target
      if (pair) p.n.fromArray(pair[0])
      else p.n.copy(pos).addScaledVector(pos.clone().set(0,1,0).cross(pos).normalize(), .05).normalize()
      p.fwd.copy(target).addScaledVector(p.n, -target.dot(p.n)).normalize()
      p.target = null
      window.__camBehind()
      window.__snap = true
      return true
    }, { id: region, pair: views[region]?.map(v => v.toArray()) })
    assert.ok(ok, 'Unknown region ' + region)
    await frames(8)
    await sample(region)
    await shot(region)
  }
  assert.equal(navigations, 1)
  assert.deepEqual(errors, [])
  assert.equal(await page.evaluate(() => window.__home.busy || window.__home.inside), false)
} finally {
  await browser.close()
}
