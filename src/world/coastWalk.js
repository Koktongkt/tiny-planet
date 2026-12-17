// Foot wear is baked into the existing ground colours. Leave the deck and
// navigation mesh alone, and use the same curves as the route checks.
import {CatmullRomCurve3,Vector3} from 'three'
import {R,dir} from '../world.js'
import {draft,west,east,keeperPath} from './harbourPlan.js'
import {railPoint} from './railway.js'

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
 if(!draft || n.x<.44 || n.y>-.51 || n.y<-.82 || Math.abs(n.z)<.12)return Infinity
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
