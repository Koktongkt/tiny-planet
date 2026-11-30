// Lightweight rooftop visitor schedule, pure and independently testable.
export const ROOF_PERCH = [0.021, 1.052, 0.019] // cottage room units: top .97 + nest .041 + lining .041
const between = (min,max,random) => min + (max-min)*random()
export function newRoofVisit(random=Math.random) {
  return { phase:'away', time:0, duration:between(5,13,random), side:1, chirp:0 }
}
export function stepRoofVisit(s,dt,daylight,random=Math.random) {
  s.time += Math.min(Math.max(0,dt),0.1)
  let chirp=false
  const enter=(phase,duration)=> { s.phase=phase; s.time=0; s.duration=duration }
  if (s.phase==='away') {
    if (s.time>=s.duration && daylight) { s.side=random()<0.5?-1:1; enter('arriving',3.5) }
  } else if(s.phase==='arriving') {
    // Finish a landing already in progress; if rain or dusk arrives, leave shortly afterwards.
    if(s.time>=s.duration) { enter('perched',between(18,36,random)); s.chirp=between(1.5,4,random) }
  } else if(s.phase==='perched') {
    if(s.time>=s.duration || !daylight) enter('departing',3.6)
    else if(s.time>=s.chirp) { chirp=true; s.chirp=s.time+between(7,14,random) }
  } else if(s.phase==='departing' && s.time>=s.duration) enter('away',between(28,68,random))
  return chirp
}
// Positions use the same local frame/scale as the baked cottage. Quadratic approach
// rises clear of the chimney and slows to a stop over the nest.
const clamp=x=>Math.max(0,Math.min(1,x))
const lerp=(a,b,t)=>a+(b-a)*t
export function roofPose(s) {
  const [x,y,z]=ROOF_PERCH
  if(s.phase==='away') return { visible:false, flying:false, x,y,z,yaw:0.28,pitch:0,roll:0,flap:0 }
  if(s.phase==='perched') return { visible:true,flying:false,x,y,z,yaw:0.28+0.35*Math.sin(s.time*0.55),pitch:0.025*Math.sin(s.time*1.5),roll:0.025*Math.sin(s.time*0.8),flap:0 }
  const p=clamp(s.time/s.duration), arriving=s.phase==='arriving', u=arriving?1-p:p
  const travel=u*u, side=s.side, angle=Math.atan2(side*3.7,4.1)
  const heading=arriving?angle+Math.PI:angle, blend=arriving?clamp(u*4):clamp(p*5)
  const yaw=0.28+Math.atan2(Math.sin(heading-0.28),Math.cos(heading-0.28))*blend
  return { visible:true,flying:true,x:lerp(x,side*3.7,travel),y:y+0.30*Math.sin(Math.PI*u)+1.15*travel,z:lerp(z,4.1,travel),
    yaw,pitch:(arriving?0.18:-0.20)*Math.sin(Math.PI*u),roll:side*0.12*Math.sin(Math.PI*u),flap:Math.sin(s.time*2*Math.PI*7.5)*0.78 }
}
