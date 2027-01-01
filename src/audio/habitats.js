import { MathUtils } from 'three'
import { R, ZONES, zv } from '../world.js'
import { OLD_WORLD } from '../world/flag.js'
import { FIELD_RADIUS, fieldDistance } from '../world/meadowRelief.js'
import { MEADOW_C, MILL, MILL_HOME, millYard } from '../world/meadowLayout.js'
import { forestPoint } from '../world/forestGround.js'
import { farmPoint } from '../world/millLayout.js'
import { GROVE } from '../world/birchGrove.js'
import { GLADE } from '../world/gladeLayout.js'
import { ORCHARD } from '../world/orchardLayout.js'
import { heathPoint } from '../world/heatherLayout.js'
import { pt as beeFarmPoint } from '../beefarm/layout.js'
import { spatial } from './spatial.js'

// Match the thinning grass at the rim of MeadowField, including the cutouts
// for the railway and farm. This is independent of the score's district.
export function meadowGrass(n) {
  const d = fieldDistance(n, n.angleTo(MEADOW_C))
  if (d >= FIELD_RADIUS) return 0
  const field = 1 - MathUtils.smoothstep(d, FIELD_RADIUS * .84, FIELD_RADIUS)
  // Let the sails stand out in the mown yard. Tall stems remain audible beyond it.
  const yard = R * Math.min(n.angleTo(MILL), n.angleTo(MILL_HOME.n))
  return field * (.4 + .6 * MathUtils.smoothstep(yard, .75, 2))
}

// Small colonies in tall grass, on dry paddy banks and in the undergrowth.
// Range is in world units. Cull by dot product before projecting onto the camera.
const patch = (n, range, level) => ({ n, range, level, edge: Math.cos(range / R) })
const colonies = OLD_WORLD ? [
  patch(zv(ZONES.meadow), 3.2, .8), patch(zv(ZONES.forest), 3, .6), patch(zv(ZONES.terraces), 2, .7),
] : [
  patch(millYard(-.65, .54).n, 3.6, 1),
  patch(millYard(-3.85, 2.66).n, 3.2, .85),
  patch(millYard(4.72, .45).n, 3.5, .8),
  patch(millYard(2.45, -3.32).n, 3.6, .9),
  patch(millYard(-1.42, -4).n, 3, .82),
  patch(farmPoint(-.54, .14), 2.75, .87),
  patch(farmPoint(.71, -.68), 2.4, .72),
  patch(forestPoint(-2.75, -1.65, R), 3.1, .63),
  patch(forestPoint(1.2, -1.5, R), 3, .68),
  patch(forestPoint(-1.45, 2.4, R), 2.8, .55),
  patch(beeFarmPoint(-1, -.86), 2.35, .62),
  patch(GROVE, 2.45, .6), patch(GLADE, 2.1, .52), patch(ORCHARD, 2.45, .64),
  patch(heathPoint(-.62, -.62), 2.35, .54),
]

const silent = { insects: 0, insectsPan: 0 }
export function nightInsects(n, listener, night, rain) {
  if (listener.inside || listener.mode === 'orbit' || listener.sailing || listener.rowing ||
      listener.riding || (listener.loc && listener.loc !== 'outdoor')) return silent
  const activity = MathUtils.smoothstep(night, .22, .88) * (1 - MathUtils.smoothstep(rain, 0, .72))
  if (!activity) return silent

  // One voice at the strongest local level. Blend direction as she walks
  // between colonies, so two nearby patches never double the volume or snap sides.
  let peak = 0, weight = 0, side = 0
  for (const p of colonies) {
    if (n.dot(p.n) <= p.edge) continue
    const { gain, pan } = spatial(n, p.n, listener.right, R, p.range)
    const level = p.level * MathUtils.smoothstep(gain, 0, .9)
    peak = Math.max(peak, level)
    weight += level * level
    side += pan * level * level
  }
  return weight ? { insects: activity * peak, insectsPan: .65 * side / weight } : silent
}
