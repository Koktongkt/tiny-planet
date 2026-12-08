import {MathUtils} from 'three'
import {PADDIES} from '../world.js'
import {farmPoint} from './millLayout.js'

export const bankNoise=(k,t)=>.52*Math.sin(5*t+1.7*k)+.30*Math.sin(9*t-.8*k)+.18*Math.cos(17*t+2*k)
export function bankRadius(k,t,r){
  return r+MathUtils.smoothstep(r,.88,1.14)*(.065*bankNoise(k,t)+.018*Math.sin(3*t+k))
}

// The two middle terraces have a measuring stake in the unplanted margin.
export const paddyInspections=[1,2].map(k=>{
  const p=PADDIES[k]
  function point(t,r){
    const radius=bankRadius(k,t,r)
    return farmPoint(p.x+p.width*radius*Math.cos(t),p.y+p.depth*radius*Math.sin(t))
  }
  function stop(t,target){
    return {n:point(t,1.052),at:target,lift:.087+.022*bankNoise(k,t)}
  }
  const bundAngle=k===1?-.42:.70, waterAngle=k===1?.18:-.24
  const marker=point(waterAngle,.935)
  return {bund:stop(bundAngle,point(bundAngle+.23,1.052)),water:stop(waterAngle,marker),marker}
})
