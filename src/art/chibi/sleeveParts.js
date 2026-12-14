import { LatheGeometry, Vector2 } from 'three'

// Build both halves from the same cut. Each result uses local bone coordinates.
export function sleeveParts(S, side, cut, colour, level) {
  const sign = side === 'L' ? -1 : 1
  const angle = sign * (S.armA + (cut.tilt ?? 0))
  const { long } = cut
  const len = long
    ? S['wr' + side].distanceTo(S['el' + side])
    : S['el' + side].distanceTo(S['sh' + side]) * cut.length
  const z = long ? S['wr' + side].z - S['el' + side].z : 0
  const parts = []
  function ring(rows, tint, ink = true) {
    const g = new LatheGeometry(
      rows.map(([r, y]) => new Vector2(r, y)),
      32,
    )
    if (long) {
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + z * Math.min(1, Math.max(0, -p.getY(i) / len)))
      g.computeVertexNormals()
    }
    parts.push([g.rotateZ(angle), tint, ink])
  }
  const band = (y, r, h, col, ink = false) =>
    ring(
      [
        [r - 0.002, y],
        [r, y + 0.0004],
        [r, y + h - 0.0004],
        [r - 0.002, y + h],
      ],
      col,
      ink,
    )
  if (long) {
    const r = S.ar[2] * 1.16,
      h = len * 0.29,
      end = -len - 0.003
    ring(
      [
        [r * 0.75, end + h - 0.005],
        [r * 1.04, end + h - 0.003],
        [r * 1.18, -len * 0.58],
        [r * 1.12, -len * 0.33],
        [S.ar[1] * 1.04, 0],
        [S.ar[1] * 0.82, 0.013],
        [0, 0.016],
      ],
      colour,
    )
    band(end, r, h, cut.cuff, true)
    band(end + h * 0.52, r + 0.0007, 0.0018 * level, cut.trim)
  } else {
    const r = S.ar[0] * cut.ease
    const cap = S.ar[0] * 1.05
    ring(
      [
        [S.ar[1] * 0.83, -len + 0.002],
        [r * 0.94, -len],
        [r, -len + 0.002],
        [r * 0.99, -len * 0.72],
        [r * 0.91, -len * 0.35],
        [S.ar[0] * 1.04, 0],
        [S.ar[0] * 0.9, cap * 0.51],
        [S.ar[0] * 0.56, cap * 0.83],
        [0, cap],
      ],
      colour,
    )
    band(-len + 0.004, r + 0.00035, 0.0016 * level, cut.trim)
  }
  return parts
}
