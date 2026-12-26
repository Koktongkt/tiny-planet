import {MathUtils as M} from 'three'
import {centre,side,facing} from './duckFamily.js'
import {waterRadius} from './lakeRide.js'
import {restingAtLake,fishWatch} from './lakeBank.js'
import {shelter} from './wildlifeWeather.js'

import {pads,padZ,rockX,rockZ} from "./shoreWildlife.js"
export {pads,padZ,rockX,rockZ}
const ease=M.smoothstep
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))
export function newPond(){
  return {last:-Infinity,hop:-Infinity,swim:-Infinity,visit:-Infinity,alarm:-Infinity,
    pad:0,rest:false,frogYaw:2.65,turtleYaw:-2.28,frogLook:0,turtleLook:0}
}
const turn=(a,b,dt)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*(1-Math.exp(-dt*7))
export function updatePond(o,t,sky,p,dog,b){
  const dt=M.clamp(t-o.last,0,.1)
  o.dt=dt
  o.last=t
  const local=p?.n&&p.n.dot(centre)>.94
  const rest=!!local&&restingAtLake(p)
  const pip=rest&&dog?.n?.dot(fishWatch.n)>Math.cos(.18/waterRadius)
  const seated=rest&&!o.rest
  const px=local?p.n.dot(side)*waterRadius:99,pz=local?p.n.dot(facing)*waterRadius:99
  if(seated)o.visit=t
  if((o.rest&&!rest)||(local&&!rest&&(p.move>.48||p.gs>.52||p.h>.09)&&Math.hypot(px-1,pz-1)<.87))o.alarm=t
  o.rest=rest
  const visit=rest?t-o.visit:99
  const shy=1-ease(t-o.alarm,.55,2.1)
  const wet=shelter(sky),night=sky.day<.27
  const pass=b.active?b.age:99
  const ducks=pass<14&&b.fade>.4&&b.flight<.1
  const curious=ducks&&pass>5.8&&pass<10.5
  // Commit to one landing even if the visitor gets up during the jump.
  const want=shy||night?0:visit<6||curious?1:ducks||rest?0:(t%17<6?1:0)
  if(t-o.hop>1.55&&o.pad!==want){
    o.hop=t;o.pad=want
  }
  const h=t-o.hop,q=M.clamp((h-.34)/.56,0,1)
  o.arc=4*q*(1-q)
  o.press=.26*pulse(h,.11,.32,.34,.45)+.22*pulse(h,.8,.91,.93,1.14)
  o.fx=M.lerp(pads[1-o.pad],pads[o.pad],q)
  o.land=pulse(h,.88,.94,1,1.83)
  o.croak=(.5+.5*Math.sin(t*12))**3*(visit<5||wet||t%8<2?1:.12)
  o.frogLook=M.damp(o.frogLook,pip&&visit<4.5?1:0,4,dt)
  const target=rest&&visit<4.5?Math.atan2((o.frogLook>.55?.79:px)-o.fx,.36):ducks?Math.atan2(b.x+.3-o.fx,b.z-padZ):2.73+.35*Math.sin(t*1.4)
  o.frogYaw=turn(o.frogYaw,h<.91?(o.pad?1.57:-1.57):target,dt)
  // The rock is outside the oar lane. Slide down, paddle a small loop, then climb.
  if(t-o.swim>16&&!night&&!wet&&!shy&&!b.active&&
    ((visit>3&&visit<3.3&&Math.floor(o.visit/14)%2===1)||t%27<.35))o.swim=t
  const a=t-o.swim
  const u=ease(a,.45,2.72),v=ease(a,3.25,5.98)
  o.tx=rockX-.305*(u-v)
  o.tz=rockZ-.163*pulse(a,.62,2.95,3.47,5.7)-.066*Math.sin(v*Math.PI)
  o.water=pulse(a,1.28,1.94,4.38,5.05)
  // On longer swims the adult dips below the surface independently of the pad frog.
  o.dive=Number.isFinite(o.swim)&&Math.floor(o.swim/27)%2===0?pulse(a,1.96,2.5,3.66,4.3):0
  o.stroke=o.water && o.water*Math.sin(a*10) // no swim yet: a is Infinity, whose sine is not a number
  o.splash=pulse(a,1.34,1.52,1.7,2.45)
  o.tuck=M.damp(o.tuck||0,Math.max(shy,night||wet?1:0,ducks?.65*pulse(pass,3,4,4.55,5.3):0)*(1-o.water),5,dt)
  const gaze=rest&&visit<7&&!ducks?Math.atan2((pip&&visit>5?.79:px)-o.tx,Math.max(.12,pz-o.tz)):ducks?Math.atan2(b.x+.45-rockX,b.z-rockZ):-2.35+.18*Math.sin(t)
  o.turtleYaw=turn(o.turtleYaw,a<6.1?-2.05-3.25*ease(a,2.4,3.73):gaze,dt)
  o.turtleLook=M.damp(o.turtleLook,rest&&visit<7&&!ducks?1:0,4,dt)
  o.watch=!shy&&!night&&visit<7?(visit<3?1:2):0
  o.pip=pip?o.watch:0
  o.hopAge=h
}
