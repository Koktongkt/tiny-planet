// Gaze and posture accents layered over the rig's existing breathing and blink.
// Durations are seconds, angles radians. Positive pitch looks down.
const profiles = {
  Ren:     { start:.6, span:2.3, yaw:-.12, pitch:.26, tilt:.05, lean:.034, nod:.0 },
  Momo:    { start:1.2, span:1.6, yaw:.54, pitch:-.24, tilt:.18, lean:.105, nod:.07 },
  Shizuka: { start:2.1, span:2.8, yaw:-.3, pitch:.02, tilt:-.07, lean:.028, nod:.17 },
  Tetsuo:  { start:1.7, span:3.4, yaw:.43, pitch:-.08, tilt:.025, lean:.06, nod:.04 },
  Sachi:   { start:.45, span:2.8, yaw:-.38, pitch:.13, tilt:-.11, lean:.048, nod:.09 },
  Ume:     { start:1.05, span:4.1, yaw:.19, pitch:.055, tilt:.04, lean:.023, nod:.16 },
}
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
export function idleLayer(name,reduced=false){
  const p=profiles[name]
  if(!p)throw Error('Unknown idle profile: '+name)
  return (B,st)=>{
    if((st.act && !st.stepIdle) || st.cartGrips || st.talking || st.wave || st.move>=1)return
    const u=(st.idleTime-p.start)/p.span
    if(!(u>0 && u<1))return
    const amount=(reduced?.25:1)*(1-smooth(st.move))*(st.stepIdle?1:1-(st.actW||0))
    const gaze=amount*smooth(u/.24)*smooth((1-u)/.3)
    const follow=amount*smooth((u-.08)/.34)*smooth((1-u)/.24)
    const nod=amount*Math.sin(Math.PI*smooth((u-.34)/.42))**2
    const h=B.head.rotation, c=B.chest.rotation
    h.y+=p.yaw*gaze
    h.z+=p.tilt*follow
    h.x+=p.pitch*gaze+p.nod*nod
    c.y+=p.yaw*.24*follow
    c.z+=Math.sign(p.yaw)*p.lean*follow
    c.x+=p.pitch*.2*follow+p.nod*.36*nod
  }
}

// Installed only by the lazy character loaders. Cooldowns run in walker seconds.
// Sample once per opportunity, independently of frame rate and world placement RNG.
export function installIdle(st,name,reduced=false,random=Math.random){
  if(!st.contextual || !Object.hasOwn(profiles,name))return
  const p=profiles[name]
  let cooldown=0, still=0, remaining=0, previous=null, tried=false
  let pathChoice=null
  st.idleLayer=idleLayer(name,reduced)
  st.idleTime=0
  // Ume normally stretches on every pause. Reserve some for a cane-supported nod.
  if(name==='Ume')st.pathPause=(paused,normal)=>{
    if(!paused){pathChoice=null;return null}
    return pathChoice??=(cooldown<=0 && random()<.45?'look':normal)
  }
  st.stepIdle=(dt,busy,near,stage,daylight)=>{
    cooldown=Math.max(0,cooldown-dt)
    const a=st.act
    const cue=name==='Shizuka'?a==='teaIdle' && near:
      name==='Momo'?(a==='look' && stage==='browse') || (a==='play' && near && !st.life?.fid):
      name==='Tetsuo'?a==='look' && daylight && stage!=='browse':
      name==='Sachi'?a==='look' && (near || stage==='browse' || daylight):
      a==='look'
    if(previous!==a || !cue){previous=a;remaining=still=st.idleTime=0;tried=false}
    if(!cue || busy || st.move>.05 || st.cartGrips || st.holdBale || st.wave){
      remaining=still=st.idleTime=0
      return
    }
    if(remaining>0){
      remaining=Math.max(0,remaining-dt)
      st.idleTime=remaining?p.start+p.span-remaining:0
      return
    }
    still+=dt
    if(tried || still<(name==='Ume'?.32:.72))return
    tried=true
    if(cooldown>0 || (name!=='Ume' && random()>(near?.78:.55)))return
    cooldown=28+random()*24
    remaining=p.span
    st.idleTime=p.start
  }
  return ()=>{
    delete st.idleLayer
    delete st.idleTime
    delete st.stepIdle
    delete st.pathPause
  }
}
