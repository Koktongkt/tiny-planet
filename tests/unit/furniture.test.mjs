import { afterSleep, columns, drape, quiltState, rows } from '../../src/props/items/quilt.js'
import { fresh, migrate } from '../../src/save/schema.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { bedEntry, furniturePose, sampleFurniture, timing } from '../../src/home/furniture.js'

const anchor = { x: .2, z: -.3, top: .16, h: .17, yaw: 0, head: [0, -1], side: [1, 0] }
const make = (kind, opts) => furniturePose(kind, anchor, 0, opts)
for (const kind of Object.keys(timing)) {
  test(kind + ' stays finite during long holds and fully releases the camera and body', () => {
    const p = make(kind)
    assert.equal(sampleFurniture(p, 0).k, kind === "bath" ? 1 : 0)
    assert.equal(sampleFurniture(p, 7200).k, 1)
    p.release = 7200
    for (let i = 0; i <= 90; i++) {
      sampleFurniture(p, 7200 + i * timing[kind].exit / 90)
      for (const [name, value] of Object.entries(p)) {
        if (typeof value === 'number') assert.ok(Number.isFinite(value), name)
      }
    }
    sampleFurniture(p, 7204)
    assert.equal(p.k, 0)
    assert.equal(p.camera, 0)
    assert.equal(Math.abs(p.tilt), 0)
    assert.equal(p.lift, 0)
  })
}

test('she yawns first, then sits, tucks herself in and sleeps, and does it in reverse to get up', () => {
  const p = make('sleep')
  sampleFurniture(p, .9)
  assert.ok(p.yawn > .99 && p.k === 1)
  assert.equal(p.sit + p.lie + p.tuck + p.closed, 0)
  sampleFurniture(p, 2)
  assert.equal(p.sit, 1)
  assert.equal(p.lie + p.tuck + p.closed, 0)
  sampleFurniture(p, timing.sleep.enter)
  assert.equal(p.tilt, -Math.PI / 2)
  assert.equal(p.closed * p.tuck, 1)
  p.release = 6
  sampleFurniture(p, 6.42)
  assert.ok(p.closed < .001 && p.lie === 1)
  sampleFurniture(p, 7.2)
  assert.equal(p.sit, 1)
  assert.equal(p.tuck + p.lie, 0)
})

test('she wears pyjamas from the yawn until she is back on her feet, and a towel for the whole bath', () => {
  const p = make('sleep')
  assert.equal(sampleFurniture(p, .3).wear, null)
  for (const t of [.6, 3, 300]) assert.equal(sampleFurniture(p, t).wear, 'pyjamas')
  p.release = 300
  assert.equal(sampleFurniture(p, 303).wear, 'pyjamas')
  assert.equal(p.sit, 1)
  assert.equal(sampleFurniture(p, 300 + timing.sleep.exit).wear, null)
  const bath = make('bath')
  bath.release = 7
  for (const t of [0, 3, 6.9]) assert.equal(sampleFurniture(bath, t).wear, 'towel')
  assert.equal(sampleFurniture(bath, 7 + timing.bath.exit).wear, null)
})

test('the bath cuts straight between standing and soaking, with foam the whole time', () => {
  const p = make('bath')
  p.release = 7
  for (const t of [0, 3, 6.9]) {
    sampleFurniture(p, t)
    assert.deepEqual([p.k, p.sit, p.soak, p.foam], [1, 1, 1, 1])
  }
  sampleFurniture(p, 7)
  assert.deepEqual([p.k, p.sit, p.soak, p.foam], [0, 0, 0, 0])
})

test('she blows a handful of foam before closing her eyes', () => {
  const p = make('bath')
  sampleFurniture(p, 2.6)
  assert.deepEqual([p.scoop, p.puff, p.closed], [1, 1, 0])
  sampleFurniture(p, 5)
  assert.deepEqual([p.scoop, p.puff, p.closed], [0, 0, 1])
})

test('from the foot she hops over the footboard, and lies down just as she does from a side', () => {
  const foot = make('sleep', { entrySign: 0, from: [.2, .2] }), side = make('sleep', { entrySign: 1, from: [.58, -.21] })
  sampleFurniture(foot, 1.35)
  assert.deepEqual([foot.x, foot.z, foot.y, foot.yaw], [.2, .2, 0, Math.PI])
  let cleared = 0
  for (let t = 1.35; t < 2.4; t += .02) {
    sampleFurniture(foot, t)
    if (Math.abs(foot.z - (anchor.z + .335)) < .05) { cleared++; assert.ok(foot.y > .1, 'over the footboard at ' + t) }
  }
  assert.ok(cleared)
  for (const t of [4, 60]) {
    sampleFurniture(foot, t); sampleFurniture(side, t)
    for (const key of ['x', 'y', 'z', 'yaw', 'tilt', 'lie', 'tuck', 'air']) assert.ok(Math.abs(foot[key] - side[key]) < 1e-9, key)
  }
  foot.release = 60
  sampleFurniture(foot, 60 + timing.sleep.exit)
  assert.deepEqual([foot.x, foot.z, foot.yaw, foot.k], [.2, .2, 0, 0])
})

test('free rest and sit do not sleep or hold a book', () => {
  assert.equal(sampleFurniture(make('sleep', { free: true }), 300).closed, 0)
  assert.equal(sampleFurniture(make('read', { free: true }), 300).book, 0)
  assert.equal(sampleFurniture(make('read'), 3).page, 1)
})

test('tea waits for the recipe and returns the cup after sipping', () => {
  const p = make('tea')
  assert.equal(sampleFurniture(p, 300).lift, 0)
  p.release = 300
  assert.equal(sampleFurniture(p, 301).lift, 1)
  assert.equal(sampleFurniture(p, 301.8).sip, 1)
  assert.equal(sampleFurniture(p, 303.4).lift, 0)
})

test('bed approach chooses the nearest reachable edge, including from the foot', () => {
  const left = { stand: [-.38, .09] }, right = { stand: [.38, .09] }
  const choose = (x, z, free = () => true) => bedEntry({ x, z }, [left, right], free)
  for (const z of [.09, .5]) {
    assert.equal(choose(-.18, z), left)
    assert.equal(choose(.18, z), right)
  }
  assert.equal(choose(0, .5), left)
  assert.equal(choose(-.18, .5, x => x > 0), right)
  assert.equal(choose(0, .5, () => false), undefined)
  const foot = { stand: [0, .5] }, any = (x, z, free = () => true) => bedEntry({ x, z }, [left, right, foot], free)
  assert.equal(any(.05, .6), foot)
  assert.equal(any(.35, .3), right)
  assert.equal(any(.05, .6, x => x), right)
})

test('both entries sit facing out, share a pillow and return to the same edge', () => {
  const poses = [-1, 1].map(entrySign => make('sleep', { entrySign }))
  for (const p of poses) {
    p.release = 6
    for (const t of [2, 6 + timing.sleep.exit - .75]) {
      sampleFurniture(p, t)
      assert.equal(Math.sign(p.x - anchor.x), p.entrySign)
      assert.equal(p.yaw, p.entrySign * Math.PI / 2)
    }
    sampleFurniture(p, 5.5)
  }
  for (const key of ['x', 'y', 'z', 'yaw', 'tilt', 'tuck']) assert.equal(poses[0][key], poses[1][key])
})

test('a nap rumples the side she used and cannot flatten an untidy bed', () => {
  assert.equal(afterSleep(0, -1, false), -.6)
  assert.equal(afterSleep(-.6, 1, true), 1)
  assert.equal(afterSleep(1, -1, false), -1)
  assert.equal(afterSleep(-.6, 1, null), -.6)
  for (const quilt of [undefined, NaN, null, false, '1', 2, {}]) assert.equal(quiltState({ quilt }), 0)
  assert.equal(quiltState(), 0)
  const s = fresh()
  s.home = { quilt: -.6, lamps: { desk: false } }
  const reloaded = migrate(JSON.parse(JSON.stringify(s)))
  assert.equal(quiltState(reloaded.home), -.6)
  assert.equal(reloaded.home.lamps.desk, false)
})

test('sleep, wake and tidy share the same quilt across pose boundaries', () => {
  const sleep = make('sleep', { before: -.6, after: 1, entrySign: 1 })
  sleep.release = 6
  assert.equal(sampleFurniture(sleep, 0).rumple, -.6)
  assert.equal(sampleFurniture(sleep, 5).rumple, 0)
  assert.equal(sampleFurniture(sleep, 6 + timing.sleep.exit).rumple, 1)
  const tidy = make('tidy', { before: sleep.rumple })
  assert.equal(sampleFurniture(tidy, 0).rumple, 1)
  sampleFurniture(tidy, .95)
  assert.ok(tidy.shake > .9 && tidy.reach === 1 && tidy.rumple > 0 && tidy.rumple < 1)
  sampleFurniture(tidy, timing.tidy.enter)
  assert.equal(tidy.rumple, 0)
  assert.equal(tidy.shake, 0)
})

test('quilt edges stay attached and mirror when she switches sides', () => {
  const points = rumple => {
    const pts = []
    drape({ setXYZ(i, x, y, z) { pts[i] = [x, y, z] } }, 0, 0, rumple, 0)
    assert.equal(pts.length, (columns + 1) * (rows + 1))
    assert.ok(pts.flat().every(Number.isFinite))
    return pts
  }
  const left = points(-1), right = points(1), flat = points(0)
  for (let i = 0; i <= columns; i++) {
    assert.deepEqual(right[rows * (columns + 1) + i], flat[rows * (columns + 1) + i])
    assert.equal(right[i][2], left[columns - i][2])
  }
  assert.ok(right[columns][2] > right[0][2] + .1)
})

test('tidying closes the last step to the hem and releases the standing position', () => {
  const p = make('tidy', { edgeX: -.307, edgeZ: .075, before: -1 })
  p.release = timing.tidy.enter
  assert.equal(sampleFurniture(p, 0).k, 0)
  sampleFurniture(p, .7)
  assert.deepEqual([p.x, p.z, p.k], [-.307, .075, 1])
  sampleFurniture(p, p.release + timing.tidy.exit)
  assert.ok(p.k < 1e-8 && p.reach === 0 && p.rumple === 0)
})

test('a sip keeps her seated on either cushion and can be repeated without getting up', () => {
  for (const sign of [-1, 1]) {
    const seat = { x: sign * .34, z: .1, h: .103, yaw: Math.atan2(-sign * .34, -.04) }
    const p = furniturePose('tableSit', seat, 0, { free: true })
    sampleFurniture(p, 5)
    assert.equal(p.drinking, false)
    const contact = () => [p.x, p.y, p.z, p.yaw, p.seatTop, p.sit, p.k, p.book]
    const seated = contact()
    for (const start of [6, 55]) {
      p.drinkAt = start
      sampleFurniture(p, start + 1.8)
      assert.deepEqual([p.drinking, p.lift, p.sip], [true, 1, 1])
      assert.deepEqual(contact(), seated)
      sampleFurniture(p, start + timing.tea.exit + .01)
      assert.deepEqual([p.drinking, p.lift, p.sip, p.reach], [false, 0, 0, 0])
      assert.deepEqual(contact(), seated)
    }
    p.release = 61
    sampleFurniture(p, 62)
    assert.equal(p.k, 0)
  }
})
