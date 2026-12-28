import test from 'node:test'
import assert from 'node:assert/strict'
import { createDirector } from '../../src/audio/music/director.js'
import { musicDistrict } from '../../src/audio/music/districts.js'
import { R, ZONES, around, dir, zv, MUSEUM_DOOR, DIG_SITE_POS } from '../../src/world.js'
import { ARCH, FARM_C, NESTS, pt } from '../../src/beefarm/layout.js'
import { basin, planting } from '../../src/world/forestLayout.js'
import { beacon, cottages, east, marketBench, stalls, west } from '../../src/world/harbourPlan.js'
import { hutSeats } from '../../src/world/farmHut.js'
import { stations, summit, trailNormal } from '../../src/world/keeperTrail.js'
import { landing, ruins } from '../../src/world/lakeRide.js'
import { KITE_STAKE, MILL, MILL_HOME, RIDGE_REST, WIND_COMPASS, inField } from '../../src/world/meadowLayout.js'
import { millSite } from '../../src/world/millLayout.js'
import { lookoutSeatN, track } from '../../src/world/peakLayout.js'
import { SLOTS, SQUARE_C } from '../../src/world/square.js'

const court = track(2.48, -4.02)
const sites = [
  ['village', '03', [SQUARE_C, ...Object.values(SLOTS).map(s => s.n)]],
  ['forest', '04', [zv(ZONES.giant), planting.n, basin.n]],
  ['harbour', '05', [east.n, west.n, beacon.n, marketBench.n, ...[...cottages, ...stalls].map(s => s.n)]],
  ['lake', '06', [landing, ruins, MUSEUM_DOOR, DIG_SITE_POS(2), DIG_SITE_POS(5)]],
  ['meadow', '13', [WIND_COMPASS.n, MILL, MILL_HOME.n, RIDGE_REST, KITE_STAKE]],
  ['farm', '14', [FARM_C, pt(ARCH.x, ARCH.y), ...NESTS.map(s => pt(s.x, s.y))]],
  ['terraces', '15', [zv(ZONES.terraces), millSite, ...hutSeats.map(s => s.n)]],
  ['peak', '16', [summit, court, lookoutSeatN, ...stations.map(s => trailNormal(s.x, s.z))]],
]
for (const [area, id, points] of sites) {
  test(`music follows the reworked ${area} landmarks throughout a district visit`, () => {
    const d = createDirector()
    for (const [i, n] of points.entries()) {
      const region = musicDistrict(n)
      assert.equal(region, area, `landmark ${i}`)
      const t = 24 * i / (points.length - 1)
      assert.equal(d.next({ loc:'outdoor', region, phase:0 }, t), t < 24 ? '01' : id)
    }
  })
}

test('the ruin approaches stay in the same district from every direction', () => {
  for (const [center, reach, area] of [
    [WIND_COMPASS.n, .68, 'meadow'], [planting.n, .68, 'forest'], [basin.n, .86, 'forest'],
    [court, .61, 'peak'], [ruins, 1.9, 'lake'],
  ]) {
    for (let i = 0; i < 24; i++)
      assert.equal(musicDistrict(around(center, reach / R, i * Math.PI / 12)), area)
  }
})

test('the lookout takes priority over the field and open sea has no district', () => {
  assert.ok(inField(lookoutSeatN))
  assert.equal(musicDistrict(lookoutSeatN), 'peak')
  assert.equal(musicDistrict(dir(-1.2, .6)), null)
})
