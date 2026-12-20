// Foot wear is baked into the existing ground colours. Leave the deck and
// navigation mesh alone, and use the same curves as the route checks.
import {CatmullRomCurve3,Vector3} from 'three'
import {R,dir,around,distToCurve,pathDir,streamNear,waterAt} from '../world.js'
import {west,east,keeperPath} from './harbourPlan.js'
import {railPoint,railOff} from './railway.js'

const curve=points=>new CatmullRomCurve3(points).getSpacedPoints(14).map(p=>p.normalize())
export const walks=[
 ...keeperPath,
 [west.at(.32,-.31),keeperPath[0][0]],
 curve([dir(-.759,1.21),dir(-.755,1.222),dir(-.750,1.225)]),
 curve([dir(-.79,1.114),dir(-.783,1.075),dir(-.780,1.052)]),
 curve([east.at(.135,1.37),east.at(.135,1.61),east.at(.08,1.81),east.at(.01,1.879)]),
 curve([east.at(-1.35,.57),east.at(-1.50,.70),east.at(-1.52,1.04),east.at(-1.49,1.33)])
]
const lines=walks.flatMap(row=>row.slice(1).map((b,i)=>{
 const a=row[i],delta=b.clone().sub(a)
 return {a,delta,inv:1/delta.lengthSq()}
}))
const scratch=new Vector3()
export function wearDistance(n){
 if(n.x<.44 || n.y>-.51 || n.y<-.82 || Math.abs(n.z)<.12)return Infinity
 let best=Infinity
 for(const {a,delta,inv} of lines){
   if(n.dot(a)<.995)continue
   const t=Math.max(0,Math.min(1,scratch.subVectors(n,a).dot(delta)*inv))
   best=Math.min(best,scratch.addScaledVector(delta,-t).lengthSq())
 }
 return R*Math.sqrt(best)
}

// Small informal groups, with the river view and station approaches open.
export const verge=[
 [1.305,-.37,.85],[1.328,-.405,.62],[1.363,.35,.95],
 [1.647,.39,.86],[1.669,.35,.58],[1.737,-.345,.73],[1.756,-.395,.53],
 [1.839,.354,.97],[1.864,.396,.57]
].flatMap(([lon,offset,s],i)=>[0,1,2].map(j=>{
 const n=railPoint(lon+[0,-.016,.011][j],offset+[0,.018,-.035][j])
 const fwd=dir(-.8,lon).projectOnPlane(n).normalize().applyAxisAngle(n,i*1.79+j)
 return {n,fwd,id:j?'sprout':'flowerBush',s:j?1.12+.24*s:s,flowers:i%3===1?3:0}
}))

// Small crescent-shaped drifts in the grass inside the market bend.
// Fixed offsets keep the rest of the world's planting sequence unchanged.
export const marketBank=[]
for(const [i,[lat,lon,size]] of [
 [-.313,1.332,1.23],[-.278,1.425,.88],[-.356,1.451,1.18],
 [-.39,1.535,.85],[-.434,1.607,1.09],[-.331,1.52,0],[-.249,1.35,0],
 [-.308,1.386,0],[-.456,1.666,0],[-.285,1.49,0]
].entries()){
 const centre=dir(lat,lon)
 const plant=(x,z,s,id,petal)=>{
   const n=around(centre,Math.hypot(x,z)/R,Math.atan2(z,x)+i*2.37)
   const r=(id==='vegBush'?.17:.037)*s
   const near=streamNear(n)
   if(near.d<near.half+r+.14 || railOff(n)*R<r+.34 || distToCurve(n,pathDir,1800)*R<.32+r || waterAt(n))return
   const fwd=dir(-.8,lon).projectOnPlane(n).normalize().applyAxisAngle(n,i+z*12)
   marketBank.push({n,fwd,s,id,petal})
 }
 if(size){
   plant(0,0,size,'vegBush')
   plant(.18,.05,size*.71,'vegBush')
   if(i%2===0)plant(-.135,.094,size*.55,'vegBush')
 }
 for(let j=0;j<5+i%4;j++){
   const a=j*2.4,r=(size?.19:.014)+.023*j
   plant(r*Math.cos(a),r*Math.sin(a),.83+.4*Math.sin(j*23+i)**2,'vegFlower',
     ['#fff8df','#ffe084','#fffaf0','#edb4c8','#e0c4f5'][(i+j)%5])
 }
}
