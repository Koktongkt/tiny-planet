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
