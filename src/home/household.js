import { ease } from './furniture.js'

export const lampPress = t => ease(t, .12, .43) * (1 - ease(t, .55, .83))
export const curtainPull = t => ease(t, .34, 1.13)
export const logLift = t => ease(t, .4, .94)
export const logPush = t => ease(t, 1.77, 2.34)
export const turnToFire = t => ease(t, 1, 1.63)
export const leafWave = t => t > 0 && t < 1.65 ? Math.sin(t * 10) * Math.exp(-t * 2.65) : 0

// Fold the vertical pleats towards the tie. The outer edge stays on the
// rail, with the lower hem trailing the pull and then settling.
export function curtainPoint(pos, index, u, v, side, open, sway) {
  const tuck = open * Math.sin(Math.PI * v)
  const width = (.221 - .145 * open) * (1 - .55 * tuck)
  const centre = .11 + .1 * open
  const phase = 8 * Math.PI * u
  const x = centre + (u - .5) * width + sway * v * v * .024
  const y = .45 - v * (.428 + .008 * Math.sin(phase) - .012 * open)
  const z = .085 + (.011 + .005 * open) * Math.cos(phase) + .018 * v * v - .014 * tuck
  pos.setXYZ(index, side * x, y, z)
}

export const fireHeat = (fuel, previous, dt) =>
  fuel <= 0 ? 0 : previous + (ease(fuel, 0, .22) * (.8 + .2 * fuel) - previous) * (1 - Math.exp(-3.6 * dt))
export const sunStrength = ({day, night, rain, kind}) =>
  Math.max(0, day - night) * (kind === 'cloudy' ? .55 : 1) * (1 - .96 * (rain || 0))
export const breeze = (t, open) => open * (.22 + .18 * Math.sin(t * .63)) * Math.sin(t * 1.9 + .45 * Math.sin(t))
