import { coverAt } from './shelter.js'
import { summit } from '../world/keeperTrail.js'
import { east } from '../world/harbourPlan.js'
import {trainField} from './spatial.js'
import { Vector3 } from 'three'
import { musicDistrict } from './music/districts.js'
import { beePan } from './bees.js'
import { canopyCover, meadowGrass, nightInsects, spillAt } from './habitats.js'
import { spatial } from './spatial.js'
import { marketCrowd } from './marketCrowd.js'
import {passenger,railTour,onTrestle} from '../world/railway.js'
import {railwayMix} from '../world/railLife.js'
// Where is she, acoustically? Reads existing world data (src/world.js) + globals the game already exposes
// (window.__player, window.__home, T/VIEW from common.jsx, VILLAGE_POS from world/village.js).
import { WATERFALL } from '../world/zoneLayout.js'
import { coastalWind, forestWind, wind } from '../world/wind.js'
import { ZONES, R, height, streamDir, streamNear, SEA_LAT } from '../world.js'
import { region } from '../world/regions.js'
import { OLD_WORLD } from '../world/flag.js'
import { T, VIEW, planetRef } from '../common.jsx'
import { beesAwake, humAt } from '../beefarm/rhythm.js'
import { VILLAGE_POS as VILLAGE, TRAIN } from '../world/village.js'
const c = (x) => x < 0 ? 0 : x > 1 ? 1 : x
const ang = (n, z) => Math.acos(Math.max(-1, Math.min(1, n.x * z.x + n.y * z.y + n.z * z.z)))
const near = (n, z, r, fall) => c(1 - Math.max(0, ang(n, z) - r) * R / fall) // 1 inside the zone, fading over `fall` world units
const _n = { x: 0, y: 1, z: 0 }
const direction = new Vector3(), shoreline = new Vector3()
const PEAK = OLD_WORLD ? null : region('peak') // (reworked planet only: Keepers' Peak and the southern sea)
// Camera and planet matrices are world-space. Convert the right axis once per audio tick.
const right = [0, 0, 0]
function cameraRight() {
  const a = window.__camera?.matrixWorld?.elements, b = planetRef.current?.matrixWorld?.elements
  if (!a || !b) return null
  for (let i = 0; i < 3; i++) right[i] = a[0]*b[i*4] + a[1]*b[i*4+1] + a[2]*b[i*4+2]
  return right
}
export function defaultListener() {
  const P = window.__player, H = window.__home, M = window.__museum, R = window.__scRide, L = window.__layout
  let n = P && P.n ? P.n : _n
  if (H && H.inside && L && L.homeN) n = L.homeN
  // where she is, for the score: her house (HOME.inside), the museum hall (museumC MU.inside), aboard the train, or out
  const house = !!(H && H.inside), museum = !!(M && M.inside), loc = house ? 'house' : museum ? 'museum' : (passenger.current?.mode==='riding'||R?.riding) ? 'train' : 'outdoor'
  return { n, wet:T.wet||0, phase: T.phase, sailing: !!P?.sailing, rowing: !!P?.rowing, sleeping: H?.pose?.kind === 'sleep', right: cameraRight(), mode: VIEW.mode, inside: house || museum, loc, night: T.night, season: T.season }
}
/** zone weights 0..1: bees (the bee farm's hum), river, lake (lake + harbour sea), forest, village, meadow, hill, peak (Keepers' Peak), sea (the
 *  southern shore), night */
export function zonesAt(L) {
  const u = direction.copy(L.n).normalize()
  const s = streamNear(u), bank = Math.max(0, s.d - s.half)
  const current = c(1 - bank / 2.6) ** 2, spill = spillAt(u,L.right)
  const river = Math.max(current,spill?.gain || 0)
  const lake = near(u, ZONES.lake, ZONES.lake.r * .95, 2.6) ** 1.5
  const harbour = near(u, ZONES.harbour, ZONES.harbour.r, 2.4)
  const falls = spatial(u, WATERFALL?.foot, L.right, R, 4.6)
  const riverPan = spill?.gain > current ? spill.pan : river ? spatial(u, streamDir(s.t), L.right, R).pan : 0
  const [x,y,z,force] = forestWind.value
  const gust = force ? spatial(u, {x,y,z}, L.right, R, 3.2) : null
  const canopy = OLD_WORLD ? 0 : canopyCover(u)
  const forest = Math.max(canopy, near(u, ZONES.forest, ZONES.forest.r, 2.5), near(u, ZONES.giant, ZONES.giant.r, 2))
  const village = near(u, VILLAGE, 0.1, 3)
  const field = OLD_WORLD ? near(u, ZONES.meadow, ZONES.meadow.r, 2.5) : meadowGrass(u)
  const meadow = Math.max(field, .7 * near(u, ZONES.terraces, ZONES.terraces.r, 2))
  const hill = c((height(u) - 0.12) / 0.7)
  // reworked planet: the Peak's summit (wind + birds) and the sea shore (surf), fading over 3 units; 0 under ?world=old
  const peak = PEAK ? near(u, PEAK, PEAK.r, 3) : 0
  const coast = (Math.asin(Math.max(-1, Math.min(1, u.y))) - SEA_LAT) * R
  const sea = OLD_WORLD ? 0 : c(1 - coast / 3) ** 1.5
  const surf = OLD_WORLD ? 0 : c(1 - Math.abs(coast) / 3) ** 1.5
  // Project onto the coast at the current longitude. Large surfaces retain
  // a broad centre image instead of following a single hard-panned point.
  if (surf) shoreline.set(u.x,0,u.z).setLength(Math.cos(SEA_LAT)).setY(Math.sin(SEA_LAT))
  const surfPan = surf ? .6 * spatial(u,shoreline,L.right,R).pan : 0
  const lakePan = lake ? .62 * spatial(u,ZONES.lake,L.right,R).pan : 0
  const dockPan = harbour ? .72 * spatial(u,east.n,L.right,R).pan : 0
  const cover = !L.inside && L.mode !== 'orbit' ? coverAt(u) : 0
  const court = peak ? near(u,summit,.73/R,.57) : 0
  // Stage C: rain 0..1 from the weather hooks (__T.kind / __T.rain; Codor), read defensively
  const rain = c(L.rain ?? (typeof T.rain === 'number' ? T.rain : T.kind === 'rain' ? 1 : 0))
  const night = c(L.night ?? T.night)
  // Stage C train: distance to the nearest car (TRAIN.cars, zones.jsx), speed from liveC's TS, riding from liveC's RIDE
  const tr = trainNear(u, L)
  const hives = OLD_WORLD ? 0 : humAt(u)
  const bees = hives * beesAwake({ night, dusk: L.dusk ?? T.dusk, rain })
  // Keep the original mix-based boundaries only on the old comparison map.
  const district = !OLD_WORLD ? musicDistrict(u) :
    near(u, ZONES.terraces, ZONES.terraces.r, 1) > .6 ? 'terraces' :
    near(u, ZONES.harbour, ZONES.harbour.r, 1.8) > .55 ? 'harbour' :
    near(u, VILLAGE, 2.5 / R, 1.7) > .5 || village > .7 ? 'village' :
    forest > .65 ? 'forest' : lake > .55 ? 'lake' : meadow > .65 ? 'meadow' : null
  return { region: district, harbour, surf, lakePan, surfPan, dockPan, cover, court, riverPan, falls: falls.gain ** 1.4, fallsPan: falls.pan,
    breeze: c(coastalWind.value), gust: gust ? c(gust.gain * force) : 0, gustPan: gust?.pan || 0,
    bees, beePan: bees ? beePan(u,L.right) : 0,
    ...marketCrowd(L, globalThis, VILLAGE, R, OLD_WORLD ? 0 : near(u, VILLAGE, 2.5 / R, 1.7), night, rain),
    river, lake, forest, canopy, village, meadow, hill, peak, sea, night, rain,
    ...nightInsects(u, L, night, rain, wind.time.value), ...tr }
}
/** {train 0..1 (1 within ~0.6 units, fading over 7), trainSpeed 0..1, riding} — L.train / L.trainSpeed / L.riding override */
export function trainNear(u, L = {}) {
  const w = typeof window !== 'undefined' ? window : {}, cars = L.cars || (TRAIN.cars || []), RIDE = w.__scRide, TS = w.__sc && w.__sc.TS
  const j=passenger.current
  const riding = L.riding ?? (j?j.mode==='riding':!!RIDE?.riding)
  const field=trainField(u,cars,L.right,R,riding)
  const service=j?railwayMix(railTour,j.time,L.night??T.night):null
  if(service && cars.length && field.train>0){
    let over=0
    for(const car of cars){
      const p=car?.position
      if(p && onTrestle(Math.atan2(p.x,p.z)))over++
    }
    service.rail.bridge=over/cars.length
  }
  return { trainPan:field.trainPan, train: L.train ?? field.train, trainSpeed: c(L.trainSpeed ?? (TS && typeof TS.speed === 'number' ? TS.speed : 0)), riding, ...service }
}
