// Use the same script, browser and save against two separately served production builds.
// This samples the page JS heap, not total process, WebGL, worker or iOS memory.
import { mobilePage } from './memory-browser.mjs'
import { pathToFileURL } from 'node:url'
import { fresh } from '../../src/save/schema.js'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { track } from '../../src/world/peakLayout.js'
import { trailNormal } from '../../src/world/keeperTrail.js'
import { region } from '../../src/world/regions.js'
import { Vector3 } from 'three'
const r = region('terraces'), centre = new Vector3(r.x, r.y, r.z)
const east = new Vector3(Math.cos(r.lon), 0, -Math.sin(r.lon)), north = centre.clone().cross(east)
const field = (x, y) => centre.clone().addScaledVector(east, x * r.r).addScaledVector(north, y * r.r).normalize()
const views = {
  terraces: [field(.3,-1.09), field(.15,.2)],
  peak: [trailNormal(-.27,1.32), trailNormal(0,-.2)],
  lookout: [track(3.18,.35), track(7.4,.28)],
  spring: [track(2.44,.01), track(2.6,1.66)]
}
export const waypoints = ['village','terraces','peak','lookout','spring','cliff','meadow','forest','lake','museum','harbour']

async function reading(page, name) {
  return page.evaluate(name => {
    const h = window.__home
    return { name, ms: Math.round(performance.now()), heapMiB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(2),
      baked: Object.keys(window.__loadMarks || {}).filter(k => k.startsWith('villager-')).length,
      inside: h?.inside, calls: window.__calls, triangles: window.__tris, progress: document.querySelector('#percent')?.textContent }
  }, name)
}

async function untilContinue(page, base, suite) {
  await page.goto(new URL(suite ? '?t=day&memory' : '?t=day', base).href, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('#go.on')
  assert.equal(await page.locator('#go').innerText(), 'Continue')
}

// What the game keeps at Continue, from a second cold load in its own browser. Collecting in the first
// load would delay its tap, which has to come as early as a player's can.
async function keptAtContinue(base, out, suite) {
  let row
  await mobilePage(out, async page => {
    await page.addInitScript(save => { if (window === top) localStorage.setItem('tinyplanet.save.v1', JSON.stringify(save)) }, fresh())
    await untilContinue(page, base, suite)
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('HeapProfiler.collectGarbage')
    row = { ...await reading(page, 'retained-ready'), collect: true }
  }, { played: false })
  return row
}

export async function measureMobile(base, out, { suite, route = waypoints } = {}) {
  const samples = []
  const record = row => {
    samples.push(row)
    console.log(JSON.stringify(row))
    writeFileSync(out + '/samples.json', JSON.stringify(samples, null, 2))
  }
  await mobilePage(out, async (page, check) => {
    const cdp = await page.context().newCDPSession(page)
    async function sample(name, collect = false) {
      if (collect) await cdp.send('HeapProfiler.collectGarbage')
      const row = { ...await reading(page, name), collect }
      record(row)
      if (!['ready', 'retained-ready', 'reveal', 'door'].includes(name)) await check(name)
      return row
    }
    async function shot(name) { await page.screenshot({ path: out + '/' + name + '.png', scale: 'css' }) }
    const frames = async n => {
      const goal = await page.evaluate(n => window.__pace.renders + n, n)
      await page.waitForFunction(end => window.__pace.renders >= end, goal)
    }
    await page.addInitScript(save => {
      if (window !== top) return
      localStorage.setItem('tinyplanet.save.v1', JSON.stringify(save))
      window.measurements = []
      const take = name => window.measurements.push({ name, ms: Math.round(performance.now()), heapMiB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(2) })
      for (const name of ['tp:title-live','tp:title-exit','tp:revealed']) addEventListener(name, () => take(name))
      const seen = new Set()
      const timer = setInterval(() => {
        for (const k of Object.keys(window.__loadMarks || {})) if (!seen.has(k)) { seen.add(k); take(k) }
        if (seen.has('villagers') && seen.has('ready')) clearInterval(timer)
      }, 100)
    }, fresh())
    await untilContinue(page, base, suite)
    const ready = await sample('ready')
    if (suite) {
      assert.equal(ready.progress, '100%')
      assert.equal(ready.baked, 0)
    }
    // The PR path takes the earliest possible Continue and exit. Avoid a
    // forced collection or a slow screenshot between readiness and input:
    // its kept reading comes from a second load.
    if (suite === 'journey') await sample('retained-ready', true)
    if (suite !== 'startup') await shot('title')
    await page.locator('#go').tap()
    await page.waitForFunction(() => !document.getElementById('ld'))
    const revealed = await sample('reveal')
    assert.equal(revealed.inside, true, 'Expected first room reveal')
    if (suite !== 'startup') await shot('room')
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
    const settled = await sample('settled')
    assert.equal(settled.inside, false)
    if (suite) await sample('retained-settled', true)
    await shot('outside')
    const marks = await page.evaluate(() => ({ measurements: window.measurements, marks: window.__loadMarks,
      release: performance.getEntriesByName('tp:garden-released')[0]?.startTime,
      regions: Object.keys(window.__home.GAME.Zc), zones: [...new Set(window.__layout.spots.map(s => s.zone))] }))
    const metrics = marks.measurements
    const reveal = metrics.filter(m => m.name === 'tp:revealed')
    assert.equal(reveal.length, 1)
    if (suite) assert.ok(marks.marks.roomFrame && marks.marks.ready, 'Mobile room gate did not run')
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
    if (suite === 'startup') return
    for (let i = 1; i <= 2; i++) {
      await page.evaluate(() => window.__home.enter())
      await frames(2)
      assert.equal((await sample('inside-' + i)).inside, true)
      await page.evaluate(() => window.__home.exit())
      await frames(2)
      assert.equal((await sample('outside-' + i)).inside, false)
    }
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
    if (suite === 'journey') {
      const { journey } = await import('./memory-journey.mjs')
      await journey(page, name => sample(name))
    }
    assert.equal(await page.evaluate(() => window.__home.busy || window.__home.inside), false)
  })
  if (suite === 'startup') record(await keptAtContinue(base, out + '/kept', suite))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [base = 'http://127.0.0.1:4173/', out = 'screenshots/memory'] = process.argv.slice(2)
  await measureMobile(base, out, { route: process.env.MEMORY_VIEWS?.split(',') })
}
