// The dunes on the sandy coast (KT, 28 December 2026: three places, far apart). Plain numbers without imports, because the walking
// height in world.js reads them at startup. sandyCoast.js holds the sand round them. Guide: docs/sandy-coast.md.
export const KX = 7.36 // world units in one radian of longitude at the waterline
// longitude, units inland, half length, half width, height, turn
export const DUNES = [
  [-1.423, 1.05, .95, .52, .34, .1], [-1.79, 1, .8, .45, .27, -.12], // the meadow station
  [.095, .95, .75, .4, .22, .1], // the village shore
  [2.618, 1, .85, .45, .27, -.1], [2.849, .9, .6, .36, .18, .15], // the forest shore
]
export const inland = lat => (lat + .804) * 10.4 // units from the waterline
/** how high a dune stands over the lawn here */
export function duneLift(lat, lon) {
  const y = inland(lat)
  let h = 0
  if (y > .4 && y < 1.7) for (const [at, mid, long, wide, high, turn] of DUNES) {
    const x = (lon - at) * KX, u = (x + (y - mid) * turn) / long, v = (y - mid - x * turn) / wide + .12 * Math.sin(2 * u), d = 1 - u * u - v * v
    if (d > 0) h += high * d * d
  }
  return h
}
