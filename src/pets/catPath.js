// Breadth-first search over a 7.5 cm floor grid, used only when furniture blocks the straight way. The waypoints are
// kept (by catNav.js) until the goal moves, so the cat commits to one side of an obstacle instead of dithering.
// clear(x, z, tx, tz, r): is the straight floor line free for a body of radius r (home/state.js clearFloorLine).
// The first hop out of the start uses a thinner body: after a collision push the cat sits exactly at its own radius
// from a wall, which a full-radius check would call blocked.
const STEP = 0.075
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
const RADIUS = 0.045, START_R = 0.025, MAX_NODES = 2500

export function findCatPath(x, z, tx, tz, clear, radius = RADIUS) {
  const start = { x, z, i: 0, j: 0, prev: null }
  const queue = [start], visited = new Set(['0,0'])
  for (let k = 0; k < queue.length && k < MAX_NODES; k++) {
    const node = queue[k], r0 = node === start ? START_R : radius
    if (Math.hypot(node.x - tx, node.z - tz) < STEP * 2 && clear(node.x, node.z, tx, tz, r0)) {
      // walk back to the start, keeping only the corners (a waypoint is dropped when the line past it is clear)
      const path = [{ x: tx, z: tz }]
      for (let p = node; p.prev; p = p.prev) {
        const target = path[path.length - 1]
        if (!clear(p.prev.x, p.prev.z, target.x, target.z, p.prev === start ? START_R : radius)) path.push({ x: p.x, z: p.z })
      }
      return path // path.at(-1) is the next place to head for
    }
    for (const [di, dj] of STEPS) {
      const i = node.i + di, j = node.j + dj, key = i + ',' + j
      if (visited.has(key)) continue
      const nx = x + i * STEP, nz = z + j * STEP
      if (!clear(node.x, node.z, nx, nz, r0)) continue
      visited.add(key)
      queue.push({ x: nx, z: nz, i, j, prev: node })
    }
  }
  return []
}
