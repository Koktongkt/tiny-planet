// Frame at the working section of the river. +x is the terrace bank and +z is downstream.
import * as THREE from 'three'
import { R, height } from '../world.js'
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
export const millOrigin = millSite.clone().multiplyScalar(R + height(millSite) + .015)
const wheelSite = point(.21,.09)
export const hubAboveWater = .265
export const wheelCentre = wheelSite.clone().multiplyScalar(R + height(wheelSite) - WATER_DROP - .012 + hubAboveWater)
  .sub(millOrigin).applyQuaternion(millFrame.clone().invert())
