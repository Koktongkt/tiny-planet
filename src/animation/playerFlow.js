import {SPR, spring} from '../physics/springs.js'

const clamp=(n,limit=1)=>Math.max(-limit,Math.min(limit,n))
const mix=(a,b,w)=>a+(b-a)*w
// One set of springs per player. Never advance phase or move the traveller here.
export function playerFlow(){
  const weight=SPR(), pivot=SPR(), jog=SPR(), sway=SPR(), bag=SPR(), hem=SPR(), gaze=SPR(), fringe=SPR()
  const out={shift:0,sink:0,closing:0,turn:0,bag:0,hem:0,weight:0}
  let last=0, closing=0, active=false
  return (B,st,L,dt,amount=1)=>{
    if(!st.footFrame || st.refined===false || st.act || st.air>.002 || st.fishing ||
       st.furniture?.k>.001 || L.skip || L.skid || !(dt>0)){
      last=0;active=false;closing=0
      for(const s of [weight,pivot,jog,sway,bag,hem,gaze,fringe])s.x=s.v=0
      return null
    }
    const speed=st.groundSpeed??st.v??0
    const accel=clamp((speed-last)/dt/5)
    if(speed>.32) {active=true;closing=0}
    if(active && speed<.16 && speed<last){closing=.24;active=false}
    last=speed
    closing=Math.max(0,closing-dt)
    const close=closing>0?Math.sin(Math.PI*closing/.24):0
    const m=Math.min(1,st.stepK||0), turn=clamp((st.turn||0)*.18)
    const k=amount*m, p=st.phase, stride=Math.sin(p), transfer=Math.cos(p)
    const run=clamp(spring(jog,st.runK||0,3.5,.9,dt))
    const bend=spring(weight,accel,3.1,.72,dt)*amount
    const bank=spring(pivot,turn*m,3.8,.78,dt)*amount
    const side=spring(sway,-transfer*m,5,.8,dt)*amount
    out.hair=spring(fringe,-.0017*bend+.00048*transfer*k,3.6,.56,dt)
    out.weight=k
    out.turn=bank
    out.closing=close*amount
    out.shift=.0055*side+.003*bank
    out.sink=k*(.001+.0032*transfer**4)+.003*close*amount+.002*Math.abs(bend)
    out.bag=spring(bag,.095*stride*k-.18*bend+.09*bank,2.7,.62,dt)
    out.hem=spring(hem,.09*bank-.045*stride*k,3.2,.7,dt)
    // Counter-rotate the shoulders and keep the eyes level through footfall.
    const tip=.115*bend-.06*k*run-.04*close*amount
    B.chest.rotation.x+=tip
    B.chest.rotation.y=mix(B.chest.rotation.y,.13*stride,k*.82)
    B.chest.rotation.z+=.04*side-.105*bank
    B.head.rotation.x+=spring(gaze,-tip*.78-.046*run*k,4,.8,dt)
    B.head.rotation.z+=.078*bank-.033*side
    B.head.rotation.y+=.12*bank
    if((L.waveU??9)>1.9 && (L.dodgeU??9)>.7 && !st.carryYarn && !st.greeting && !st.meadowMoment){
      for(const arm of ['L','R']){
        const sign=arm==='L'?1:-1
        const upper=B['up'+arm], lower=B['fo'+arm]
        // The contact cycle centres the left boot at phase zero.
        const swing=-sign*Math.sin(p-.16)
        upper.rotation.x=mix(upper.rotation.x,.09+.19*run+swing*(.44+.24*run),k)
        upper.rotation.z-=sign*(.053*run*k+.085*Math.abs(bank))
        lower.rotation.x=mix(lower.rotation.x,-.31-.61*run-.13*Math.max(0,-swing),k)
      }
    }
    return out
  }
}
export function followThrough(R,flow,hair){
  if(!flow)return
  // Life computes fresh offsets each frame. Keep its authored limits.
  if(hair){
    hair[8]=clamp(hair[8]+flow.hair,.003)
    hair[11]=clamp(hair[11]+flow.hair*.62,.002)
  }
  if(R.bag){
    R.bag.rotation.x+=flow.bag
    R.bag.rotation.z=R.bag.rotation.z*(1-.38*flow.weight)-flow.turn*.1
  }
  if(R.scarf)R.scarf.rotation.z=clamp(R.scarf.rotation.z+flow.hem,.3)
}
