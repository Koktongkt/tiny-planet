import {CatmullRomCurve3,Vector3} from 'three'
import {dir,R,height} from '../world.js'
import {option} from './coastReview.js'
export const draft=option==='D'
const south=(lat,lon)=>dir(lat-.1,lon).projectOnPlane(dir(lat,lon)).normalize()
const site=(lat,lon,angle,hw,hd)=>{const n=dir(lat,lon),fwd=south(lat,lon).applyAxisAngle(n,angle)
return {n,fwd,hw,hd}}
// Dock coordinates in world units. x is east, z south. Both long sides follow the banks.
function dock(lat,lon,minX,maxX,len,level,extension=0){
 const n=dir(lat,lon), fwd=south(lat,lon),side=n.clone().cross(fwd)
 const at=(z,x=0)=>n.clone().multiplyScalar(R).addScaledVector(fwd,z).addScaledVector(side,x).normalize()
 const start=-len/2,finish=len/2+extension
 return {root:at(start),tip:at(finish),start,finish,n,fwd,side,len:finish-start,minX,maxX,at,level}
}
export const east=dock(-.803,1.883,-.52,1.41,2.42,.062,.60),west=dock(-.72,1.361,-.384,.384,1.41,.046)
const inland=(z,x,hw,hd)=>{
 const n=east.at(z,x),fwd=east.side.clone().negate().projectOnPlane(n).normalize()
 return {n,fwd,hw,hd}
}
export const cottages=[site(-.699,1.242,.21,.47,.38),site(-.718,1.06,.37,.42,.47),inland(0,2.36,.48,.40)]
export const stalls=[inland(-.545,.84,.53,.38),inland(.68,.84,.44,.3)]
export const beacon=site(-.833,1.227,.71,.34,.34)
export const boats=[-.225,.90].map((z,i)=>({n:east.at(z,-.888),fwd:east.fwd.clone().multiplyScalar(i?-1:1)}))
export const markers=[[2.62,-3.53],[2.31,-1.34]].map(([z,x])=>({n:east.at(z,x),fwd:east.fwd}))
for(const at of [...boats,...markers]){
 at.fwd=at.fwd.clone().projectOnPlane(at.n).normalize()
 at.side=at.n.clone().cross(at.fwd)
}
export const half=.235
// Keep the two landings fixed. A slight inland bow clears the moored skiff.
const start=west.at(-.60),end=east.at(-1.1)
const middle=start.clone().lerp(end,.5).normalize()
const bend=new Vector3(0,1,0).projectOnPlane(middle).setLength(.20/R)
const curve=new CatmullRomCurve3([start,middle.add(bend).normalize(),end])
// Flats at the platform edges, then a gradual rise over the open span.
export const firstBoard=4,lastBoard=37
export const crossing=curve.getSpacedPoints(42).map((p,i)=>{
 const n=p.normalize(),fwd=curve.getTangentAt(i/42).projectOnPlane(n).normalize(),side=n.clone().cross(fwd)
 const t=Math.max(0,Math.min(1,(i-firstBoard)/(lastBoard-firstBoard)))
 return {n,fwd,side,level:west.level+(east.level-west.level)*t+.064*Math.sin(Math.PI*t)**2}
})
const segments=crossing.slice(1).map((b,i)=>{
 const a=crossing[i],delta=b.n.clone().sub(a.n),len2=delta.lengthSq()
 return {a,b,delta,len2}
})
const v=new Vector3()
const center=dir(-.72,1.60)
// The lip sits near the lawn, away from the stalls and the bridge landing.
export function deckProfile(d,z){
 const sign=d===east?1:-1
 const i=Math.min(Math.round(d.len*10)-1,Math.max(0,Math.floor(((z-d.start)/d.len)*Math.round(d.len*10))))
 const reach=[.034,.082,.046,.009,.065,.12,.055,.026,.09][i%9]
 const edge=sign===1?d.maxX:d.minX
 const end=edge+sign*reach
 const foot=height(d.at(z,end))
 const drop=Math.max(0,Math.min(.046,d.level-foot-.009))
 const levelAt=x=>d.level-drop*Math.max(0,Math.min(1,(sign*(x-edge)+.135)/(.135+reach)))
 return {end,levelAt,sign,edge}
}
// Five short boards fan out from the bridge landing onto the dry bank.
export const shoulders=[
 {dock:west,left:-.303,right:west.maxX,run:.164},
 {dock:east,left:east.minX,right:.035,run:.21}
]
export const apron={left:.035,right:.93,run:.25}
export function apronHeight(x,t){
 const foot=height(east.at(east.start-apron.run,x))
 return east.level+(foot+.004-east.level)*t
}
export function deckLevel(n,pad=.045){
 if(!draft||n.dot(center)<.91)return null
 for(const d of [west,east]){
  const r=R/n.dot(d.n),z=n.dot(d.fwd)*r,x=n.dot(d.side)*r
  const lip=shoulders[d===west?0:1]
  if(x>=lip.left+pad && x<=lip.right && z>=d.start-lip.run+pad && z<=d.start+pad)return d.level
  if(d===east && x>=apron.left && x<=apron.right && z<d.start+pad && z>=d.start-apron.run)
    return apronHeight(x,Math.max(0,(d.start-z)/apron.run))
  if(z<d.start+pad || z>d.finish-pad || x<d.minX-.13 || x>d.maxX+.13)continue
  const {end,levelAt}=deckProfile(d,z)
  if(x>=(d===west?end:d.minX)+pad && x<=(d===east?end:d.maxX)-pad)return levelAt(x)
 }
 if(n.y<-.67)return null
 for(const {a,b,delta,len2} of segments){
  if(n.dot(a.n)<.998)continue
  const t=Math.max(0,Math.min(1,v.subVectors(n,a.n).dot(delta)/len2))
  if(v.addScaledVector(delta,-t).lengthSq()*R*R<(half-pad)**2)return a.level+(b.level-a.level)*t
 }
 return null
}
export function harbourLift(n){
 const h=deckLevel(n)
 return h===null?0:Math.max(0,h-height(n))
}
export const coastPosts=[]
for(const d of [east,west]){
 const x=d===east?d.minX+.04:d.maxX-.04
 for(const z of (d===west?[-.175,.206,.6486]:[-.752,0,.867,1.713]))coastPosts.push({n:d.at(z,x),r:.063/R,lamp:z>d.finish-.11})
}
// Connect the landward openings, keeping walkers on the inside of both rows of piles.
export const harbourPath=[west.at(.32,-.755),west.at(.32),...crossing.map(p=>p.n),east.at(.135),east.at(.135,1.80)]
export function shoreRoute(a,b){
 if(!draft)return null
 const left=n=>n.angleTo(west.n)*R<.97, right=n=>n.angleTo(east.n)*R<1.94
 const reverse=right(a)&&left(b)
 if(!(left(a)&&right(b))&&!reverse)return null
 const nodes=harbourPath.slice(1,-1)
 if(reverse) nodes.reverse()
 return [...nodes,b]
}

// Keeper's walk and planted margins. The deck entrances stay open.
export const overlook=site(-.837,1.068,-.60,.274,.096)
export const marketBench=site(-.858,2.237,.64,.274,.096)
export const coastBenches=[overlook,marketBench]
export const coastTrees=[
 [-.71,.902,.82,1],[-.771,.95,.62,2],[-.674,1.147,.61,4],
 [-.681,2.086,.73,1],[-.704,2.262,.88,3],[-.803,2.297,.61,5]
].map(([lat,lon,s,spin])=>({id:spin===1||spin===5?'treeFir':'treePuffy',n:dir(lat,lon),s,spin}))
const ornament=(id,lat,lon,s,yaw,r)=>({id,...site(lat,lon,yaw),s,r:r*s/R})
export const coastGarden=[
 {id:'harbour-drying-rack',...site(-.619,1.004,-.28,.56,.22),s:1},
 {id:'harbour-drying-rack',...site(-.617,2.001,-.08,.476,.187),s:.85},
 {id:'harbour-loading-stage',...site(-.63,2.16,-.36,.57,.30),s:1},
 ...coastBenches.map(o=>({...o,id:'market-bench',s:1,usable:true})),
 ...[[-.78,1.014,1.04],[-.754,1.129,.87],[-.837,1.145,1.16],
   [-.854,1.16,.89],[-.758,2.122,1.07],[-.828,2.187,.91],[-.813,2.227,.84]]
   .map(([lat,lon,s],i)=>ornament('flowerBush',lat,lon,s,i*2.3,.105)),
 ...[[-.823,1.012],[-.782,1.314],[-.725,2.104],[-.836,2.295]].map(([a,b])=>ornament('market-streetlamp',a,b,.83,0,.085)),
 {id:'market-dock-crates',...inland(1.008,.373,.122,.136),s:.91,deck:true},
 {id:'quay-baskets',...inland(1.392,.416,.225,.16),s:.85,deck:true},
 {id:'quay-pots',...inland(-1.59,3.51,.304,.233),s:.95},
 {id:'quay-cart',...inland(-.765,2.326,.365,.19),fwd:east.fwd.clone().projectOnPlane(east.at(-.765,2.326)).normalize(),s:.79},
 {id:'market-mooring',...inland(1.53,-.284,.126,.207),s:1,deck:true},
 {id:'market-rinse',...inland(1.197,1.215,.12,.14),s:1,deck:true},
 {id:'market-flower-barrel',...inland(-1.068,.32),s:.78,r:.104/R,deck:true}
]
// Small, irregular groups leave the entrances and the sandy coves unobstructed.
export const skerries=[
 [-.857,.969,.243],[-.883,1.011,.122],[-.951,1.173,.298],
 [-.967,1.238,.145],[-.925,1.358,.191],[-.967,2.18,.252],[-.951,2.25,.143],
 [-.605,1.449,.155],[-.59,1.465,.089],
 [-.561,1.619,.186],[-.566,1.636,.097],
 [-.592,1.733,.142],[-.614,1.758,.085]
].map(([a,b,s],i)=>ornament('granite',a,b,s,i*1.43,1.08))
export const keeperPath=[
 [[-.748,1.292],[-.763,1.264],[-.786,1.291],[-.836,1.317],[-.881,1.295]],
 [[-.761,1.265],[-.756,1.203],[-.778,1.157],[-.793,1.086],[-.814,1.074]]
].map(row=>new CatmullRomCurve3(row.map(([a,b])=>dir(a,b))).getSpacedPoints(8).map(n=>n.normalize()))
