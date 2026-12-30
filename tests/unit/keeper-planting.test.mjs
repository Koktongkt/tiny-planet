import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Mesh, MeshBasicMaterial, Raycaster } from 'three'
import { R, height, waterAt } from '../../src/world.js'
import { approachVerge, lookoutVerge } from '../../src/world/keeperFlora.js'
import { courtShelf } from '../../src/world/keeperShelf.js'
import { nearTrail, trailNormal } from '../../src/world/keeperTrail.js'
import { waterfallRocks } from '../../src/world/waterfallRocks.js'
import { WATERFALL as falls } from '../../src/world/zoneLayout.js'
import { bend, coords, track, lookoutSeatN } from '../../src/world/peakLayout.js'
import { remnants } from '../../src/world/lookoutRuins.js'

test('tufts at the falls sit on the drawn rock or turf, clear of the water, landing and treads', () => {
  const { bed, steps, toWorld } = courtShelf()
  const material = new MeshBasicMaterial()
  const mesh = (g, matrix) => {
    const m = new Mesh(g, material)
    m.matrixWorld.copy(matrix)
    return m
  }
  const side = falls.lip.clone().cross(falls.fwd).normalize()
  const frame = new Matrix4().makeBasis(side, falls.lip, falls.fwd)
    .setPosition(falls.lip.clone().multiplyScalar(falls.topR))
  const rocks = [mesh(bed, toWorld), mesh(steps, toWorld), ...waterfallRocks().map(r => mesh(r.geometry, frame))]
  const verge = approachVerge()
  assert.deepEqual(approachVerge(), verge)
  assert.ok(verge.length <= 141)
  assert.ok(verge.some(p => p.id === 'vegTallGrass' && p.x < -3))
  assert.ok(verge.some(p => p.id === 'vegFern' && p.x > -1 && p.z > 7))
  for (const { x, z, h, id } of verge) {
    const n = trailNormal(x, z)
    const ray = new Raycaster(n.clone().multiplyScalar(R + 4), n.clone().negate())
    const hit = ray.intersectObjects(rocks, false)[0]
    const surface = Math.max(R + height(n), hit?.point.length() ?? 0)
    assert.ok(Math.abs(R + h - surface) < .022, id + ' at ' + [x, z])
    assert.ok(!nearTrail(n, .2) && !waterAt(n, -.06) && z > 2)
    assert.ok(n.angleTo(falls.lip) * R > .8)
    if (x > -2) assert.ok(id === 'vegFern' || id === 'vegGrass')
  }
  material.dispose()
})

test('the court, lanterns, spring visitors and lookout seats stay clear on the way to the meadow', () => {
  const sites = [
    [1.88, -1.15], [3.06, -1.15], [1.98, -3.55], [2.58, 1.32], [3.18, .35], [3.82, .51],
    [4.46, 1.035], [4.46, 1.3], ...remnants.map(({ d, s }) => [d, s]),
  ].map(([d, s]) => track(d, s))
  sites.push(lookoutSeatN)
  const { grassy, bloom, bracken } = lookoutVerge(n => R + height(n))
  const court = track(2.48, -4.02)
  for (const { n } of [...grassy, ...bloom, ...bracken]) {
    const [d, s] = coords(n)
    assert.ok(Math.abs(s - bend(d)) > .28)
    assert.ok(court.angleTo(n) * R > 1.1)
    assert.ok(sites.every(spot => spot.angleTo(n) * R > .18))
    // The spring is stretched and skewed, with the same two ripples as its carved bank.
    const u = (d - 3.16) / 1.30, v = (s - 2.12 + .115 * u) / .99
    const angle = Math.atan2(v, u)
    const bank = 1 + .075 * Math.sin(3 * angle) + .05 * Math.cos(5 * angle)
    assert.ok(Math.hypot(u, v) > 1.21 * bank)
  }
  assert.ok(bracken.some(p => coords(p.n)[1] < -3))
  assert.ok(bracken.some(p => coords(p.n)[0] > 1.5 && coords(p.n)[1] > .8))
  assert.ok(bracken.every(p => coords(p.n)[0] < 4.5))
  assert.deepEqual(new Set(bloom.map(p => p.c.getHexString())), new Set(['fff9d9', 'ffce55']))
  const meanSize = blooms => blooms.reduce((n, p) => n + p.s, 0) / blooms.length
  assert.ok(meanSize(bloom.filter(p => coords(p.n)[0] < 4)) < meanSize(bloom.filter(p => coords(p.n)[0] > 6)))
})
