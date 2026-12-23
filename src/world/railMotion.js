// Invert the travel time integral once per leg. Values in world units and seconds.
export function service(stops,length,limit,dwell=2.45,ramp=2.2){
  let period=0
  const legs=stops.map((s,i)=>{
    const distance=(stops[(i+1)%stops.length]-s+length)%length
    const count=Math.ceil(distance/.025),step=distance/count,clock=new Float64Array(count+1)
    for(let j=1;j<=count;j++)clock[j]=clock[j-1]+step/limit(s+(j-.5)*step)
    const run=clock[count]+ramp,start=period
    period+=run+dwell
    return {s,distance,run,start,clock,step}
  })
  const ease=t=>.5*(t-ramp/Math.PI*Math.sin(t*Math.PI/ramp))
  function travel(seconds){
    const cycle=Math.floor(seconds/period),time=seconds-cycle*period
    let i=legs.length-1
    while(i>0 && time<legs[i].start)i--
    const {start,run,clock,step}=legs[i],t=Math.max(0,time-start-dwell),left=run-t
    const u=t<ramp?ease(t):left<ramp?run-ramp-ease(left):t-ramp*.5
    let a=0,b=clock.length-1
    while(b-a>1){const mid=(a+b)>>1;if(clock[mid]<=u)a=mid;else b=mid}
    return cycle*length+(stops[i]-stops[0]+length)%length+step*(a+(u-clock[a])/(clock[b]-clock[a]))
  }
  function position(seconds){return ((stops[0]+travel(seconds))%length+length)%length}
  return {legs,period,travel,position,dwell}
}
