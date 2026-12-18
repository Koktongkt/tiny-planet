// The world's shared wind clock (uTime for every swaying material). A leaf module, so assets can import it without
// pulling in world.js (and its import graph).
export const wind = { bank:{value:[0,0,0,0]}, time: { value: 0 } }

// Shared amplitude for exposed cloth, water and plants; the clock never resets.
const strength={clear:.32,cloudy:.46,drizzle:.52,breezy:.81,storm:1,rain:.65}
export const coastalWind={value:.32}
export function breezeAt(time,kind,rain=0){
 const gust=.5+.31*Math.sin(time*.76)+.19*Math.sin(time*1.41+.52)
 return Math.max(strength[kind]??.32,Math.min(1,rain)*.86)*(.62+.38*gust)
}
export function advanceBreeze(dt,kind,rain){
 coastalWind.value+=(breezeAt(wind.time.value,kind,rain)-coastalWind.value)*(1-Math.exp(-dt*1.8))
}
// Planet-local positions, limited to the two headlands.
export const coastGain=pos=>`(1.+(.22+uCoast*.96-.5)*(1.-smoothstep(3.1,5.1,distance(${pos}.xyz,vec3(7.39,-7.31,-.29)))))`

// Planet-local centre and strength of a passing woodland breeze.
export const forestWind={value:[0,0,0,0]}
export const forestGain=pos=>`(uForest.w*(1.-smoothstep(1.2,3.2,distance(${pos}.xyz,uForest.xyz))))`
