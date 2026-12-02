// Camera-relative movement and camera input helpers (pure).
import test from 'node:test'
import assert from 'node:assert/strict'
import { moveIntent, screenYaw, turnStep, walkFactor, zoomStep, clampInYaw, ZMIN, ZMAX, ZOOM0, cameraEase, zoomActive, RUN_ON, RUN_OFF, RUN_HOLD_MS, runNext, stickMayStart, STICK_TOP_BAND } from '../../src/camInput.js'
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
test('zoom: wider default, clamped wheel steps', () => {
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
