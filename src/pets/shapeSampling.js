import { Vector3 } from 'three'

// Sample each immutable shape millions of times when generating the mesh.
// Bind the dimensions once. Keep the original division order for exact vertices.
export function ellipsoid([[cx, cy, cz], [rx, ry, rz]]) {
  const scale = Math.min(rx, ry, rz)
  return (x, y, z) => {
    const a = (x - cx) / rx, b = (y - cy) / ry, d = (z - cz) / rz
    return (Math.sqrt(a * a + b * b + d * d) - 1) * scale
  }
}

export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }

// Each ear is a rounded cone along local +y. Its two end spheres and the
// entire cone fit inside one sphere. Beyond the smooth join, skip the cone.
function earDistance({ h, r1, r2, flat }, inverse) {
  const b = (r1 - r2) / h, a = Math.sqrt(1 - b * b)
  const centre = (h + r2 - r1) / 2, radius = r1 + centre
  const p = new Vector3()
  return (x, y, z, limit) => {
    p.set(x, y, z).applyMatrix4(inverse)
    const depth = p.z / flat, dy = p.y - centre, reach = radius + limit / flat + 1e-9
    if (reach < 0 || p.x * p.x + dy * dy + depth * depth > reach * reach) return Infinity
    const q = Math.hypot(p.x, depth), k = -b * q + a * p.y
    if (k < 0) return (Math.hypot(q, p.y) - r1) * flat
    if (k > a * h) return (Math.hypot(q, p.y - h) - r2) * flat
    return (a * q + b * p.y - r1) * flat
  }
}

export function headField(shape, inverse) {
  const skull = ellipsoid(shape.skull), jowl = ellipsoid(shape.jowl)
  const cheek = ellipsoid(shape.cheek || shape.tuft), width = shape.kC ?? shape.kT
  const muzzle = ellipsoid(shape.muzzle), chin = ellipsoid(shape.chin)
  const [left, right] = inverse.map(matrix => earDistance(shape.ear, matrix))
  return (x, y, z) => {
    let d = smin(skull(x, y, z), jowl(x, y, z), shape.kJ)
    // The nearer of two mirrored ellipsoids is on the same side as x.
    d = smin(d, cheek(Math.abs(x), y, z), width)
    d = smin(d, muzzle(x, y, z), shape.kM)
    d = smin(d, chin(x, y, z), shape.kCh)
    const limit = d + shape.kE
    return smin(d, Math.min(left(x, y, z, limit), right(x, y, z, limit)), shape.kE)
  }
}

export function legField(root, hindScale = 1) {
  const [rx, ry, rz] = root.r
  const front = ellipsoid([[root.front[0], root.y, root.front[1]], root.r])
  const hind = ellipsoid([[root.hind[0], root.y, root.hind[1]], [rx * hindScale, ry, rz * hindScale]])
  return (x, y, z) => Math.min(9, front(Math.abs(x), y, z), hind(Math.abs(x), y, z))
}

// Pet fields are 1-Lipschitz. Each ellipsoid uses its smallest radius,
// each ear uses its compressed axis and the smooth joins preserve the bound.
// Advance along the original grid, skipping evaluations only where the
// distance excludes a crossing. Repeated addition keeps the bracket exact.
export const hitOf = sdf => (origin, direction, start, end, step = 0.01) => {
  const [x, y, z] = origin, [dx, dy, dz] = direction
  const at = t => sdf(x + dx * t, y + dy * t, z + dz * t)
  const advance = 0.99 / Math.hypot(dx, dy, dz)
  let prev = start, value = at(start)
  for (let t = start + step; t <= end; t += step) {
    const limit = prev + Math.abs(value) * advance
    while (t < limit && t <= end) { prev = t; t += step }
    if (t > end) break
    const next = at(t)
    if (Math.sign(next) !== Math.sign(value)) {
      let a = prev, b = t
      for (let n = 0; n < 20; n++) {
        const mid = (a + b) / 2
        if (Math.sign(at(mid)) === Math.sign(value)) a = mid
        else b = mid
      }
      return (a + b) / 2
    }
    prev = t
    value = next
  }
  return null
}

// Only the isolated title renderer defers its visiting cat. In the game and
// studios prepare the shared template at module load, before first use.
export function catTemplate(create, root = globalThis.document?.documentElement) {
  let template = root?.hasAttribute?.('data-title-garden') ? null : create()
  return () => template ??= create()
}
