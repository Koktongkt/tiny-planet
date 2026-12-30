// Grass and small flowers gather at stones and sheltered turns, with bare turf between.
// The plants join the vegetation layer's instanced sets (VegLayer.jsx), so they need no draw calls of their own; the few
// reeds standing in the shallows are drawn with the rocks (BankRocks.jsx). Own seed. Pure (node-testable).
import * as THREE from 'three'
import { R, height, onBridgeDeck, distToCurve, pathDir } from '../world.js'
import { mulberry32 } from './scatter.js'
import { SHORE_RUNS, WATER_DROP, shoreDist } from './shore.js'
import { KEEP_CLEAR } from './shoreKit.js'
import { drawnGround } from './groundGeo.js'
import { riverNear } from './river.js'
import { drift, blendEdge } from './planting.js'
import { wheelCentre, millOrigin, millFrame } from './millLayout.js'
import { railOff } from './railway.js'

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
// Both outlet banks follow the same fall in height but at different bends.
// Leave a window from the footbridge to the trestle. Ferns sit in the lee
// of the three mossy stones. Only short tufts reach the rail embankment.
const innerBend = [
  [.666, .33, 12, tall, 4],
  [.659, .15, 6, flower, 0],
  [.677, .24, 9, grass, 2],
  [.687, .46, 16, tall, 3],
  [.702, .16, 7, flower, 0],
  [.734, .22, 9, fern, 0],
  [.743, .34, 12, fern, 0],
  [.759, .15, 6, grass, 0],
  [.778, .26, 9, grass, 0],
  [.788, .1, 3, grass, 0],
]
const outerBend = [
  [.659, .24, 10, grass, 2],
  [.666, .29, 11, fern, 0],
  [.671, .13, 5, fern, 0],
  [.700, .41, 15, tall, 4],
  [.707, .15, 5, grass, 1],
  [.744, .22, 8, grass, 0],
  [.751, .29, 10, tall, 0],
  [.769, .18, 6, fern, 0],
  [.776, .32, 11, fern, 0],
  [.793, .19, 7, grass, 0],
  [.799, .12, 4, grass, 0],
]
function plantBank(run, beds, plants, reeds, outlet) {
  for (const [station, length, count, main, wet] of beds) {
    const rng = mulberry32(station * 1e6)
    const taper = outlet ? 1 - .37 * blendEdge(.705, .797, station) : 1
    const at = run.pts.findIndex(p => p.station >= station)
    if (at < 0) continue
    // Follow the traced edge rather than projecting stems from the river centre.
    // Roots stay close to the water at each tip. The fuller middle curves inland.
    const narrow = main === grass || main === fern
    for (let i = 0; i < count; i++) {
      const t = (i + .18 + .64 * rng()) / count * 2 - 1, full = 1 - t * t
      const [along, offset] = drift(0, .064, 0, length * .5, narrow ? .047 : .078, narrow ? .028 : .075, t, 2 * rng() - 1)
      const n = beside(point(run, at + along / SPACING), offset)
      if (outlet && (shoreDist(n) < .04 || railOff(n) * R < .38)) continue
      const id = full < .4 || rng() < .31 ? grass : main
      const s = (.63 + full * (main === fern ? .27 : .59)) * (.87 + .24 * rng())
      if (open(n)) plants.push({ id, n, s: s * taper, lift: drawnGround(n) - height(n) - .008,
        planted: true, outlet, petal: outlet && id === flower ? 0 : undefined })
    }
    for (let i = 0; i < wet; i++) {
      const t = (i + rng() * .6) / wet - .5
      const p = point(run, at + t * length * .82 / SPACING)
      const n = beside(p, -.015 - .045 * rng())
      if (open(n)) reeds.push({ n, out: p.out, level: R + p.level - WATER_DROP, spin: rng() * Math.PI * 2, h: taper * (.09 + .08 * (1 - 3 * t * t)), head: rng() < .55 })
    }
  }
}

// Keep the old random verge out of the lower river. This test is applied
// after the original draws so moving a group here cannot reshuffle a garden.
export function outsideOutlet(n) {
  if (n.x < .72 || n.y > -.17 || n.y < -.61 || n.z < -.12 || n.z > .6) return true
  const q = riverNear(n)
  return q.u < .63 || q.u > .86 || q.d > q.half + .32
}

// Two shrub groups on the inside of the bend and one below the lake.
// Leave the footbridge, the finds and the low view under the train open.
const shelter = [
  [.667, 1, .27, .83], [.673, 1, .23, .60],
  [.743, 1, .27, .94], [.747, 1, .28, .66], [.752, 1, .24, .55],
  [.700, -1, .28, .77], [.705, -1, .26, .62],
]

// On the reach between the footbridge and railway, stagger the two banks.
// The gap opposite the stones is the view through to the water. Leave the
// trestle landing low. Keep shrub entries first to preserve their seed order.
// [river station, side, dry inset, scale, plant]
const bridgeBends = [
  [0.735, -1, 0.225, 0.97, 'vegBush'],
  [0.743, -1, 0.162, 0.74, 'vegBush'],
  [0.773, 1, 0.193, 1.03, 'vegFlowerBush'],
  [0.765, 1, 0.296, 0.79, 'vegBush'],
  [0.781, -1, 0.155, 0.82, 'vegBush'],
  [0.726, 1, 0.244, 0.74, 'vegBush'],
  [0.724, -1, 0.131, 1.12, 'vegFern'],
  [0.727, -1, 0.184, 1.27, 'vegFern'],
  [0.729, -1, 0.251, 1.18, 'vegGrass'],
  [0.74, -1, 0.119, 1.04, 'vegFern'],
  [0.746, -1, 0.168, 0.91, 'vegGrass'],
  [0.753, -1, 0.125, 0.94, 'vegFern'],
  [0.766, -1, 0.154, 0.88, 'vegFern'],
  [0.775, -1, 0.196, 1.2, 'vegFern'],
  [0.779, -1, 0.113, 1, 'vegGrass'],
  [0.79, -1, 0.12, 0.85, 'vegGrass'],
  [0.723, 1, 0.124, 0.94, 'vegGrass'],
  [0.73, 1, 0.129, 1.18, 'vegFern'],
  [0.733, 1, 0.188, 0.94, 'vegGrass'],
  [0.759, 1, 0.183, 0.98, 'vegFern'],
  [0.768, 1, 0.119, 1.06, 'vegGrass'],
  [0.78, 1, 0.213, 1.18, 'vegFern'],
  [0.786, 1, 0.217, 1.21, 'vegGrass']
]

export function bankPockets() {
  const plants = [], reeds = []
  const rivers = SHORE_RUNS.filter(r => r.kind === 'river' && r.pts[0].station > .12)
  for (const run of rivers) {
    const east = riverNear(run.pts[0].n).side === 1
    const outlet = run.pts[0].station > .6
    const beds = outlet ? (east ? innerBend : outerBend) : (east ? terraces : village)
    plantBank(run, beds, plants, reeds, outlet)
    if (outlet) for (const [station, side, inset, s] of shelter) {
      if (east !== (side === 1)) continue
      const p = run.pts.find(p => p.station >= station)
      if (!p) continue
      const n = beside(p, inset)
      if (open(n) && distToCurve(n, pathDir, 900) * R > .42) {
        plants.push({ id: 'vegBush', n, s, lift: drawnGround(n) - height(n) - .014, planted: true, outlet })
      }
    }
  }
  // Append after both reaches so every earlier plant keeps its size and turn.
  const banks = rivers.filter(run => run.pts[0].station > .6)
  for (const [station, side, inset, s, id] of bridgeBends) {
    const run = banks.find(r => riverNear(r.pts[0].n).side === side)
    const p = run?.pts.find(p => p.station >= station)
    if (!p) continue
    const n = beside(p, inset)
    const shrub = id.endsWith('Bush')
    if (!open(n) || railOff(n) * R < (shrub ? .48 : .38) ||
        distToCurve(n, pathDir, 900) * R < (shrub ? .42 : .30)) continue
    plants.push({ id, n, s, lift: drawnGround(n) - height(n) - (shrub ? .014 : .008), planted: true, outlet: true })
  }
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
