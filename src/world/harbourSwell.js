// One travelling crest in planet space. The dot product increases inland,
// with a slight eastward component so neighbouring boats lift in sequence.
import {Vector3,Vector4} from 'three'
const tau=Math.PI*2
export const wavePeriod=3.4
export const waveAxis=new Vector3(.66,.735,-.16).normalize().multiplyScalar(10.4*tau/2.65)
// x = elapsed wave seconds, y = amplitude, z = tide lift, w = impact intensity
export const swell=new Vector4(0,.012,0,2.5)
const winds={clear:0,cloudy:.16,drizzle:.35,breezy:.49,storm:1}
export const sprayStrength=phase=>2+Math.cos(phase)**2
export function advanceSea(state,dt,phase,kind,rain=0){
 const tide=sprayStrength(phase)-2
 const gust=Math.max(winds[kind]??0,Math.min(1,rain)*.87)
 const ease=1-Math.exp(-dt*1.45)
 const target=1.32+1.15*tide+1.21*gust
 state.w+=(target-state.w)*ease
 state.y+=(.006+.007*tide+.013*gust-state.y)*ease
 state.z+=(.011*(tide-.5)-state.z)*ease
 state.x+=dt*(.88+.11*tide+.23*gust)
}
export const phaseAt=(n,time)=>time*tau/wavePeriod-n.dot(waveAxis)
export const waveHeight=(n,state)=>state.z+state.y*Math.cos(phaseAt(n,state.x))
// The largest clear-weather amplitude is .013. Only rougher water
// adds heave. Keep the extra lift below the shallowest hull's draft.
export function vesselHeave(n,state,cabin=false){
 const u=Math.min(1,Math.max(0,(state.y-.016)/.01))
 if(!u)return 0
 const phase=phaseAt(n,state.x)-(cabin?.32:.18)
 return u*u*(3-2*u)*(cabin?.008:.011)*Math.cos(phase)
}
export function followWave(obj,n,forward,side,response){
 const gradient=Math.sin(phaseAt(n,swell.x))*swell.y*response/10.4
 obj.position.y=waveHeight(n,swell)
 obj.rotation.x=-gradient*waveAxis.dot(forward)
 obj.rotation.z=gradient*waveAxis.dot(side)
}
// Select a passing crest rather than starting spray on an independent timer.
// Each lane owns alternate wave cycles, even where nearby sites differ in phase.
export function crestSlot(n,slot,slots){
 const lag=n.dot(waveAxis)/tau
 const time=(slot*2+lag-Math.floor(lag))*wavePeriod
 const period=slots*2*wavePeriod
 return {offset:(period+.53-time)%period,period}
}
export const washAge=(time,site)=>((time+site.offset)%site.period+site.period)%site.period

// Sample once as the rising face reaches the exposed shoulder. A wave
// travelling with the hull can linger or recross it during a turn.
export function hullSpray(cabin=false){
 const contact=new Vector3()
 let previous,used=-Infinity
 return (water,n,f,side,state,t)=>{
   const phase=phaseAt(n,state.x)
   const cycle=Math.floor((phase+1.45)/tau)
   const crossed=cycle===previous+1
   previous=cycle
   if(!crossed||cycle<=used||phase+1.45-cycle*tau>.85)return
   used=cycle
   const energy=Math.min(1,Math.max(0,(state.y-.013)/.013))
   // Stable per wave and vessel, independent of render cadence.
   const seed=cycle*12.9898+(cabin?41.7:3.2)
   const roll=Math.abs(Math.sin(seed)*43758.5453)%1
   if(energy<=0||roll>.12+.72*energy)return
   const jitter=Math.sin(seed*2.17)
   const strength=(.24+.76*energy)*(.85+.15*jitter)
   const across=side.dot(waveAxis),along=f.dot(waveAxis)
   const sign=across>0?-1:1
   const offset=.27*Math.abs(along)/Math.max(.001,Math.hypot(across,along))+.038*jitter
   const beam=.211-.075*(offset/.30)**2
   contact.copy(n).addScaledVector(f,(along>0?-1:1)*offset*(cabin?1.2:1)/water.radius)
     .addScaledVector(side,sign*beam*(cabin?1.23:1)/water.radius).normalize()
   const r=water.sweep(contact,f,sign,t,.085+.09*strength,.68*strength,.65,.04,.035+.095*strength,2+Math.round(5*strength))
   if(r)r.fan=true
 }
}

// A taut line gives a little at a crest. In heavier water one hull can
// knock against the fender on the way down. Only count visible moorings.
export function mooringContacts(cabin=false){
  let last, tied=false
  return (n,state,visible,play)=>{
    const phase=phaseAt(n,state.x)
    const delta=phase-last
    last=phase
    const crossed=tied&&visible&&delta>0&&delta<.45
    tied=visible
    if(!crossed||state.y<.009)return
    const cycle=Math.floor(phase/tau)
    // Space the two neighbouring ropes apart, with quiet crests between.
    if((cycle+(cabin?2:0))%4!==0)return
    const at=phase-cycle*tau
    const level=Math.min(1,state.y/.024)
    if(at<delta)play?.('rope',{source:n,range:2.7,vol:.78*level,rate:cabin?.84:1.04})
    else if(state.y>.016&&at>=2.5&&at-2.5<delta)
      play?.('harbour_knock',{source:n,range:2.2,vol:.83*level,rate:cabin?.72:.87})
  }
}
