// Shared helpers for the small nature sites between places (birch grove, apple orchard, toadstool glade, heather rocks). Pure layout,
// in the startup chunk through the blocker list, so keep it small.
import { Vector3 } from 'three'
import { R, place } from '../world.js'

export const HOME_S = 1.25 // room units to world units, like every prop
/** a site round `mid`: gives the direction x world units east and y world units north of its middle */
export const site = (mid) => {
  const north = new Vector3(0, 1, 0).projectOnPlane(mid).normalize(), east = north.clone().cross(mid).normalize()
  return (x, y) => mid.clone().addScaledVector(east, x / R).addScaledVector(north, y / R).normalize()
}
/** which way a piece placed at `n` with this turn faces, and its side */
export const axes = (n, spin) => { const { q } = place(n, 0, spin); return { side: new Vector3(1, 0, 0).applyQuaternion(q), fwd: new Vector3(0, 0, 1).applyQuaternion(q) } }
/** a box for the blocker list: half its width and half its depth in world units */
export const box = (n, spin, hw, hd, what) => ({ n, ...axes(n, spin), hw, hd, what })
/** a spot on a piece, x and z in the piece's own frame and `s` its size in world units */
export const inFrame = (t, x, z, s) => { const { q } = place(t.n, 0, t.spin); return t.n.clone().addScaledVector(new Vector3(x, 0, z).applyQuaternion(q), s / R).normalize() }
