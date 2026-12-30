// Grass and small flowers gather at stones and sheltered turns, with bare turf between.
// The plants join the vegetation layer's instanced sets (VegLayer.jsx), so they need no draw calls of their own; the few
// reeds standing in the shallows are drawn with the rocks (BankRocks.jsx). Own seed. Pure (node-testable).
import * as THREE from 'three'
import { R, height, onBridgeDeck, distToCurve, pathDir } from '../world.js'
import { mulberry32 } from './scatter.js'
import { SHORE_RUNS, WATER_DROP } from './shore.js'
import { KEEP_CLEAR } from './shoreKit.js'
import { drawnGround } from './groundGeo.js'
import { riverNear } from './river.js'
import { drift } from './planting.js'
import { wheelCentre, millOrigin, millFrame } from './millLayout.js'
import { bankRockSites } from './bankRocks.js'

const SPACING = .0125 // about how far apart the river's bank points are (shore.js), world units
const _p = new THREE.Vector3(), wheel = wheelCentre.clone().applyQuaternion(millFrame).add(millOrigin).normalize()
const open = (n) => !onBridgeDeck(n, .12) && wheel.angleTo(n) * R > .75 && distToCurve(n, pathDir, 360) * R > .27 &&
  KEEP_CLEAR.every(([a, b, r]) => { for (let t = 0; t <= 1; t += .1) if (_p.copy(a).lerp(b, t).normalize().angleTo(n) * R < r) return false; return true })

const point = (run, i) => run.pts[Math.min(run.pts.length - 1, Math.max(0, Math.round(i)))]
const beside = (p, w) => p.n.clone().addScaledVector(p.out, w / R).normalize()

// The two upper banks have different jobs. Keep the wheel and the cottage
// frontage open. Beside the terraces tall grass settles into sheltered bends.
// Past the bridge two low beds lead into the pale flowers by the lake.
// [river station, length along the bank, plant count, main plant, reeds]
const grass = 'vegGrass', tall = 'vegTallGrass', flower = 'vegFlower', fern = 'vegFern'
const terraces = [
  [.171, .18, 8, grass, 0],
  [.195, .31, 14, tall, 4],
  [.204, .12, 5, grass, 0],
  [.217, .38, 15, fern, 0],
  [.232, .28, 13, tall, 3],
  [.307, .23, 9, flower, 0],
  [.316, .32, 13, tall, 4],
  [.354, .30, 12, tall, 3],
  [.363, .16, 7, flower, 0],
  [.367, .095, 4, grass, 0],
]
const village = [
  [.175, .31, 13, fern, 0],
  [.185, .20, 8, grass, 2],
  [.209, .26, 10, tall, 2],
  [.224, .41, 16, tall, 4],
  [.238, .22, 8, flower, 0],
  [.250, .33, 14, tall, 4],
  [.262, .13, 6, grass, 0],
  [.305, .20, 9, grass, 1],
  [.314, .19, 8, flower, 0],
  [.345, .28, 12, fern, 0],
]
function upperBank(run, beds, plants, reeds) {
  for (const [station, length, count, main, wet] of beds) {
    const rng = mulberry32(station * 1e6)
    const at = run.pts.findIndex(p => p.station >= station)
    if (at < 0) continue
    // Follow the traced edge rather than projecting stems from the river centre.
    // Roots stay close to the water at each tip. The fuller middle curves inland.
    const narrow = main === grass || main === fern
    for (let i = 0; i < count; i++) {
      const t = (i + .18 + .64 * rng()) / count * 2 - 1, full = 1 - t * t
      const [along, offset] = drift(0, .064, 0, length * .5, narrow ? .047 : .078, narrow ? .028 : .075, t, 2 * rng() - 1)
      const n = beside(point(run, at + along / SPACING), offset)
      const id = full < .4 || rng() < .31 ? grass : main
      const s = (.63 + full * (main === fern ? .27 : .59)) * (.87 + .24 * rng())
      if (open(n)) plants.push({ id, n, s, lift: drawnGround(n) - height(n) - .008, planted: true })
    }
    for (let i = 0; i < wet; i++) {
      const t = (i + rng() * .6) / wet - .5
      const p = point(run, at + t * length * .82 / SPACING)
      const n = beside(p, -.015 - .045 * rng())
      if (open(n)) reeds.push({ n, out: p.out, level: R + p.level - WATER_DROP, spin: rng() * Math.PI * 2, h: .09 + .08 * (1 - 3 * t * t), head: rng() < .55 })
    }
  }
}

export function bankPockets() {
  const plants = [], reeds = []
  const rivers = SHORE_RUNS.filter(r => r.kind === 'river' && r.pts[0].station > .12)
  const east = run => riverNear(run.pts[0].n).side === 1
  const outlet = rivers.filter(r => r.pts[0].station > .6)
  for (const run of rivers) if (!outlet.includes(run)) upperBank(run, east(run) ? terraces : village, plants, reeds)
  // Independent seeds at the original outlet run boundaries keep the shore
  // below the lake in place as the planting above it changes.
  const pocket = (rng, run, at, length, wet) => {
    for (let k = 0, count = Math.round(length / .015); k < count; k++) {
      const along = (k + rng()) / count, mid = Math.sin(Math.PI * along)
      const w = .025 + .27 * mid * rng() ** 1.6, roll = rng(), s = (.62 + .26 * rng()) * (.75 + .35 * mid)
      const n = beside(point(run, at + (along - .5) * length / SPACING), w)
      const id = w < .09 ? (roll < .6 ? 'vegTallGrass' : 'vegGrass') : roll < .5 ? 'vegGrass' : roll < .7 ? 'vegTallGrass' : roll < .86 ? 'vegFlower' : 'vegFern'
      if (open(n)) plants.push({ id, n, s, lift: drawnGround(n) - height(n) - .008 })
    }
    if (wet) for (let k = 0, count = 1 + Math.floor(rng() * 3); k < count; k++) {
      const p = point(run, at + (rng() - .5) * length * .6 / SPACING), n = beside(p, -.05 * rng())
      const reed = { n, out: p.out, level: R + p.level - WATER_DROP, spin: rng() * Math.PI * 2, h: .1 + .06 * rng(), head: rng() < .6 }
      if (open(n)) reeds.push(reed)
    }
  }
  // Resume the original appearance stream in vegLayer.js at each section.
  // Each pair records how many plants and flowers preceded that section.
  for (const run of outlet) {
    const start = plants.length, left = east(run)
    const rng = mulberry32(left ? 4234359308 : 1337607340)
    for (let i = Math.round(rng() * 12); i < run.pts.length;) {
      const length = .075 + .1375 * rng() ** 1.4
      pocket(rng, run, i + length / 2 / SPACING, length, rng() < .5)
      i += Math.round((length + .175 + .4 * rng() ** 1.3) / SPACING)
    }
    if (plants[start]) plants[start].resume = left ? [88, 6] : [268, 18]
  }
  const start = plants.length, rng = mulberry32(942138355)
  for (const rock of bankRockSites()) {
    let run, at, best = Infinity
    for (const r of outlet) r.pts.forEach((p, i) => { const d = p.n.angleTo(rock.n); if (d < best) { best = d; run = r; at = i } })
    if (best * R > .2) continue
    for (const end of [-1, 1]) pocket(rng, run, at + end * rock.w * .26 / SPACING, .04, false)
  }
  if (plants[start]) plants[start].resume = [399, 26]
  return { plants, reeds }
}

// the reeds, into a static prop batch: three leaves, and a brown head on some
export function addReeds(k, reeds) {
  for (const { n, out, level, spin, h, head } of reeds) {
    const f = out.clone().projectOnPlane(n).normalize().applyAxisAngle(n, spin)
    k.within(new THREE.Matrix4().makeBasis(n.clone().cross(f), n, f).setPosition(n.clone().multiplyScalar(level - .02)), () => {
      for (const j of [-1, 0, 1]) k.ball([.022, h * .56, .013], [j * .032, h * .55, 0], ['#528957', '#a9c958', '#78ac57'][j + 1], { lo: [7, 5], rot: [.27 * j, 0, -j * .55] })
      if (!head) return
      const stem = h + .075
      k.add(new THREE.CylinderGeometry(.005, .007, stem, 5), [0, stem * .5, 0], '#789548', { out: false })
      k.ball([.018, .037, .018], [0, stem, 0], '#aa673c', { lo: [8, 6] })
    })
  }
}
