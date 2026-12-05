// The baker's two tables in the village square: a kneading table (floured top, rolling pin, flour sack) and a bread
// table (a woven basket of buns and loaves, a small price board). Plain three.js, one merged vertex-coloured mesh each,
// drawn like the square's bench (App.jsx). Local frame: x across the table, y up, +z towards the baker's side.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { R } from '../world.js'

// Kiko's size in the game (KT: a little taller than the player, shorter than Gonta); her tables are built for her
export const BAKER_SIZE = 1.46 // head top 0.53 against her 0.51 (KT; measured in the ?cast=all lineup)
export const TABLE_TOP = 0.095 * BAKER_SIZE // just under the baker's resting wrists, so her hands press down onto it
export const TABLE_GAP = 0.13 * BAKER_SIZE // table centre from the baker's spot: her belly clears the near edge, her hands still reach the top
export const TABLE_HW = 0.105 * BAKER_SIZE, TABLE_HD = 0.0575 * BAKER_SIZE // half width (across) and half depth (towards her) of the top, world units
export const TABLE_R = 0.08 * BAKER_SIZE / R // collider radius on the sphere (radians): the table, not the baker standing behind it
const W = 0.21, D = 0.115, T = 0.012, LEG = 0.014, TOP0 = 0.095 // tables are modelled at size 1, then scaled by BAKER_SIZE
const WOOD = '#a8744c', WOOD_D = '#6e4a33', WOOD_L = '#c08a5c'

// her spots in the square, as sqSpot (distance from the square's centre, bearing): kneading (behind the knead table),
// selling (behind the bread table, the far side of the chat spot) and front (out in front of the bread table, where she
// greets people; also where she rests at night). Checked against the tables and the neighbours' spots in
// tests/unit/bakery-layout.test.mjs.
// The market square (world/square.js): her red bakery stall stands at (2.55, 1.75), north of the well; she works
// out front of its counter and her two tables stand between her and the well.
export const BAKER_SPOTS = { oven: [1.88, 1.89], stall: [1.88, 1.61], front: [1.4, 1.75] }

/** both tables as { kind, n (centre), fwd (towards her), side } on the square side of her two work spots */
export function bakeryTables(oven, stall, sq) {
  return [['knead', oven], ['bread', stall]].map(([kind, at]) => {
    const { n, fwd } = tableSpot(at, sq, TABLE_GAP)
    return { kind, n, fwd, side: new THREE.Vector3().crossVectors(n, fwd).normalize() }
  })
}

/** a point dist world units from anchor towards toward, on the sphere; fwd (tangent) points back at the anchor */
export function tableSpot(anchor, toward, dist) {
  const a = anchor.clone().normalize(), t = toward.clone().normalize()
  const dir = t.clone().addScaledVector(a, -t.dot(a)).normalize(), ang = dist / R
  const n = a.clone().multiplyScalar(Math.cos(ang)).addScaledVector(dir, Math.sin(ang)).normalize()
  const fwd = a.clone().addScaledVector(n, -a.dot(n)).normalize()
  return { n, fwd }
}

function colored(g, hex) {
  const n = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex), a = new Float32Array(n.attributes.position.count * 3)
  for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i)
  n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.deleteAttribute('uv'); return n
}
const box = (w, h, d, x, y, z, hex, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return colored(g, hex) }
const blob = (rx, ry, rz, x, y, z, hex, seg = 12) => { const g = new THREE.SphereGeometry(1, seg, Math.max(6, seg * 0.6 | 0)); g.scale(rx, ry, rz); g.translate(x, y, z); return colored(g, hex) }
const cyl = (r0, r1, h, x, y, z, hex, seg = 14) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); g.translate(x, y, z); return colored(g, hex) }

// a slumped cloth flour sack: wide soft base, lumpy sides, a gathered neck tied with string and a folded-over mouth
function sack(x, y, z) {
  const g = new THREE.SphereGeometry(1, 18, 12), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i), w = p.getZ(i), h = (v + 1) / 2, a = Math.atan2(w, u)
    const bulge = 1 + 0.10 * Math.sin(a * 3 + 1.3) * Math.sin(h * Math.PI) + 0.05 * Math.sin(a * 5) * h
    const r = (0.024 - 0.012 * h * h) * bulge * (v < -0.6 ? 0.92 : 1) // narrows towards the neck, flat-ish base
    p.setXYZ(i, u * r, Math.max(v, -0.85) * 0.022 + 0.019, w * r * 0.9)
  }
  g.translate(x, y, z); const parts = [colored(g, '#e3d5b8')]
  parts.push(cyl(0.0085, 0.0105, 0.010, x, y + 0.045, z, '#e3d5b8', 12)) // gathered neck
  parts.push(cyl(0.0098, 0.0098, 0.0035, x, y + 0.041, z, '#9a6a3c', 12)) // string
  const lip = new THREE.TorusGeometry(0.0105, 0.003, 6, 14); lip.rotateX(Math.PI / 2); lip.translate(x, y + 0.050, z); parts.push(colored(lip, '#eadfc6')) // folded mouth
  parts.push(blob(0.0085, 0.003, 0.0085, x, y + 0.050, z, '#f7f2e8', 10)) // flour inside
  return mergeGeometries(parts)
}

// the shared table: plank top with a lighter edge strip, four legs and a low stretcher
function table(fitted) {
  const parts = [box(W, T, D, 0, TOP0 - T / 2, 0, WOOD)]
  for (const z of [-D / 2 + 0.004, D / 2 - 0.004]) parts.push(box(W + 0.002, T * 0.5, 0.008, 0, TOP0 - T * 0.75, z, WOOD_L))
  if (fitted) {
    parts.push(box(W-.008, TOP0-T-.008, D-.009, 0, (TOP0-T)/2, 0, WOOD_D))
    for (let i=0; i<5; i++) parts.push(box(W/5-.002, TOP0-T-.014, D-.005,
      (i-2)*W/5, (TOP0-T)/2, 0, i%2 ? WOOD : '#996741'))
    parts.push(box(W-.003, .01, D-.002, 0, .009, 0, WOOD_L))
    return parts
  }
  for (const x of [-W / 2 + 0.018, W / 2 - 0.018]) for (const z of [-D / 2 + 0.016, D / 2 - 0.016]) parts.push(box(LEG, TOP0 - T, LEG, x, (TOP0 - T) / 2, z, WOOD_D))
  for (const x of [-W / 2 + 0.018, W / 2 - 0.018]) parts.push(box(0.008, 0.008, D - 0.03, x, 0.03, 0, WOOD_D))
  return parts
}
const done = parts => { const g = mergeGeometries(parts); g.scale(BAKER_SIZE, BAKER_SIZE, BAKER_SIZE); g.computeVertexNormals(); g.computeBoundingBox(); return g }

/** kneading table: a floured patch on her side, a rolling pin, a small tied flour sack and a scatter of flour */
export function kneadTableGeo(fitted = false) {
  const y = TOP0, parts = table(fitted)
  parts.push(box(0.12, 0.0016, 0.07, -0.01, y + 0.0008, 0.012, '#f4ede0', 0.08)) // floured work patch
  for (const [x, z, r] of [[0.05, 0.03, 0.006], [-0.075, -0.015, 0.005], [0.03, -0.03, 0.004]]) parts.push(cyl(r, r, 0.001, x, y + 0.0006, z, '#efe6d6', 10))
  // rolling pin across the far edge, with handles
  const pin = cyl(0.0075, 0.0075, 0.085, 0, 0, 0, '#d9b07e', 14); pin.rotateZ(Math.PI / 2); pin.rotateY(0.25); pin.translate(-0.01, y + 0.0075, -0.034); parts.push(pin)
  for (const s of [-1, 1]) { const h = cyl(0.004, 0.004, 0.022, 0, 0, 0, '#b88a5a', 10); h.rotateZ(Math.PI / 2); h.translate(s * 0.053, 0, 0); h.rotateY(0.25); h.translate(-0.01, y + 0.0075, -0.034); parts.push(h) }
  // flour sack: a soft round sack with a tied neck and a folded rim, at the right end
  parts.push(sack(0.078, y, -0.01))
  return done(parts)
}

/** bread table: a woven basket heaped with buns and two loaves, and a small price board facing the square */
export function breadTableGeo(fitted = false) {
  const y = TOP0, parts = table(fitted)
  if(fitted) return done(parts)
  parts.push(box(0.15, 0.0014, 0.08, 0, y + 0.0007, 0.004, '#f2e6cf')) // cloth under the basket
  // basket: tapered woven wall (two tones in bands) and a rim
  for (let i = 0; i < 4; i++) parts.push(cyl(0.050 + i * 0.0025, 0.048 + i * 0.0025, 0.0072, 0, y + 0.004 + i * 0.0072, 0.004, i % 2 ? '#b98547' : '#c89a5a', 18))
  parts.push(cyl(0.0585, 0.0585, 0.0045, 0, y + 0.0325, 0.004, '#a87538', 18))
  // buns and loaves heaped in the basket (golden with lighter tops), two loaves leaning across
  for (const [x, z, s] of [[-0.022, -0.012, 1], [0.02, -0.014, 0.95], [-0.004, 0.018, 1.05], [0.028, 0.02, 0.9], [-0.03, 0.022, 0.92]]) {
    parts.push(blob(0.016 * s, 0.011 * s, 0.016 * s, x, y + 0.034 + 0.004 * s, z, '#d9984f', 10))
    parts.push(blob(0.010 * s, 0.004, 0.010 * s, x, y + 0.044 + 0.004 * s, z, '#eab673', 8))
  }
  for (const [x, ry] of [[-0.004, 0.5], [0.012, -0.35]]) { const l = blob(0.034, 0.012, 0.014, 0, 0, 0, '#c9843f', 12); l.rotateY(ry); l.rotateZ(0.12); l.translate(x, y + 0.05, -0.002); parts.push(l) }
  // price board: a little easel chalkboard at the square-side front corner, facing out
  parts.push(box(0.04, 0.032, 0.004, -0.075, y + 0.022, -0.04, '#3f4a3c', 0.2))
  parts.push(box(0.046, 0.004, 0.006, -0.075, y + 0.039, -0.04, WOOD_D, 0.2))
  parts.push(box(0.046, 0.004, 0.006, -0.075, y + 0.005, -0.04, WOOD_D, 0.2))
  parts.push(box(0.022, 0.003, 0.0045, -0.076, y + 0.026, -0.0425, '#f1ead8', 0.2)) // chalk line
  parts.push(box(0.014, 0.003, 0.0045, -0.078, y + 0.018, -0.0425, '#f1ead8', 0.2))
  return done(parts)
}

export function coolingRackGeo(){
  const parts=[]
  for(const z of [-.034,.034]) parts.push(box(.164,.007,.009,0,.004,z,WOOD_D))
  for(let i=-4;i<=4;i++) parts.push(box(.013,.005,.083,i*.018,.010,0,WOOD_L))
  for(const x of [-.047,0,.047]) for(const z of [-.019,.019]){
    parts.push(blob(.020,.013,.016,x,.024,z,'#d89345',10))
    parts.push(box(.018,.002,.003,x,.036,z,'#f3ce89',.28))
  }
  return done(parts)
}
