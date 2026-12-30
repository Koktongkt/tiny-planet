// Test harness only. Keep no scene objects and only scalar telemetry in the page.
import { chromium, devices } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

function observe() {
  if (window !== top) return
  const stats = { samples: 0, peakBytes: 0, contextLosses: 0, unfinishedInView: null }
  function take() {
    const bytes = performance.memory?.usedJSHeapSize
    if (Number.isFinite(bytes) && bytes > 0) {
      stats.samples++
      if (bytes > stats.peakBytes) {
        stats.peakBytes = bytes
        stats.peakMs = Math.round(performance.now())
      }
    }
  }
  document.addEventListener('webglcontextlost', () => stats.contextLosses++, true)
  take()
  setInterval(take, 250)
  // During an early exit the far side of the island can still be baking.
  // Inspect the on-screen foot positions until every model has committed.
  function checkReveal() {
    const h = window.__home, marks = window.__loadMarks, cam = window.__camera
    if (marks?.villagers || stats.unfinishedInView) return
    if (cam && h && !h.inside && !h.busy && !h.iris && !h.exitFrame && !document.getElementById('ld')) {
      for (const npc of window.__npcs || []) {
        if (!npc.obj?.visible || marks?.['villager-' + npc.i]) continue
        const p = npc.obj.position.clone().setFromMatrixPosition(npc.obj.matrixWorld).project(cam)
        if (Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= 1) {
          stats.unfinishedInView = npc.key
          break
        }
      }
    }
    requestAnimationFrame(checkReveal)
  }
  requestAnimationFrame(checkReveal)
  window.__qaMemory = () => {
    take()
    const missing = []
    const group = window.__npcs || []
    for (const npc of group) {
      let present = false
      npc.obj?.traverse(o => {
        if (o.isSkinnedMesh && o.geometry?.attributes?.position?.count && o.material && o.skeleton?.bones?.length) present = true
      })
      if (!present) missing.push(npc.key)
    }
    const gl = window.__scene?.__r3f?.root.getState().gl
    return { ...stats, lost: gl?.getContext().isContextLost(), villagers: group.length, missing,
      calls: window.__calls, triangles: window.__tris,
      baked: Object.keys(window.__loadMarks || {}).filter(k => k.startsWith('villager-')).length }
  }
}

// played: false is for a page that stops at Continue, before any villager is prepared.
export async function mobilePage(out, run, { played = true } = {}) {
  mkdirSync(out, { recursive: true })
  const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined,
    args: ['--enable-precise-memory-info', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] })
  try {
    const page = await browser.newPage({ ...devices['iPhone 13'], viewport: { width: 390, height: 664 } })
    const report = { browser: browser.version(), navigations: 0, errors: [], checks: [] }
    function save() { writeFileSync(join(out, 'health.json'), JSON.stringify(report, null, 2)) }
    function fail(message) {
      if (report.errors.length < 10) report.errors.push(message)
      save()
    }
    page.on('pageerror', e => fail(e.stack || e.message))
    page.on('crash', () => fail('Page crashed'))
    page.on('framenavigated', f => {
      if (f === page.mainFrame() && ++report.navigations > 1) fail('Unexpected navigation or reload')
    })
    page.setDefaultTimeout(600000)
    await page.addInitScript(observe)
    async function check(name) {
      const row = await page.evaluate(() => window.__qaMemory())
      report.checks.push({ name, ...row })
      save()
      assert.equal(report.navigations, 1)
      assert.deepEqual(report.errors, [])
      assert.ok(row.lost === false && !row.contextLosses, name + ' lost the WebGL context')
      assert.ok(row.calls > 0 && row.triangles > 0, name + ' missing rendered scene')
      assert.equal(row.unfinishedInView, null, 'Visible villager awaited a model: ' + row.unfinishedInView)
      assert.deepEqual(row.missing, [], name + ' missing villager models: ' + row.missing.join(', '))
      assert.equal(row.baked, row.villagers, name + ' unprepared villagers')
    }
    try {
      await run(page, check)
      if (played) await check('complete')
      else {
        assert.equal(report.navigations, 1)
        assert.deepEqual(report.errors, [])
        assert.equal(await page.evaluate(() => window.__qaMemory().contextLosses), 0, 'Lost the WebGL context')
      }
    } finally {
      save()
    }
  } finally { await browser.close() }
}
