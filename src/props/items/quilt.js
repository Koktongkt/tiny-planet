// The only saved value is a signed amount of rumpling. Its sign is the
// side she left from in the bed's own coordinates. Zero means freshly made.
export function quiltState(home) {
  const n = home?.quilt
  return Number.isFinite(n) && Math.abs(n) <= 1 ? n : 0
}

export function afterSleep(before, side, full) {
  if (full == null) return before
  return side * Math.max(Math.abs(before), full ? 1 : .6)
}

export const columns = 32, rows = 28
const ease = (t, a, b) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

// One surface from skirt to skirt, including the rolled cream edge. Folding
// and smoothing change the same vertices, so a second cover is never needed.
export function drape(pos, tuck, fold, rumple, shake, breath = 0) {
  const open = fold * (1 - ease(tuck, .19, .86))
  const lift = ease(tuck, 0, .19)
  const roll = lift * (1 - ease(tuck, .76, 1))
  const amount = Math.abs(rumple)
  const sign = Math.sign(rumple)
  for (let j = 0; j <= rows; j++) {
    const v = Math.min(1, j / (rows - 2))
    const z = -.165 + .487 * v + .415 * open * (1 - v)
    const end = (1 - ease(z, .083 + roll * .17, .26 + roll * .058)) * (1 - .22 * ease(z, -.06, .02) * (1 - ease(z, .04, .1)))
    const hem = .009 * (1 - ease(j, 3, 5))
    const edge = .026 * (1 - ease(j, 0, 1)) * (1 - lift) + .023 * ease(j, rows - 4, rows - 2)
    const foot = Math.max(0, j - rows + 2) / 2
    for (let i = 0; i <= columns; i++) {
      const u = Math.max(-1, Math.min(1, (i - columns / 2) / 14))
      const skirt = Math.max(0, Math.abs(i - columns / 2) - 14) / 2
      const x = .24 * u
      const body = 1 - ease(Math.abs(x + .052), .037, .182)
      const ripple = .006 * Math.cos(x * 85) * body * (1 - body)
      const loft = lift * end * (1 + .045 * breath) * (body * (.142 + .041 * roll - .015 * ease(z, .012, .124)) + ripple)
      // A turned-down corner, two diagonal ridges and shorter gathering
      // near the exit. Pin the foot so the cloth stays inside the posts.
      const across = sign * u
      const near = ease(across, -.86, .86)
      const pull = amount * (1 - v) * (.048 + .154 * near + .025 * Math.sin(5 * across + 3 * v))
      const ridge = Math.cos(18 * v - 4 * across + .7 * Math.sin(5 * across))
      const bunch = amount * (1 - v) * (.36 + near * .64) * (.012 + .048 * ridge * ridge + .022 * Math.cos(9 * v + across))
      const puff = shake * (.025 + .05 * (1 - u * u)) * (1 - v)
      const height = .178 + hem - edge - .022 * ease(Math.abs(x), .21, .24) + loft + open * (.03 * Math.sin(Math.PI * v) + .02 * Math.sin(Math.PI * v) * Math.cos(5 * Math.PI * v))
      const drop = Math.max(skirt, foot)
      pos.setXYZ(j * (columns + 1) + i,
        x + .009 * u * skirt - rumple * .026 * (1 - u * u) * (1 - v),
        height + bunch + puff - drop * (.077 + .036 * amount * near * (1 - v)),
        z + pull + .008 * foot + (1 - open) * lift * body * .095 * (1 - ease(j, 0, 11)))
    }
  }
}
