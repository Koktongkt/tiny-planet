// The cottage crown layout, shared by the yard prop and the instanced world trees.
// Each renderer supplies its own sphere resolution and outline material.
export function buildPuffCrown({ h, crown, seed, crownWidth = 1, crownHeight = 1 }, add) {
  const cy = h + crown * 0.7
  let index = 0
  function lobe(x, y, z, size, colour) {
    // Preserve the cottage recipe's seeded variation, including its operator order.
    const jitter = 0.88 + 0.24 * ((Math.sin(index++ * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1
    const r = crown * size * jitter
    add([r * crownWidth, r * crownHeight, r * crownWidth],
      [x * crownWidth, h + (y - h) * crownHeight, z * crownWidth], colour)
  }
  lobe(0, cy + crown * 0.25, 0, 0.78, 'leaf')
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + seed
    lobe(Math.sin(a) * crown * 0.78, cy - crown * 0.05, Math.cos(a) * crown * 0.78, 0.46, i % 2 ? 'leaf2' : 'leaf')
  }
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.6 + seed
    lobe(Math.sin(a) * crown * 0.5, cy + crown * 0.62, Math.cos(a) * crown * 0.5, 0.42, i % 2 ? 'leaf3' : 'leaf')
  }
  lobe(0, cy + crown * 0.98, 0, 0.36, 'leaf3')
}
