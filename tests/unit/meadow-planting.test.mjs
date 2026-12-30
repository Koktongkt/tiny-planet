import test from 'node:test'
import assert from 'node:assert/strict'
import { R, ZONES, zv } from '../../src/world.js'
import { meadowBloom, meadowFlowerScale } from '../../src/world/meadowBloom.js'
import { MILL, WIND_COMPASS, WIND_PILLARS, millYard, pathGrass } from '../../src/world/meadowLayout.js'
import { ORCHARD_PLANTS, orchardFlowers } from '../../src/world/orchardFlora.js'
import { extraSpots } from '../../src/collections/fieldPlus.js'
import { findBeds } from '../../src/collections/fieldLayout.js'

// Include every possible flower bed, even the sparse tips, before mowing.
const samples = []
for (let i = -84; i <= 84; i++) for (let j = -84; j <= 84; j++) {
  const x = i * .08, y = j * .08, family = meadowBloom(x, y, 0)
  if (family >= 0) samples.push({ x, y, family, n: millYard(x, y).n })
}
const clear = (n, radius) => samples.every(p => p.n.distanceToSquared(n) > (radius / R) ** 2)

test('valley, descent and ridge keep distinct sweeps beside the mown paths', () => {
  for (const [x, y, family] of [
    [-1.59, -4.22, 0], [-.75, -3.08, 5], [2, -3.07, 1],
    [-3.93, 3.92, 0], [-2.86, 2.14, 2], [1.14, 4.18, 0], [2.56, 5.1, 1],
  ]) {
    const patch = samples.filter(p => Math.hypot(x - p.x, y - p.y) < .4 && pathGrass(p.n) === 1)
    assert.ok(patch.filter(p => p.family === family).length > 20, 'missing patch at ' + x + ', ' + y)
  }
  const valley = samples.filter(p => p.y < -3.85), ridge = samples.filter(p => p.y > 4.79)
  const scale = p => meadowFlowerScale(p.x, p.y)
  assert.ok(Math.min(...valley.map(scale)) >= Math.max(...ridge.map(scale)))
  assert.ok(samples.every(p => scale(p) > .86 && scale(p) < 1.22))
})

test('the broken stone ring and the sightline to the mill stay in plain grass', () => {
  assert.ok(clear(WIND_COMPASS.n, .96))
  for (const p of WIND_PILLARS) assert.ok(clear(p.n, p.r * R + .1))
  for (let i = 0; i <= 64; i++) assert.ok(clear(WIND_COMPASS.n.clone().lerp(MILL, i / 64).normalize(), .35))
})

test('meadow flowers leave space for the orchard edge, field finds and pickup stances', () => {
  for (const p of ORCHARD_PLANTS) assert.ok(clear(p.n, .18))
  for (const p of orchardFlowers()) assert.ok(clear(p.pos.clone().normalize(), .18))
  const centres = Object.fromEntries(Object.entries(ZONES).map(([key, zone]) => [key, zv(zone)]))
  const spots = extraSpots(centres).filter(s => s.zone === 'meadow')
  const beds = findBeds(spots, () => false)
  assert.equal(beds.size, spots.length)
  for (const [id, { n, stand }] of beds) assert.ok(clear(n, .16) && clear(stand, .16), id)
})
