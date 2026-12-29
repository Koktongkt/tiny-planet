// Where she can fish: any water in reach, from the bank, a pier or a boat. Never pull a rowboat to a shore pickup.
import {Vector3} from 'three'
import {height,R,waterAt,SEA_W,HARB_W,LAKE_W,seaDepth,ZONES,zv} from '../world.js'
import {WATERFALL} from '../world/zoneLayout.js'
import {beacon} from '../world/harbourPlan.js'
import {WATER_DROP} from '../world/shoreSetting.js'
import {riverNear} from '../world/river.js'
import {lake,atRest} from '../world/lakeRide.js'
import {pierLevel} from '../world/walkDeck.js'
import {vessel} from '../world/boatTurn.js'
import {openWater,forgetScenery} from '../world/fishingScenery.js'

const probe=new Vector3(),aimed=new Vector3(),harbour=zv(ZONES.harbour)
const onLake=n=>n.dot(lake)>Math.cos(ZONES.lake.r*1.12)&&height(n)<LAKE_W-.065
/** The water at a point: which fish live there and how high its surface is. Null on land and where it is too shallow. */
export function waterHere(n){
  if(onLake(n))return {zone:'lake',level:LAKE_W}
  if(WATERFALL&&n.dot(WATERFALL.foot)>Math.cos(WATERFALL.poolR*.93)&&height(n)<height(WATERFALL.foot)+.012)return {zone:'falls',level:height(WATERFALL.foot)+.012}
  const deep=seaDepth(n)
  if(deep>.075)return {zone:n.dot(beacon.n)>Math.cos(3.1/R)?'rocks':'coast',level:SEA_W}
  if(deep>0)return null
  if(n.angleTo(harbour)<ZONES.harbour.r*1.2&&height(n)<HARB_W-.05&&waterAt(n))return {zone:'harbour',level:HARB_W}
  const r=riverNear(n)
  return r.d<=r.half-.06&&waterAt(n)?{zone:'river',level:height(n)-.012}:null
}
export const surfaceOf=water=>R+water.level-WATER_DROP+.005
/** The cast that lands at `n` for someone standing at `stand`, or null when that is not water they may fish. */
export function castAt(p,n){
  let water=waterHere(n),site
  if(p.rowing){if(water?.zone!=='lake')return null;site='rowboat'}
  else if(p.sailing){if(seaDepth(n)<.14)return null;water={zone:'sea',level:SEA_W};site='skiff'}
  else if(!water)return null
  else site={lake:pierLevel(p.n)==null?'bank':'pier',falls:'pool',rocks:'beacon',river:'bank',harbour:'shore',coast:'shore'}[water.zone]
  const surface=surfaceOf(water),{zone}=water
  return {item:'fish',freeCast:true,water:true,id:'fish-'+zone+'-'+site,zone,surface,boat:site==='rowboat'||site==='skiff',n:n.clone(),pos:n.clone().multiplyScalar(surface),
    stand:p.n.clone(),standPos:p.n.clone().multiplyScalar(R+height(p.n)+(p.h||0))}
}
export const throwTo=(n,fwd,turn,dist,out=new Vector3())=>out.copy(fwd).projectOnPlane(n).normalize().applyAxisAngle(n,turn).multiplyScalar(dist/R).add(n).normalize()

// `world`: the planet group, to see what stands over the water. Asked once for each place she stops at.
const seen={n:new Vector3(),fwd:new Vector3(),spot:undefined}
const TURNS=[0,.3,-.3,.6,-.6,.95,-.95],REACH=[.91,.72,1.12]
// From a boat she fishes over one side or the other, never along the hull: the bow, the roof and the oars are there.
const SIDES=[Math.PI/2,-Math.PI/2,1.3,-1.3,1.84,-1.84]
export function castSite(p,world){
  if(p.marketSeat||p.moveTrolley||p.target||p.gs>.04||Math.abs(p.vy||0)>.05)return
  if(p.rowing&&!atRest(p))return
  if(p.sailing&&(!p.harbour?.seated||p.harbour.p.mode!=='helm'||Math.abs(p.harbour.p.v)>.012||Math.abs(p.harbour.p.yaw)>.05))return
  const boat=vessel(p)
  if(boat?.bow)return // still turning back from the last cast
  if(world&&seen.n.distanceTo(p.n)<.0005&&seen.fwd.distanceTo(p.fwd)<.02)return seen.spot
  let spot
  // Straight ahead first, then whatever water lies to either side of her.
  search:for(const turn of boat?SIDES:TURNS)for(const dist of REACH){
    const s=castAt(p,throwTo(p.n,p.fwd,turn,dist,probe))
    if(s&&(!world||openWater(world,s))){spot=s;break search}
  }
  if(world){forgetScenery();seen.n.copy(p.n);seen.fwd.copy(p.fwd);seen.spot=spot}
  return spot
}
export const NEAR=.55,FAR=1.7,SWING=.85
/** How far to either side a cast swings. Less from a boat, so the line stays clear of the hull. */
export const swingOf=spot=>spot?.boat?.5:SWING
/** Where the float lands: `power` 0..1 is how far, `side` -1..1 is how far to her right. Falls back along the throw to open water. */
export function aimCast(p,spot,power,side,world){
  if(!spot?.stand)return spot
  const from=spot.surface?spot.stand:p.n,who={...p,n:from},ahead=aimed.copy(spot.n).sub(from)
  const far=p.rowing?1.5:FAR,want=NEAR+(far-NEAR)*power
  for(let i=0;i<=10;i++)for(const dist of i?[want-i*.1,want+i*.1]:[want]){
    if(dist<NEAR-.06||dist>far+.05)continue
    const cast=castAt(who,throwTo(from,ahead,-side*swingOf(spot),dist,probe))
    if(cast&&(!world||openWater(world,cast)))return {...spot,...cast,id:spot.id,item:spot.item,freeCast:spot.freeCast,standPos:spot.standPos,companion:spot.companion}
  }
  return null
}
