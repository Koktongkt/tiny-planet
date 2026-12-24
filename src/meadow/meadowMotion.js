import * as T from 'three'
import {R,height} from '../world.js'
import {meadowModel,spreadWing} from './meadowWildlife.js'
import {millYard,WIND_DIR,WIND_SIDE} from '../world/meadowLayout.js'
import {actors,insideBlocker,legBlocked} from '../world/blockers.js'
import {gap,turn,smooth} from './animalVisits.js'
import {hopAlong,poseRabbit} from './rabbitMotion.js'

const {sin,cos,PI,min,max}=Math
const side=new T.Vector3(),basis=new T.Matrix4(),aim=new T.Vector3()
const sides=[-1,1]
export const point=(x,y)=>millYard(x,y).n
export function shift(n,x,y){
 return n.clone().addScaledVector(WIND_SIDE,x/R).addScaledVector(WIND_DIR,y/R).normalize()
}
export function frame(obj,n,f,lift=0){
 obj.position.copy(n).multiplyScalar(R+height(n)+lift)
 aim.copy(f).projectOnPlane(n).normalize()
 obj.quaternion.setFromRotationMatrix(basis.makeBasis(side.crossVectors(n,aim),n,aim))
}
// kind: 0 and 1 are rabbits (one folded ear, or both up), 2 and over are songbirds. id: its own clock, by default the kind
export function critter(group,kind,x,y,id=kind){
 const i=id,rabbit=kind<2,model=meadowModel(rabbit?(kind?'alert':'rabbit'):'bird')
 const nodes={}
 if(!rabbit){
   for(const s of sides){
     const wing=spreadWing(s)
     wing.name='spread'+s
     model.getObjectByName('body').add(wing)
   }
 }
 model.traverse(o=>{if(o.name)nodes[o.name]=o})
 group.add(model)
 const {n,fwd}=millYard(x,y,i%2?.68:-.58)
 return {i,kind,rabbit,model,nodes,n,f:fwd,home:n.clone(),goal:n.clone(),travel:0,wait:i*.53+1,air:0,r:rabbit?.077:.049}
}
const clear=p=>!insideBlocker(p,{who:'pet',grow:.077})
export function level(a){a.f.addScaledVector(a.n,-a.f.dot(a.n));if(a.f.lengthSq()<1e-6)a.f.set(a.n.y,a.n.z,a.n.x).cross(a.n);a.f.normalize()}
export function walk(a,dest,dt,pace){
 const d=gap(a.n,dest)
 if(d<.014)return false
 const angle=turn(a.n,a.f,dest,dt*2.2)
 if(angle>.62)return true
 aim.copy(a.n).lerp(dest,min(1,pace*dt/d)).normalize()
 if(!clear(aim)||legBlocked(a.n,aim,{who:'pet',grow:a.r}))return false
 const stride=gap(a.n,aim)
 actors.place(a,aim,a.r,clear)
 const step=gap(a.n,aim)
 a.n.copy(aim);a.travel+=step
 level(a) // the ground curves: keep facing along it on a long walk
 return step>stride*.05
}
export function step(a,t,dt,walking,tilt,food,hidden){
 const {nodes:b,n,f,model,rabbit,air,i}=a
 const flying=air>.012,fly=flying&&!a.perched,body=b.body
 if(flying||a.lift>0)actors.remove(a)
 else actors.place(a,n,a.r,clear)
 if(rabbit){
   // the rabbit has its own hop and poses
   const hop=hopAlong(a,dt,walking)
   frame(model,hop.n,hop.f,.003)
   poseRabbit(a,t,dt,walking,tilt,food)
   shade(a,hidden)
   return
 }
 frame(model,n,f,.003)
 const cycle=(t+i*1.67),blink=max(0,1-Math.abs((cycle%3.84)-1.3)*11)
 const phase=a.travel/.086
 a.run=T.MathUtils.damp(a.run||0,walking?1:0,18,dt)
 const leap=a.run*max(0,sin(PI*(phase%1)))
 const nip=fly||walking||tilt?0:food?.78+.21*sin(15*t):max(0,sin(cycle*1.22))**4
 const lift=(a.perched||a.forest?0:air)*1000+leap*16
 b.ground.visible=!flying
 b.ground.scale.setScalar(1-.22*leap)
 for(const s of sides)b['eye'+s].scale.y=1-.93*blink
   const trill=fly||nip>.1?0:max(0,sin(cycle*1.7))**6
   body.position.y=39+lift+1.2*sin(5*cycle)-nip*7
   body.rotation.set(nip*.86-.35*trill+.17*fly,0,tilt*.32+.13*sin(cycle*3))
   b.bill.rotation.x=-trill*(.35+.26*sin(32*t))
   b.chin.rotation.x=-b.bill.rotation.x
   for(const s of sides){
     b['wing'+s].visible=!fly
     b['spread'+s].visible=fly
     b['spread'+s].rotation.z=s*(.39+1.04*sin(27*t+i))
     b['feet'+s].position.y=lift+(fly?7:0)
     b['feet'+s].rotation.x=fly?-.96:0
     b['tail'+s].rotation.x=.41+.15*sin(cycle*6)
   }
 shade(a,hidden||flying)
}
// the grass parts round the ones standing in it
function shade(a,hidden){
 if(a.forest||a.slot===undefined)return
 const grass=window.flockGrass?.[a.slot]
 if(grass){if(hidden)grass.set(0,0,0);else grass.copy(a.model.position)}
}
