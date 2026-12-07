// Tap-to-walk routes in her house (pure; unit-tested). A tap used to send her in a straight line and let the collision
// push-out slide her along whatever was in the way, so a tap past the table could leave her pushing into it for ever.
// Now: a grid over the room floor (`free(x, z)` = is this spot clear for her body), a shortest route over it (8-way,
// no corner cutting), then the route pulled tight (drop every corner she can see past), so she walks a few straight
// legs round the furniture. A tap where she can't stand (on the table, in a wall) goes to the nearest floor she can
// reach instead, so the marker shows where she will really end up.

/** grid over [x0, x1] x [z0, z1] at `cell`: { nx, nz, free: Uint8Array, at(i, j) -> [x, z], cellOf(x, z) -> [i, j] } */
export function makeGrid(free, { x0, x1, z0, z1, cell }) {
  const nx = Math.floor((x1 - x0) / cell) + 1, nz = Math.floor((z1 - z0) / cell) + 1, F = new Uint8Array(nx * nz)
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) F[j * nx + i] = free(x0 + i * cell, z0 + j * cell) ? 1 : 0
  const cellOf = (x, z) => [Math.min(nx - 1, Math.max(0, Math.round((x - x0) / cell))), Math.min(nz - 1, Math.max(0, Math.round((z - z0) / cell)))]
  return { nx, nz, free: F, cell, at: (i, j) => [x0 + i * cell, z0 + j * cell], cellOf }
}

const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]]

/** shortest route over the grid from (sx, sz) toward (gx, gz). Returns { points: [[x, z]...] (start excluded, goal or the
 *  nearest reachable spot last), snapped: true if the goal itself couldn't be reached }, or null if she can't move at all.
 *  Dijkstra over every reachable cell (a room is a few thousand cells), so "nearest reachable" comes for free. */
export function route(grid, sx, sz, gx, gz) {
  const { nx, nz, free } = grid, N = nx * nz, [si, sj] = grid.cellOf(sx, sz), s = sj * nx + si
  const dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), heap = [s]; dist[s] = 0
  const up = (k) => { while (k > 0) { const p = (k - 1) >> 1; if (dist[heap[p]] <= dist[heap[k]]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p } }
  const down = (k) => { for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && dist[heap[l]] < dist[heap[m]]) m = l; if (r < heap.length && dist[heap[r]] < dist[heap[m]]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m } }
  const done = new Uint8Array(N)
  while (heap.length) {
    const c = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; down(0) }
    if (done[c]) continue; done[c] = 1
    const ci = c % nx, cj = (c / nx) | 0
    for (const [di, dj, w] of NB) {
      const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= nx || j >= nz) continue
      const n = j * nx + i; if (!free[n] || done[n]) continue
      if (di && dj && (!free[cj * nx + i] || !free[j * nx + ci])) continue // no cutting a corner of something solid
      const d = dist[c] + w; if (d < dist[n]) { dist[n] = d; prev[n] = c; heap.push(n); up(heap.length - 1) }
    }
  }
  // the goal cell if she can reach it, else the reachable cell closest to the goal (ties: the shorter walk)
  const [gi, gj] = grid.cellOf(gx, gz); let end = gj * nx + gi, snapped = false
  if (!done[end] || !free[end]) {
    snapped = true; let best = Infinity; end = -1
    for (let n = 0; n < N; n++) { if (!done[n] || (!free[n] && n !== s)) continue; const [x, z] = grid.at(n % nx, (n / nx) | 0), d = Math.hypot(x - gx, z - gz) + dist[n] * 1e-4; if (d < best) { best = d; end = n } }
    if (end < 0) return null
  }
  const cells = []; for (let n = end; n !== -1 && n !== s; n = prev[n]) cells.push(n); cells.reverse()
  const points = cells.map(n => grid.at(n % nx, (n / nx) | 0))
  if (!snapped && points.length) points[points.length - 1] = [gx, gz] // land exactly where tapped
  return { points, snapped }
}

/** pull the route tight: from each point, jump to the furthest later point she can walk to in a straight line */
export function pull(sx, sz, points, clear) {
  const out = []; let ax = sx, az = sz, k = 0
  while (k < points.length) {
    let far = k; for (let m = points.length - 1; m > k; m--) if (clear(ax, az, points[m][0], points[m][1])) { far = m; break }
    out.push(points[far]); [ax, az] = points[far]; k = far + 1
  }
  return out
}

/** the whole thing: waypoints from (sx, sz) toward the tap, or null; `snapped` when the tap was moved to reachable floor */
export function planWalk(sx, sz, gx, gz, { free, clear, bounds }) {
  if (clear(sx, sz, gx, gz) && free(gx, gz)) return { points: [[gx, gz]], snapped: false } // nothing in the way: straight there
  const grid = makeGrid(free, bounds), [si, sj] = grid.cellOf(sx, sz); grid.free[sj * grid.nx + si] = 1 // she may always leave where she stands
  const r = route(grid, sx, sz, gx, gz); if (!r || !r.points.length) return null
  return { points: pull(sx, sz, r.points, clear), snapped: r.snapped }
}
