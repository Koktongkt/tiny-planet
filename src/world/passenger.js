import {fare} from '../systems/train.js'

// Drive all interactions from the same absolute clock as wheel rotation.
// A transaction can only start with enough dwell remaining to finish safely.
export const crossing=.22
const ramp=.52
const clamp=x=>Math.max(0,Math.min(1,x))
export const ease=x=>clamp(x)**2*(3-2*clamp(x))
export function journey(tour,origin,wallet){
  const n=tour.legs.length, next=i=>(i+1)%n
  const j={time:tour.legs[origin].start-2.6,station:origin,destination:next(origin),
    mode:'platform',since:0,door:0,stop:-1,step:0,canBoard:false,canExit:false,
    progress:0,leg:0,remaining:0,arrived:false}
  function sample(){
    const t=((j.time%tour.period)+tour.period)%tour.period
    let i=n-1
    while(i>0 && tour.legs[i].start>t)i--
    const leg=tour.legs[i], elapsed=t-leg.start
    j.leg=i
    j.remaining=Math.max(0,tour.dwell-elapsed)
    j.stop=j.remaining>0?i:-1
    j.door=ease(Math.min(elapsed,j.remaining)/ramp)
    j.progress=clamp((elapsed-tour.dwell)/leg.run)
    j.step=clamp((j.time-j.since)/crossing)
    if(j.step>=1){
      if(j.mode==='boarding')j.mode='riding'
      if(j.mode==='alighting'){
        j.mode='platform';j.arrived=true;j.destination=next(j.station)
      }
    }
    j.visibility=j.mode==='boarding'?1-ease(j.step):j.mode==='alighting'?ease(j.step):j.mode==='riding'?0:1
    const ready=j.door===1 && j.remaining>crossing+ramp
    j.canBoard=j.mode==='platform' && !j.arrived && j.stop===j.station && ready
    j.canExit=j.mode==='riding' && j.stop!==j.station && ready
    j.cost=fare(wallet.rides(),wallet.coins()).cost
  }
  function transition(mode){j.since=j.time;j.mode=mode;sample();return true}
  j.board=()=>{
    if(!j.canBoard)return false
    const f=fare(wallet.rides(),wallet.coins())
    if(!f.ok)return false
    wallet.pay(f.cost)
    return transition('boarding')
  }
  j.exit=()=>{
    if(!j.canExit)return false
    j.station=j.stop
    return transition('alighting')
  }
  j.select=i=>{
    if(j.mode!=='platform'||j.arrived||!Number.isInteger(i)||i<0||i>=n||i===j.station)return false
    j.destination=i
    return true
  }
  j.advance=dt=>{
    j.time+=dt
    sample()
    if(j.canExit && j.stop===j.destination && j.remaining<=crossing+ramp+.8)j.exit()
    if(j.arrived && j.stop!==j.station){j.arrived=false;sample()}
  }
  sample()
  return j
}
