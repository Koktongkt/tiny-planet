// Read the finished world frame before WebGL discards its drawing buffer.
// No HUD, synthetic redraw, changes to postprocessing or frozen simulation.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'playwright-core/lib/utilsBundle'

function nextFrame() {
  return new Promise((resolve, reject) => {
    const store = window.__scene.__r3f.root
    const timer = setTimeout(() => {
      unsubscribe()
      reject(Error('No composed game frame in 90s'))
    }, 90000)
    // The world renders at priority 1, then checks the door at priority 2.
    const unsubscribe = store.getState().internal.subscribe({ current({ gl, camera }) {
      clearTimeout(timer)
      unsubscribe()
      try {
        const h = window.__home, T = window.__T
        if (h.busy || h.iris || h.exitFrame || gl.getRenderTarget() || gl.getContext().isContextLost()) {
          throw Error('Expected a complete, visible game frame')
        }
        const state = {
          frame: window.__pace.renders, inside: h.inside,
          camera: camera.matrixWorld.toArray(), lens: camera.projectionMatrix.toArray(),
          position: h.P.n.toArray(), direction: h.P.fwd.toArray(),
          phase: T.phase, season: T.season, weather: T.kind,
        }
        resolve({ state, png: gl.domElement.toDataURL('image/png').split(',')[1] })
      } catch (err) { reject(err) }
    } }, 3, store)
  })
}

export function compareState(a, b) {
  for (const key of ['inside', 'phase', 'season', 'weather']) {
    assert.notEqual(a[key], undefined, 'Missing visual state ' + key)
    assert.equal(a[key], b[key], 'Different ' + key)
  }
  for (const key of ['camera', 'lens', 'position', 'direction']) {
    const n = key === 'camera' || key === 'lens' ? 16 : 3
    assert.equal(a[key].length, n)
    assert.equal(b[key].length, n)
    assert.ok(a[key].every((v, i) => Math.abs(v - b[key][i]) < .002), 'Different ' + key)
  }
}

// Animated characters and the breeze keep moving. Check both the fraction
// with a substantial RGB change and the average shift across all channels.
export function comparePixels(before, after) {
  const { width, height } = before
  assert.equal(width, after.width, 'Canvas width changed')
  assert.equal(height, after.height, 'Canvas height changed')
  const a = before.data, b = after.data, n = width * height
  const diff = new PNG({ width, height })
  let changed = 0, total = 0, lo = 255, hi = 0
  for (let i = 0; i < n * 4; i += 4) {
    const r = Math.abs(a[i] - b[i]), g = Math.abs(a[i+1] - b[i+1]), blue = Math.abs(a[i+2] - b[i+2])
    const delta = Math.max(r, g, blue, Math.abs(a[i+3] - b[i+3]))
    lo = Math.min(lo, a[i+1])
    hi = Math.max(hi, a[i+1])
    total += r + g + blue
    if (delta > 28) changed++
    diff.data[i] = Math.min(255, delta * 4)
    diff.data[i+3] = 255
  }
  const fraction = changed / n, mean = total / (3 * n)
  const playerMean = playerChange(sceneSignature(before), sceneSignature(after))
  const pass = hi - lo > 40 && fraction <= .07 && mean <= 5 && playerMean <= 25
  return { diff, metrics: { fraction, mean, playerMean, pass } }
}

// Comparing two visits alone misses a regression that affects both. Keep a
// compact reference of the entire daylight cottage scene across builds. Each
// row contains the mean RGB of 18 tiles as six hex digits per tile. Also
// check edge contrast within the roof, above the
// player's head and below the animated bird. This catches blurred outlines
// without trying to freeze pets, expressions, flowers or the bird's pose.
const columns = 18, rows = 39
export function sceneSignature({ width, height, data }) {
  const colors = []
  let energy = 0, count = 0
  for (let row = 0; row < rows; row++) {
    const line = Buffer.alloc(3 * columns)
    for (let col = 0; col < columns; col++) {
      const sums = [0,0,0]
      const x0 = Math.floor(col * width / columns), x1 = Math.floor((col + 1) * width / columns)
      const y0 = Math.floor(row * height / rows), y1 = Math.floor((row + 1) * height / rows)
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const p = 4 * (y * width + x)
          for (let c = 0; c < 3; c++) sums[c] += data[p+c]
          if (col >= 5 && col < 13 && row >= 6 && row < 14) {
            const green = p + 1
            energy += (data[green] - data[green-4]) ** 2 + (data[green] - data[green-width*4]) ** 2
            count++
          }
        }
      }
      for (let c = 0; c < 3; c++) line[3*col+c] = Math.round(sums[c] / ((x1-x0) * (y1-y0)))
    }
    colors.push(line.toString('hex'))
  }
  return { width, height, colors, edge: +(energy / count).toFixed(2) }
}

// Both snapped views place the player's hair, head and clothes in this
// 2×4 patch. Compare tile colours so a normal idle glance is allowed.
// Losing the whole player would affect too little of the full image.
function playerChange(a, b) {
  let delta = 0
  for (let row = 19; row < 23; row++) {
    const patch = s => Buffer.from(s.colors[row].slice(8*6, 10*6), 'hex')
    const left = patch(a), right = patch(b)
    for (let i = 0; i < left.length; i++) delta += Math.abs(left[i] - right[i])
  }
  return delta / (2 * 4 * 3)
}

export function compareHome(reference, current) {
  assert.equal(current.width, reference.width, 'Home canvas width changed')
  assert.equal(current.height, reference.height, 'Home canvas height changed')
  const rgb = frame => Buffer.from(frame.colors.join(''), 'hex')
  const a = rgb(reference), b = rgb(current)
  assert.equal(a.length, rows * columns * 3)
  assert.equal(b.length, a.length)
  let total = 0, changed = 0
  for (let p = 0; p < a.length; p += 3) {
    const r = Math.abs(a[p]-b[p]), g = Math.abs(a[p+1]-b[p+1]), blue = Math.abs(a[p+2]-b[p+2])
    total += r + g + blue
    if (Math.max(r, g, blue) > 20) changed++
  }
  const mean = total / a.length, fraction = changed / (rows * columns)
  const playerMean = playerChange(reference, current)
  const edgeChange = Math.abs(current.edge / reference.edge - 1)
  return { mean, fraction, playerMean, edgeChange, pass: mean <= 4 && fraction <= .06 && playerMean <= 25 && edgeChange <= .15 }
}

export function createVisualCheck(page, out, { referenceDir } = {}) {
  mkdirSync(out, { recursive: true })
  if (referenceDir) assert.notEqual(realpathSync(out), realpathSync(referenceDir), 'Choose a separate output directory')
  const seen = new Set()
  function save(name, ext, bytes) {
    writeFileSync(join(out, name + ext), bytes)
  }
  async function take(name) {
    const { state, png } = await page.evaluate(nextFrame)
    const bytes = Buffer.from(png, 'base64')
    save(name, '.png', bytes)
    save(name, '.json', JSON.stringify(state, null, 2))
    return { state, image: PNG.sync.read(bytes) }
  }
  function verify(dir, name, current, label, sameRun) {
    const path = join(dir, name + '-before')
    const reference = PNG.sync.read(readFileSync(path + '.png'))
    const saved = JSON.parse(readFileSync(path + '.json', 'utf8'))
    const { metrics, diff } = comparePixels(reference, current.image)
    save(label, '-diff.png', PNG.sync.write(diff))
    if (sameRun && name === 'home') {
      const pinned = JSON.parse(readFileSync(new URL('./visual/home.json', import.meta.url), 'utf8'))
      const first = sceneSignature(reference), last = sceneSignature(current.image)
      save(name, '-candidate.json', JSON.stringify(first, null, 2))
      metrics.first = compareHome(pinned, first)
      metrics.last = compareHome(pinned, last)
      metrics.pass = metrics.pass && metrics.first.pass && metrics.last.pass
    }
    try {
      if (sameRun) assert.ok(current.state.frame > saved.frame, 'No new game frame')
      compareState(saved, current.state)
    } catch (err) {
      metrics.pass = false
      metrics.stateError = err.message
      throw err
    } finally {
      save(label, '-diff.json', JSON.stringify(metrics, null, 2))
    }
    assert.ok(metrics.pass, label + ' visual mismatch ' + JSON.stringify(metrics))
    return metrics
  }
  return {
    async capture(name) {
      assert.ok(!seen.has(name), 'Duplicate reference ' + name)
      const view = await take(name + '-before')
      seen.add(name)
      if (referenceDir) return verify(referenceDir, name, view, name + '-reference', false)
      return view.state
    },
    async compare(name) {
      assert.ok(seen.has(name), 'Missing reference ' + name)
      return verify(out, name, await take(name + '-after'), name, true)
    },
  }
}
