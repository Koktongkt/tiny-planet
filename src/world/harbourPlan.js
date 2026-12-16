import {CatmullRomCurve3,Vector3} from 'three'
import {dir,R,height} from '../world.js'
import {option} from './coastReview.js'
export const draft=option==='D'
const south=(lat,lon)=>dir(lat-.1,lon).projectOnPlane(dir(lat,lon)).normalize()
const site=(lat,lon,angle,hw,hd)=>{const n=dir(lat,lon),fwd=south(lat,lon).applyAxisAngle(n,angle)
return {n,fwd,hw,hd}}
// Dock coordinates in world units. x is east, z south. Both long sides follow the banks.
function dock(lat,lon,minX,maxX,len,level){
 const n=dir(lat,lon), fwd=south(lat,lon),side=n.clone().cross(fwd)
 const at=(z,x=0)=>n.clone().multiplyScalar(R).addScaledVector(fwd,z).addScaledVector(side,x).normalize()
 return {root:at(-len/2),tip:at(len/2),n,fwd,side,len,minX,maxX,at,level}
}
export const east=dock(-.803,1.883,-.52,1.41,2.42,.062),west=dock(-.72,1.361,-.384,.384,1.41,.046)
const inland=(z,x,hw,hd)=>{
 const n=east.at(z,x),fwd=east.side.clone().negate().projectOnPlane(n).normalize()
 return {n,fwd,hw,hd}
}
export const cottages=[site(-.699,1.242,.21,.47,.38),site(-.718,1.06,.37,.42,.47),inland(0,2.36,.48,.40)]
export const stalls=[inland(-.545,.84,.53,.38),inland(.713,.84,.38,.36)]
export const beacon=site(-.833,1.227,.71,.34,.34)
export const boats=[-.555,.57].map((z,i)=>({n:east.at(z,-.888),fwd:east.fwd.clone().multiplyScalar(i?-1:1)}))
export const half=.235
const curve=new CatmullRomCurve3([west.at(-.60),dir(-.657,1.394),dir(-.61,1.48),dir(-.584,1.61),dir(-.60,1.739),dir(-.643,1.831),east.at(-1.1)])
export const crossing=curve.getSpacedPoints(42).map((p,i)=>{
 const n=p.normalize(),fwd=curve.getTangentAt(i/42).projectOnPlane(n).normalize(),side=n.clone().cross(fwd)
 return {n,fwd,side,level:.046+.016*i/42+.108*Math.sin(Math.PI*i/42)**2}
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
 const i=Math.min(Math.round(d.len*10)-1,Math.max(0,Math.floor((z/d.len+.5)*Math.round(d.len*10))))
 const reach=[.034,.082,.046,.009,.065,.12,.055,.026,.09][i%9]
 const edge=sign===1?d.maxX:d.minX
 const end=edge+sign*reach
 const foot=height(d.at(z,end))
 const drop=Math.max(0,Math.min(.046,d.level-foot-.009))
 const levelAt=x=>d.level-drop*Math.max(0,Math.min(1,(sign*(x-edge)+.135)/(.135+reach)))
 return {end,levelAt,sign,edge}
}
export function deckLevel(n,pad=.045){
 if(!draft||n.dot(center)<.91)return null
 for(const d of [west,east]){
  const r=R/n.dot(d.n),z=n.dot(d.fwd)*r,x=n.dot(d.side)*r
  if(Math.abs(z)>d.len/2-pad || x<d.minX-.13 || x>d.maxX+.13)continue
  const {end,levelAt}=deckProfile(d,z)
  if(x>=(d===west?end:d.minX)+pad && x<=(d===east?end:d.maxX)-pad)return levelAt(x)
 }
 if(n.y<-.64)return null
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
 for(const t of (d===west?[-.24,.10,.46]:[-.46,0,.46]))coastPosts.push({n:d.at(t*d.len,x),r:.063/R,lamp:t===.46})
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
export const overlook=site(-.837,1.068,-.31,.274,.096)
export const coastTrees=[
 [-.71,.902,.82,1],[-.771,.95,.62,2],[-.674,1.147,.61,4],
 [-.663,2.04,.73,1],[-.704,2.262,.88,3],[-.835,2.268,.65,5]
].map(([lat,lon,s,spin])=>({id:'treePine',n:dir(lat,lon),s,spin}))
const ornament=(id,lat,lon,s,yaw,r)=>({id,...site(lat,lon,yaw),s,r:r*s/R})
export const coastGarden=[
 {...overlook,id:'market-bench',s:1,usable:true},
 ...[[-.804,.993,.48],[-.883,1.134,.32],[-.874,2.174,-.25]]
   .map(([lat,lon,yaw])=>({id:'fence',...site(lat,lon,yaw,.272,.035),s:.9})),
 ...[[-.78,1.014,1.04],[-.754,1.129,.87],[-.837,1.145,1.16],
   [-.854,1.16,.89],[-.758,2.122,1.07],[-.839,2.193,1.1],[-.834,2.226,.95]]
   .map(([lat,lon,s],i)=>ornament('flowerBush',lat,lon,s,i*2.3,.105)),
 ...[[-.823,1.012],[-.782,1.314],[-.725,2.104]].map(([a,b])=>ornament('market-streetlamp',a,b,.83,0,.085)),
 ...[[-1.068,.32],[1.05,.37]].map(([z,x])=>({id:'market-flower-barrel',...inland(z,x),s:.78,r:.104/R,deck:true})),
 {id:'market-lantern-string',...inland(-.55,.443,.414,.034),s:1.05,deck:true}
]
export const skerries=[
 [-.841,.924,2.4],[-.86,.974,3.65],[-.883,1.01,1.85],[-.929,1.099,2.86],
 [-.96,1.183,3.94],[-.968,1.229,2.33],[-.945,1.304,2.9],[-.91,1.377,1.9],
 [-.97,2.115,2.44],[-.967,2.176,3.62],[-.962,2.228,2.1]
].map(([a,b,s],i)=>ornament('rocks',a,b,s,i*1.43,.077))
export const keeperPath=[
 [[-.748,1.292],[-.763,1.264],[-.786,1.291],[-.836,1.317],[-.881,1.295]],
 [[-.761,1.265],[-.756,1.203],[-.778,1.157],[-.793,1.086],[-.814,1.074]]
].map(row=>new CatmullRomCurve3(row.map(([a,b])=>dir(a,b))).getSpacedPoints(8).map(n=>n.normalize()))
