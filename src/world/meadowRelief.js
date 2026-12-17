import { Vector3, MathUtils } from 'three'
import { region, OPEN_PLOTS } from './regions.js'

// Keep terrain independent of meadowLayout, which calls world.height for placement.
const spec = region('meadow')
const centre = new Vector3(spec.x, spec.y, spec.z)
const north = new Vector3(0, 1, 0).projectOnPlane(centre).normalize()
const east = centre.clone().cross(north)
const plots = OPEN_PLOTS.map(({ lat, lon, r }) => ({
  n: new Vector3(Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)),
  r: r + .025,
}))
export const FIELD_RADIUS = .82
const southLimit = -.487 // leave the rail corridor clear
const reliefLimit = FIELD_RADIUS - .03
const reliefCos = Math.cos(reliefLimit)

// Effective angular distance for the terrain, ground tint and grass scatter.
// Edge distance increases as we approach the railway or a reserved plot.
export function fieldDistance(n, d) {
  if (d >= FIELD_RADIUS + .1) return d
  let edge = d
  for (const p of plots) {
    if (n.dot(p.n) > .88) edge = Math.max(edge, FIELD_RADIUS + p.r - p.n.angleTo(n))
  }
  return Math.max(edge, FIELD_RADIUS + southLimit - Math.asin(n.y))
}

// East, north, half-width, half-depth and rise in world units.
export const COMPASS_X=3.34, COMPASS_Y=-2.37
const hills = [
  [-.18,-3.74,2.69,1.63,-.132], [-5.23,4.06,1.86,1.65,.24],
  [3.52, 3.15, 3.95, 3.27, .62], [5.5, 1.32, 2.4, 2.35, .24],
  [-3.9, 2, 3.3, 3.55, .39], [-.9, .3, 2.95, 2.65, -.16],
  [-2.9, -3.8, 3.9, 2.4, .25], [3.4, -3.5, 3.4, 2.7, .18],
]
export function meadowRelief(n, R, base) {
  const dot = centre.dot(n)
  if (dot <= reliefCos) return 0
  // Ambient audio samples height with plain coordinates, including at the ridge.
  if (!n.isVector3) n = new Vector3(n.x, n.y, n.z)
  const d = Math.acos(Math.min(1, dot)), edge = fieldDistance(n, d)
  if (edge >= reliefLimit) return 0
  const k = d < 1e-6 ? R : R * d / Math.sin(d)
  const x = n.dot(east) * k, y = n.dot(north) * k
  let h = 0
  for (const [cx, cy, w, l, rise] of hills) {
    const q = ((x - cx) / w) ** 2 + ((y - cy) / l) ** 2
    if (q < 1) h += rise * (1 - q) ** 2
  }
  // Keep the family yard level, then blend the surrounding slope into the field.
  const apron = Math.hypot(Math.max(0, Math.abs(x - 3.57) - 1.65), Math.max(0, Math.abs(y - 2.72) - .58))
  // A small terrace under the rear laundry line and the two kitchen beds.
  // Feather only the outer slope, keeping the existing yard level.
  const garden = Math.hypot(Math.max(0,Math.abs(x-5.97)-.76), Math.max(0,Math.abs(y-3.53)-.72))
  const bed = MathUtils.smoothstep(1.12-garden,0,.74)
  const level = Math.max(MathUtils.smoothstep(2.36-apron,0,1.58), bed)
  h += (.93 - base - h) * level
  // Local crests leave the homestead terrace and road alone.
  const kite=((x-5.86)/1.12)**2+((y-1.23)/.81)**2
  if(kite<1) h+=.115*(1-kite)**2
  const ring=Math.hypot(x-COMPASS_X,y-COMPASS_Y)
  if(ring<2.07) h+=(.57-base-h)*(1-MathUtils.smoothstep(ring,.95,2.07))
  return h * MathUtils.smoothstep(reliefLimit - edge, 0, .16 - .12 * bed)
}
