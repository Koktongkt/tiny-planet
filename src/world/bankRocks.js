// The river's rocks: the lake's own mossy shore stones (shoreStone.js) in a few small groups at the foot of the banks,
// from below the plunge pool down to the railway bridge, where the harbour's granite takes over. KT, 24 December 2026.
// They stand in the water, against the bank wall, so they need no blocker. Placement is pure and has its own seed.
import * as THREE from 'three'
import { R, onBridgeDeck } from '../world.js'
import { mulberry32 } from './scatter.js'
import { SHORE_RUNS, WATER_DROP } from './shore.js'
import { KEEP_CLEAR } from './shoreKit.js'
import { wheelCentre } from './millLayout.js'
import { shoreStone } from './shoreStone.js'
import { composeStatic } from '../props/kit.js'

const REACHES = [[.172, .355], [.664, .795]] // river stations
const GAP = [.7, 2] // world units along the river from one group to the next, whichever bank each is on
const wheel = wheelCentre.clone().normalize()

// each rock: { n, level, out, w (half width), dark, spin, group }
export function bankRockSites() {
  const rng = mulberry32(8), river = SHORE_RUNS.filter(r => r.kind === 'river'), sites = []
  const stationStep = (u, dist) => { // carry on `dist` world units downstream from station u
    const run = river.find(r => r.pts[0].station <= u && r.pts.at(-1).station > u); if (!run) return u + dist * .025
    let i = run.pts.findIndex(p => p.station >= u), left = dist
    while (i + 1 < run.pts.length && left > 0) { left -= run.pts[i].n.angleTo(run.pts[i + 1].n) * R; i++ }
    return left > 0 ? 1 : run.pts[i].station
  }
  let group = 0, last = -1, repeats = 0, placed = false
  for (const [from, to] of REACHES) {
    for (let u = stationStep(from, rng() * .5); u < to; u = stationStep(u, placed ? GAP[0] + (GAP[1] - GAP[0]) * rng() : .15)) {
      placed = false
      let bank = rng() < .5 ? 0 : 1; if (bank === last && repeats > 0) bank = 1 - bank // never three groups running on one bank
      const run = river.filter(r => r.pts[0].station <= u && r.pts.at(-1).station > u)[bank]; if (!run) continue
      const roll = rng(), size = roll < .42 ? 1 : roll < .8 ? 2 : 3, big = .085 + .06 * rng(), way = rng() < .5 ? -1 : 1
      const start = run.pts.findIndex(p => p.station >= u), widths = [big, big * (.5 + .2 * rng()), big * (.36 + .16 * rng())].slice(0, size)
      const offsets = [0, way * (big + widths[1] * .8), size > 2 ? -way * (big * (1.1 + .5 * rng()) + widths[2]) : 0]
      const rocks = widths.map((w, j) => {
        const p = run.pts[Math.min(run.pts.length - 1, Math.max(0, start + Math.round(offsets[j] / .05)))]
        const n = p.n.clone().addScaledVector(p.out, -w * (.05 + .25 * rng()) / R).normalize()
        return { n, level: R + p.level - WATER_DROP, out: p.out, w, dark: rng() < .45, spin: rng() * 6.283, group }
      })
      if (rocks.some(s => !clearOf(s.n, s.w))) continue
      repeats = bank === last ? repeats + 1 : 0; last = bank; placed = true
      sites.push(...rocks); group++
    }
  }
  return sites
}
const _p = new THREE.Vector3()
function clearOf(n, w) {
  if (onBridgeDeck(n, .3) || wheel.angleTo(n) * R < 1) return false
  return KEEP_CLEAR.every(([a, b, r]) => { for (let t = 0; t <= 1; t += .1) if (_p.copy(a).lerp(b, t).normalize().angleTo(n) * R < r + w) return false; return true })
}

// sunk into the foot of the bank, so the turf and earth close in around them
export function addBankRocks(k) {
  const stone = new THREE.DodecahedronGeometry(1)
  for (const { n, level, out, w, dark, spin } of bankRockSites()) {
    const f = out.clone().projectOnPlane(n).normalize().applyAxisAngle(n, spin)
    const frame = new THREE.Matrix4().makeBasis(n.clone().cross(f), n, f).setPosition(n.clone().multiplyScalar(level - .08 * w))
    k.within(frame, () => shoreStone(k, stone, w, dark))
  }
  stone.dispose()
}
