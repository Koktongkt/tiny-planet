// Camera-relative movement and camera input helpers (pure).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { moveIntent, screenYaw, turnStep, walkFactor, zoomStep, clampInYaw, ZMIN, ZMAX, ZOOM0, ZOOM_REF, zoomRef, stickVec, cameraInput, cameraEase, zoomActive, RUN_ON, RUN_OFF, RUN_HOLD_MS, runNext, stickMayStart, STICK_TOP_BAND } from '../../src/camInput.js'
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e
const pad0 = { active: false, x: 0, y: 0, mag: 0 }

test('keyboard intent: WASD and arrows as screen directions, diagonals normalised', () => {
  assert.deepEqual(moveIntent({ w: true }, pad0), { x: 0, y: 1, mag: 1 })
  assert.deepEqual(moveIntent({ arrowleft: true }, pad0), { x: -1, y: 0, mag: 1 })
  const d = moveIntent({ s: true, d: true }, pad0); assert.ok(near(d.x, Math.SQRT1_2) && near(d.y, -Math.SQRT1_2) && d.mag === 1)
  assert.equal(moveIntent({ w: true, s: true }, pad0).mag, 0)
})
test('stick intent: dead zone, then 0..1, keyboard wins', () => {
  assert.equal(moveIntent({}, { active: true, x: 0.05, y: 0.05, mag: 0.07 }).mag, 0)
  const p = moveIntent({}, { active: true, x: 0, y: 1, mag: 1 }); assert.ok(p.y > 0.99 && near(p.mag, 1))
  const h = moveIntent({}, { active: true, x: 0.42, y: 0, mag: 0.42 }); assert.ok(h.mag > 0.3 && h.mag < 0.5 && h.x > 0.99)
  assert.ok(near(moveIntent({}, { active: true, x: 0.9, y: 0, mag: 0.9 }).mag, 1), 'full walk speed at 0.9 deflection (calmer stick)')
  assert.deepEqual(moveIntent({ a: true }, { active: true, x: 1, y: 0, mag: 1 }), { x: -1, y: 0, mag: 1 })
})
test('screenYaw: up is where the camera looks, right is screen right', () => {
  assert.ok(near(screenYaw(Math.PI, 0, 1), Math.PI)) // camera looking toward -z: up = -z
  assert.ok(near(Math.sin(screenYaw(Math.PI, 1, 0)), 1)) // right = +x
  assert.ok(near(Math.cos(screenYaw(Math.PI, 0, -1)), 1)) // down = toward the camera (+z)
})
test('turnStep eases toward the target the short way round', () => {
  let s = { yaw: 3.0, gap: 0 }; for (let i = 0; i < 60; i++) s = turnStep(s.yaw, -3.0, 1 / 60)
  assert.ok(s.gap < 0.01 && Math.abs(Math.sin(s.yaw - -3.0)) < 0.01)
  const one = turnStep(3.0, -3.0, 1 / 60); assert.ok(one.yaw > 3.0, 'crosses pi, not the long way')
})
test('walkFactor: full when facing, slow while turning round', () => {
  assert.equal(walkFactor(0.2), 1); assert.equal(walkFactor(2.5), 0.25); const m = walkFactor(1.1); assert.ok(m < 1 && m > 0.25)
})
test('zoom: default +35% over the previous 1.45, headroom to ZMAX, interior / planet / photo keep the old scale', () => {
  assert.ok(Math.abs(ZOOM0 / 1.45 - 1.35) < 0.01, `ZOOM0 ${ZOOM0} is +35% of 1.45`)
  assert.equal(ZMAX, 3.0); assert.ok(ZMAX / ZOOM0 > 1.4, 'room left to zoom out on wheel / pinch')
  assert.ok(near(zoomRef(ZOOM0), ZOOM_REF) && ZOOM_REF === 1.45, 'zoomRef maps the new default back to the old one the indoor camera was tuned for')
  assert.ok(near(zoomRef(ZMAX), 3.0 * 1.45 / ZOOM0) && zoomRef(ZMAX) < 2.4 + 0.2)
  assert.ok(ZOOM0 > 1.2 && ZOOM0 < ZMAX)
  assert.ok(zoomStep(1, 100) > 1 && zoomStep(1, -100) < 1)
  assert.equal(zoomStep(ZMAX, 100), ZMAX); assert.equal(zoomStep(ZMIN, -100), ZMIN)
})
test('zoom normalizes wheel modes and trackpad deltas without jumping on zero', () => {
  assert.equal(zoomStep(1, 0), 1)
  assert.ok(near(zoomStep(1, 2.5, 1), zoomStep(1, 100, 0)))
  assert.ok(near(zoomStep(1, 1, 2), zoomStep(1, 100, 0)))
  let z = 1; for (let i = 0; i < 20; i++) z = zoomStep(z, 5)
  assert.ok(near(z, zoomStep(1, 100)), 'trackpad events accumulate proportionally')
})
test('active zoom settles in under 250 ms without changing normal follow damping', () => {
  const follow = cameraEase(1 / 60, 2, false)
  const fast = cameraEase(1 / 60, 2, true)
  assert.ok(fast > follow * 5)
  assert.ok(Math.pow(1 - fast, 15) < 0.04)
  assert.ok(near(follow, 1 - Math.exp(-2 / 60)))
  assert.equal(zoomActive(-Infinity, 0), false)
  assert.equal(zoomActive(100, 449), true)
  assert.equal(zoomActive(100, 450), false)
})
test('indoor orbit is limited to the front of the cut-away room', () => { assert.equal(clampInYaw(2), 0.7); assert.equal(clampInYaw(-2), -0.7); assert.equal(clampInYaw(0.3), 0.3) })

// ---------- lazy follow ----------
import { makeFollow, lazyFollow, sameIntent, FOLLOW } from '../../src/camInput.js'
const runF = (st, ctx, secs, fps = 60) => { let tot = 0; for (let i = 0; i < secs * fps; i++) tot += lazyFollow(st, ctx, 1 / fps); return tot }
test('lazy follow waits ~2 s after the last camera input, then swings toward her heading', () => {
  const st = makeFollow()
  assert.equal(runF(st, { moving: true, input: false, gap: 1.0 }, FOLLOW.after - 0.2), 0)
  const r = runF(st, { moving: true, input: false, gap: 1.0 }, 1); assert.ok(r > 0.05 && r < 1, `turned ${r}`)
  assert.ok(runF(makeFollow(), { moving: true, input: false, gap: -1.0 }, 4) < 0, 'the other way for a negative gap')
})
test('lazy follow leaves the camera alone when she stands still, walks toward the camera, or the player drags', () => {
  const st = makeFollow(); runF(st, { moving: true, input: false, gap: 0.5 }, 3)
  assert.equal(runF(st, { moving: false, input: false, gap: 1 }, 1), 0)
  assert.equal(runF(st, { moving: true, input: false, gap: 2.8 }, 2), 0)
  lazyFollow(st, { moving: true, input: true, gap: 1 }, 1 / 60); assert.equal(runF(st, { moving: true, input: false, gap: 1 }, 1), 0, 'backs off after a drag')
  assert.equal(runF(makeFollow(), { moving: true, input: false, gap: 1, off: true }, 5), 0, 'setting off')
})
test('sameIntent: the same keys held keep her path locked', () => {
  assert.ok(sameIntent({ x: 1, y: 0, mag: 1 }, { x: 1, y: 0, mag: 1 }))
  assert.ok(!sameIntent({ x: 1, y: 0, mag: 1 }, { x: 0.7, y: 0.7, mag: 1 }))
  assert.ok(sameIntent({ x: 0.99, y: 0.1, mag: 0.8 }, { x: 0.98, y: 0.12, mag: 0.9 }), 'a stick that barely moved')
  assert.ok(!sameIntent(null, { x: 1, y: 0, mag: 1 }))
})

test('run is analog: needs the rim held for 300 ms, and has hysteresis on the way down', () => {
  assert.ok(RUN_ON >= 0.95 && RUN_OFF <= 0.8 && RUN_HOLD_MS === 300)
  assert.equal(runNext(false, 1, 0), false, 'a brush of the rim does not run')
  assert.equal(runNext(false, 1, RUN_HOLD_MS - 1), false)
  assert.equal(runNext(false, 1, RUN_HOLD_MS), true, 'held at the rim for 300 ms')
  assert.equal(runNext(false, RUN_ON - 0.01, 5000), false, 'below 0.95 never starts a run, however long')
  assert.equal(runNext(true, RUN_ON - 0.1, 0), true, 'once running, 0.85 keeps running')
  assert.equal(runNext(true, RUN_OFF, 0), true, 'exactly at the off threshold still runs')
  assert.equal(runNext(true, RUN_OFF - 0.01, 0), false, 'below 0.80 drops back to walk')
  // walk speed is already full well before the run zone, so the rim is a deliberate push
  assert.ok(near(moveIntent({}, { active: true, x: 0.9, y: 0, mag: 0.9 }).mag, 1) && 0.9 < RUN_ON)
})
test('the floating stick only starts in the lower-left quadrant (left half AND lower half, clear of safe areas and the top band)', () => {
  for (const [w, h] of [[390, 844], [844, 390]]) {
    const safe = { t: 47, r: 0, b: 34, l: 0 }
    assert.equal(stickMayStart(w * 0.25, h * 0.8, w, h, safe), true, `${w}x${h} lower-left`)
    assert.equal(stickMayStart(w * 0.5, h * 0.75, w, h, safe), true, 'the middle line itself is still the left half')
    assert.equal(stickMayStart(w * 0.25, h * 0.4, w, h, safe), false, 'upper-left is camera drag')
    assert.equal(stickMayStart(w * 0.25, h * 0.499, w, h, safe), false, 'just above the horizontal midline')
    assert.equal(stickMayStart(w * 0.75, h * 0.8, w, h, safe), false, 'lower-right is camera drag (and the buttons)')
    assert.equal(stickMayStart(w * 0.75, h * 0.2, w, h, safe), false, 'upper-right')
    assert.equal(stickMayStart(w * 0.25, h - safe.b + 1, w, h, safe), false, 'under the home indicator')
    assert.equal(stickMayStart(2, h * 0.8, w, h, { ...safe, l: 47 }), false, 'under the landscape notch')
  }
  assert.ok(STICK_TOP_BAND > 0)
  assert.equal(stickMayStart(100, 79, 400, 150), false, 'a very short viewport: the 80 px top band still wins over the lower half')
})

// ---------- floating stick: fixed origin, rim clamp ----------
test('stickVec: the knob follows the finger inside the rim and clamps at it (the origin never moves)', () => {
  const R = 42, a = stickVec(21, 0, R); assert.ok(near(a.ux, 0.5) && near(a.uy, 0) && near(a.mag, 0.5))
  const up = stickVec(0, -21, R); assert.ok(near(up.uy, 0.5), 'screen up is +y')
  for (const [dx, dy] of [[200, 0], [0, -200], [-90, 90], [300, 4]]) { // thumb far outside the ring
    const v = stickVec(dx, dy, R); assert.ok(near(Math.hypot(v.ux, v.uy), 1, 1e-9) && near(v.mag, 1), `clamped at ${dx},${dy}`)
    assert.ok(near(Math.atan2(v.uy, v.ux), Math.atan2(-dy, dx), 1e-9), 'the angle still tracks the thumb')
  }
  assert.deepEqual(stickVec(0, 0, R), { ux: 0, uy: -0, mag: 0 })
  assert.ok(near(stickVec(R, 0, R).mag, 1) && near(stickVec(R * 0.999, 0, R).mag, 0.999))
})
test('touchPad.jsx: the stick base is placed only at touch-down, never in the frame loop (no follow-drag)', () => {
  const src = readFileSync(new URL('../../src/touchPad.jsx', import.meta.url), 'utf8')
  const tick = src.slice(src.indexOf('const tick = (now)'), src.indexOf('const release = '))
  assert.ok(tick.includes('stickVec(') && !/\bplace\(/.test(tick), 'tick reads stickVec and never moves the base')
  assert.equal((src.match(/\bplace\(/g) || []).length, 1, 'one call site only: touch-down')
})

// ---------- lazy follow on touch ----------
test('cameraInput: a stick drag (cam.drag) is not camera input, a camera finger / pending turn / zoom is', () => {
  const base = { yaw: 0, look: false, drag: true, zoomAt: -Infinity }
  assert.equal(cameraInput(base, 1000), false, 'walking with the stick held leaves the camera free to follow')
  assert.equal(cameraInput({ ...base, look: true }, 1000), true)
  assert.equal(cameraInput({ ...base, yaw: 0.01 }, 1000), true)
  assert.equal(cameraInput({ ...base, zoomAt: 900 }, 1000), true); assert.equal(cameraInput({ ...base, zoomAt: 100 }, 1000), false)
})
test('lazy follow, sideways walk: after the ~2 s wait the camera swings round smoothly (no snap), a camera drag takes over, then it resumes', () => {
  const FPS = 60, side = Math.PI / 2 // the stick held fully left / right: her heading is 90 deg off the camera's
  for (const sign of [1, -1]) {
    const st = makeFollow(); let gap = sign * side, maxStep = 0, t = 0, start = null
    const step = (input) => { const turn = lazyFollow(st, { moving: true, input, gap }, 1 / FPS); gap -= turn; maxStep = Math.max(maxStep, Math.abs(turn)); t += 1 / FPS; if (turn && start == null) start = t }
    while (t < 8) step(false)
    assert.ok(start >= FOLLOW.after && start < FOLLOW.after + 0.1, `starts at ${start?.toFixed(2)} s`)
    assert.ok(Math.abs(gap) < 0.15, `caught up within 8 s (left ${gap.toFixed(3)})`)
    assert.ok(maxStep < 0.03, `no snap: biggest single-frame turn ${maxStep.toFixed(4)} rad`)
    gap = sign * side; const g0 = gap
    for (let i = 0; i < FPS * 3; i++) step(true) // the player drags the camera for 3 s: nothing is taken from them
    assert.equal(gap, g0, 'no follow while dragging')
    t = 0; start = null; for (let i = 0; i < FPS * 1.8; i++) step(false); assert.equal(gap, g0, 'the wait starts over after the drag')
    for (let i = 0; i < FPS * 4; i++) step(false); assert.ok(Math.abs(gap) < Math.abs(g0), 'then it resumes')
  }
})
