// Mochi's floor navigation (src/pets/catNav.js) in a small made-up room: no shaking at furniture, a goal inside
// furniture is reached at its nearest free spot, and an unreachable goal ends in a give-up, not endless trembling.
import test from 'node:test'; import assert from 'node:assert/strict'
import { newNav, navStep, snapFree } from '../../src/pets/catNav.js'

const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a))
function room(boxes, R = 1.4) {
  const free = (x, z, r) => Math.hypot(x, z) < R - r && !boxes.some(b => x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r)
  const clear = (x, z, tx, tz, r) => { const n = Math.max(1, Math.ceil(Math.hypot(tx - x, tz - z) / 0.03)); for (let i = 1; i <= n; i++) if (!free(x + (tx - x) * i / n, z + (tz - z) * i / n, r)) return false; return true }
  // the game's collision push (home/state.js resolve) for these boxes and the round wall
  const resolve = (p, r) => { const d = Math.hypot(p.x, p.z); if (d > R - r) { p.x *= (R - r) / d; p.z *= (R - r) / d }
    for (const b of boxes) { const cx = Math.min(b[1], Math.max(b[0], p.x)), cz = Math.min(b[3], Math.max(b[2], p.z)), dx = p.x - cx, dz = p.z - cz, e = Math.hypot(dx, dz); if (e < r && e > 1e-6) { p.x = cx + dx / e * r; p.z = cz + dz / e * r } } }
  return { free, clear, resolve }
}
// walk until arrival / give-up; returns the outcome and the worst 1 s of 'shaking' (lots of turning, no progress)
function run(W, c, tx, tz, secs = 20) {
  const nav = newNav(), dt = 1 / 60, hist = []; let out = 'timeout'
  for (let i = 0; i < secs * 60; i++) {
    const s = navStep(nav, c, tx, tz, { dt, pace: 0.2, r: 0.06, free: W.free, clear: W.clear })
    if (s.arrived) { out = 'arrived'; break } if (s.giveUp) { out = 'gaveUp'; break }
    c.x += Math.sin(c.yaw) * s.speed * s.move * dt; c.z += Math.cos(c.yaw) * s.speed * s.move * dt; W.resolve(c, 0.04); hist.push([c.x, c.z, c.yaw])
  }
  let shake = 0
  for (let i = 0; i + 60 < hist.length; i += 15) { let turn = 0; for (let k = i + 1; k < i + 60; k++) turn += Math.abs(ang(hist[k][2] - hist[k - 1][2]))
    const net = Math.hypot(hist[i + 59][0] - hist[i][0], hist[i + 59][1] - hist[i][1]); if (net < 0.04) shake = Math.max(shake, turn) }
  return { out, shake, t: hist.length / 60 }
}

test('walks round a pouf in the way without shaking', () => {
  const W = room([[-0.15, 0.15, -0.15, 0.15]])
  for (const [sx, sz, yaw] of [[0, -0.5, 0], [0.02, -0.2, 0], [-0.3, -0.3, 0.8], [0, -0.19, Math.PI]]) {
    const r = run(W, { x: sx, z: sz, yaw }, 0.01, 0.5)
    assert.equal(r.out, 'arrived', `from ${sx},${sz}`); assert.ok(r.shake < 1.2, `shake ${r.shake.toFixed(2)} from ${sx},${sz}`)
  }
})

test('pressed into the inside corner of an L of furniture, he still gets out and arrives', () => {
  const W = room([[-0.6, 0.2, -0.1, 0.1], [0.1, 0.2, -0.6, 0.1]])
  const r = run(W, { x: 0.05, z: -0.14, yaw: 0.5 }, 0.5, 0.5)
  assert.equal(r.out, 'arrived'); assert.ok(r.shake < 1.2, `shake ${r.shake.toFixed(2)}`)
})

test('a goal inside furniture: he stops at its nearest free spot', () => {
  const W = room([[-0.15, 0.15, -0.15, 0.15]])
  const g = snapFree(0.05, 0, W.free); assert.ok(W.free(g.x, g.z, 0.045)); assert.ok(Math.hypot(g.x - 0.05, g.z) < 0.25)
  const r = run(W, { x: 0.6, z: 0.6, yaw: 0 }, 0.05, 0)
  assert.equal(r.out, 'arrived')
})

test('a goal he cannot reach (walled in): he gives up in good time instead of trembling', () => {
  const W = room([[-0.5, 0.5, -0.5, -0.3], [-0.5, 0.5, 0.3, 0.5], [-0.5, -0.3, -0.5, 0.5], [0.3, 0.5, -0.5, 0.5]]) // a closed pen
  const r = run(W, { x: 0, z: 0, yaw: 0 }, 1, 0)
  assert.equal(r.out, 'gaveUp'); assert.ok(r.t < 12, `took ${r.t.toFixed(1)} s`)
})
