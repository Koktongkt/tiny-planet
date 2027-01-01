// A wash behind the existing marks. Only area centres belong here, never individual drops.
import { BRIDGES, dir, DIG_SITE_POS, SEA_LAT, ZONES, zv } from '../world.js'
import { GROVE } from '../world/birchGrove.js'
import { ORCHARD } from '../world/orchardLayout.js'
import { GLADE } from '../world/gladeLayout.js'
import { HEATH } from '../world/heatherLayout.js'
import { PLACES as beaches } from '../world/sandyCoast.js'
import { BEACH_SOUTH, BEACH_WEST } from '../world/coastFinds.js'
import { riverDir } from '../world/river.js'
import { PLACES } from './places.js'

const areas = new Map(PLACES.map(p => [p.id, p.n]))
for (const [key, n] of Object.entries({
  grove: GROVE, orchard: ORCHARD, glade: GLADE, heather: HEATH, coast: dir(SEA_LAT, beaches.station[0]),
  coastVillage: dir(SEA_LAT, beaches.village[0]), coastForest: dir(SEA_LAT, beaches.forest[0]),
  coastSouth: dir(SEA_LAT, BEACH_SOUTH), coastWest: dir(SEA_LAT, BEACH_WEST),
  river: riverDir(.5), falls: riverDir(0), bridge: BRIDGES[0].c, ruins: DIG_SITE_POS(2), cliff: zv(ZONES.cliff).normalize()
})) areas.set(key, n)

export function areaCentre(key, home) {
  return key === 'garden' ? home : areas.get(key)
}

// If the place is over the horizon, light its side of the rim. Leave the globe's
// heading, player arrow, home pointer and place names in their existing positions.
export function paintArea(g, half, [x, y, z]) {
  const a = Math.atan2(y, x)
  g.save()
  g.translate(half, half)
  const r = Math.max(8, half * .18)
  const d = (z <= 0 ? 1 : Math.hypot(x, y)) * half
  const rim = d + r >= half
  g.beginPath()
  if (rim) g.arc(0, 0, half - 5, a - .22, a + .22)
  else {
    g.arc(x * half, y * half, r, 0, Math.PI * 2)
    g.fillStyle = 'rgba(255,236,139,.38)'
    g.fill()
  }
  g.lineCap = 'round'
  g.lineWidth = rim ? 8 : 4
  g.strokeStyle = '#507042'
  g.stroke()
  g.lineWidth = rim ? 5 : 2
  g.strokeStyle = '#ffeb8b'
  g.stroke()
  g.restore()
}
