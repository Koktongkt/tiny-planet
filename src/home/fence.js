// Continuous yard boundaries in house-frame units. The gate chord is the only removable segment.
import { fenceRuns, yardGate, YARD } from './yard.js'
const RUNS = fenceRuns(), G = yardGate(), GATE = [G.a, G.b]
const CLOSED = [...RUNS, GATE]
export const PLAYER_RADIUS = 0.10
export const DOG_RADIUS = 0.065
const THICKNESS = 0.04
const sq = (x, z) => x*x + z*z
const cross = (a, b, c) => (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])
export function pointSegmentDistance(p, [a, b]) {
  const dx = b[0]-a[0], dz = b[1]-a[1]
  const t = Math.max(0, Math.min(1, ((p[0]-a[0])*dx+(p[1]-a[1])*dz)/sq(dx,dz)))
  return Math.hypot(p[0]-a[0]-t*dx, p[1]-a[1]-t*dz)
}
export function blocks(a, b, run, radius) {
  const [c,d] = run, start = pointSegmentDistance(a, run), end = pointSegmentDistance(b, run)
  const x = cross(c,d,a), y = cross(c,d,b)
  // Even a long frame/fast move cannot tunnel through a rail.
  if (x*y < 0 && cross(a,b,c)*cross(a,b,d) <= 0) return true
  if (start < radius && end >= start && x*y >= 0) return false // recover from an existing overlap
  const travel = [a,b]
  if (sq(a[0]-b[0],a[1]-b[1]) < 1e-16) return false
  return Math.min(start,end,pointSegmentDistance(c,travel),pointSegmentDistance(d,travel)) < radius
}
export function fenceBlocked(a,b,open,radius) {
  return (open ? RUNS : CLOSED).some(run => blocks(a,b,run,radius+THICKNESS))
}
export function gateOccupied(p,radius) { return pointSegmentDistance(p,GATE) < radius+THICKNESS+0.015 }
export function insideYard(p) { return CLOSED.every(([a,b]) => cross(a,b,p) <= 1e-8) }
// The actual gate chord midpoint and outward normal, not the ellipse's radial direction.
const mid = [(G.a[0]+G.b[0])/2,(G.a[1]+G.b[1])/2]
const dx = G.b[0]-G.a[0], dz = G.b[1]-G.a[1], len = Math.hypot(dx,dz)
export const GATE_POINTS = { in: [mid[0]+dz/len*0.32,mid[1]-dx/len*0.32], out: [mid[0]-dz/len*0.32,mid[1]+dx/len*0.32] }
// An expanded ring of waypoints lets Pip walk around the outside, even from the back of the cottage.
const f = YARD.fence
const RING = Array.from({length:32},(_,i) => [f.cx+(f.rx+0.38)*Math.sin(i*Math.PI/16),f.cz+(f.rz+0.38)*Math.cos(i*Math.PI/16)])
function outsideWaypoint(from,to) {
  if (!fenceBlocked(from,to,false,DOG_RADIUS)) return to
  // Dijkstra on the ring plus the destination; only use visible, collision-free edges.
  const nodes = [...RING,to], costs = nodes.map(()=>Infinity), first = nodes.map(()=>-1), used = new Set()
  const dist = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1])
  nodes.forEach((p,i)=>{ if (!fenceBlocked(from,p,false,DOG_RADIUS)) { costs[i]=dist(from,p); first[i]=i } })
  for (let n=0;n<nodes.length;n++) {
    let k=-1
    for (let i=0;i<nodes.length;i++) if (!used.has(i) && (k<0 || costs[i]<costs[k])) k=i
    if (k<0 || !Number.isFinite(costs[k])) break
    if (k===nodes.length-1) return nodes[first[k]]
    used.add(k)
    for (let i=0;i<nodes.length;i++) if (!used.has(i) && costs[k]+dist(nodes[k],nodes[i])<costs[i] && !fenceBlocked(nodes[k],nodes[i],false,DOG_RADIUS)) { costs[i]=costs[k]+dist(nodes[k],nodes[i]); first[i]=first[k] }
  }
  return from
}
export function dogYardWaypoint(from,to,open) {
  const inside = insideYard(from), destInside = insideYard(to)
  if (inside !== destInside) {
    const near = inside ? GATE_POINTS.in : GATE_POINTS.out, far = inside ? GATE_POINTS.out : GATE_POINTS.in
    if (open && !fenceBlocked(from,far,true,DOG_RADIUS)) return far
    return inside ? near : outsideWaypoint(from,near)
  }
  return inside ? to : outsideWaypoint(from,to)
}
