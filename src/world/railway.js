import {dwellSeconds} from './railLife.js'
import {service} from './railMotion.js'
import {Vector3,Matrix4} from 'three'
import { gradeLine, halts, circuit } from './railReview.js'
// The coast railway (Stage C train): a ring round the planet at TRAIN_LAT, just above the shore. On the reworked planet
// it eases north round the head of the Harbour bay (no rails over open harbour water) and crosses the river once, on a
// plank trestle over its outlet valley; everywhere else it runs on the ground. Pure (no React): zones.jsx draws the
// rails, sleepers, trestle and train from it, the stations and systems/liveC.js put the platforms beside it.
// Positions along the ring are longitudes (the train schedule, systems/train.js, runs on lon), any lon wraps.
// Under ?world=old every function reduces to the frozen constant-latitude ring.
import { R, TRAIN_LAT, dir, height } from '../world.js'
import { OLD_WORLD } from './flag.js'
import { riverNear } from './river.js'

const TAU = Math.PI * 2
const wrap = (lon) => ((lon % TAU) + TAU) % TAU
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const dsst = (a, b, x) => { const t = (x - a) / (b - a); return t <= 0 || t >= 1 ? 0 : 6 * t * (1 - t) / (b - a) }

// The browser uses the finished five-stop line. Keep the original alignment
// available for the old world and standalone art tools without a browser.
const review = !!import.meta.env?.DEV && !OLD_WORLD && typeof location !== 'undefined'
  && ['nosave','enter'].every(k=>new URLSearchParams(location.search).has(k))
  && new URLSearchParams(location.search).get('view')==='zone'

const params=typeof location==='undefined'?null:new URLSearchParams(location.search)
export const liveRail=!!params && !OLD_WORLD && !(review && (params.has('railDraft')||params.has('railBefore')))
export const railDraft = liveRail || review && params.has('railDraft')
export const railEngineering = liveRail || railDraft && new URLSearchParams(location.search).has('engineering')
export const railTerrain = liveRail || railEngineering && new URLSearchParams(location.search).has('terrain')
// D retains its stack height. The earlier size studies remain available by query.
export const sizeOptions = [0,1,2,3].map(i=>({size:1+i*.2,width:1+i*.04,length:1+i*.2}))
export const longD = {size:1.6,width:1.30,length:1.92}
const step=liveRail ? null : railTerrain ? new URLSearchParams(location.search).get('sizeStep') : '0'
export const reviewScale = step===null ? longD : sizeOptions[Number(step)] ?? longD
export const useLongD = reviewScale===longD
export const halfGauge = useLongD ? .071*longD.width : .07
export const padOffset = useLongD ? .408 : railTerrain ? .358 : .31
export const bridgeEdge = useLongD ? .352 : railTerrain ? .282 : .27
export const crossingOffset = useLongD ? .39 : .31
export const bodyScale = railTerrain ? 1.20 : 1
export const railStudy = !liveRail && review && (railDraft || new URLSearchParams(location.search).has('railBefore'))
if(railStudy){
  const shots={
    loop:[5.86,-.65,-2.85,1.85,.59,0,.16,47],
    forest:[2.79,-.85,-2.66,1.57,.39,0,.23,45],
    meadow:[4.51,-1.24,-1.98,.74,.48,0,.29,43],
    ride:[2.87,1.34,.106,.465,-.9,.86,.26,64],
    field:[4.58,1.7,3.42,1.88,.52,0,.12,47],
    village:[5.94,-.8,-1.86,.85,.65,0,.32,46],
    lake:[.704,-1.05,-3.25,2.85,.37,.92,.05,51],
    netYard:[1.042,0,-1.65,3.68,0,-.65,0,48],
    coast:[3.72,-1.8,1.71,1.02,.45,0,.18,46],
    bridge:[1.57,-.7,-2.05,1.1,.55,0,.12,48],
  }
  const id=new URLSearchParams(location.search).get('shot')
  window.railSurvey=Object.hasOwn(shots,id)?shots[id]:shots.forest
}

function profile(lon,ease,study=railDraft){
  const w=wrap(lon)
  // Follow the woodland fringe, then the outside of the meadow's southern grass limit.
  // Reuse each easing derivative so both rails and the train follow the same heading.
  const inland=study ? .369*(ease(2.04,2.60,w)-ease(2.88,3.59,w))
    + .033*(ease(3.86,4.39,w)-ease(4.67,5.24,w)) : 0
  // Hold the shore platform straight. Rejoin the existing rack and trestle approach.
  const lake=study ? -.104*(ease(.20,.515,w)-ease(.77,1.015,w))
    : -.036*(ease(.48,.77,w)-ease(.82,.972,w))
  // Taper the inland shift beside the south edge of the village square.
  return inland -.045*(ease(5.55,5.86,w)-ease(6.11,6.28,w))
         + (ease===sst ? .072 : 0) + .023*(ease(.82,.99,w)-ease(2.24,2.49,w))
         + lake
         - .070*(ease(.99,1.168,w)-ease(1.333,1.50,w))
         + .020*(ease(1.333,1.50,w)-ease(1.76,2.025,w))
}
// Blend each transition over a short, symmetric window. Apply the same
// weights to the derivative so bogie headings follow the eased centreline.
function alignment(lon,ease){
  if(!railEngineering) return profile(lon,ease)
  let sum=0
  const spread=useLongD ? .034 : .004
  for(let i=-3;i<=3;i++)sum+=(4-Math.abs(i))*profile(lon+i*spread,ease)
  return sum/16
}
export const railLat = OLD_WORLD ? () => TRAIN_LAT : lon=>TRAIN_LAT+alignment(lon,sst)
const railSlope = OLD_WORLD ? () => 0 : lon=>alignment(lon,dsst)
/** unit vector of the rail centre line at `lon` */
export const railDir = (lon) => dir(railLat(lon), lon)
/** unit tangent of the ring at `lon`, eastward (the train's direction of travel) */
export function railTangent(lon) {
  const lat = railLat(lon), s = railSlope(lon), cl = Math.cos(lat), sl = Math.sin(lat), so = Math.sin(lon), co = Math.cos(lon)
  const x = cl * co - sl * so * s, y = cl * s, z = -cl * so - sl * co * s, L = Math.hypot(x, y, z) // d dir(railLat(lon), lon) / d lon
  return { x: x / L, y: y / L, z: z / L }
}
/** a point `off` world units across the track from the centre line (+ = left of travel, the north side) */
export function railPoint(lon, off) {
  if (OLD_WORLD) return dir(TRAIN_LAT + off / R, lon)
  const n = railDir(lon), t = railTangent(lon), sx = n.y * t.z - n.z * t.y, sy = n.z * t.x - n.x * t.z, sz = n.x * t.y - n.y * t.x // side = n x t
  return n.set(n.x + sx * off / R, n.y + sy * off / R, n.z + sz * off / R).normalize()
}
/** signed angular offset (rad) of n from the rail centre line, across the track (+ north); exact under ?world=old */
// Seeded scenery must sample the original exclusion belt even in preview mode.
export function seedRailOff(n) {
  if (!railDraft) return railOff(n)
  const lon=Math.atan2(n.x,n.z), lat=Math.asin(n.y/Math.hypot(n.x,n.y,n.z))
  return (lat-TRAIN_LAT-profile(lon,sst,false))/Math.hypot(1,profile(lon,dsst,false)/Math.cos(lat))
}
export function railOff(n) {
  const L = Math.sqrt(n.x * n.x + n.y * n.y + n.z * n.z), lat = Math.asin(Math.max(-1, Math.min(1, n.y / L))), lon = Math.atan2(n.x, n.z), d = lat - railLat(lon) // (zones.jsx latOf, exactly)
  if (OLD_WORLD) return d
  const g = railSlope(lon) / Math.cos(lat); return d / Math.sqrt(1 + g * g)
}

// the trestle: centred on the one stretch of rail over the river (riverNear d < half), spanning the water and its
// low banks out to where the ground rises back to the rails' level. Its deck runs straight between the ground heights
// at its two ends. null under ?world=old, and null if the rails don't cross the river exactly once (the unit test
// reports that; zones.jsx and the views then draw / aim at no trestle).
const BANK = 0.6 // world units of trestle beyond the water on each side
export const TRESTLE = OLD_WORLD ? null : (() => {
  // runs of rail over the river: a coarse walk (0.004 rad, ~0.03 world units: far narrower than the river), each edge
  // then refined by bisection to ~1e-5 rad
  const step = 0.004, q = { d: 9, u: 0, half: 0, side: 1 }, wetAt = (lon) => riverNear(railDir(lon), q).d < q.half, runs = []; let a = null
  const edge = (lo, hi) => { const w0 = wetAt(lo); for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2; if (wetAt(m) === w0) lo = m; else hi = m } return (lo + hi) / 2 }
  for (let lon = step; lon <= TAU; lon += step) { const wet = wetAt(lon); if (wet && a === null) a = edge(lon - step, lon); if (!wet && a !== null) { runs.push([a, edge(lon - step, lon)]); a = null } }
  if (a !== null) runs.push([a, TAU])
  if (runs.length !== 1) return null
  const [ra, rb] = runs[0], lonC = (ra + rb) / 2, w = (rb - ra) / 2 + BANK / (R * Math.cos(railLat(lonC)))
  const lon0 = lonC - w, lon1 = lonC + w
  return { runs, lon0, lon1, lonC, h0: height(railDir(lon0)), h1: height(railDir(lon1)) }
})()
/** is `lon` on the trestle? */
export const onTrestle = (lon) => { if (!TRESTLE) return false; const w = wrap(lon); return w > TRESTLE.lon0 && w < TRESTLE.lon1 }
/** the trestle deck's height at `lon` (inside the span) */
const rawDeck = (lon) => { const T = TRESTLE, k = (wrap(lon) - T.lon0) / (T.lon1 - T.lon0); return T.h0 + (T.h1 - T.h0) * k }
/** height (above R) the rails sit on at `lon`: the ground, or the trestle deck */
export const deckHeight = lon=>engineered ? engineered(lon) : rawDeck(lon)
export const railHeight = (lon) => engineered ? engineered(lon) : onTrestle(lon) ? rawDeck(lon) : height(railDir(lon))

// arc length round the ring (world units at radius R), so carriages keep their spacing on the detour
const AN = 4096, ARC = new Float64Array(AN + 1)
if (!OLD_WORLD) { let p = railDir(0); for (let i = 1; i <= AN; i++) { const q = railDir(i / AN * TAU); ARC[i] = ARC[i - 1] + p.angleTo(q) * R; p = q } }
/** the ring's length in world units */
export const RAIL_LEN = OLD_WORLD ? TAU * R * Math.cos(TRAIN_LAT) : ARC[AN]
const arcAt = (w) => { const f = w / TAU * AN, i = Math.min(AN - 1, Math.floor(f)); return ARC[i] + (ARC[i + 1] - ARC[i]) * (f - i) }
/** world units along the ring from lon a to lon b (a <= b, within one turn, no wrap past lon 0) */
export const railSpan = (a, b) => OLD_WORLD ? (b - a) * R * Math.cos(TRAIN_LAT) : arcAt(wrap(b)) - arcAt(wrap(a))
/** lon (in [0, 2pi)) of the point `s` world units along the ring from lon 0 */
export function lonAtArc(s) {
  if (OLD_WORLD) return wrap(s / (R * Math.cos(TRAIN_LAT)))
  s = ((s % RAIL_LEN) + RAIL_LEN) % RAIL_LEN; let lo = 0, hi = AN
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ARC[m] <= s) lo = m; else hi = m }
  return (lo + (s - ARC[lo]) / Math.max(1e-12, ARC[hi] - ARC[lo])) / AN * TAU
}
/** lon of the point `d` world units behind `lon` along the ring (keeps lon's turn count, so it can be < lon) */
export function railBehind(lon, d) {
  if (OLD_WORLD) return lon - d / (R * Math.cos(TRAIN_LAT))
  const w = wrap(lon), back = lonAtArc(arcAt(w) - d); let dl = w - back
  if (dl < -1e-6) dl += TAU // wrapped past lon 0
  return lon - Math.max(0, dl)
}

// Graded track profile shared by the train, station decks and terrain.
const engineered = railDraft && (()=>{
  const step=RAIL_LEN/AN
  const samples=Float64Array.from({length:AN},(_,i)=>{
    const l=lonAtArc(step*i)
    // Follow the woodland contour, with a shallow cut between level approaches.
    const cut=railTerrain ? .044*sst(2.92,3.06,l)*(1-sst(3.22,3.42,l)) : 0
    return onTrestle(l)?rawDeck(l):Math.max(...[-.12,0,.12].map(x=>height(railPoint(l,x))))-cut
  })
  // Flatten the boarding area at each stop before smoothing the transitions.
  for(const stop of halts){
    const centre=Math.round(arcAt(stop.lon)/step), radius=Math.ceil(.72/step)
    let high=-Infinity
    for(let j=centre-radius;j<=centre+radius;j++)high=Math.max(high,samples[j],height(railPoint(lonAtArc(j*step),stop.side*(padOffset+.16))))
    samples.fill(high,centre-radius,centre+radius+1)
  }
  const profile=gradeLine(samples,step,railEngineering ? .055 : .065)
  return lon=>{
    const f=arcAt(wrap(lon))/step, i=Math.floor(f)
    return profile[i%AN]+(profile[(i+1)%AN]-profile[i%AN])*(f-i)
  }
})()
export const travelActive=!liveRail && useLongD && new URLSearchParams(location.search).get('shot')==='travel'
export const passenger={current:null}
// The live service always exists. She is only on the train once she leaves the platform.
export const aboard=(journey=passenger.current)=>!!journey&&journey.mode!=='platform'
function routeSpeed(s){
  // Sample both ends of the chord so the locomotive brakes before the bend.
  const a=railTangent(lonAtArc(s-.38)), b=railTangent(lonAtArc(s+.38))
  const bend=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
  const incline=(railHeight(lonAtArc(s+.4))-railHeight(lonAtArc(s-.4)))/.8
  const bridge=sst(-1.2,0,s-arcAt(TRESTLE.lon0))*(1-sst(0,1.2,s-arcAt(TRESTLE.lon1)-1.76*reviewScale.length))
  return (1.18-.33*sst(.12,.55,bend)-incline*1.3)*(1-.29*bridge)
}
function timetable(){
  const lead=(railTerrain ? 2*.44-.137 : 1.32)*reviewScale.length
  const stops=halts.map(h=>(arcAt(h.lon)+lead)%RAIL_LEN)
  return useLongD ? service(stops,RAIL_LEN,s=>routeSpeed(s%RAIL_LEN),(liveRail||travelActive)?dwellSeconds:2.45) : circuit(stops,RAIL_LEN)
}
export const railTour=railDraft ? timetable() : null
export const tourActive=liveRail || travelActive || railDraft && new URLSearchParams(location.search).get('shot')==='loop'

// Tie the surface, loose chips and planted slopes to one section. Leave
// bridge footings and the naturally steep village wall exposed.
export function vergeHeight(l,x,n=railPoint(l,x)){
  const ground=height(n)
  if(!railTerrain || onTrestle(l))return ground
  const d=Math.abs(x), diff=railHeight(l)-ground
  const slope=1-sst(.13,.39,d)
  const fill=Math.min(.055,Math.max(0,diff-.012))*(1-sst(.064,.105,diff))
  const cut=Math.min(0,diff-.006)
  return ground+slope*(fill+cut)
}

export function gradeGround(geometry,normal){
  const p=geometry.attributes.position
  for(let i=0;i<p.count;i++){
    normal.fromBufferAttribute(p,i)
    const radius=normal.length()
    normal.divideScalar(radius)
    if(normal.y>-.09 || normal.y<-.75)continue
    const x=railOff(normal)*R
    if(Math.abs(x)>.39)continue
    const l=Math.atan2(normal.x,normal.z)
    const h=vergeHeight(l,x,normal)
    normal.multiplyScalar(radius+h-height(normal))
    p.setXYZ(i,normal.x,normal.y,normal.z)
  }
  geometry.computeVertexNormals()
}

// Place the rigid chassis on the chord through both outer axle contacts.
// Use the rail normal for roll, and let the chord carry the longitudinal grade.
const front=new Vector3(),rear=new Vector3(),along=new Vector3(),side=new Vector3(),up=new Vector3(),basis=new Matrix4()
export function axlePose(lon,engine,position,quaternion){
  const span=(engine ? .109 : .118)*longD.length
  const offset=span*R/(R+railHeight(lon)+.05)
  const a=railBehind(lon,-offset), b=railBehind(lon,offset)
  front.copy(railDir(a)).multiplyScalar(R+railHeight(a)+.05)
  rear.copy(railDir(b)).multiplyScalar(R+railHeight(b)+.05)
  position.copy(front).lerp(rear,.5)
  along.subVectors(front,rear).normalize()
  side.crossVectors(position,along).normalize()
  if(engine){
    const centre=railDir(lon).multiplyScalar(R+railHeight(lon)+.05)
    position.addScaledVector(side,.5*centre.sub(position).dot(side))
  }
  up.crossVectors(along,side)
  quaternion.setFromRotationMatrix(basis.makeBasis(side,up,along))
  position.addScaledVector(up,.005*longD.size)
}

// Stop at the front door of the panoramic lounge, coach 2.
export const exhaustHistory=useLongD && tourActive ? {
  tour:railTour,
  pose(t,p,q){axlePose(lonAtArc(railTour.position(t)),true,p,q)}
} : null
