import {SHORE_RUNS,shoreDist} from '../world/shore.js'
import {keeperLift,keeperBlocked} from '../world/keeperFloor.js'
import {stationLevel} from '../world/stationFloor.js'
import {museumLift} from '../world/museumSite.js'
import {farmLocal,bankRadius} from "../world/paddyInspections.js"
import {R,PADDIES,dir,SEA_W,around,height,seaDepth,waterAt,DIG_SITE_POS,onBridge} from '../world.js'
import {railOff} from '../world/railway.js'
import {insideBlocker,blockersNear,bodyRadius} from '../world/blockers.js'
import {crossesHut} from '../world/farmHut.js'
import {crossesMarketFence} from '../world/square.js'
import {crossesYardFence} from '../home/fenceWorld.js'
import {PLAYER_RADIUS} from '../home/fence.js'
import {wet,entersWater} from '../world/playerWater.js'
import {canStand} from './fieldRules.js'

import {deckLevel} from '../world/harbourPlan.js'
import {pierLevel} from '../world/walkDeck.js'
import {nearWalk,courses,woodAt} from '../world/forestLayout.js'
import {keeperRockiness} from '../world/keeperLayout.js'
import {nearTrail} from '../world/keeperTrail.js'
import {pathGrass} from '../world/meadowLayout.js'
import {bankPoint} from '../world/paddyChores.js'
import {nearHutTrail} from '../world/millLayout.js'
const stones=courses.map(([x,z,w,d])=>[woodAt(x,z),Math.hypot(w,d)*.5+.135])
function habitat(s){
 const i=Number(s.id.split('-').at(-1))
 // The dune beaches have their own anchors. Only the original harbour rows need remapping.
 if(s.zone==='harbour'&&(s.item==='shell'||s.item==='driftwood')){
  const coast=i%2===0?1.027:2.156
  return dir(i%2===0?-.824:-.845,coast+(.054*(Math.floor(i/2)-1))+(s.item==='driftwood'?.027:0))
 }
 if(s.item==='bamboo')return bankPoint(i%4,2.95,1.34)
 if(s.item==='bamboo_shoot')return bankPoint(i%4,.42,1.32)
 if(s.item==='rice')return bankPoint(i%4,i<4?-.34:2.78,1.28)
 return s.n
}
// Follow the rendered waterline. A circle around the lake cuts across the museum trail.
function waterline(origin,kind){
 const points=SHORE_RUNS.filter(r=>r.kind===kind).flatMap(r=>r.pts)
  .filter(p=>!p.harbour&&p.n.distanceToSquared(origin)<(3.3/R)**2)
  .sort((a,b)=>origin.distanceToSquared(a.n)-origin.distanceToSquared(b.n))
 return [.115,.175,.255,.34].flatMap(d=>points.filter((_,i)=>i%3===0)
  .map(p=>p.n.clone().addScaledVector(p.out,d/R).normalize()))
}
const digs=Array.from({length:6},(_,i)=>DIG_SITE_POS(i))
const ground=n=>n.clone().multiplyScalar(R+height(n))
// Water and raised banks are separate meshes on top of ground height.
export function outsidePaddies(n){
 const {x,y}=farmLocal(n)
 if(Math.abs(x)>1.2||Math.abs(y)>1.3)return true
 return PADDIES.every((p,i)=>{
  const a=(x-p.x)/p.width,b=(y-p.y)/p.depth
  return Math.hypot(a,b)>bankRadius(i,Math.atan2(b,a),1.18)
 })
}
const dry=n=>outsidePaddies(n)&&stationLevel(n)===null&&!museumLift(n)&&keeperLift(n)<.006&&deckLevel(n,-.12)===null&&pierLevel(n)===null&&!waterAt(n)&&seaDepth(n)<=0&&!onBridge(n)&&Math.abs(railOff(n))*R>.39
const spaced=(a,b,r)=>a.distanceToSquared(b)>(r/R)**2
// Her hand has less reach downhill, especially for low shells and small stones.
const front=.18
export function clearApproach(from,stand){
 return !wet(from)&&!entersWater(from,stand)&&!crossesHut(from,stand,PLAYER_RADIUS)&&
  !crossesMarketFence(from,stand)&&!crossesYardFence(from,stand,PLAYER_RADIUS)&&!keeperBlocked(from,stand)
}
function withinReach(stand,n,y){
 const rise=height(stand)-y
 return rise<=.018&&canStand(front,rise)&&!keeperBlocked(stand,n)
}
// A visitor can occupy the usual stance. Check another side only on request.
export function freeStand(sp,P,available){
 if(available(sp.stand)&&clearApproach(P.n,sp.stand))return sp.stand
 const y=height(sp.n)
 for(let j=1;j<=12;j++){
  const at=sp.stand.clone().applyAxisAngle(sp.n,j*2.39996)
  if(!available(at)||!dry(at)||!withinReach(at,sp.n,y)||!clearApproach(P.n,at))continue
  if(!insideBlocker(at,{who:'player',grow:bodyRadius.player+.014}))return at
 }
 return null
}
export function findBeds(spots,blocked){
 const reserved=spots.filter(s=>s.water)
 const beds=new Map()
 // Preserve the original rolls even when a candidate fails. Prefer a short walk over a relocation.
 for(const s of spots.filter(s=>!s.water).sort((a,b)=>Number(b.id.includes('-show-'))-Number(a.id.includes('-show-')))){
  const origin=habitat(s),list=blockersNear(origin,4.1)
  const bank=s.extra&&(s.zone==='lake'||s.zone==='harbour')?waterline(origin,s.zone==='lake'?'lake':'sea'):null
  const clear=(n,r)=>dry(n)&&!insideBlocker(n,{list,who:'player',grow:r})&&digs.every(d=>spaced(n,d,.48))
  for(let i=0;i<(bank?.length??168)&&!beds.has(s.id);i++){
   const n=bank?bank[i]:i?around(origin,.216*Math.sqrt(i)/R,s.spin+i*2.39996):origin
   if(bank&&shoreDist(n)<.065)continue
   if(!clear(n,.108)||blocked(n)||reserved.some(b=>!spaced(n,b.n,.39)||!spaced(n,b.stand,.245)))continue
   if(nearWalk(n,.285)||nearTrail(n,.19)||nearHutTrail(n,.22)||pathGrass(n)<.97)continue
   if(s.zone==='forest'&&stones.some(([p,r])=>!spaced(n,p,r)))continue
   if(s.zone==='cliff'&&keeperRockiness(n)>.15&&s.item!=='water')continue
   const y=height(n)
   if(s.zone==='harbour'&&(s.item==='shell'||s.item==='driftwood')&&i<110&&y>SEA_W+.19)continue
   for(let j=0;j<10;j++){
    const az=s.spin+j*2.39996,stand=around(n,front/R,az),approach=around(n,(front+.27)/R,az)
    if(!clear(stand,bodyRadius.player+.014)||!clear(approach,.13)||!clear(around(n,(front+.13)/R,az),.13))continue
    if(!clearApproach(approach,stand)||!withinReach(stand,n,y)||Math.abs(height(approach)-height(stand))>.077)continue
    if(reserved.some(b=>!spaced(stand,b.n,.22)||!spaced(stand,b.stand,.24)))continue
    const bed={n,stand,pos:ground(n),standPos:ground(stand),approach}
    reserved.push(bed);beds.set(s.id,bed);break
   }
  }
 }
 return beds
}
