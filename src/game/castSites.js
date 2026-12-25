// Aim from the player's current tangent frame. Never pull a rowboat to a shore pickup.
import {Vector3} from 'three'
import {height,R,waterAt,SEA_W,LAKE_W,seaDepth,ZONES} from '../world.js'
import {WATERFALL} from '../world/zoneLayout.js'
import {beacon} from '../world/harbourPlan.js'
import {WATER_DROP} from '../world/shoreSetting.js'
import {riverNear} from '../world/river.js'
import {lake,atRest} from '../world/lakeRide.js'
import {pierLevel} from '../world/walkDeck.js'
import {openWater} from '../world/fishingScenery.js'

const probe=new Vector3()
const onLake=n=>n.dot(lake)>Math.cos(ZONES.lake.r*1.12)&&height(n)<LAKE_W-.065
// `world`: the planet group, to see what stands over the water. Asked once for each place she stops at.
const seen={n:new Vector3(),ok:false}
export function castSite(p,world){
  const spot=aim(p)
  if(!spot||!world||p.rowing||p.sailing)return spot
  if(seen.n.distanceTo(spot.n)>.003){seen.n.copy(spot.n);seen.ok=openWater(world,spot)}
  return seen.ok?spot:undefined
}
function aim(p){
  const {n,fwd,rowing,sailing,harbour}=p
  if(p.marketSeat||p.moveTrolley||p.target||p.gs>.04||Math.abs(p.vy||0)>.05)return
  if(rowing&&!atRest(p))return
  if(sailing&&(!harbour?.seated||harbour.p.mode!=='helm'||Math.abs(harbour.p.v)>.012||Math.abs(harbour.p.yaw)>.05))return
  const dist=sailing?1.14:rowing?.86:.91
  probe.copy(n).addScaledVector(fwd,dist/R).normalize()
  let zone,level,site
  if(rowing){
    if(!onLake(probe))return
    zone='lake';level=LAKE_W;site='rowboat'
  }else if(sailing){
    if(seaDepth(probe)<.14)return
    zone='sea';level=SEA_W;site='skiff'
  }else if(onLake(probe)){
    zone='lake';level=LAKE_W;site=pierLevel(n)==null?'bank':'pier'
  }else if(WATERFALL&&probe.dot(WATERFALL.foot)>Math.cos(WATERFALL.poolR*.93)&&height(probe)<height(WATERFALL.foot)+.012){
    zone='falls';level=height(WATERFALL.foot)+.012;site='pool'
  }else if(n.dot(beacon.n)>Math.cos(2.15/R)&&seaDepth(probe)>.09){
    zone='rocks';level=SEA_W;site='beacon'
  }else{
    const r=riverNear(probe)
    if(r.d>r.half-.06||!waterAt(probe)||seaDepth(probe)>0)return
    zone='river';level=height(probe)-.012;site='bank'
  }
  const surface=R+level-WATER_DROP+.005
  return {item:'fish',freeCast:true,water:true,id:'fish-'+zone+'-'+site,zone,surface,n:probe.clone(),pos:probe.clone().multiplyScalar(surface),
    stand:n.clone(),standPos:n.clone().multiplyScalar(R+height(n)+(p.h||0))}
}
