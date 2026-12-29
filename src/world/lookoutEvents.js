// Inputs come from the planet clock and its wetness decay. No additional save state.
import {moved,quietEvening} from '../npc/trips.js'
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
// Only one guest can occupy the shelf. Daytime market and tea visits are unchanged. When Ishi's turn falls on their quiet
// evening by the great tree, they come up on the next one instead, when the shelf is free.
const ishiEvening=moved(day=>day%4===3,quietEvening)
export function lookoutVisitor(day,period,rain){
 if(period!=='evening'||rain>=.1)return null
 return day%4===1 ? 'scholar' : ishiEvening(day) ? 'grandpa' : null
}
// Hoshino reads the stones of the court on one morning in seven.
export const courtReading=(day,period)=>period==='morning'&&day%7===2
/** has this person the lookout or its court to go to, on a dry day? */
export const lookoutGuest=(key,day,period)=>lookoutVisitor(day,period,0)===key||
 key==='grandpa'&&!!ishiCourtStage(day,period,0,0)||key==='scholar'&&courtReading(day,period)
export const pipRest=(day,rain)=>day%3!==2 && rain<.25
export const breezePhase=(day,time)=>((time+day*17)%83)/9

// Advance only while standing at the stone or seated. One visit per eligible morning.
export function ishiCourtStage(day,period,rain,seconds){
 if(period!=='morning'||day%7!==4||rain>=.1)return null
 if(seconds<18)return 'remembrance'
 return day%14===4 && seconds<78 ? 'reflection' : null
}
