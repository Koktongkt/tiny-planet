// Spot IDs and taken days come from the existing save. No second inventory or timers.
const days={berries:2,mushroom:2,tea:2,rice:3,bamboo:3,persimmon:3,stone:3,crystal:5,shard:3,glowmoss:2}
export const growDays=id=>days[id]||1
export function stage(sp,day,taken,wet,phase){
 const elapsed=taken===undefined?Infinity:day-taken
 const interval=sp.item==='mushroom'&&wet>.5?1:sp.days||growDays(sp.item)
 if(elapsed<interval)return elapsed<=0?'cut':'growing'
 // Leave everyday shells available. The two outer beds are uncovered near low tide.
 if(sp.item==='shell'&&/-[45]$/.test(sp.id)&&Math.abs(Math.cos(phase))>.52)return 'covered'
 return 'ripe'
}
export const canStand=(gap,heightChange)=>gap>=.17&&gap<=.27&&Math.abs(heightChange)<.061
