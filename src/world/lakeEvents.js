// Offsets change with the day without consuming the world's placement seed.
export const birdTime=(t,day)=>(t+day*23)%97
export const fishTime=(t,day)=>(t+day*7)%37
export const jumpHeight=u=>.84*u*(1-u)
export const firelight=(dusk,night,rain)=>Math.max(dusk,night*.66)*Math.max(0,1-2*rain)
