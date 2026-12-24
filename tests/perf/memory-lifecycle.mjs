// Run against a production build from a fresh Chromium context. The retained
// comparison is at the same indoor checkpoint after a warm-up lap. Collection
// is confined to this harness. Heap samples exclude GPU and worker memory.
import { mobilePage } from './memory-browser.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

export async function lifecycle(page, out, laps = 3, check, baseline = false) {
  assert.ok(Number.isInteger(laps) && laps >= 2)
  mkdirSync(out, { recursive: true })
  const cdp = await page.context().newCDPSession(page)
  const rows = []
  const save = (file, data) => writeFileSync(out + '/' + file, JSON.stringify(data, null, 2))
  async function sample(name, collect = false) {
    if (collect) await cdp.send('HeapProfiler.collectGarbage')
    const row = await page.evaluate(name => {
      const scene = window.__scene, h = window.__home
      const heapMiB = +(performance.memory.usedJSHeapSize / 1048576).toFixed(2)
      const buffers = new Set()
      scene.traverse(o => {
        if (!o.geometry) return
        const g = o.geometry
        for (const a of [g.index, ...Object.values(g.attributes), o.instanceMatrix, o.instanceColor]) {
          const buffer = (a?.array || a?.data?.array)?.buffer
          if (buffer) buffers.add(buffer)
        }
      })
      const bytes = [...buffers].reduce((sum, b) => sum + b.byteLength, 0)
      const info = scene.__r3f?.root?.getState()?.gl?.info
      const player = window.__player
      return { name, ms: Math.round(performance.now()), heapMiB, geometryBytes: bytes, buffers: buffers.size,
        geometries: info?.memory.geometries, textures: info?.memory.textures, programs: info?.programs?.length,
        inside: h.inside, busy: !!(h.busy || h.iris || h.exitFrame), boat: player.harbour.p.mode,
        sailing: !!player.sailing, outfit: window.__game.G.s.personal.outfit, photo: window.__sc.PH.on,
        villagers: Object.keys(window.__loadMarks).filter(k => k.startsWith('villager-')).length }
    }, name)
    rows.push({ ...row, collect })
    console.log(JSON.stringify(row))
    save('samples.json', rows)
    if (check) await check(name)
    return row
  }
  const frames = count => page.evaluate(async n => {
    const start = window.__pace.renders
    while (window.__pace.renders < start + n) await new Promise(requestAnimationFrame)
  }, count)
  await page.waitForFunction(() => window.__scReady && window.__player.harbour && window.__loadMarks.villagers)
  await sample('initial')
  const checkpoints = []
  for (let lap = 1; lap <= laps; lap++) {
    // Place at the dressing spot from home/interior.jsx, then use the regular prompt and panel.
    // Go by way of the far side of the room: physics/actorSpace.js takes a move under 1.5 room units for a
    // walked step, and would send her back if Mochi were lying anywhere on the line. Longer moves are placements.
    const dressing = { x: Math.sqrt(1.5 ** 2 - .19 ** 2) - .12 - .012 - .34, z: 0 }
    const place = at => page.evaluate(at => {
      const h = window.__home
      h.cancelIdle?.()
      Object.assign(h.hp, at, { yaw: Math.PI / 2, target: null })
    }, at)
    await place({ x: -1.1, z: -.6 })
    await frames(2)
    await place(dressing)
    await frames(2)
    const stood = await page.evaluate(() => {
      const { hp } = window.__home, cat = window.__cat
      return { x: hp.x, z: hp.z, cat: cat && { x: cat.x, z: cat.z, state: cat.state } }
    })
    assert.ok(Math.hypot(stood.x - dressing.x, stood.z - dressing.z) < .22,
      'She did not reach the wardrobe: ' + JSON.stringify(stood))
    await page.waitForFunction(() => window.__game.G.near?.id === 'wardrobe', null, { timeout: 60000 })
    await page.evaluate(() => window.__game.G.near.act())
    const dialog = page.locator('dialog.cottage[open]')
    await dialog.waitFor({ state: 'attached', timeout: 60000 })
    for (const [id, label] of [['meadow','Meadow walk'],['plum','Plum blossom'],['denim','Everyday denim']]) {
      await dialog.getByText(label, { exact: true }).evaluate(el => el.closest('button').click())
      await frames(1)
      assert.equal(await page.evaluate(() => window.__game.G.s.personal.outfit), id)
    }
    await dialog.locator('.tp-x').evaluate(el => el.click())
    await dialog.waitFor({ state: 'detached' })
    await sample('wardrobe-' + lap)
    // Exercise both capture and cleanup, keeping the album size constant.
    await page.evaluate(() => window.__sc.photo(true))
    await page.waitForFunction(() => window.__sc.PH.on && !!window.__sc.PH.mods?.f)
    const shot = await page.evaluate(async () => {
      const s = window.__sc, list = window.__game.G.s.photos.list, before = list.length
      const pic = await s.shutter({ download: false })
      const added = list.length === before + 1
      s.removePhoto(pic.meta.id)
      s.photo(false)
      return added && list.length === before && pic.thumbBytes > 0 && !s.PH.on
    })
    assert.ok(shot)
    await sample('photo-' + lap)
    await page.evaluate(() => window.__home.exit())
    const door = await sample('door-' + lap)
    assert.ok(!door.inside && !door.busy)
    // Take the actual follow camera through two regions before the harbour.
    for (const id of ['meadow','forest']) {
      await page.evaluate(id => {
        const p = window.__player, n = window.__home.GAME.Zc[id]
        p.n.copy(n).addScaledVector(n.clone().set(0,1,0).cross(n).normalize(), .05).normalize()
        p.fwd.copy(n).projectOnPlane(p.n).normalize()
        p.target = null
        window.__camBehind()
        window.__snap = true
      }, id)
      await frames(2)
      await sample(id + '-' + lap)
    }
    // The production seaRide adapter is advanced on fixed substeps between
    // rendered poses. No synthetic boat mode, player seat or docking state.
    await page.evaluate(() => {
      const p = window.__player, ride = p.harbour
      p.n.copy(ride.p.dock.dry)
      p.target = null
      p.vy = 0
      const act = text => {
        const prompt = ride.prompt(p, () => {})
        if (prompt?.verb !== text) throw Error('Missing ' + text)
        prompt.act()
      }
      act('Board skiff')
      for (let i = 0; i < 60; i++) ride.step(p, 1 / 60, 0, 0)
      act('Cast off')
      for (let i = 0; i < 180; i++) ride.step(p, 1 / 60, 0, 0)
      window.__camBehind()
    })
    await frames(2)
    const skiff = await sample('skiff-' + lap)
    assert.ok(skiff.sailing && skiff.boat === 'helm')
    await page.evaluate(() => {
      const p = window.__player, ride = p.harbour
      const prompt = ride.prompt(p, () => {})
      if (prompt?.verb !== 'Dock at ' + ride.p.dock.name) throw Error('Missing dock prompt')
      prompt.act()
      for (let i = 0; i < 300; i++) ride.step(p, 1 / 60, 0, 0)
      if (p.sailing || p.n.distanceTo(ride.p.dock.dry) > 1e-6) throw Error('Skiff transfer failed')
      window.__snap = false
      p.n.copy(window.__home.outN)
    })
    await page.evaluate(() => window.__home.enter())
    await frames(2)
    const end = await sample('room-' + lap, true)
    assert.ok(end.inside && !end.busy && !end.photo && !end.sailing && end.boat === 'ashore' && end.outfit === 'denim')
    checkpoints.push(end)
  }
  const first = checkpoints[0], last = checkpoints.at(-1)
  const delta = {}
  for (const key of ['heapMiB','geometryBytes','buffers','geometries','textures','programs']) {
    if (Number.isFinite(first[key])) delta[key] = +(last[key] - first[key]).toFixed(2)
  }
  // Region visits can upload new textures. Isolate the wardrobe itself from these uploads.
  const wardrobeTextureDeltas = []
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].name.startsWith('wardrobe-') && Number.isFinite(rows[i].textures)) {
      wardrobeTextureDeltas.push(rows[i].textures - rows[i - 1].textures)
    }
  }
  const summary = { laps, delta, wardrobeTextureDeltas, checkpoints, maxSampledHeapMiB: Math.max(...rows.map(r => r.heapMiB)) }
  save(check ? 'lifecycle.json' : 'summary.json', summary)
  console.log(JSON.stringify(summary))
  assert.equal(first.villagers, last.villagers)
  // An earlier build can be measured with the same route, even if it still
  // leaks a texture with every outfit. Keep all other checks on for both.
  assert.equal(wardrobeTextureDeltas.length, laps, 'Missing renderer texture counts')
  if (!baseline) {
    assert.ok(wardrobeTextureDeltas.slice(1).every(n => n <= 0),
      'Wardrobe retained textures after warm-up: ' + wardrobeTextureDeltas.join(', '))
  }
  // These are smoke alarms for sustained growth, not an iPhone memory limit.
  assert.ok(delta.heapMiB < 32 && delta.geometryBytes < 2 * 1048576, 'Growth after warm-up: ' + JSON.stringify(delta))
}

export async function repeatPlay(base, out, { laps = 3, baseline = false, suite = false } = {}) {
  await mobilePage(out, async (page, check) => {
    await page.goto(new URL('?enter&nosave&t=day', base).href, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__loadMarks?.villagers && !document.getElementById('ld') && window.__home.inside)
    await lifecycle(page, out, laps, suite ? check : null, baseline)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [base = 'http://127.0.0.1:4190/', out = 'screenshots/lifecycle'] = process.argv.slice(2)
  await repeatPlay(base, out, { laps: Number(process.env.MEMORY_LAPS || 3), baseline: process.env.MEMORY_BASELINE === '1' })
}
