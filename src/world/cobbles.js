// The market square's cobbles (drawn by world/Square.jsx as one instanced mesh; lazy, so not in the startup chunk).
import * as THREE from 'three'
import { R, place, distToCurve, pathDir } from '../world.js'
import { SQUARE_R, SQUARE_FADE, squareEdge, spot } from './square.js'

// The paving (drawn by Square.jsx as one instanced mesh): flat, soft-edged pale slabs like the stepping stones up to her
// door (props stepStone), on a jittered hex grid. Close-set inside the ragged edge, thinning out into the grass past it,
// so the square fades into the meadow instead of ending at a kerb.
const STONES = ['#f1e7df', '#ebddd3', '#f5eee6', '#e7d4cb', '#eee3d6'].map(c => new THREE.Color(c))
const STEP = 0.255 // grid spacing (world units) before jitter

/** the cobbles as { pos, q, sx, sy, sz, c }, deterministic (same layout every load) */
export function cobbleLayout() {
  let seed = 20261203; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const out = [], reach = SQUARE_R + SQUARE_FADE + 0.4
  for (let y = -reach; y <= reach; y += STEP * 0.87) {
    const row = Math.round((y + reach) / (STEP * 0.87))
    for (let x = -reach + (row % 2) * STEP / 2; x <= reach; x += STEP) {
      const jx = x + (rnd() - 0.5) * STEP * 0.3, jy = y + (rnd() - 0.5) * STEP * 0.3, d = Math.hypot(jx, jy)
      const keep = rnd(), sz = rnd(), tint = rnd(), yaw = rnd() * Math.PI * 2, squash = rnd() // drawn up front: the sequence never depends on what is kept
      if (d > reach) continue
      const n = spot(d, Math.atan2(jy, jx)), e = squareEdge(n)
      const p = d < e - 0.3 ? 0.93 : Math.pow(Math.max(0, Math.min(1, (e + 0.45 - d) / 0.75)), 1.6) // dense inside, thinning into the grass
      if (keep > p) continue
      if (distToCurve(n, pathDir, 300) * R < 0.3) continue // the main path keeps its own sand
      const big = d < e ? 1 : 0.8 // the strays out in the grass are a little smaller
      const r = (0.105 + sz * 0.02) * big, pl = place(n, -0.014, yaw)
      out.push({ pos: pl.pos, q: pl.q, sx: r, sy: 0.03, sz: r * (0.8 + squash * 0.15), c: STONES[Math.floor(tint * STONES.length)].clone().multiplyScalar(0.97 + squash * 0.05) })
    }
  }
  return out
}


// ---- solid tiled floor drafts (?tiles=grid|bond|rings|hex): white tiles laid edge to edge with thin joints, on the
// square's tangent plane (x east, y north, world units from the well). The rim stays ragged: whole tiles to just inside
// squareEdge, then a band where some are missing, so the floor still settles into the grass.
const TILE_WHITES = ['#f6f0e8', '#f1e9df', '#f8f3ec', '#efe5da', '#f3ece4'].map(c => new THREE.Color(c))
const GAP = 0.018 // the joint between tiles
const onPlane = (x, y) => spot(Math.hypot(x, y), Math.atan2(y, x))
/** tiles as { pos, q, sx, sy, sz, c } for one draft style; shape: 'rect' | 'hex' */
export function tileLayout(style = 'grid') {
  let seed = 7741; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const cand = [], reach = SQUARE_R + 0.5 // [x, y, angle (plane radians; tile local z along it), width, length]
  if (style === 'grid' || style === 'bond') {
    const w = style === 'grid' ? 0.24 : 0.3, l = style === 'grid' ? 0.24 : 0.15
    for (let j = -Math.ceil(reach / l); j <= Math.ceil(reach / l); j++) for (let i = -Math.ceil(reach / w) - 1; i <= Math.ceil(reach / w) + 1; i++)
      cand.push([(i + (style === 'bond' && j % 2 ? 0.5 : 0)) * w, j * l, Math.PI / 2, w, l])
  } else if (style === 'rings') {
    cand.push([0, 0, 0, 0, 0]) // (the well's slot: nothing; the first ring starts outside it)
    for (let r = 0.52; r < reach; r += 0.22) { const n = Math.max(8, Math.round(2 * Math.PI * r / 0.26)), w = 2 * Math.PI * r / n, off = rnd() * w
      for (let k = 0; k < n; k++) { const a = off / r + k * 2 * Math.PI / n; cand.push([Math.cos(a) * r, Math.sin(a) * r, a, w, 0.22]) } }
  } else { // hex: pointy-top hexagons, across-flats 0.24
    const f = 0.24, h = f * Math.sqrt(3) / 2
    for (let j = -Math.ceil(reach / h); j <= Math.ceil(reach / h); j++) for (let i = -Math.ceil(reach / f) - 1; i <= Math.ceil(reach / f) + 1; i++)
      cand.push([(i + (j % 2 ? 0.5 : 0)) * f, j * h, Math.PI / 2, f, f])
  }
  const out = []
  for (const [x, y, a, w, l] of cand) {
    const keep = rnd(), tint = rnd(), d = Math.hypot(x, y)
    if (!w || d > reach) continue
    const n = onPlane(x, y), e = squareEdge(n)
    if (d > e && keep > Math.pow(Math.max(0, 1 - (d - e) / 0.32), 1.3)) continue // whole floor inside the rim, a broken band past it
    if (distToCurve(n, pathDir, 300) * R < 0.28) continue
    const t = onPlane(x + Math.cos(a) * 0.01, y + Math.sin(a) * 0.01).sub(n), b = place(n, 0, 0).q // tile local z along plane angle a
    const x0 = new THREE.Vector3(1, 0, 0).applyQuaternion(b), z0 = new THREE.Vector3(0, 0, 1).applyQuaternion(b)
    const pl = place(n, -0.012, Math.atan2(t.dot(x0), t.dot(z0)))
    out.push({ pos: pl.pos, q: pl.q, sx: w - GAP, sy: 0.03, sz: l - GAP, c: TILE_WHITES[Math.floor(tint * TILE_WHITES.length)] })
  }
  return out
}

// ---- the worn rings draft (?tiles=worn): the rings, laid by hand and walked on for years. Tiles vary in size and
// joint, sit a little twisted, sunk or tilted, some cracked in two or gone (a tuft of grass in the hole); colours run
// cream to weathered grey with the odd stain, and pick up moss toward the rim, where they sink into the turf.
const WORN = ['#f4ede3', '#ece2d4', '#e4dccf', '#f1e6d3', '#dcd3c6'].map(c => new THREE.Color(c))
const MOSS = new THREE.Color('#aebb7a'), STAIN = new THREE.Color('#d9c39c')
/** { tiles, tufts }: tiles as tileLayout's; tufts as { pos, q, s } (grass in the joints and holes) */
export function wornLayout() {
  let seed = 90210; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const tiles = [], tufts = [], reach = SQUARE_R + 0.55, up = new THREE.Vector3(), ax = new THREE.Vector3(), tq = new THREE.Quaternion()
  const tuft = (x, y, s) => { const n = onPlane(x, y); tufts.push({ ...place(n, -0.01, rnd() * 6.28), s }) }
  for (let r = 0.52, ring = 0; r < reach; r += 0.22 + (rnd() - 0.5) * 0.02, ring++) {
    const n = Math.max(8, Math.round(2 * Math.PI * r / 0.26)), w = 2 * Math.PI * r / n, off = rnd() * w
    for (let k = 0; k < n; k++) {
      const v = Array.from({ length: 9 }, rnd) // drawn up front: the sequence never depends on what is kept
      const a = off / r + k * 2 * Math.PI / n + (v[0] - 0.5) * 0.012 / r * 0.8, rr = r + (v[1] - 0.5) * 0.024
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr, nn = onPlane(x, y), e = squareEdge(nn), edge = Math.max(0, Math.min(1, (rr - (e - 0.7)) / 0.8)) // 0 inside, 1 past the rim
      if (rr > e && v[2] > Math.pow(Math.max(0, 1 - (rr - e) / 0.35), 1.4)) { if (v[3] < 0.5 && rr < e + 0.35) tuft(x, y, 0.7 + v[4] * 0.5); continue }
      if (distToCurve(nn, pathDir, 300) * R < 0.28) continue
      if (v[2] < 0.025 + edge * 0.08) { tuft(x, y, 0.8 + v[4] * 0.6); continue } // a lost tile: grass in the hole
      const ww = w * (0.9 + v[5] * 0.08), ll = 0.22 * (0.88 + v[6] * 0.08), twist = (v[7] - 0.5) * 0.12
      let c = WORN[Math.floor(v[8] * WORN.length)].clone()
      if (v[4] < 0.12) c.lerp(STAIN, 0.35); c.lerp(MOSS, edge * edge * 0.55 * (0.4 + v[3] * 0.6)); c.multiplyScalar(0.96 + v[3] * 0.06)
      const sink = -0.012 - edge * 0.014 - v[3] * 0.004 // the outer tiles sit down into the turf
      const pieces = v[4] > 0.92 ? [[-0.26, 0.47], [0.25, 0.48]] : [[0, 1]] // cracked in two
      for (const [s, f] of pieces) {
        const t = onPlane(x + Math.cos(a) * 0.01, y + Math.sin(a) * 0.01).sub(nn), b = place(nn, 0, 0).q
        const x0 = new THREE.Vector3(1, 0, 0).applyQuaternion(b), z0 = new THREE.Vector3(0, 0, 1).applyQuaternion(b)
        const ta = a + Math.PI / 2 // along the ring
        const px = x + Math.cos(ta) * s * ww, py = y + Math.sin(ta) * s * ww, pn = onPlane(px, py)
        const pl = place(pn, sink, Math.atan2(t.dot(x0), t.dot(z0)) + twist + (pieces.length > 1 ? s * 0.15 : 0))
        up.copy(pn).normalize(); ax.set(rnd() - 0.5, 0, rnd() - 0.5).normalize().applyQuaternion(pl.q); tq.setFromAxisAngle(ax, (0.01 + edge * 0.05) * rnd()) // a little rocked
        pl.q.premultiply(tq)
        tiles.push({ pos: pl.pos, q: pl.q, sx: ww * f - 0.02, sy: 0.03, sz: ll, c })
      }
      if (edge > 0.3 && v[6] < edge * 0.45) tuft(x + Math.cos(a + 1.6) * ww * 0.5, y + Math.sin(a + 1.6) * ww * 0.5, 0.5 + v[5] * 0.4) // grass at the joints near the rim
      else if (v[6] < 0.04) tuft(x + Math.cos(a + 1.6) * ww * 0.5, y + Math.sin(a + 1.6) * ww * 0.5, 0.4) // the odd weed inside
    }
  }
  return { tiles, tufts }
}
