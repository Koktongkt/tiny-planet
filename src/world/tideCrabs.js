import {animalOutline} from '../animals/ink.js'
import {wildlifeTemplate} from '../memory/wildlife.js'
import {Group,Vector3,Matrix4,Raycaster,MathUtils} from 'three'
import {compose,mkOutline} from '../props/kit.js'
import {skerries,beacon} from './harbourPlan.js'
import {R,SEA_W} from '../world.js'
import {WATER_DROP} from './shoreSetting.js'

const {sin,cos}=Math, smooth=MathUtils.smoothstep
const ink=animalOutline('crab',mkOutline)
const shell='#ec643e',tip='#ffad61',dark='#482f32'
function part(id,draw){
 return wildlifeTemplate('crab:'+id,keep=>{
   const group=compose(draw)
   for(const mesh of group.children)if(mesh.userData.outline)mesh.material=ink
   return keep(group,ink)
 }).clone()
}
export function shoreCrab(){
 const root=new Group(),body=part('body',k=>{
   k.ball([.054,.034,.039],[0,.039,0],shell)
   k.ball([.043,.018,.021],[0,.029,.021],'#ffcf91')
   for(const s of [-1,1]){
     k.ball([.009,.015,.009],[s*.021,.066,.018],tip)
     k.ball(.0095,[s*.021,.077,.019],dark)
     k.ball(.0031,[s*.019,.081,.027],'#fffbe8',{out:false})
     k.ball([.009,.004,.003],[s*.034,.046,.029],'#ffb181',{out:false})
   }
 })
 root.add(body)
 const claws=[],legs=[]
 for(const s of [-1,1]){
   const claw=part('claw'+s,k=>{
     k.ball([.024,.009,.009],[s*.013,-.006,.002],shell,{rot:[0,0,s*.4]})
     k.ball([.019,.017,.016],[s*.036,.007,.008],shell)
     for(const j of [-1,1])k.ball([.007,.013,.01],[s*.036+j*.009,.021,.009],tip,{rot:[0,0,-j*.33]})
   })
   claw.position.set(s*.04,.034,.022)
   body.add(claw)
   claws.push(claw)
   const feet=part('feet'+s,k=>{
     for(const j of [-1,0,1]){
       k.ball([.022,.006,.007],[s*.05,.023,j*.018],shell,{rot:[0,0,s*.28]})
       k.ball([.006,.017,.006],[s*.072,.014,j*.022],tip,{rot:[0,0,s*.44]})
     }
   })
   root.add(feet);legs.push(feet)
 }
 return {root,pose(t,moving){
   body.position.y=.0014*sin(t*3)+.003*moving*Math.abs(sin(t*15))
   body.rotation.z=.035*sin(t*3)
   for(let i=0;i<2;i++){
     legs[i].position.y=moving*.006*Math.max(0,sin(t*15+i*Math.PI))
     legs[i].position.x=moving*.006*cos(t*15+i*Math.PI)
     claws[i].rotation.z=(i?1:-1)*(.19+.12*sin(t*3+i)+.48*Math.pow(Math.max(0,sin(t*1.8+i)),4))
   }
 }}
}
// Tide phase matches harbourSwell. Fade away before high tide or storm spray.
export function crabWindow(t,phase,rain,night,i){
 const time=(t+113-i*9)%173
 return (1-smooth(Math.abs(cos(phase)),.19,.47))*(1-smooth(rain,.1,.45))*
   (1-smooth(night,.37,.77))*smooth(time,0,2)*(1-smooth(time,35,37))
}
export function rockCrabs(outcrops){
 const root=new Group()
 const actors=[2,0].map((index,i)=>{
   const crab=shoreCrab(),site=skerries[index],up=site.n
   const front=beacon.n.clone().projectOnPlane(up).normalize(),side=up.clone().cross(front)
   const base=up.clone().multiplyScalar(R+SEA_W-WATER_DROP)
   const ray=new Raycaster(),path=[]
   // Measure the real uneven granite surface once, with no raycasts during play.
   for(let j=0;j<=20;j++){
     const origin=base.clone().addScaledVector(side,site.s*(j/20-.5)*.51).addScaledVector(up,.55)
     ray.set(origin,up.clone().negate())
     const hit=ray.intersectObject(outcrops.children[0],false)[0]
     if(!hit)throw new Error('Missing lighthouse ledge')
     path.push(hit.point)
   }
   crab.root.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(side,up,front))
   root.add(crab.root)
   return (t,phase,rain,night)=>{
     const k=crabWindow(t,phase,rain,night,i)
     crab.root.visible=k>.01
     if(!crab.root.visible)return
     const a=t+i*4.73,u=10+9.99*Math.tanh(2.9*sin(a*.47)),j=Math.floor(u)
     crab.root.position.lerpVectors(path[j],path[j+1],u-j).addScaledVector(up,-.083*(1-k))
     crab.root.scale.setScalar(i?.78:1)
     crab.pose(a,1-smooth(Math.abs(sin(a*.47)),.04,.64))
   }
 })
 return {root,step(...args){for(const actor of actors)actor(...args)}}
}
