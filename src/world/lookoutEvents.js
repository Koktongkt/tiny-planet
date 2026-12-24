// Inputs come from the planet clock and its wetness decay. No additional save state.
const clamp=x=>Math.min(1,Math.max(0,x))
export function springFlow(wet,rain){return clamp(wet)*(1-clamp(rain)*.6)}
// A resumed clock can step backwards. Curve.getPointAt requires a finite fraction.
export function springPhase(phase,dt,volume){
 const previous=Number.isFinite(phase)&&phase>=0&&phase<1?phase:0
 if(!Number.isFinite(dt)||dt<=0||!Number.isFinite(volume))return previous
 return (previous+Math.min(dt,.1)*(.52+clamp(volume)*.42))%1
}
export function goldenHour(phase,rain){
 const sunset=Math.sin(phase)>0 ? clamp(1-Math.abs(Math.cos(phase)-.115)/.31) : 0
 return sunset*sunset*(3-2*sunset)*(1-clamp(rain))
}
export { birdMorning } from '../animals/encounters.js'
export const moonSpring=(day,night,rain)=>day%3===1 ? night*(1-clamp(rain)) : 0
// Only one guest can occupy the shelf. Daytime market and tea visits are unchanged.
export function lookoutVisitor(day,period,rain){
 if(period!=='evening'||rain>=.1)return null
 return [null,'scholar',null,'grandpa'][day%4]
}
export const pipRest=(day,rain)=>day%3!==2 && rain<.25
export const breezePhase=(day,time)=>((time+day*17)%83)/9

// Advance only while standing at the stone or seated. One visit per eligible morning.
export function ishiCourtStage(day,period,rain,seconds){
 if(period!=='morning'||day%7!==4||rain>=.1)return null
 if(seconds<18)return 'remembrance'
 return day%14===4 && seconds<78 ? 'reflection' : null
}
