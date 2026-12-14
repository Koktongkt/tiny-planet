// Studio candidates. All offsets are in the skeleton's rest space.
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const pulse=(t,start,end,ramp)=>smooth((t-start)/ramp)*smooth((end-t)/ramp)
const timings={Ren:1.05,Momo:.76,Tetsuo:1.28}
const greetings={
  Shizuka:{bow:.27,nod:.13,duration:2.45,tilt:-.04},
  Sachi:{bow:.085,nod:.12,duration:1.95,tilt:.11},
  Ume:{bow:.105,nod:.22,duration:2.85,tilt:-.035},
}
export function sitWeight(name,t){
  return pulse(t,.35,5.65,timings[name])
}
export function seatPose(B,S,w,t,name){
  const angle=Math.PI*.5*w
  const a=S.hipY-S.knY, dz=S.knL.z-S.hpL.z
  // Move the pelvis opposite the change in the hip-to-knee vector.
  // The shins stay vertical and the ankle stays above the same point.
  B.root.position.y=a*(Math.cos(angle)-1)-dz*Math.sin(angle)
  B.root.position.z=dz*(1-Math.cos(angle))-a*Math.sin(angle)
  B.root.rotation.x=0
  B.hips.rotation.set(0,0,0)
  B.hips.position.x=0
  B.hips.scale.setScalar(1)
  const lean=Math.sin(Math.PI*w)*(t<3?.26:.39)
  B.chest.rotation.x+=lean
  B.head.rotation.x-=lean*.65
  for(const side of ['L','R']){
    B['th'+side].rotation.set(-angle,0,0)
    B['sh'+side+'n'].rotation.set(angle,0,0)
    B['ft'+side].rotation.set(0,0,0)
    if(name!=='Ren'){
      const upper=B['up'+side].rotation, lower=B['fo'+side].rotation
      upper.x+=(-.53-upper.x)*w-.24*lean
      lower.x+=(-.54-lower.x)*w
    }
  }
  // Small acknowledgement while seated.
  B.head.rotation.y+=w*.24*pulse(t,2.1,4,.5)
  B.head.rotation.x+=w*.13*pulse(t,2.68,3.38,.32)
}
export function greetingPose(B,name,t){
  const p=greetings[name], u=(t-.4)/p.duration
  const look=pulse(t,.15,5.7,.55)
  const bow=pulse(u,.08,.95,.38)
  B.chest.rotation.x+=p.bow*bow
  B.head.rotation.y-=.25*look
  B.head.rotation.x+=p.nod*bow+.11*pulse(t,4.02,4.86,.4)
  B.head.rotation.z+=p.tilt*look
  if(name==='Sachi'){
    const wave=pulse(u,0,1,.24)
    B.upR.rotation.z+=1.38*wave
    B.upR.rotation.x-=.82*wave
    B.foR.rotation.x-=1.36*wave
    B.foR.rotation.z+=.32*wave*Math.sin(u*13)
  }
}
