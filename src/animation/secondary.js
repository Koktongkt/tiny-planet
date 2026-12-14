// Frequency in radians per second, damping ratio, response to travel and wind.
const profiles={
  Ren:[13,.62,.64,.35],
  Momo:[16,.38,1.05,.6],
  Shizuka:[9,.56,.62,.95],
  Tetsuo:[11,.50,.75,.55],
  Sachi:[14,.43,.8,1],
  Ume:[8,.84,.31,.27],
}
const limit=(x,max)=>Math.max(-max,Math.min(max,x))
export function spring(rate,damping,max){
  let x=0,v=0
  return (target,dt)=>{
    const steps=Math.ceil(Math.min(dt,.25)*120)
    if(steps<=0)return x
    const h=Math.min(dt,.25)/steps
    for(let i=0;i<steps;i++){
      v+=h*(rate*rate*(limit(target,max)-x)-2*damping*rate*v)
      x=limit(x+h*v,max)
      if(Math.abs(x)===max&&v*x>0)v=0
    }
    return x
  }
}
export function secondaryMotion(name){
  const [rate,damping,weight,wind]=profiles[name]
  const pitch=spring(rate,damping,1),roll=spring(rate*.85,damping,1)
  const cloth=spring(rate*.76,damping,1),settle=spring(rate*1.1,damping,1)
  const out={}
  return (dt,step,brake,turn,breeze,impact)=>{
    out.pitch=pitch(weight*(.48*step+brake+impact)+.24*wind*breeze,dt)
    out.roll=roll(weight*turn+wind*.55*breeze,dt)
    out.cloth=cloth(wind*breeze+weight*(turn+.6*step+.6*brake),dt)
    out.settle=settle(weight*(impact+.72*brake+.24*step),dt)
    return out
  }
}
