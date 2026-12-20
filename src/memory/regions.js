import { Vector3 } from 'three'
import { HOME_DIR, MARKET_DIR, region } from '../world/regions.js'

// The simulation always owns the complete world. These bands only decide
// where to keep *extra* render storage. A live visibility gate always wins.
const direction = ({ lat, lon }) => new Vector3(
  Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon))
const anchor = (pt, radius = pt.r) => ({ n: direction(pt), radius })
const areas = {
  home: [anchor(HOME_DIR, .18)],
  village: [anchor(region('village'), .22), anchor(MARKET_DIR, .27)],
  agriculture: [anchor(region('terraces'), .24)],
  mountain: [anchor(region('peak'), .29), anchor(region('cliff'), .2)],
  meadow: [anchor(region('meadow'), .45), anchor(region('mills'))],
  forest: [anchor(region('forest'), .43), anchor(region('giant'))],
  lakeside: [anchor(region('lake')), anchor(region('ruins')), anchor(region('museum'), .19)],
  harbour: [anchor(region('harbour'), .48)],
}
export const areaNames = Object.keys(areas)
function gap(anchors, n) {
  let best = Infinity
  for (const point of anchors) best = Math.min(best, point.n.angleTo(n) - point.radius)
  return best
}

// Distance to the boundary, in radians. Overlapping regions can both be
// active. Hysteresis prevents a walk along a border from churning buffers.
export function readiness(distance, ahead, previous) {
  if (distance < (previous === 'active' ? .23 : .16)) return 'active'
  if (ahead || distance < (previous === 'prepared' ? .53 : .44)) return 'prepared'
  if (distance < (previous === 'dormant' ? 1.05 : 1.17)) return 'distant'
  return 'dormant'
}

export function nearDestination(n, id) {
  return !!areas[id] && gap(areas[id], n) < .35
}

export function createRegions() {
  const look = new Vector3(), goal = new Vector3()
  const bands = Object.fromEntries(areaNames.map(id => [id, 'prepared']))
  function update(position, heading, speed, target, camera, trainTo, sailing, overview) {
    const lead = Math.min(.78, Math.max(0, speed) * (sailing || trainTo ? .55 : .33))
    look.copy(position)
    if (heading && lead) look.addScaledVector(heading, lead).normalize()
    const hasGoal = target?.isVector3 && target.lengthSq() > 0
    if (hasGoal) goal.copy(target).normalize()
    for (const id of areaNames) {
      const points = areas[id]
      const ahead = trainTo === id || (id === 'harbour' && sailing) ||
        gap(points, look) < .4 || (hasGoal && gap(points, goal) < .27) ||
        (camera && gap(points, camera) < .26)
      bands[id] = overview ? 'active' : readiness(gap(points, position), ahead, bands[id])
    }
    return bands
  }
  return { bands, update, look }
}
