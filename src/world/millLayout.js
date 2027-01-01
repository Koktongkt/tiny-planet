// Frame at the working section of the river. +x is the terrace bank and +z is downstream.
import * as THREE from 'three'
import { dir, R, height, pathDir, BRIDGES, FARM_TRAIL, ZONES, around, zv } from '../world.js'
import { riverDir, riverLeft, RIVER_HALF } from './river.js'
import { WATER_DROP } from './shoreSetting.js'

const station = .262
const up = riverDir(station)
const bank = riverLeft(station)
const flow = bank.clone().cross(up).normalize()
export const millFrame = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(bank, up, flow))
const point = (across, along) => up.clone().multiplyScalar(R).addScaledVector(bank, across).addScaledVector(flow, along).normalize()
export const millSite = point(RIVER_HALF + .44, -.10)
export const FARM_TURN_OFF = { mill: .090, hut: .247 }
// Inverse of the tangent-plane projection used for the walkable paddy floors (local farm x/y to a unit normal).
const farmCentre = zv(ZONES.terraces)
export const farmPoint = (x, y) => around(farmCentre, Math.atan(ZONES.terraces.r * Math.hypot(x, y)), Math.atan2(y, x))
export const scarecrowSite = farmPoint(-.44, -.89)
export const scarecrowFacing = dir(.47,.70).projectOnPlane(scarecrowSite).normalize()
export const scarecrowWorkSpot = scarecrowSite.clone().addScaledVector(scarecrowFacing,.17/(R+height(scarecrowSite))).normalize()
// The sandy trail from the village road up to the ridge hut (RiceFarm draws it): 101 unit normals, road end first.
// Shared here so the startup scatter can keep plants off it.
export const HUT_TRAIL = (() => {
  const start = BRIDGES[0].t + FARM_TURN_OFF.hut
  const road = pathDir(start), along = pathDir(start + .001).sub(road).projectOnPlane(road).normalize()
  const inward = road.clone().cross(along).normalize(), aim = farmPoint(.10, -1.22)
  if (inward.dot(aim) < 0) inward.negate()
  const mouth = road.clone().addScaledVector(inward, .095 / R).normalize()
  const lead = mouth.clone().addScaledVector(inward, .12 / R).addScaledVector(along, .075 / R).normalize()
  return new THREE.CatmullRomCurve3([mouth, lead, aim, ...FARM_TRAIL.slice(15).map(p => farmPoint(p.x, p.y))])
    .getSpacedPoints(100).map(n => n.normalize())
})()
const hutMid = HUT_TRAIL.reduce((sum, p) => sum.add(p), new THREE.Vector3()).normalize()
const hutReach = Math.max(...HUT_TRAIL.map(p => p.angleTo(hutMid)))
// Within `clear` world units of the hut trail's centreline (it is .15 either side of it).
export function nearHutTrail(n, clear) {
  const length = n.length(), reach = clear / R
  if (n.dot(hutMid) < Math.cos(hutReach + reach) * length) return false
  const limit = Math.cos(reach) * length
  return HUT_TRAIL.some(p => p.dot(n) > limit)
}
export const millOrigin = millSite.clone().multiplyScalar(R + height(millSite) + .015)
export const wheelSite = point(.21,.09)

// The water sheds from each paddle as the exit phase wraps. Only the
// occasional heavier spill carries to the bank. Never replay missed beats.
export function paddleRelease(state, phase) {
  const crossed = phase < state.exitPhase
  state.exitPhase = phase
  if (!crossed) return false
  state.paddle = ((state.paddle || 0)+1)%13
  return state.paddle === 3 || state.paddle === 8 || state.paddle === 12
}
export const hubAboveWater = .265
export const wheelCentre = wheelSite.clone().multiplyScalar(R + height(wheelSite) - WATER_DROP - .012 + hubAboveWater)
  .sub(millOrigin).applyQuaternion(millFrame.clone().invert())
