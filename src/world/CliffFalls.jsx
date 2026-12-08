// Local axes at the lip: x across the cliff, y up, z downstream.
import React, { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { R, height, wind } from '../world.js'
import { WATERFALL as W } from './zoneLayout.js'
import { WATER_DROP } from './shoreSetting.js'
import { mulberry32 } from './scatter.js'
import { mkOutline } from '../props/kit.js'
import { INK, T, toon } from '../common.jsx'

const shoulders=[
  [-.73,-1.34,-.18,.80,.70,1.39],[-1.29,-1.41,-.33,.79,.70,1.19],[-1.80,-1.40,-.48,.79,.76,.92],
  [-.92,-1.36,.28,.63,.58,.89],[-1.57,-1.40,.13,.70,.56,.65],[-.58,-1.40,.59,.43,.35,.34],
  [.72,-1.36,-.23,.94,.76,1.53],[1.30,-1.39,-.30,.77,.76,1.15],[1.72,-1.44,-.49,.63,.53,.68],
  [1.00,-1.38,.22,.80,.57,.96],[.65,-1.34,.44,.48,.43,.59],[.47,-1.37,.68,.34,.31,.27],
  [-.19,-1.31,-.10,.16,.42,1.30],[-1.35,-1.43,.57,.38,.26,.40],[-1.78,-1.49,.30,.43,.31,.48],
  [-.86,-1.41,.68,.23,.22,.26],[1.51,-1.42,.23,.39,.27,.43],[.93,-1.44,.64,.31,.23,.34],
]
function ledge([x,y,z,w,d,h],i,rng,origin,q){
  const pos=[],colors=[],stone=new THREE.Color(['#ada99d','#918f86','#b5a997','#9e9b91'][i%4])
  const moss=new THREE.Color(['#96b75d','#87ac54','#a2bb60'][i%3])
  const sides=8,phase=rng()*.35
  const rim=Array.from({length:sides},(_,j)=>{
    const a=phase+2*Math.PI*(j+rng()*.32)/sides
    return [Math.cos(a)*(.88+rng()*.15),Math.sin(a)*(.88+rng()*.15),rng()-.5]
  })
  const seam=.34+.18*rng(),tilt=.11*(rng()-.5)
  const profile=[[.75,0],[1,.20],[.98,seam],[.91,seam+.036],[.995,seam+.077],[.95,.73],[.82,.91],[.75,.964],[.62,1]]
  const rings=profile.map(([radius,e],k)=>rim.map(([u,v,j])=>{
    const bedding=k>=2 && k<=4,r=radius+(bedding?.05*j:0)
    return [x+w*(r*u+.12*e),y+h*(e+j*(bedding?.14:.09)+u*(bedding?tilt:.045*e)),z+d*(v*r+.035*e)]
  }))
  for(const corner of rings[0]){
    const point=new THREE.Vector3(...corner).applyQuaternion(q).add(origin)
    corner[1]-=Math.max(0,point.length()-R-height(point.normalize())+.16)
  }
  const tri=(a,b,c,tint)=>{pos.push(...a,...b,...c);for(let j=0;j<3;j++)colors.push(tint.r,tint.g,tint.b)}
  const coverage=([px,py,pz])=>{
    const u=(px-x)/w,v=(pz-z)/d
    return (py-y)/h-.83+.15*Math.sin(4*u+2*v+i)*Math.cos(3*v-i)+.1*Math.sin(7*v-3*u+i*.7)+.045*Math.cos(13*u+11*v+i)+(h<.52?-.15:0)
  }
  const mixPoint=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
  function mossFace(a,b,c,rock,depth=1){
    const vertices=[a,b,c],levels=vertices.map(coverage)
    if(Math.max(...levels)<-.26)return tri(a,b,c,rock)
    if(depth){
      const ab=mixPoint(a,b,.5),bc=mixPoint(b,c,.5),ca=mixPoint(c,a,.5)
      for(const face of [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])mossFace(...face,rock,depth-1)
      return
    }
    const shade=moss.clone().multiplyScalar(.82+.25*THREE.MathUtils.clamp(levels.reduce((s,n)=>s+n,0)*1.9,0,1))
    const green=[],bare=[]
    vertices.forEach((p,j)=>{
      const next=(j+1)%3,d=levels[j],e=levels[next],polygon=d>=0?green:bare
      polygon.push(p)
      if((d>=0)!==(e>=0)){
        const edge=mixPoint(p,vertices[next],d/(d-e))
        green.push(edge);bare.push(edge)
      }
    })
    for(const [polygon,tint] of [[green,shade],[bare,rock]])for(let j=2;j<polygon.length;j++)tri(polygon[0],polygon[j-1],polygon[j],tint)
  }
  for(let k=1;k<rings.length;k++)for(let j=0;j<sides;j++){
    const l=(j+1)%sides,lower=rings[k-1],upper=rings[k],face=k>=6&&i!==12?mossFace:tri
    const shade=[0,.72,.90,.64,.81,.99,1.04,1.08,.96][k]
    const col=stone.clone().multiplyScalar(shade*(.94+.10*rng()))
    face(lower[j],upper[j],upper[l],col);face(lower[j],upper[l],lower[l],col.clone().multiplyScalar(.95+.06*rng()))
  }
  const cap=rings.at(-1),capFace=i===12?tri:mossFace
  for(let j=0;j<sides;j++)capFace(cap[j],[x+.12*w,y+h*1.01,z],cap[(j+1)%sides],stone)
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  g.computeVertexNormals();return g
}
function chute(x,width,bottom,side){
  const pos=[],uv=[],index=[]
  for(let i=0;i<=28;i++)for(let j=0;j<=8;j++){
    const t=i/28,u=j/8,run=1-(1-t)**3
    pos.push(x+(u-.5)*width*(1-.12*t)+bottom.x*t,-.05+bottom.y*t*t+.008*Math.cos(u*7)*(1-t),
      -.44+(bottom.z+.44)*run+.012*Math.sin(8*u+2*t)+(side?.018:0))
    uv.push(u,t)
    if(i&&j){const v=i*9+j;index.push(v-10,v-1,v,v-10,v,v-9)}
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index)
  return g
}
function waterMaterial(effect){
  return new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{clock:wind.time,night:{value:0}},
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform float clock,night;void main(){
      ${effect}
      gl_FragColor=vec4(mix(col,col*vec3(.24,.35,.54),night),alpha);
      #include <colorspace_fragment>
    }`})
}
const falling=`
  float x=v.x+.013*sin(v.y*9.-clock*2.);
  float ridges=.5+.5*sin(43.*x+1.7*sin(18.*x+v.y*1.8));
  float pulse=.5+.5*sin(12.*v.y-clock*3.8+8.*x+sin(21.*x));
  float streak=smoothstep(.58,.94,ridges)*smoothstep(.22,.78,pulse);
  vec3 col=mix(vec3(.11,.53,.48),vec3(.80,.94,.87),.18+.77*streak+.05*v.y);
  col=mix(col,vec3(.83,.95,.88),smoothstep(.61,1.,v.y)*(.45+.55*pulse)*.64);
  float alpha=.89+.1*streak;`
const impact=`
  vec2 p=(v-.5)*2.;
  float churn=.043*sin(18.*p.x+clock*2.2)*cos(16.*p.y-clock*2.7);
  float boil=min(length((p-vec2(-.12,-.10))*vec2(2.4,3.7)),length((p-vec2(.36,-.10))*vec2(5.9,5.1)))+churn*2.;
  float froth=1.-smoothstep(.53,1.07,boil);
  float lace=.5+.5*sin(32.*p.x+4.*sin(p.y*14.-clock*2.)+clock*1.8)*cos(26.*p.y-clock*2.4);
  vec2 offset=p-vec2(.02,-.10);float a=atan(offset.y,offset.x);
  float r=length(offset*vec2(1.,.86))+.032*sin(6.*a-clock)+churn*.35;
  float arcs=pow(max(0.,cos(27.*r-clock*3.)),7.)*smoothstep(.28,.46,r)*(1.-smoothstep(.58,.93,r))*smoothstep(-.68,.55,sin(4.*a+8.*r-clock*.55));
  float alpha=clamp(froth*(.55+.45*lace)+arcs*.78,0.,.97);if(alpha<.018)discard;
  vec3 col=mix(vec3(.40,.77,.71),vec3(.94,.98,.92),.33+.67*lace);`
export default function CliffFalls(){
  const art=useMemo(()=>{
    const side=W.lip.clone().cross(W.fwd).normalize()
    const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side,W.lip,W.fwd))
    const origin=W.lip.clone().multiplyScalar(W.topR)
    const bottom=W.foot.clone().multiplyScalar(R+height(W.foot)+.012-WATER_DROP).sub(origin).applyQuaternion(q.clone().invert())
    const rng=mulberry32(871),down=W.fwd.clone().projectOnPlane(W.foot).normalize()
    const poolQ=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(down.clone().cross(W.foot),down,W.foot))
    return {q,origin,rocks:mergeGeometries(shoulders.map((p,i)=>ledge(p,i,rng,origin,q))),
      rockMat:toon('#ffffff',{vertexColors:true}),outline:mkOutline(.007,INK),
      sheets:mergeGeometries([chute(.09,.54,bottom,false),chute(-.275,.12,bottom,true)]),
      falls:waterMaterial(falling),foam:waterMaterial(impact),poolQ,
      hit:W.foot.clone().multiplyScalar(R+height(W.foot)+.020-WATER_DROP)}
  },[])
  useFrame(()=>{art.falls.uniforms.night.value=art.foam.uniforms.night.value=T.night})
  return <><group quaternion={art.q} position={art.origin}>
    {/* castOnly: the rocks shade from the toon ramp alone; sampling their own shadow left blocky patches that shifted as she walked */}
    <mesh geometry={art.rocks} material={art.rockMat} userData={{castOnly:true}}/><mesh geometry={art.rocks} material={art.outline}/>
    <mesh geometry={art.sheets} material={art.falls} renderOrder={1}/>
  </group><mesh position={art.hit} quaternion={art.poolQ} material={art.foam} renderOrder={2}>
    <planeGeometry args={[1.56,1.24]}/>
  </mesh></>
}
