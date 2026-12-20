import {around} from '../world.js'
import {lake} from './lakeRide.js'
import {wind} from './wind.js'

const edge=around(lake,.362,4.52)
export const lawn=around(lake,.397,4.52)
export const fishWatch={look:0,pond:0,pondAt:lake.clone(),ducks:0,duckAt:lake.clone(),lastJump:-Infinity,get alert(){return wind.time.value-this.lastJump<.62},n:around(lake,.372,4.404),at:around(lake,.192,4.17)}
// The guest sits back on the slope, with feet extended instead of hanging down.
function sitOnSlope(B,t,w){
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
