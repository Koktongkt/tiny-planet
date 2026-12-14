import {cast} from './cast.js'
// Frequency in radians per second, damping ratio, response to travel and wind.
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
  const [rate,damping,weight,wind]=cast[name].spring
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

// Pose offsets are shared by the studio and the live drivers.
export function response(name,motion){
  return {
    body(B){
      B.chest.rotation.x+=motion.settle*.19
      B.head.rotation.x-=motion.settle*.10
      B.head.rotation.z-=motion.roll*.105
      B.chest.rotation.z+=motion.roll*.074
      if(name==='Momo'){
        const compress=Math.max(0,motion.settle)
        B.root.position.y-=.013*compress
        for(const side of ['L','R']){
          B['th'+side].rotation.x-=.38*compress
          B['sh'+side+'n'].rotation.x+=.76*compress
          B['ft'+side].rotation.x-=.38*compress
          B['up'+side].rotation.z+=(side==='L'?-1:1)*.44*compress
        }
      }
    },
    basket(item,y){
      item.rotation.x=.17*motion.pitch
      item.rotation.z=.1*motion.roll
      item.position.y=y-.009*motion.settle
    },
    dress(r){
      const {pitch,roll,cloth}=motion
      if(r.hair){r.hair.rotation.x+=.033*pitch;r.hair.rotation.z+=.038*roll}
      if(r.plaits)r.plaits.rotation.x=.38*cloth
      if(r.kerchief)r.kerchief.rotation.x=.045*cloth
      if(r.hat)r.hat.rotation.set(-.23+.13*pitch,0,-.035+.10*roll)
      if(r.cap)r.cap.rotation.set(.13*pitch,0,.14*roll)
      if(r.knot)r.knot.rotation.set(.69*cloth,.34+.51*roll,.22*pitch)
      if(r.apron)r.apron.rotation.set(-.105*Math.abs(cloth),0,.008*roll)
      if(name!=='Shizuka'){
        if(r.leftSleeve)r.leftSleeve.rotation.x=.033*cloth
        if(r.rightSleeve)r.rightSleeve.rotation.x=.029*cloth
      }else{
        if(r.leftSleeve)r.leftSleeve.rotation.x=.26*cloth-.09*pitch
        if(r.rightSleeve)r.rightSleeve.rotation.x=.21*cloth+.09*pitch
      }
    },
  }
}
