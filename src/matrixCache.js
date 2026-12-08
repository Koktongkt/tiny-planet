// Skip the local matrix rebuild for objects whose position, rotation and scale have not changed.
// three.js rebuilds every auto-updating object's matrix and world matrix on every frame. The planet holds about
// 6,300 objects and almost none of them move, so on phones that work alone took a large share of each frame.
// Here, updateMatrix() returns early when nothing changed and leaves matrixWorldNeedsUpdate alone, so
// updateMatrixWorld() also skips the world multiply. A moved parent still pushes `force` down to its
// children, so the result is the same as before.
export function installMatrixCache(Object3D) {
  const proto = Object3D.prototype
  if (proto.updateMatrix.__tpCached) return
  function updateMatrix() {
    const p = this.position, q = this.quaternion, s = this.scale
    let c = this.__mc
    if (c !== undefined && c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q._x && c[4] === q._y &&
        c[5] === q._z && c[6] === q._w && c[7] === s.x && c[8] === s.y && c[9] === s.z) return
    if (c === undefined) c = this.__mc = new Float64Array(10)
    c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w; c[7] = s.x; c[8] = s.y; c[9] = s.z
    this.matrix.compose(p, q, s)
    this.matrixWorldNeedsUpdate = true
  }
  updateMatrix.__tpCached = true
  proto.updateMatrix = updateMatrix
}
