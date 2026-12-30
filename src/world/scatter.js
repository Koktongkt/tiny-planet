// Small, dependency-free scatter helpers shared by the vegetation and tree layers.
export function mulberry32(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** the id of the smallest region containing n (regions: [{ id, c: unit Vector3, r: angular radius }]), else 'default' */
export function regionOf(n, regions) {
  let best = 'default', br = Infinity
  for (const g of regions) if (g.r < br && n.angleTo(g.c) < g.r) { best = g.id; br = g.r }
  return best
}

// Drop one of each ten eligible placements after generation so surviving props keep their coordinates.
// A designed group can count locally while still occupying its old slots in the world.
export function thinWorldPlantings(items, eligible = () => true, ordinal = (_, index) => index) {
  let count = 0
  return items.filter(item => !eligible(item) || ordinal(item, ++count) % 10 !== 5)
}
