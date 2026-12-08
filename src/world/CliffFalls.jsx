import { ledge } from './cliffLedge.js'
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
