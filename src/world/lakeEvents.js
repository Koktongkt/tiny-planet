// Offsets change with the day without consuming the world's placement seed.
export const birdTime=(t,day)=>(t+day*23)%97
export const fishTime=(t,day)=>(t+day*7)%37
export const jumpHeight=u=>.84*u*(1-u)
export const firelight=(dusk,night,rain)=>Math.max(dusk,night*.66)*Math.max(0,1-2*rain)

export const dockRest=(day,rain)=>day%3===1 && rain<.13
export const moonPath=(day,night,rain)=>day%4===2 && night>.65 && rain<.1
// Entering the ring and immediately inspecting it belong to the same response.
// The visible ripple and the west-bank answer use this same clock.
export function sealPulse(now, last, entering, inspected) {
  return (entering && now - last > 9) || (inspected > last && inspected - last >= 3)
}
export const answerDay=day=>day%3===1
export const cycle=(t,day,length,duration,shift=0)=>Math.min(1,((t+day*13+shift)%length)/duration)
export const envelope=p=>p>=1 || p<=0 ? 0 : Math.min(1,p*6,(1-p)*6)
export const lakeGust=(t,day)=>cycle(t,day,111,11,54)

export function duckPass(t,day,light,rain){
  if(light<.35 || rain>.15 || day%4===3)return 1
  return cycle(t,day,197,32,160)
}
export const swarm=(t,day,dusk,night,rain)=>day%3===2 ? 0 :
  firelight(dusk,night,rain)*envelope(cycle(t,day,106,29,9))
