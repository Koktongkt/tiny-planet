// Reuse the market fish and rock crab. Only one pool of droplets, rings and
// drifting leaves is needed because the harbour clock gives events turns.
import {Group,InstancedMesh,MeshBasicMaterial,SphereGeometry,RingGeometry,DoubleSide,
 Object3D,Vector3,Matrix4,Color,MathUtils} from 'three'
import {R,SEA_W} from '../world.js'
import {east} from './harbourPlan.js'
import {swell,waveHeight} from './harbourSwell.js'
import {WATER_DROP} from './shoreSetting.js'
import {shoreCrab} from './tideCrabs.js'
import {sanctuary} from './tideSanctuary.js'
import {compose} from '../props/kit.js'
import {fish} from '../props/items/market.js'

const sea=R+SEA_W-WATER_DROP
const {sin,cos,PI}=Math, smooth=MathUtils.smoothstep
export function leap(u){
 return {height:1.48*u*(1-u),pitch:Math.atan2(1.48*(1-2*u),.83)}
}
export function harbourMoments(){
 const root=new Group(),crab=shoreCrab()
 const shoal=['#7eacc4','#ffa572'].map((color,i)=>{
   const g=compose(k=>fish(k,0,0,0,i?.68:.83,color))
   root.add(g)
   return g
 })
 const drops=new InstancedMesh(new SphereGeometry(1,7,5),new MeshBasicMaterial(),100)
 const rings=new InstancedMesh(new RingGeometry(.93,1,36),new MeshBasicMaterial({transparent:true,opacity:.73,side:DoubleSide,depthWrite:false}),12)
 for(const pool of [drops,rings]){
   pool.frustumCulled=false
   pool.setColorAt(0,new Color())
 }
 root.add(crab.root,drops,rings)
 const obj=new Object3D(),color=new Color(),basis=new Matrix4(),n=new Vector3(),x=new Vector3(),z=new Vector3()
 const visitor=new Vector3()
 const eye=new Vector3(),market=east.n.clone().multiplyScalar(R),gate=sanctuary.n.clone().multiplyScalar(R)
 let retreat=null
 function point(a,b){
   return n.copy(east.n).multiplyScalar(R).addScaledVector(east.fwd,a).addScaledVector(east.side,b).normalize()
 }
 function pose(o,at,h=0,level=sea){
   o.position.copy(at).multiplyScalar(level+h+(level===sea?waveHeight(at,swell):0))
   x.copy(east.fwd).projectOnPlane(at).normalize()
   z.crossVectors(x,at)
   o.quaternion.setFromRotationMatrix(basis.makeBasis(x,at,z))
 }
 function put(pool,c,w,h,d){
   obj.scale.set(w,h,d);obj.updateMatrix()
   pool.setMatrixAt(pool.count,obj.matrix)
   pool.setColorAt(pool.count++,color.set(c))
 }
 function ripple(at,r,blue){
   pose(obj,at,.011);obj.rotateX(-PI/2)
   put(rings,blue?'#66ecff':'#e4fffd',r,r,r)
 }
 function step(event,age,player,people=[],quiet=false,camera){
   root.visible=['fish','moon','drift','gust','crab'].includes(event)
   if(event!=='crab')retreat=null
   if(!root.visible)return
   if(camera){
     root.worldToLocal(eye.copy(camera))
     if(eye.distanceToSquared(market)>121&&(event!=='moon'||eye.distanceToSquared(gate)>121)){
       root.visible=false
       return
     }
   }
   const blue=event==='moon',jump=blue||event==='fish'
   drops.count=rings.count=0
   for(const f of shoal)f.visible=false
   crab.root.visible=false
   if(jump){
     for(let j=0;j<2;j++){
       const t=age-(blue?3:.55)-j*1.23
       const a=1.55-j*.45,b=-1.64-j*.23
       if(t>=0&&t<=1){
         const f=shoal[j],arc=leap(t)
         pose(f,point(a-.83*t,b),arc.height-.023)
         f.rotateZ(-arc.pitch);f.visible=true
       }
       for(const end of [0,1]){
         const u=t-end
         if(u<0||u>1.1)continue
         ripple(point(a-.83*end,b),.045+.29*u,blue)
         if(u<.63)for(let i=0;i<(quiet?3:10);i++){
           pose(obj,point(a-.83*end+.41*u*sin(i*2.4),b+.4*u*cos(i*2.4)),u*(1.03+.22*sin(i)-1.95*u))
           put(drops,blue?'#6bdfff':'#d8ffff',.012,.021,.012)
         }
       }
       if(blue)for(let i=1;i<=9;i++){
         const u=t-i*.031
         if(u<0||u>1)continue
         pose(obj,point(a-.83*u,b),leap(u).height-.024)
         const r=.019-i*.0017;put(drops,'#41dcff',r,r,r)
       }
     }
   }
   if(blue){
     const k=sin(PI*age/13)**2
     for(let i=0;i<6;i++){
       const u=(age*.38+i*.37)%1
       const at=i<4?point((i%2?.90:-.225)+.24*cos(i*3),-1.21):n.copy(sanctuary.n).addScaledVector(sanctuary.fwd,.03*(i-4.5)).normalize()
       if(k>.08)ripple(at,(.095+.32*u)*k,true)
     }
     for(let i=0;i<48;i++){
       const r=(.004+.011*(.5+.5*cos(age*3+i)))*k
       if(i<32)point(-.69+(i%16)*.15,-.59-.68*(i%3)-.07*sin(i+age))
       else n.copy(sanctuary.n).addScaledVector(sanctuary.fwd,.055*sin(i*3)).addScaledVector(east.fwd,.082*cos(i*2)).normalize()
       pose(obj,n,.015+.027*sin(i+age*1.55))
       put(drops,i%2?'#50cfff':'#9dfff6',r,r,r)
     }
   }
   if(event==='drift'){
     for(let i=0;i<19;i++){
       const u=(age-i*.21)/12
       if(u<0||u>1)continue
       const r=.018*smooth(u,0,.09)*(1-smooth(u,.88,1))
       pose(obj,point(-1.72+4.03*u+.23*sin(i),-1.41-.48*sin(PI*u)-.23*cos(i*4)),.011)
       obj.rotateY(i+u*(i%2?5:-4))
       put(drops,['#ffb5af','#ffd38a','#adc86b','#fff5ce'][i%4],r*1.8,r*.31,r)
     }
   }
   if(event==='gust'&&!quiet){
     for(let i=0;i<34;i++){
       const u=(age-1.8-i*.056)/1.1
       if(u<0||u>1)continue
       pose(obj,point(-.9+2.28*(i%13)/13,-.56-.18*u),1.96*u*(1-u)+.1*sin(i))
       put(drops,'#ddffff',.009,.024,.012)
     }
   }
   if(event==='crab'){
     const t=smooth(age,0,2.9)+smooth(age,5.7,8.1)*.42
     visitor.copy(point(-.19-.27*t,-.432))
     if(!retreat&&((player&&visitor.distanceTo(player)*R<.51)||people.some(o=>o.n&&visitor.distanceTo(o.n)*R<.42)))retreat=age
     const back=retreat!=null?smooth(age-retreat,0,.43):smooth(age,8.35,10.7)
     if(back)visitor.copy(point(-.19-.27*t+.08*back,-.432-.13*back))
     const amount=smooth(age,0,.9)*(1-back)
     crab.root.visible=amount>.01
     pose(crab.root,visitor,-.065*(1-amount),R+east.level)
     crab.root.scale.setScalar(.86*amount)
     crab.pose(age,age<2.9||age>5.7||back?1:0)
   }
   for(const pool of [drops,rings]){
     pool.visible=pool.count>0
     if(pool.visible)pool.instanceMatrix.needsUpdate=pool.instanceColor.needsUpdate=true
   }
 }
 return {root,step,particles:[drops,drops.material,rings,rings.material]}
}
