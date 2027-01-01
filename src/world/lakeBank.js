import {around} from '../world.js'
import {lake,waterRadius} from './lakeRide.js'
import {wind} from './wind.js'

const edge=around(lake,.362,4.52)
export const lawn=around(lake,.397,4.52)
export const fishWatch={look:0,pond:0,pondAt:lake.clone(),ducks:0,duckAt:lake.clone(),lastJump:-Infinity,get alert(){return wind.time.value-this.lastJump<.62},n:around(lake,.372,4.404),at:around(lake,.192,4.17)}
// The guest sits back on the slope, with feet extended instead of hanging down.
function sitOnSlope(B,t,w){
  toss(B,w,true)
  for(const side of ['L','R']){
    const leg=B['sh'+side+'n'].rotation
    leg.x+=(.43-leg.x)*w
    B['th'+side].rotation.z+=w*(side==='L'?-.11:.11)
    B['ft'+side].rotation.x+=.22*w
  }
}
export const guestBank={n:around(lake,.379,4.632),at:lake,stage:'bankRest',dur:24,pose:sitOnSlope}
export const restingAtLake=p=>p.marketSeat?.n===edge || p.lakeLawn===lawn

// Each foot skims the surface at the end of a slow swing. Ripples use the
// same clock as the shins, including when the player pauses the game.
export const dipPhase=(side,time)=>(time/2.65+.5*side)%1
function dipFeet(B,t,w){
  toss(B,w,false)
  for(let i=0;i<2;i++){
    const s=i?'R':'L', phase=dipPhase(i,wind.time.value)
    const lift=.5-.5*Math.cos(phase*Math.PI*2)
    B['th'+s].rotation.z+=(i?1:-1)*.075*w
    B['sh'+s+'n'].rotation.x-=w*(.16+.75*lift)
    B['ft'+s].rotation.x+=w*(.15+.5*lift)
  }
  B.head.rotation.y+=w*fishWatch.look
  B.head.rotation.x+=w*(.13+.08*Math.sin(t*.85))
}
export const bankSeat={n:edge,bench:edge,top:-.007,fwd:lake.clone().projectOnPlane(edge).normalize(),
  approach:around(lake,.384,4.52),label:'the grassy bank',pose:dipFeet,companion:fishWatch}

export function lieOnBank(p){
  p.n.copy(lawn)
  p.fwd.copy(bankSeat.fwd).projectOnPlane(lawn).normalize().applyAxisAngle(lawn,1.51)
  p.face.copy(p.fwd)
  p.move=p.gs=p.h=p.vy=0
  p.target=null
  p.lakeLawn=lawn
  window.__herRest='lie'
  window.__camBehind?.()
  window.__camShot='lie'
}
export function riseFromBank(p){
  if(!p.lakeLawn)return
  p.lakeLawn=null
  window.__herRest=null
  window.__camShot=null
}

// A single pebble, shared between the two seats. The first splash is the
// end of the throw, then the stone loses height and speed at each contact.
export const impacts=[.72,1.04,1.27]
export const pebble={start:-Infinity,guest:false,busy:false}
export function skipStone(time,guest=false){
  if(pebble.busy||time-pebble.start<2.5)return false
  pebble.start=time
  pebble.guest=guest
  return true
}
export function skipPoint(out,a){
  const i=a<impacts[0]?0:a<impacts[1]?1:2
  const begin=i?impacts[i-1]:.31
  const u=Math.max(0,Math.min(1,(a-begin)/(impacts[i]-begin)))
  const d=i===0?.09+.49*u:i===1?.58+.322*u:.902+.196*u
  out.z=d
  out.x=-.1-.16*d
  out.y=(i===0?(.216+(pebble.guest?.04:0))*(1-u):0)+4*u*(1-u)*(i===0?.11:i===1?.088:.043)
  return out
}
// Compute the three planet-local sources in exactly the frame of the rings.
// Consume each crossing even if the bank is cold or audio is muted. A slow
// frame should never release a burst of impacts.
export function skipContacts(seat){
  const f=lake.clone().projectOnPlane(seat.n).normalize(),side=seat.n.clone().cross(f)
  const points=impacts.map(t=>{
    const p=skipPoint({},t)
    return seat.n.clone().multiplyScalar(waterRadius).addScaledVector(f,p.z).addScaledVector(side,p.x).normalize()
  })
  let start,next
  return (age,play)=>{
    if(start!==pebble.start){start=pebble.start;next=0}
    while(next<impacts.length&&age>=impacts[next]){
      const i=next++
      if(age-impacts[i]<.16)play?.('skip',{source:points[i],range:3.4,vol:(pebble.guest?.76:1)*(1-.21*i),rate:.93+.11*i})
    }
  }
}
function toss(B,w,guest){
  const a=wind.time.value-pebble.start
  if(a<0||a>1.9)return
  const follow=Math.min(1,a*3,(1.9-a)*2)
  B.head.rotation.x+=w*follow*.16
  if(guest!==pebble.guest){
    B.head.rotation.y+=w*follow*(guest?-.31:.31)
    return
  }
  const draw=Math.sin(Math.PI*Math.min(1,a/.31))
  const release=Math.sin(Math.PI*Math.max(0,Math.min(1,(a-.18)/.55)))
  B.upR.rotation.x+=w*(.65*draw-1.2*release)
  B.upR.rotation.z-=w*(.55*draw+.29*release)
  B.foR.rotation.x-=w*.58*draw
}
