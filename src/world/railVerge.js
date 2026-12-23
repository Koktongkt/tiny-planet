// Return recipe placements for the existing wild-plant batches. The separate
// seed leaves the rest of the world's layout and species mix undisturbed.
import { underWater, height } from '../world.js'
import { insideBlocker } from './blockers.js'
import { mulberry32 } from './scatter.js'
import { halts } from './railReview.js'
import { lonAtArc, RAIL_LEN, railPoint, railSpan, onTrestle, railBehind, vergeHeight } from './railway.js'

export function railVerge(){
  const rng=mulberry32(20261224), plants=[]
  const links=[1.35558,1.83759,...halts.filter(h=>h.side<0).map(h=>railBehind(h.lon,-h.access))]
  for(let i=0;i<390;i++){
    const arc=(i+rng())*RAIL_LEN/390
    const l=lonAtArc(arc), side=rng()<.5?-1:1
    const forest=l>2.38&&l<3.52, lake=l>.34&&l<1.14
    const meadow=l>3.97&&l<5.2, harbour=l>1.24&&l<2.17
    if(!(forest||lake||meadow||harbour))continue
    if(rng()>(forest?.84:harbour?.28:.61))continue
    const bush=rng()<(forest?.4:meadow?.13:.22)
    const count=2+Math.floor(rng()*3)
    for(let j=0;j<count;j++){
      const a=lonAtArc(arc+.095*j)
      if(onTrestle(a)||links.some(c=>Math.abs(railSpan(c,a))<.51))continue
      if(halts.some(h=>Math.abs(railSpan(h.lon,a))<1.18))continue
      if(Math.abs(railSpan(1.042,a))<.5)continue
      const shrub=bush&&j===1
      const id=shrub?(meadow||rng()<.25?'vegFlowerBush':'vegBush')
        :forest&&rng()<.48?'vegFern':rng()<.3?'vegTallGrass':'vegGrass'
      const x=side*(shrub?.43+rng()*.07:.285+rng()*.087)
      const n=railPoint(a,x)
      if(underWater(n)||insideBlocker(n,{grow:shrub?.15:.065}))continue
      plants.push({id,n,s:shrub?.72+rng()*.17:.83+rng()*.24,lift:vergeHeight(a,x,n)-height(n)})
    }
  }
  return plants
}
