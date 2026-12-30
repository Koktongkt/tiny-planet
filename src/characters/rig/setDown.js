// A fishing rod put down for a moment (docs/characters/village-moments.md). It stays where it was laid on the boards while
// its owner turns round to show something, and is in their hand again when the moment is over. The same goes for the
// things that stand beside them. Both hang from the rig, so each frame undoes what the body has done since.
import { Matrix4, Quaternion, Vector3 } from 'three'

const _m = new Matrix4(), _p = new Vector3(), _q = new Quaternion(), _s = new Vector3()
/** Returns keep(object, down, from, u). While `down`, the object goes (u: 0 to 1) to the place that `from` names, a matrix
 * in some object's space as it was at the start, and stays there. Without `down` it lets go: the owner places it again. */
export function setDown() {
  let at = null, start = null
  return (o, down, from, u = 1) => {
    if (!down) { at = null; return false }
    o.parent.updateWorldMatrix(true, false)
    if (!at) {
      at = new Matrix4().multiplyMatrices(from.space.matrixWorld, from.local)
      start = _m.multiplyMatrices(o.parent.matrixWorld, o.matrix.compose(o.position, o.quaternion, o.scale)).clone()
    }
    _m.copy(o.parent.matrixWorld).invert()
    if (u < 1) { _m.multiply(start).decompose(_p, _q, _s); _m.copy(o.parent.matrixWorld).invert() }
    _m.multiply(at).decompose(o.position, o.quaternion, o.scale)
    if (u < 1) { o.position.lerpVectors(_p, o.position, u); o.quaternion.slerpQuaternions(_q, o.quaternion, u) }
    return true
  }
}
