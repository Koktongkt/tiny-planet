import { lookoutSeatN } from './peakLayout.js'
import { FIELD_RADIUS, fieldDistance, COMPASS_X, COMPASS_Y } from './meadowRelief.js'
// The meadow (KT, Dec 2026): a sea of tall sage-and-gold grass round the meadow's centre, one Dutch windmill on the rise
// north of the road facing the sea breeze, and a mown footpath across the field. Pure layout data (no React): App uses
// it at load for blockers and the scatter filters; world/MeadowField.jsx draws the grass and the mill.
import * as THREE from 'three'
import { R, ZONES, zv, height } from '../world.js'

// the meadow's frame: centre, uphill (north, toward the Peak) and east
export const MEADOW_C = zv(ZONES.meadow).normalize()
const NORTH = new THREE.Vector3(0, 1, 0).projectOnPlane(MEADOW_C).normalize(), EAST = MEADOW_C.clone().cross(NORTH).normalize()
/** the point d radians from the meadow's centre on bearing b (0 = north, uphill; PI / 2 = east) */
export const meadowAt = (d, b) => MEADOW_C.clone().multiplyScalar(Math.cos(d)).addScaledVector(NORTH.clone().multiplyScalar(Math.cos(b)).addScaledVector(EAST, Math.sin(b)), Math.sin(d)).normalize()
// the sea breeze blows up the slope, from the south coast toward the Peak (the grass bends this way; the mill faces into it)
export const WIND_DIR = NORTH.clone()
export const WIND_SIDE = MEADOW_C.clone().cross(WIND_DIR).normalize()

export const FIELD_R = FIELD_RADIUS // outer limit in radians, adjusted near the railway and reserved land
export const TREE_CLEAR_R = .69 // no trees inside this; the groves further out stand in the grass as islands
export const GRASS_H = 0.18 // the grass's height in world units: thigh-high on her (she is 0.43)
export const ROAD_VERGE = 0.225 // world units each side of the road kept short
// one windmill on the rise (props/items/windmill.js windmillDutch)
export const MILL = meadowAt(0.42, 0.78)
export function millYard(east,north,turn=0){
  const n=meadowAt(Math.hypot(east,north)/R,Math.atan2(east,north))
  return {n,fwd:WIND_DIR.clone().negate().projectOnPlane(n).normalize().applyAxisAngle(n,turn)}
}
export const MILL_HOME=millYard(5.52,3.27,.32), MILL_WELL=millYard(4.38,1.73,.14), MILL_TABLE={...millYard(2.24,2.33,-.14),hw:.38,hd:.14,what:'millTable'}
export const MILL_WALK = [[1.84,2.94],[2.28,2.79],[2.57,2.13],[2.91,1.91],[3.3,1.91],[3.62,2.1],[3.92,2.25],[4.23,2.41],[4.59,2.39]].map(([x,y]) => millYard(x,y).n)
// A fork in the compacted earth to the doorstep and workshop.
MILL_WALK.push(...[[.68,.92],[.49,.95],[.26,.939],[.02,.9],[-.19,.79],[-.22,.636],[.86,.78],[.945,.59]].map(([x,z])=>besideHome(x,z).n))
export function yardWear(n) {
  if (n.dot(MILL) < .93) return 0
  const distance = Math.min(distanceTo(n,MILL_WALK),distanceTo(n,approach))
  return .94 * (1 - THREE.MathUtils.smoothstep(distance, .092, .343))
}
// Measure the workshop from the cottage frame so the posts, rack and
// collision stay together on the curved hill. Offsets are world units.
function besideHome(x,z){
  const {n,fwd}=MILL_HOME
  const up=n.clone().addScaledVector(n.clone().cross(fwd),x/(R+height(n))).addScaledVector(fwd,z/(R+height(n))).normalize()
  return {n:up, fwd:fwd.clone().projectOnPlane(up).normalize()}
}
// Measure from the walls instead of clearing a circle beyond the eaves.
const homeRight=MILL_HOME.n.clone().cross(MILL_HOME.fwd)
const homeRadius=R+height(MILL_HOME.n)
export function cottageGrass(n){
  if(n.dot(MILL_HOME.n)<.98) return 1
  const edge=Math.max(Math.abs(n.dot(homeRight))*homeRadius-.62,Math.abs(n.dot(MILL_HOME.fwd))*homeRadius-.486)
  return edge<=0 ? 0 : .42+.58*THREE.MathUtils.smoothstep(edge,0,.18)
}
export const MILL_EQUIPMENT = [
  { ...besideHome(.96,.18), hw:.365, hd:.277, what:'flourRack' },
  { ...millYard(1.52,2.28,-.53), hw:.19, hd:.24, what:'grainCart' },
  { ...besideHome(1.43,.238), hw:.115, hd:.145, what:'millstone' },
  { ...besideHome(1.24,-.34), r:.122/R, what:'grainBarrel' },
]
// Face the open slope away from the worktable and cart.
export const MILL_BENCH = millYard(1.09,3.29,.52)
export const KITCHEN_BED = {...besideHome(-1.13,.42),hw:.322,hd:.157,what:'kitchenBed'}
export const WATERING_STOP=besideHome(-1.04,.79).n
export const LAUNDRY = {...besideHome(.01,-1.19),hw:.635,hd:.059,what:'laundry'}
export const HOMESTEAD = [
  KITCHEN_BED,
  {...besideHome(-1.08,-.064),hw:.29,hd:.15,what:'onionBed'},
  {...besideHome(-1.01,-.53),hw:.186,hd:.157,what:'gardening'},
  {...besideHome(.087,-.68),hw:.341,hd:.138,what:'firewood'},
  {...besideHome(-.448,-.682),r:.116/R,what:'chopping'},
  LAUNDRY,
  {...millYard(1.48,3.06),r:.129/R,what:'teaStump'},
]
MILL_WALK.push(...[[-.44,.828],[-.66,.86],[-.88,.85]].map(([x,z])=>besideHome(x,z).n),WATERING_STOP)
export const MILL_YARD_BLOCKERS=[
  ...HOMESTEAD,
  MILL_TABLE,
  {...MILL_HOME,hw:.71,hd:.54,what:'millCottage'},
  {n:MILL_WELL.n,r:.45/R,what:'millWell'},
  ...MILL_EQUIPMENT
]
export const MILL_R = 0.62 // its blocker: the thatch skirt's reach, in world units
// a mill's frame: up the normal, sails (+z) facing into the breeze (toward the sea)
export function millFrame(n = MILL) {
  const up = n.clone().normalize(), fwd = WIND_DIR.clone().negate().projectOnPlane(up).normalize(), x = up.clone().cross(fwd).normalize()
  return { pos: up.clone().multiplyScalar(R + height(up) - 0.02), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, fwd)) }
}
// Short, evenly spaced samples let the ground and grass share a soft edge.
// Use the strongest wear at forks so colour never doubles up at a junction.
function route(points){
  const curve=new THREE.CatmullRomCurve3(points.map(([x,y])=>millYard(x,y).n))
  return curve.getSpacedPoints(Math.ceil(curve.getLength()*R/.074)).map(n=>n.normalize())
}
export const MILL_APPROACH=route([[2.66,.71],[2.76,1.03],[2.77,1.4],[2.91,1.91]])
const wellPath=route([[4.23,2.41],[4.59,2.31],[4.87,2.1],[4.96,1.78]])
export const MEADOW_PATHS={
  kite:route([[2.77,1.4],[3.28,1.29],[3.91,1.06],[4.55,.95],[5.12,1.1],[5.56,1.23]]),
  descent:route([[.65,6.53],[.8,6.07],[1.27,5.48],[1.83,4.97],[2.14,4.38],[2.08,3.7],[1.84,2.94]]),
  ridge:route([[-1.04,1.02],[-1.25,1.53],[-2.09,1.86],[-2.67,2.56],[-3.42,2.91],[-4.1,3.34],[-4.86,3.48]]),
  hollow:route([[1.49,1.06],[1.87,.04],[1.87,-1.24],[1.55,-2.58],[.33,-3.63]])
}
const trails=Object.values(MEADOW_PATHS)
const approach=[...MILL_APPROACH,...wellPath]
function distanceTo(n,points){
  let nearest=0
  for(const p of points) nearest=Math.max(nearest,p.dot(n))
  return R*Math.sqrt(Math.max(0,2-2*nearest))
}
export function pathGrass(n){
  const earth=THREE.MathUtils.smoothstep(distanceTo(n,approach),.135,.348)
  let mown=1
  for(const path of trails){
    const d=distanceTo(n,path)
    if(d<.235)mown=Math.min(mown,.34+.66*THREE.MathUtils.smoothstep(d,.055,.235))
  }
  return Math.min(earth,mown)
}
// Only the posts are solid under the arrows.
export const COUNTRYSIDE=[
  {...millYard(2.35,1.34,-.69),r:.068/R,what:'millSign'},
  {...millYard(3.48,1.51,.23),r:.068/R,what:'kiteSign'},
  {...millYard(3.52,4.22,.13),hw:.383,hd:.187,what:'millHay'},
  {...millYard(-3.77,2.11,-.35),hw:.383,hd:.187,what:'ridgeHay'},
  {...millYard(-4.68,2.39,-.53),hw:.455,hd:.24,what:'oldCart'}
]
/** in the open heart of the field, where no tree stands */
export const inTreeClear = (n) => n.angleTo(MEADOW_C) < TREE_CLEAR_R || n.angleTo(MILL_HOME.n)*R < 1.42 || n.angleTo(KITE_STAKE)*R < .74
/** inside the field's circle (pad widens or narrows it, in radians) */
export const inField = (n, pad = 0) => fieldDistance(n,n.angleTo(MEADOW_C)) < FIELD_R + pad
/** under the tall grass: anywhere inside the field (its road verges and thinning rim included). No small plants here. */
export const underGrass = (n) => inField(n)

// ---- things to do in the meadow (KT, Dec 2026: clearings, fireflies, a kite, lying in the grass, the mill bench,
// critters). Layout only; world/MeadowLife.jsx draws them and hooks them into the game's prompts.

export const MILL_BENCH_BOX = { hw: 0.29, hd: 0.12 } // its blocker (the prop's footprint, as the square's benches)
/** soft hollows pressed into the grass, where she can lie down and watch the sky */
export const RIDGE_REST=millYard(-4.08,3.34).n
export const HOLLOWS = [meadowAt(.3,-.6), RIDGE_REST, meadowAt(.4,3.2)]
export const HOLLOW_R = 0.28 // world units of flattened grass
/** the kite's stake, on the rise east of the mill; the breeze carries the kite uphill (north) from here */
export const KITE_STAKE = millYard(5.79,1.28).n

// Slightly shorter grass in the view from the lookout. Feather both sides and
// ends so this still looks like continuous meadow from the road.
const acrossView = lookoutSeatN.clone().cross(MILL).normalize()
const alongView = acrossView.clone().cross(lookoutSeatN)
const viewLength = lookoutSeatN.angleTo(MILL) * R
export function lookoutGrassScale(n) {
  const side = Math.abs(n.dot(acrossView)) * R
  if (side >= 1.55) return 1
  const d = R * Math.atan2(n.dot(alongView), n.dot(lookoutSeatN))
  const end = Math.min(d + .6, viewLength - d)
  return 1 - .16 * THREE.MathUtils.smoothstep(end, 0, .85) * (1 - THREE.MathUtils.smoothstep(side, .52, 1.55))
}

// The compass occupies the former south-eastern hollow. Local +z points at the mill, so
// the broken pillars frame it without crossing either view corridor.
export const WIND_COMPASS=millYard(COMPASS_X,COMPASS_Y)
WIND_COMPASS.fwd=MILL.clone().projectOnPlane(WIND_COMPASS.n).normalize()
export const RIDGE_TREE=millYard(-5.23,4.06,-.58)
export const KITE_MAT=millYard(6.25,1.26,-.39)
export function compassSite(x,z){
  const {n,fwd}=WIND_COMPASS
  const up=n.clone().multiplyScalar(R+height(n)).addScaledVector(n.clone().cross(fwd),x).addScaledVector(fwd,z).normalize()
  return {n:up,fwd:fwd.clone().projectOnPlane(up).normalize()}
}
export const WIND_PILLARS=[[-.82,.33,1.73,'spire'],[.82,.24,1.14,'court']].map(([x,z,scale,kind],i)=>({
  ...compassSite(x,z),scale,kind,s:i?1:-1,angle:i?-.35:.23,r:.205*scale/R,what:'windPillar'
}))
export const DESTINATION_BLOCKERS=[...WIND_PILLARS,{n:RIDGE_TREE.n,r:.198/R,what:'ridgeTree'}]
