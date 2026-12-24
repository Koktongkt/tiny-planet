// Plants that tie the river to the meadow (KT, 24 December 2026): irregular pockets of tall grass, short grass, wildflowers
// and a few ferns along both banks, with clean bank between them, and a tuft on each side of every group of rocks.
// The plants join the vegetation layer's instanced sets (VegLayer.jsx), so they need no draw calls of their own; the few
// reeds standing in the shallows are drawn with the rocks (BankRocks.jsx). Own seed. Pure (node-testable).
import * as THREE from 'three'
import { R, height, onBridgeDeck, distToCurve, pathDir } from '../world.js'
import { mulberry32 } from './scatter.js'
import { SHORE_RUNS, visualGround, shoreDist, inCove, WATER_DROP } from './shore.js'
import { KEEP_CLEAR } from './shoreKit.js'
import { bankOffset } from './groundGeo.js'
import { wheelCentre } from './millLayout.js'
import { bankRockSites } from './bankRocks.js'

const SPACING = .0125 // about how far apart the river's bank points are (shore.js), world units
const _p = new THREE.Vector3(), wheel = wheelCentre.clone().normalize()
const open = (n) => !onBridgeDeck(n, .12) && wheel.angleTo(n) * R > .75 && distToCurve(n, pathDir, 360) * R > .27 &&
  KEEP_CLEAR.every(([a, b, r]) => { for (let t = 0; t <= 1; t += .1) if (_p.copy(a).lerp(b, t).normalize().angleTo(n) * R < r) return false; return true })

// { plants: [{ id, n, s, lift }] (lift: from the gameplay ground to the drawn bank), reeds: [{ n, out, level, spin, h, head }] }
export function bankPockets() {
  const rng = mulberry32(2412), plants = [], reeds = []
  const rivers = SHORE_RUNS.filter(r => r.kind === 'river' && r.pts[0].station > .12)
  const point = (run, i) => run.pts[Math.min(run.pts.length - 1, Math.max(0, Math.round(i)))]
  const beside = (p, w) => p.n.clone().addScaledVector(p.out, w / R).normalize()
  const pocket = (run, at, length, wet) => {
    for (let k = 0, count = Math.round(length / .015); k < count; k++) {
      const along = (k + rng()) / count, mid = Math.sin(Math.PI * along)
      const w = .025 + .27 * mid * rng() ** 1.6, roll = rng(), s = (.62 + .26 * rng()) * (.75 + .35 * mid)
      const n = beside(point(run, at + (along - .5) * length / SPACING), w)
      const id = w < .09 ? (roll < .6 ? 'vegTallGrass' : 'vegGrass') : roll < .5 ? 'vegGrass' : roll < .7 ? 'vegTallGrass' : roll < .86 ? 'vegFlower' : 'vegFern'
      if (open(n)) plants.push({ id, n, s, lift: visualGround(n) + bankOffset(shoreDist(n), inCove(n)) - height(n) - .008 })
    }
    if (wet) for (let k = 0, count = 1 + Math.floor(rng() * 3); k < count; k++) {
      const p = point(run, at + (rng() - .5) * length * .6 / SPACING), n = beside(p, -.05 * rng())
      const reed = { n, out: p.out, level: R + p.level - WATER_DROP, spin: rng() * Math.PI * 2, h: .1 + .06 * rng(), head: rng() < .6 }
      if (open(n)) reeds.push(reed)
    }
  }
  for (const run of rivers) for (let i = Math.round(rng() * 12); i < run.pts.length;) {
    const length = .075 + .1375 * rng() ** 1.4
    pocket(run, i + length / 2 / SPACING, length, rng() < .5)
    i += Math.round((length + .175 + .4 * rng() ** 1.3) / SPACING)
  }
  for (const rock of bankRockSites()) {
    let run, at, best = Infinity
    for (const r of rivers) r.pts.forEach((p, i) => { const d = p.n.angleTo(rock.n); if (d < best) { best = d; run = r; at = i } })
    for (const end of [-1, 1]) pocket(run, at + end * rock.w * .26 / SPACING, .04, false)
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
