import {MathUtils as M,Vector3} from 'three'
import {height,R} from '../world.js'
import {waterRadius as r} from './lakeRide.js'
import {centre,side,facing,duckPose} from './duckFamily.js'
import {bankPads} from './lakeMargin.js'
import {shelter} from './wildlifeWeather.js'

export function atWater(x,z,out=new Vector3()){
 return out.copy(centre).multiplyScalar(Math.sqrt(r*r-x*x-z*z)).addScaledVector(side,x).addScaledVector(facing,z).normalize()
}
export const padTop=.021
export const pads=[.578,.822],padZ=1.057
export const frogPads=pads.map((x,i)=>({n:atWater(x,padZ),s:.115,spin:1.6+i*1.42,white:!i}))
export const rockX=1.506,rockZ=1.04
export const littleRock={x:1.727,z:.976}
export const ledges=[
 [rockX,rockZ,.177],[littleRock.x,littleRock.z,.123],
 [1.55,1.173,.102],[1.685,1.117,.088],[1.82,1.036,.071],[1.39,1.164,.065]
]
const probe=new Vector3()
export function groundLift(x,z){
 return Math.max(0,R+height(atWater(x,z,probe))-r)
}
const pad=i=>({x:side.dot(bankPads[i].n)*r,z:facing.dot(bankPads[i].n)*r,y:padTop})
const dry=(x,z)=>({x,z,y:groundLift(x,z)})
export const routes=[
 [pad(27),pad(29),dry(-.57,1.47)],
 [pad(36),pad(39),dry(2.26,1.027)]
]
const ease=M.smoothstep
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))
// One committed jump at a time. The two colonies keep different clocks.
export function satellite(o,i,t,sky,p){
 const path=routes[i],u=(t+i*13)%(i?47:39)
 const near=p?.n&&p.n.dot(atWater(path[2].x,path[2].z,probe))>Math.cos(.42/r)
 const want=u<6||u>31?0:u>12&&u<18&&!near&&sky.day>.32?2:1
 if(o.dest==null){o.dest=0;o.from=0;o.jump=-Infinity}
 if(t-o.jump>1.21&&o.dest!==want){
   o.from=o.dest;o.dest+=Math.sign(want-o.dest);o.jump=t
 }
 const a=path[o.from],b=path[o.dest],h=t-o.jump,q=M.clamp((h-.31)/.56,0,1)
 o.arc=4*q*(1-q);o.hopAge=h
 o.x=M.lerp(a.x,b.x,q);o.z=M.lerp(a.z,b.z,q)
 o.y=M.lerp(a.y,b.y,q)+o.arc*(i?.179:.154)
 o.press=.24*pulse(h,.06,.29,.32,.45)+.18*pulse(h,.79,.9,.93,1.1)
 o.croak=(.5+.5*Math.sin(11*t+i*4))**3*(shelter(sky)||u%6<2?1:.15)
 const aim=h<.87?Math.atan2(b.x-a.x,b.z-a.z):Math.PI+.44*Math.sin(t*1.7+i)
 o.yaw+=Math.atan2(Math.sin(aim-o.yaw),Math.cos(aim-o.yaw))*(1-Math.exp(-9*M.clamp(t-o.last,0,.1)))
 o.last=t
}
export function junior(o,t,sky,b){
 if(!b.active&&!shelter(sky)&&sky.day>.32&&t%37<.4&&t-o.swim>25)o.swim=t
 const a=t-o.swim,u=ease(a,.4,2.65),v=ease(a,3.1,5.8)
 o.tx=littleRock.x-.154*(u-v)+.037*Math.sin(v*Math.PI)
 o.tz=littleRock.z-.218*(u-v)
 o.water=pulse(a,1.07,1.79,4.44,5.16)
 o.splash=pulse(a,1.22,1.44,1.65,2.2)
 o.stroke=o.water*Math.sin(a*13)
 o.turtleYaw=-2.56-3.14*ease(a,2.25,3.8)-3.14*ease(a,5.74,7.33)+.12*Math.sin(t)
 o.turtleLook=.4+.35*Math.sin(t*1.4)
}
// A short independent daytime outing between swimming passes. Each chick
// reaches the grass at a different time while the mother waits in the shallows.
export function bankTrip(b,a,t){
 b.active=true;b.onBank=true;b.watch=0;b.age=32+a;b.fade=pulse(a,0,1.4,17.6,19)
 b.x=-1.96;b.z=.734
 for(let i=0;i<4;i++){
   const bird=b.birds[i],u=a-(i-1)*.46
   const step=pulse(u,2,6,11.2,15.2)
   const x=-1.98+i*.217+.018*Math.sin(t*2+i)
   const shallows=.788+(i-1)*.092
   const z=i?M.lerp(shallows,1.295+(i-1)*.066,step):.72+.074*pulse(a,0,4,14,18)
   const lift=i?groundLift(x,z):0,land=ease(lift,0,.075)
   const walk=land*(pulse(u,3,4.8,5.65,6.15)+pulse(u,11,11.5,12.6,13.6))
   const peck=pulse(u,7,7.56,7.85,8.29)
   duckPose(bird,i,t)
   bird.x=x;bird.z=z;bird.land=land;bird.lift=lift
   bird.yaw=i?.14*Math.sin(t*2+i)+Math.PI*ease(u,8.6,10.55):.79+.28*Math.sin(t*1.5)
   bird.pitch=.24*peck;bird.roll=.135*walk*Math.sin(u*17)
   bird.nod+=.54*peck;bird.glance+=i?0:.35*Math.sin(t)
   bird.bob+=.011*walk*Math.abs(Math.sin(u*17))
   bird.wake=(1-land)*(i?.65:.19);bird.ring=0;bird.smile=false
 }
}
