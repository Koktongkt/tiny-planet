// Shared by the ground meshes and the instanced plant layer. These are shallow
// walkable stone faces like the old court paving, never freestanding boulders.
import { R, around, waterAt, pathDir, distToCurve, ZONES, zv } from '../world.js'
import { forestEdge } from './forestGround.js'
import { nearWalk, walks, foundationBlocks, logBlocks, settlementBlocks, rootBlocks } from './forestLayout.js'
import { HOUSES } from './village.js'
import { forestRounds, umePlan, momoPlan } from '../npc/forestDays.js'
import { mulberry32 } from './scatter.js'

const stops = [forestRounds,umePlan,momoPlan].flatMap(plan=>Object.values(plan).flat().map(stop=>stop.n))
const ruins = [...foundationBlocks,...logBlocks,...settlementBlocks,...rootBlocks]
const giant = zv(ZONES.giant)
const cache = new WeakMap()

export function floorPockets(grove, spots=[]){
  const saved=cache.get(grove)
  if(saved?.spots===spots)return saved.pockets
  const rng=mulberry32(17294),pockets=[]
  const near=(a,b,d)=>a.distanceToSquared(b)<(d/R)**2
  function tryBank(n,a){
    if(forestEdge(n,R)>.99 || nearWalk(n,.53) || near(n,giant,1.52))return false
    if(HOUSES.some(h=>near(n,h,1.19)) || grove.some(t=>near(n,t.n,.35)))return false
    if(stops.some(p=>near(n,p,.45)) || ruins.some(b=>near(n,b.n,b.r*R+.31)))return false
    if(spots.some(p=>near(n,p.n,.4) || (p.stand && near(n,p.stand,.4))))return false
    if(pockets.some(p=>near(n,p.n,.75)) || waterAt(n) || distToCurve(n,pathDir,300)*R<.55)return false
    pockets.push({n,a,size:.102+.058*rng()})
    return true
  }
  // Alternate sides of the trail, leaving the centre of each opening unplanted.
  for(const curve of walks){
    const count=Math.ceil(curve.getLength()*R/1.1)
    for(let i=0;i<count;i++){
      const t=(i+.2+.6*rng())/count,n=curve.getPointAt(t).normalize()
      const side=curve.getTangentAt(t).cross(n).normalize()
      for(const sign of [1,-1]){
        const p=n.clone().addScaledVector(side,sign*(i%2?1:-1)*(.56+.19*rng())/R).normalize()
        if(tryBank(p,rng()*Math.PI*2))break
      }
    }
  }
  for(const {n} of grove){
    const a=rng()*Math.PI*2
    for(let j=0;j<4;j++){
      if(tryBank(around(n,(.4+.17*rng())/R,a+j*1.57),a+j*1.57))break
    }
  }
  cache.set(grove,{spots,pockets})
  return pockets
}
