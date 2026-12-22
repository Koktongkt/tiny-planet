// Distances are measured along the spherical centreline in world units.
// side is positive inland. The access offset is measured east from the pad centre.
export const halts = [
  { name:'Village Square', lon:5.86, side:1, access:-.42, length:.42 },
  { name:'Lakeside', lon:.61, side:1, access:0, length:.83 },
  { name:'Harbour', lon:1.95, side:1, access:-.42, length:.74 },
  { name:'Camphor Forest', lon:2.70, side:-1, access:.56, length:.57 },
  { name:'Windmill Meadow', lon:4.51, side:-1, access:0, length:.66 },
]

// Minimum fill for a grade-limited line, followed by a short vertical curve.
// Two passes each way propagate the bound through the circular seam.
export function gradeLine(samples, step, limit=.065) {
  const n=samples.length, a=Float64Array.from(samples)
  for(const sign of [1,-1]) for(let i=0;i<2*n;i++){
    const j=(n+sign*(i%n))%n
    a[j]=Math.max(a[j],a[(j+n-sign)%n]-limit*step)
  }
  const radius=Math.max(1,Math.round(.26/step))
  return a.map((_,i)=>{
    let sum=0
    for(let k=-radius;k<=radius;k++)sum+=a[(i+k+n)%n]
    return sum/(2*radius+1)+.009
  })
}

// One review circuit, beginning with the rear observation car beside the village pad.
export function circuit(stops, length, cruise=.88, dwell=1.3, ramp=1.55) {
  const legs=[]
  let period=0
  stops.forEach((s,i)=>{
    const distance=(stops[(i+1)%stops.length]-s+length)%length
    const run=distance/cruise+ramp
    legs.push({s,distance,run,start:period})
    period+=dwell+run
  })
  function position(seconds){
    const time=((seconds%period)+period)%period
    let i=legs.length-1
    while(i>0 && time<legs[i].start)i--
    const {s,distance,run,start}=legs[i]
    const t=Math.max(0,time-start-dwell), left=run-t
    const ease=x=>x*.5-ramp*Math.sin(Math.PI*x/ramp)/(2*Math.PI)
    const d=t<ramp?cruise*ease(t):left<ramp?distance-cruise*ease(left):cruise*(t-ramp*.5)
    return (s+d)%length
  }
  return {period,position,legs}
}
