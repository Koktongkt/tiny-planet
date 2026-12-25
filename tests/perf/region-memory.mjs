// Run the same script against both production builds in fresh browser contexts.
// The GL probe counts allocated buffer stores less explicit deletes. Texture,
// render-target, driver and deferred reclamation costs are outside its scope.
import { mobilePage } from './memory-browser.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

function installBufferProbe() {
  if (window !== top) return
  const contexts = new WeakMap(), sizes = new WeakMap(), arrays = new WeakMap()
  function state(gl) {
    let s = contexts.get(gl)
    if (!s) {
      const root = {}
      s = { root, active: root, bindings: {}, counts: {
        liveBytes: 0, peakBytes: 0, allocatedBytes: 0, freedBytes: 0,
        updateBytes: 0, stores: 0, deletes: 0, untracked: 0,
      } }
      contexts.set(gl, s)
    }
    return s
  }
  function watch(name, observe) {
    const proto = WebGL2RenderingContext.prototype
    const original = proto[name]
    proto[name] = function (...args) {
      const result = original.apply(this, args)
      observe(this, state(this), ...args)
      return result
    }
  }
  // Only integer metadata travels with bindings. Never keep a buffer, typed
  // array, VAO, renderer or scene alive through the instrumentation.
  watch('bindVertexArray', (gl, s, vao) => {
    if (vao && !arrays.has(vao)) arrays.set(vao, {})
    s.active = vao ? arrays.get(vao) : s.root
  })
  function bindings(gl, s, target) {
    return target === gl.ELEMENT_ARRAY_BUFFER ? s.active : s.bindings
  }
  watch('bindBuffer', (gl, s, target, buffer) => {
    if (buffer && !sizes.has(buffer)) sizes.set(buffer, { bytes: 0 })
    bindings(gl, s, target)[target] = buffer ? sizes.get(buffer) : null
  })
  function byteCount(data, offset = 0, length = 0) {
    if (typeof data === 'number') return data
    const unit = data.BYTES_PER_ELEMENT || 1
    return length ? length * unit : data.byteLength - offset * unit
  }
  watch('bufferData', (gl, s, target, data, usage, offset, length) => {
    const record = bindings(gl, s, target)[target], n = s.counts
    if (!record || data == null) { n.untracked++; return }
    const bytes = byteCount(data, offset, length)
    n.stores++
    n.liveBytes += bytes - record.bytes
    n.peakBytes = Math.max(n.peakBytes, n.liveBytes)
    n.allocatedBytes += bytes
    n.freedBytes += record.bytes
    record.bytes = bytes
  })
  watch('bufferSubData', (gl, s, target, dst, data, offset, length) => {
    // A partial update replaces data in the existing store.
    s.counts.updateBytes += byteCount(data, offset, length)
  })
  watch('deleteBuffer', (gl, s, buffer) => {
    const record = sizes.get(buffer)
    if (!record) return
    s.counts.deletes++
    s.counts.freedBytes += record.bytes
    s.counts.liveBytes -= record.bytes
    record.bytes = 0
    sizes.delete(buffer)
  })
  window.__bufferSnapshot = gl => ({ ...state(gl).counts, lost: gl.isContextLost() })
}

function readSample(name) {
  const scene = window.__scene, gl = scene.__r3f.root.getState().gl
  const heapMiB = +(performance.memory.usedJSHeapSize / 1048576).toFixed(2)
  const buffers = new Set(), sizes = name === 'room' ? new Map() : null
  let geometryBytes = 0
  function add(o) {
    if (!o.geometry) return
    for (const a of [o.geometry.index, ...Object.values(o.geometry.attributes), o.instanceMatrix, o.instanceColor]) {
      const b = (a?.array || a?.data?.array)?.buffer
      if (!b) continue
      if (sizes) {
        let meta = sizes.get(b)
        if (!meta) {
          meta = { o, uses: 0, bytes: b.byteLength, actor: false }
          sizes.set(b, meta)
        }
        meta.uses++
      }
      if (buffers.has(b)) continue
      buffers.add(b)
      geometryBytes += b.byteLength
    }
  }
  for (const npc of window.__npcs) npc.obj?.traverse(add)
  const castBytes = geometryBytes
  if (sizes) for (const meta of sizes.values()) { meta.actor = true; meta.uses = 0 }
  scene.traverse(add)
  return {
    name, ms: Math.round(performance.now()), frame: window.__pace.renders, heapMiB,
    largest: sizes ? [...sizes.values()].sort((a, b) => b.bytes - a.bytes).slice(0, 25).map(({ o, ...meta }) => {
      const path = []
      for (let m = o; m; m = m.parent) path.push(m.name || m.userData.prop || m.type)
      const centre = o.geometry.boundingSphere?.center?.clone() ?? o.position.clone().setScalar(0)
      return { ...meta, type: o.type, material: o.material?.type, path, world: centre.applyMatrix4(o.matrixWorld).toArray() }
    }) : undefined,
    castBytes, geometryBytes, gl: window.__bufferSnapshot(gl.getContext()),
    geometries: gl.info.memory.geometries, textures: gl.info.memory.textures, programs: gl.info.programs.length,
    villagers: window.__npcs.length, baked: Object.keys(window.__loadMarks).filter(k => k.startsWith('villager-')).length,
    inside: window.__home.inside, busy: !!(window.__home.busy || window.__home.exitFrame || window.__home.iris),
    calls: window.__calls, triangles: window.__tris, residency: window.__residencySnapshot?.() ?? null,
  }
}

// Place the player at a test waypoint. The regular follow camera, animation,
// interactions, horizon cull and region lifecycle run on normal rendered frames.
function visit(id) {
  const h = window.__home, p = h.P
  if (id === 'home') {
    p.n.copy(h.outN)
    p.fwd.copy(h.outN).sub(h.homeN).projectOnPlane(p.n).normalize()
  } else {
    const spot = window.__layout.spots.find(s => s.zone === id)
    const target = h.GAME.Zc[id] || spot?.n || (id === 'village' && h.GAME.village)
    const pos = spot?.stand || spot?.n || target
    p.n.copy(pos).addScaledVector(pos.clone().set(0, 1, 0).cross(pos).normalize(), .05).normalize()
    p.fwd.copy(target).projectOnPlane(p.n).normalize()
  }
  p.target = null
  if (id === 'home') h.camFront()
  else window.__camBehind()
  window.__snap = true
  return window.__pace.renders
}

export async function regions(base, out, { laps = 2, frames = 12, visuals = false, referenceDir } = {}) {
  assert.ok(Number.isInteger(laps) && laps > 0 && Number.isInteger(frames) && frames > 0)
  if (visuals) assert.ok(laps >= 2, 'Visual comparisons require two visits')
  await mobilePage(out, async (page, check) => {
    const samples = []
    const cdp = await page.context().newCDPSession(page)
    await page.addInitScript(installBufferProbe)
    await page.goto(new URL('?enter&nosave&t=day&memory' + (visuals ? '&q=fixed' : ''), base).href, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__loadMarks?.villagers && window.__home.inside && !document.getElementById('ld'))
    async function sample(name, inside = false) {
      await cdp.send('HeapProfiler.collectGarbage')
      const row = { ...await page.evaluate(readSample, name), collect: true }
      samples.push(row)
      console.log(JSON.stringify({ name, frame: row.frame, ms: row.ms, heapMiB: row.heapMiB, ...row.gl }))
      writeFileSync(out + '/samples.json', JSON.stringify(samples, null, 2))
      assert.equal(row.inside, inside)
      assert.ok(!row.busy && row.calls > 0 && row.triangles > 0)
      assert.equal(row.villagers, 26)
      assert.equal(row.baked, 26)
      assert.ok(!row.gl.lost && row.gl.liveBytes > 0 && row.gl.untracked === 0)
      assert.equal(row.gl.liveBytes, row.gl.allocatedBytes - row.gl.freedBytes)
      await check(name)
    }
    const visual = visuals && (await import('./memory-visual.mjs')).createVisualCheck(page, out, { referenceDir })
    await sample('room', true)
    await page.evaluate(() => window.__home.exit())
    for (let lap = 1; lap <= laps; lap++) {
      for (const region of ['village', 'meadow', 'forest', 'harbour', 'home']) {
        const start = await page.evaluate(visit, region)
        await page.waitForFunction(end => window.__pace.renders >= end, start + frames)
        await sample(region + '-' + lap)
        if (visual && (region === 'home' || region === 'village')) {
          if (lap === 1) await visual.capture(region)
          if (lap === laps) await visual.compare(region)
        }
        if (lap === 1) await page.screenshot({ path: out + '/' + region + '.png', scale: 'css' })
      }
    }
    await page.evaluate(() => { window.__snap = false; return window.__home.enter() })
    await sample('returned', true)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [base = 'http://127.0.0.1:4173/', out = 'screenshots/regions'] = process.argv.slice(2)
  await regions(base, out, { laps: Number(process.env.MEMORY_LAPS || 2), frames: Number(process.env.REGION_FRAMES || 12) })
}
