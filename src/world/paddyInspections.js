import {MathUtils, Vector3} from 'three'
import {PADDIES, ZONES} from '../world.js'
import {farmPoint} from './millLayout.js'

export const bankNoise=(k,t)=>.52*Math.sin(5*t+1.7*k)+.30*Math.sin(9*t-.8*k)+.18*Math.cos(17*t+2*k)
export function bankRadius(k,t,r){
  return r+MathUtils.smoothstep(r,.88,1.14)*(.065*bankNoise(k,t)+.018*Math.sin(3*t+k))
}
// The bank's cross-section, inside out: [radius in paddy units, lift above the ground]. Up to .984 is the water
// surface; the crest is at 1.052. RiceFarm builds the bank mesh from it and farmers stand on it (bankLift).
export const BANK_PROFILE=[[.58,.044],[.88,.044],[.984,.044],[1,.052],[1.018,.077],[1.052,.087],[1.084,.060],[1.13,.023],[1.18,-.008]]
export const WATER_LIFT=.044
// Each terrace spills into the one below through a gap in the bank near this farm x.
export const OUTLET_X=.15
export const outletBank=(p,sign)=>p.y+sign*p.depth*Math.sqrt(1-((OUTLET_X-p.x)/p.width)**2)
export const outletPool=p=>outletBank(p,1)-.035
export function gateOpening(k,r,t){
  const plot=PADDIES[k], hasGate=Math.sin(t)<0 ? k>0 : k<PADDIES.length-1
  return hasGate ? 1-MathUtils.smoothstep(Math.abs(plot.x+plot.width*r*Math.cos(t)-OUTLET_X),.035,.072) : 0
}
// Height of the bank mesh above the ground at profile radius r and angle t.
export function rimLift(k,r,t){
  let lift=BANK_PROFILE[0][1]
  for(let i=1;i<BANK_PROFILE.length;i++){
    const [r0,h0]=BANK_PROFILE[i-1],[r1,h1]=BANK_PROFILE[i]
    if(r<=r1){lift=h0+(h1-h0)*MathUtils.clamp((r-r0)/(r1-r0),0,1);break}
    lift=h1
  }
  const crest=MathUtils.smoothstep(r,.984,1.045)*(1-MathUtils.smoothstep(r,1.084,1.18))
  lift+=.022*bankNoise(k,t)*crest
  return lift-gateOpening(k,bankRadius(k,t,r),t)*Math.max(0,lift-WATER_LIFT)
}

// Local farm coordinates (the inverse of farmPoint): x east, y north, in units of the farm radius.
const centre=new Vector3(ZONES.terraces.x,ZONES.terraces.y,ZONES.terraces.z).normalize()
const east=new Vector3(0,1,0).cross(centre).normalize(), north=new Vector3().crossVectors(centre,east)
export function farmLocal(n,out={x:0,y:0}){
  const d=n.dot(centre)*ZONES.terraces.r
  out.x=n.dot(east)/d; out.y=n.dot(north)/d
  return out
}
// How far above the ground (height(n)) a farmer's feet rest here: 0 on a paddy bed, where they wade with the water
// round their ankles; on a bank they climb its slope and stand on its crest.
const local={x:0,y:0}
export function bankLift(n){
  farmLocal(n,local)
  let lift=0
  for(let k=0;k<PADDIES.length;k++){
    const p=PADDIES[k], dx=(local.x-p.x)/p.width, dy=(local.y-p.y)/p.depth
    const rho=Math.hypot(dx,dy)
    if(rho<.9 || rho>1.3) continue
    const t=Math.atan2(dy,dx)
    let r=rho
    for(let i=0;i<4;i++)r=rho-(bankRadius(k,t,r)-r)
    if(r>=1.18) continue
    // The submerged slope climbs out of the water to the bank's inner edge.
    const h=r<1 ? rimLift(k,1,t)*MathUtils.smoothstep(r,.95,1) : rimLift(k,r,t)
    lift=Math.max(lift,h)
  }
  return lift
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
