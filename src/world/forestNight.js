import {Group,Vector3,InstancedMesh,MeshBasicMaterial,SphereGeometry,Object3D,Color,Points,BufferGeometry,BufferAttribute,ShaderMaterial,AdditiveBlending} from 'three'
import {northFireflies,at as nAt} from './northWood.js'
import {place,R} from '../world.js'
import {caps,beds,giantFrame} from './forestStops.js'
import {basin,planting,landmarkAxis,woodAt} from './forestLayout.js'
import {roots} from '../art/trees/elder.js'

const {sin,cos,PI,max,min}=Math
const local=(p,x,y,z)=>new Vector3(x,y,z).applyQuaternion(p.q).add(p.pos)
const stone=place(planting.n),east=landmarkAxis(stone.n).negate(),front=east.clone().cross(stone.n)
const pool=place(basin.n)
const poolDisc=pool.pos.clone().addScaledVector(pool.n,.707).addScaledVector(landmarkAxis(pool.n).negate().cross(pool.n),-.229)
const spirals=[-1,0,1].map(k=>stone.pos.clone().addScaledVector(east,k*.313)
  .addScaledVector(stone.n,k?.48:1.092).addScaledVector(front,k?.107:.129))
const groups=[...beds.map(b=>place(b.n)),place(woodAt(-2.31,-1.42)),place(woodAt(1.86,.21)),...northFireflies.map(n=>place(n))] // the last: the north wood
const flanks=northFireflies.length?[[-6.4,4.2],[4.85,5.3],[-4,8.9],[2.8,7.4]].map(v=>place(nAt(...v))):[]
const gold=new Color('#ffcc54'),mint=new Color('#61ffdb'),blue=new Color('#84cfff')
const jewels=caps.map(n=>place(n))
const seals=[1,-1].map(s=>local(giantFrame,-.016,1.202,.565*s))
const shapes=new SphereGeometry(1,9,6)
function batch(group,n){
  const m=new InstancedMesh(shapes,new MeshBasicMaterial({toneMapped:false}),n)
  m.frustumCulled=false
  group.add(m)
  return m
}
export function forestNight(){
  const group=new Group(),o=new Object3D(),p=new Vector3(),c=new Color()
  const mushrooms=batch(group,9*caps.length),moon=batch(group,9)
  const tips=[]
  function shape(mesh,i,site,x,y,z,w,h,d,col,a=0){
    o.position.copy(local(site,x,y,z));o.quaternion.copy(site.q);o.rotateY(a)
    o.scale.set(w,h,d);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
    mesh.setColorAt(i,c.set(col))
  }
  for(let j=0;j<9;j++){
    const a=j*2.4,r=.033+.026*(j%3)
    shape(moon,j,groups[0],r*sin(a),.04+.011*(j%4),r*cos(a),.032,.016,.047,j%2?'#87b7a1':'#add4b9',a)
  }
  jewels.forEach((b,i)=>{
    for(let j=0;j<3;j++){
      const x=.058*(j-1),z=j===1?-.03:.016,h=[.049,.093,.062][j],k=i*9+j*3
      shape(mushrooms,k,b,x,h*.45,z,.011,h*.58,.011,'#91b9a2')
      shape(mushrooms,k+1,b,x,h,z,h*.48,h*.31,h*.48,'#55dbbb')
      shape(mushrooms,k+2,b,x,h*1.29,z,.009,.003,.009,'#ddffdb')
      tips.push(local(b,x,h,z))
    }
  })
  // One soft point batch for fireflies, cap halos and all luminous carvings.
  const geo=new BufferGeometry(),attr=(name,size)=>{
    const a=new BufferAttribute(new Float32Array(288*size),size)
    geo.setAttribute(name,a);return a
  }
  const xyz=attr('position',3),rgb=attr('tint',3),radius=attr('diameter',1)
  const mat=new ShaderMaterial({depthWrite:false,transparent:true,blending:AdditiveBlending,
    vertexShader:`attribute vec3 tint;attribute float diameter;varying vec3 v;
      void main(){v=tint;vec4 q=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*q;gl_PointSize=clamp(620.*diameter/-q.z,1.,84.);}`,
    fragmentShader:`varying vec3 v;void main(){float d=length(gl_PointCoord-.5)*2.;
      float s=max(0.,1.-d);gl_FragColor=vec4(v*(.42*s*s+smoothstep(.8,1.,s)),1.);}`})
  const lights=new Points(geo,mat)
  lights.frustumCulled=false;group.add(lights)
  let count=0
  function dot(point,tint,r,a){
    if(a<=0||count>=288)return
    xyz.setXYZ(count,point.x,point.y,point.z)
    rgb.setXYZ(count,tint.r*a,tint.g*a,tint.b*a)
    radius.setX(count++,r)
  }
  // the groups' own fireflies, for catching one (liveFlies.js)
  const air=Array.from({length:groups.length*5},()=>({pos:new Vector3(),glow:-1,caught:false}))
  const flies={size:air.length,at:(i,out)=>{if(!group.visible||!lights.visible)return -1;out.copy(air[i].pos);return air[i].glow},hide(i,hidden){air[i].caught=hidden;air[i].glow=-1}}
  function update(t,n,night,rain,event,day=0){
    const close=b=>b.n.distanceToSquared(n)<(4.6/R)**2
    moon.visible=close(groups[0])
    mushrooms.visible=jewels.some(close)
    const glow=max(0,min(1,(night-.24)*1.4))
    mushrooms.material.color.setScalar(.19+.81*glow)
    moon.material.color.setScalar(1-.73*night)
    lights.visible=glow>0
    if(!lights.visible)return
    count=0
    for(const f of air)f.glow=-1
    const u=event?.u||0,e=event?.name,fade=sin(u*PI)
    const sleep=e==='sleep'?fade:0,breath=.55+.45*sin(t*1.6)
    for(const tip of tips)dot(tip,mint,.16,.32*glow*(1+sleep*(breath-.5)))
    groups.forEach((b,i)=>{
      if(i>=5&&flanks.length){
        const k=(day+2*(i-5))%6
        b=flanks[k]||b
      }
      if(!close(b)||rain>.45)return
      const gather=e==='flowers'&&i===1?fade:0
      for(let j=0;j<(i<3?5:3);j++){
        const a=t*(.64+i*.027)+i*7+j*2.4,r=(i<3?.23:.38)*(1-.81*gather)
        p.set(r*sin(a),.25+.11*cos(2*a)+.06*sin(a*.63),r*cos(a*.83)).applyQuaternion(b.q).add(b.pos)
        const f=air[i*5+j]
        if(f.caught)continue
        f.pos.copy(p)
        f.glow=glow*((1-sleep)*(.53+.48*sin(a*3.24))*(i<3?1:max(0,sin(t*.17+i)))+sleep*breath)
        dot(p,gold,.091,f.glow)
      }
    })
    if(close(giantFrame)){
      for(const center of seals){
        dot(center,gold,.38,glow*(.45+.15*sin(t*1.8)))
        for(let j=0;j<23;j++){
          const a=j*2*PI/23
          p.set(.081*sin(a),.081*cos(a),0).applyQuaternion(giantFrame.q).add(center)
          dot(p,gold,.042,glow*(.53+.21*sin(t*1.8)))
        }
      }
      for(const [a,length] of roots){
        for(let j=0;j<6;j++){
          const f=e==='roots'?(u*1.55-j*.083):((t*.082+a+j/6)%1)
          if(f<0||f>1)continue
          const r=.54+f*(length-.54)
          p.set(r*sin(a),.06+.38*(1-f)**2+.038*sin(3*t+j),r*cos(a)).applyQuaternion(giantFrame.q).add(giantFrame.pos)
          dot(p,e==='roots'?mint:gold,e==='roots'?.12:.065,glow*sin(PI*f)*(e==='roots'?1:.36))
        }
      }
    }
    if(close(stone))spirals.forEach((s,i)=>{
      const k=e==='memory'?max(0,1-Math.abs(4*u-i-1)):0
      dot(s,blue,.36,.52*glow)
      for(let j=0;j<23;j++){
        const a=j*.49,r=(i===1?.09:.076)*(1-j/25)
        p.copy(s).addScaledVector(east,r*cos(a)).addScaledVector(stone.n,r*sin(a))
        dot(p,k?gold:blue,.063,glow*(.21+k))
      }
    })
    if(close(pool)){
      dot(poolDisc,blue,.46,.69*glow)
      dot(p.copy(pool.pos).addScaledVector(pool.n,.25),blue,.63,.48*glow)
      if(e==='basin')for(let j=-14;j<=14;j++)for(const sign of [-1,1]){
        p.set(j*.014,.24,sign*.032+.031*sin(j*.39)).applyQuaternion(pool.q).add(pool.pos)
        dot(p,blue,.066,glow*fade)
      }
    }
    if(e==='fireflies'||e==='sleep'){
      const frame=place(n)
      for(let i=0;i<16;i++){
        const a=i*2.4+t*.38,r=.53+i*.054
        p.set(r*cos(a),.17+.12*sin(i+2*t)+(e==='sleep'?.66*(1-u):0),r*sin(a)).applyQuaternion(frame.q).add(frame.pos)
        dot(p,e==='sleep'?mint:gold,.09,fade*glow*(e==='sleep'?breath:.55+.45*sin(i+t*3)))
      }
    }
    if(e==='wander'){
      p.lerpVectors(spirals[1],seals[0],u).addScaledVector(giantFrame.n,.47*fade+.08*sin(18*u))
      dot(p,blue,.21,fade*glow);dot(p,gold,.071,fade*glow)
    }
    geo.setDrawRange(0,count)
    xyz.needsUpdate=rgb.needsUpdate=radius.needsUpdate=true
  }
  function dispose(){
    geo.dispose();mat.dispose()
    for(const m of [moon,mushrooms]){m.dispose();m.material.dispose()}
  }
  return {group,update,dispose,flies}
}
