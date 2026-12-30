// Foot wear is baked into the existing ground colours. Leave the deck and
// navigation mesh alone, and use the same curves as the route checks.
import {CatmullRomCurve3,Vector3} from 'three'
import {R,dir,around,distToCurve,pathDir,streamNear,waterAt} from '../world.js'
import {west,east,keeperPath} from './harbourPlan.js'
import {railPoint,railOff} from './railway.js'
import {drift} from './planting.js'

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

// A sheltered shrub group above the east abutment. Short sprouts take
// over towards both crossings and the west landing. Keep the view of the
// fishing gear and the dry salt-side shoulders free of flowering shrubs.
const shoulder=[
 [1.296,-.373,1.01],[1.304,-.402,1.32],[1.316,-.391,1.08],
 [1.639,.412,.96],[1.648,.468,.78,1],[1.662,.42,.53,1],
 [1.673,.453,.44,1],[1.68,.382,1.11],[1.679,.47,1.26],
 [1.715,.357,1.18],[1.723,.369,.87]
]
export const verge=shoulder.map(([lon,offset,s,shrub],i)=>{
 const n=railPoint(lon,offset)
 const fwd=dir(-.8,lon).projectOnPlane(n).normalize().applyAxisAngle(n,i*2.4)
 return {n,fwd,id:shrub?'flowerBush':'sprout',s,flowers:shrub?3:0}
})

// West to east along the market bend. Cream gives way to a few pink
// flowers on the drier lip. The grass breaks open at the water crossing.
// [latitude, longitude, bearing, half length, stems, shrub sizes]
const bends=[
 [-.313,1.332,-.77,.4,10,[1.13,.72]],
 [-.278,1.425,.33,.24,6,[]],
 [-.356,1.451,-.59,.47,12,[1.08,.81,.54]],
 [-.39,1.535,-.32,.23,5,[]],
 [-.434,1.607,-.23,.36,9,[.89,.65]],
 [-.331,1.52,-.43,.21,5,[]],
 [-.308,1.386,-.46,.14,4,[]],
 [-.285,1.49,.85,.31,7,[]],
]
export const marketBank=[]
for(const [i,[lat,lon,bearing,length,count,shrubs]] of bends.entries()){
 const centre=dir(lat,lon)
 function plant(x,y,s,id,petal){
   const n=around(centre,Math.hypot(x,y)/R,Math.atan2(y,x))
   const r=(id==='vegBush'?.17:.037)*s
   const near=streamNear(n)
   if(near.d<near.half+r+.14 || railOff(n)*R<r+.34 || distToCurve(n,pathDir,1800)*R<.32+r || waterAt(n))return
   const fwd=dir(-.8,lon).projectOnPlane(n).normalize().applyAxisAngle(n,i+y*12)
   marketBank.push({n,fwd,s,id,petal})
 }
 shrubs.forEach((s,j)=>{
   const [x,y]=drift(0,0,bearing,.19,.048,-.098,j===0?0:j===1?.9:-.84,j%2?1:-1)
   plant(x,y,s,'vegBush')
 })
 for(let j=0;j<count;j++){
   const t=2*(j+.46+.2*Math.sin(j*5+i))/count-1
   const [x,y]=drift(0,0,bearing,length,.064,shrubs.length?.163:.072,t,Math.sin(j*2.4+i))
   const petal=lon>1.5 && j%3 ? '#edb4c8' : j%4 ? '#fff8df' : '#ffe084'
   plant(x,y,(1-.31*t*t)*(.89+.26*Math.sin(j*23+i)**2),'vegFlower',petal)
 }
}

// Dry ground outside the two approaches to the river trestle. The central
// span and its granite walls have no soil. Keep the crossing itself bare.
export const trestleThrift = [
  [-.63,1.279], [-.635,1.289], [-.642,1.295],
  [-.553,1.753], [-.555,1.765], [-.557,1.773], [-.561,1.78],
].map(([lat,lon])=>dir(lat,lon))
