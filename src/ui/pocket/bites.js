// Where each bite lands, from the pixels that are left. Pure, so it is tested without a browser.
const BITES = 6, corners = [[1, -.8], [1, .5], [-.2, -1], [.9, -.1], [-1, -.7], [.3, 1]] // the side each bite comes from

/** `data` is RGBA of a size × size picture, `n` counts bites from 0, `whole` is the area before the first one. */
export function biteAt(data, size, n, whole = 0) {
  const [ux, uy] = corners[n % corners.length]
  let area = 0, best = -Infinity, edge = [size / 2, size / 2], sx = 0, sy = 0
  for (let i = 3, p = 0; i < data.length; i += 4, p++) if (data[i] > 60) {
    const x = p % size, y = p / size | 0, far = x * ux + y * uy
    area++; sx += x; sy += y; if (far > best) { best = far; edge = [x, y] }
  }
  whole ||= area
  const last = n >= BITES - 1 || area < whole * .1
  const mid = area ? [sx / area, sy / area] : edge, r = Math.sqrt(whole) * .31
  // one round mouthful a little in from the edge, with small teeth marks around its rim
  const dx = mid[0] - edge[0], dy = mid[1] - edge[1], d = Math.hypot(dx, dy) || 1, inward = Math.min(d, r * .35)
  const at = last ? mid : [edge[0] + dx / d * inward, edge[1] + dy / d * inward], circles = [[...at, r]]
  for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2; circles.push([at[0] + Math.cos(a) * r * .93, at[1] + Math.sin(a) * r * .93, r * .25]) }
  // crumbs take their colours from what was just bitten off
  const crumbs = []
  for (let k = 0; k < 24 && crumbs.length < 6; k++) {
    const a = k * 2.4, far = r * (.15 + k % 5 * .16), x = Math.round(at[0] + Math.cos(a) * far), y = Math.round(at[1] + Math.sin(a) * far), i = (y * size + x) * 4
    if (x >= 0 && y >= 0 && x < size && y < size && data[i + 3] > 200 && data[i] + data[i + 1] + data[i + 2] > 260) crumbs.push(`rgb(${data[i]},${data[i + 1]},${data[i + 2]})`)
  }
  return { area, last, at, circles, crumbs }
}

/** Clears the loose slivers a bite leaves behind, so what is left stays one piece. True when something was cleared. */
export function tidy(data, size) {
  const seen = new Uint8Array(size * size), stack = new Int32Array(size * size), pieces = []
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || data[start * 4 + 3] <= 60) continue
    const piece = []; let n = 0; stack[n++] = start; seen[start] = 1
    while (n) {
      const p = stack[--n], x = p % size; piece.push(p)
      for (const q of [x && p - 1, x < size - 1 && p + 1, p - size, p + size]) if (q > 0 && q < seen.length && !seen[q] && data[q * 4 + 3] > 60) { seen[q] = 1; stack[n++] = q }
    }
    pieces.push(piece)
  }
  if (pieces.length < 2) return false
  const most = Math.max(...pieces.map(p => p.length))
  for (const piece of pieces) if (piece.length < most * .3) for (const p of piece) data[p * 4 + 3] = 0
  return true
}
