// New village houses (KT's approved concepts), as data: which ones stand where (+ their frames, colliders, smoke). Dev-only for now: nothing here is
// drawn, collided with or even imported as art unless the URL has ?dev=village-houses (comma lists are fine:
// ?dev=village-houses,chibi-drafts). The art is its own lazy chunk (world/VillageHouses.jsx), so the default game
// path never downloads it.
//
// A spot is placed in a house's frame (village.js onHouse: world units, +x right as you face that house's door,
// +z out of its door): { kind (a style id: props/houses/styles.js), near (HOUSES index), x, z, yaw (radians,
// 0 = facing the same way as that house), cam: optional [x, z, height] of its vh-<kind> review camera, in its own frame }. Add a spot to drop a house; add a style to make a new kind of house.
import * as THREE from 'three'
import { R, height } from '../world.js'
import { HB, onHouse } from './village.js'
import { HOME_S } from '../home/yard.js'
import { HOUSE_STYLES, houseRadius, houseChimneyTop } from '../props/houses/styles.js' // plain data, no geometry

export const VILLAGE_HOUSES_DEV = 'village-houses'

export function villageHousesEnabled(search = '') {
  const v = new URLSearchParams(search).get('dev')
  return !!v && v.split(',').includes(VILLAGE_HOUSES_DEV)
}

// DRAFT row (KT: keep them draft assets for now): a small cluster just outside her yard fence on her left as she walks
// out of the gate, past the crop beds, on the flat clear of the path, the stream and the square's houses, each door
// turned in toward her gate. Spots found with a clearance sweep (water, bridges, path, square, lamps, slope).
export const VILLAGE_HOUSE_SPOTS = [
  { kind: 'teal-flowerbox', near: 0, x: -3.1, z: 1.0, yaw: 0.7 },
  { kind: 'terracotta-lantern', near: 0, x: -4.45, z: -0.15, yaw: 1.55, cam: [1.1, 2.6, 1.15] },
  { kind: 'dustyrose-laundry', near: 0, x: -3.5, z: -2.0, yaw: 0.8, cam: [1.0, 2.6, 1.4] },
]
// collider radius per kind (world units, at HOME_S): the walls + plinth, so she walks round it, not through it
export const VILLAGE_HOUSE_R = Object.fromEntries(Object.keys(HOUSE_STYLES).map(id => [id, houseRadius(id, HOME_S)]))
// chimney top per kind (room units, the house's own frame), for the village smoke
export const VILLAGE_HOUSE_CHIMNEY = Object.fromEntries(Object.keys(HOUSE_STYLES).map(id => [id, houseChimneyTop(id)]).filter(e => e[1]))
const LIFT = -0.025 // sink the plinth a touch so its downhill edge never floats on the slope

// a spot (house frame x, z, yaw) -> planet-local position + orientation, upright on the ground there
export function spotFrame(s) {
  const b = HB(s.near), n = b.pos.clone().add(new THREE.Vector3(s.x, 0, s.z).applyQuaternion(b.q)).normalize()
  const up = n, f = new THREE.Vector3(0, 0, 1).applyQuaternion(b.q) // the reference house's front, carried over
  const fw = f.addScaledVector(up, -f.dot(up)).normalize().applyAxisAngle(up, s.yaw), x = new THREE.Vector3().crossVectors(up, fw)
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, fw))
  return { pos: n.clone().multiplyScalar(R + height(n) + LIFT), q, n, s: HOME_S }
}
// chimney tops for the village Smoke (App.jsx CHIMNEYS: one instanced mesh for every chimney, so no extra draw call)
export function villageHouseChimneys(spots) {
  return spots.filter(s => VILLAGE_HOUSE_CHIMNEY[s.kind]).map(s => { const f = spotFrame(s); return { top: f.pos.clone().add(new THREE.Vector3(...VILLAGE_HOUSE_CHIMNEY[s.kind]).multiplyScalar(f.s).applyQuaternion(f.q)), up: f.n } })
}

// the spots to use for this URL ([] unless the flag is on); dev tuning of the first spot: &vhx= &vhz= &vhyaw=
export function villageHouseSpots(search = '') {
  if (!villageHousesEnabled(search)) return []
  const q = new URLSearchParams(search), num = (k, d) => (q.has(k) ? +q.get(k) : d)
  return VILLAGE_HOUSE_SPOTS.map((s, i) => (i === 0 ? { ...s, x: num('vhx', s.x), z: num('vhz', s.z), yaw: num('vhyaw', s.yaw) } : s))
}

// review cameras for ?view=zone&z=... (App.jsx merges these into its zone views; {} unless the flag is on):
//   vh-pair  her cottage and the first new house together, from above the path   vh-row  the whole draft cluster
//   vh-front the first house, front three-quarter   vh-side  its gable window + flower box side
//   vh-<style id>  a front three-quarter close-up of that house (vh-terracotta-lantern, vh-dustyrose-laundry, ...)
export function villageHouseViews(search) {
  const spots = villageHouseSpots(search), s = spots[0]; if (!s) return {}
  const around = (sp) => { const c = Math.cos(sp.yaw), sn = Math.sin(sp.yaw); return (lx, lz) => onHouse(sp.near, sp.x + lx * c + lz * sn, sp.z - lx * sn + lz * c) }
  const at = around(s), mx = spots.reduce((a, p) => a + p.x, 0) / spots.length, mz = spots.reduce((a, p) => a + p.z, 0) / spots.length
  const v = {
    'vh-pair': { cam: onHouse(s.near, s.x * 0.45, 4.6), ch: 3.0, look: onHouse(s.near, s.x * 0.5, 0.3), lh: 0.2 },
    'vh-row': { cam: onHouse(s.near, mx + 4.2, mz + 2.6), ch: 3.4, look: onHouse(s.near, mx - 0.3, mz), lh: 0.2 },
    'vh-front': { cam: at(-0.75, 2.6), ch: 1.0, look: at(0.05, 0), lh: 0.55 },
    'vh-side': { cam: at(2.5, 0.9), ch: 0.95, look: at(0.1, 0), lh: 0.55 },
  }
  for (const sp of spots) { const a = around(sp), [cx, cz, ch] = sp.cam || [-1.1, 2.6, 1.05]; v['vh-' + sp.kind] = { cam: a(cx, cz), ch, look: a(0.05, 0), lh: 0.5 } }
  return v
}
