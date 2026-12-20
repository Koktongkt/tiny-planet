// Apply the same displacement to cloth and its ink hull. Compute weights once,
// in prop coordinates, so that timber, knots and the upper seam stay fixed.
import {BufferAttribute,Vector3,MathUtils} from 'three'
import {MAT} from '../props/kit.js'
import {wind,coastalWind} from './wind.js'
const smooth=MathUtils.smoothstep
const declarations='uniform float uClothTime,uClothGust; attribute vec4 coastalFlex;\n'
const shift=`
 float flutter=uClothTime*2.1-5.*coastalFlex.w;
 transformed+=coastalFlex.xyz*uClothGust*(sin(flutter)+.36*sin(flutter*1.91));
`
export function harbourCloth(group,type,racks=[],owned=[]){
 const point=new Vector3(),local=new Vector3(),axis=new Vector3()
 for(const mesh of group.children){
   const ink=mesh.userData.outline
   if(!ink&&mesh.material!==MAT&&type==='net')continue
   if(!ink&&!mesh.material.isMeshToonMaterial)continue
   const geom=mesh.geometry,pos=geom.attributes.position
   const flex=new Float32Array(pos.count*4)
   let active=false
   for(let i=0;i<pos.count;i++){
     point.fromBufferAttribute(pos,i)
     let x=point.x,w=0
     axis.set(0,.25,1)
     if(type==='net'){
       for(const rack of racks){
         local.copy(point).applyMatrix4(rack.inverse)
         if(Math.abs(local.x)>.45||local.y<.11||local.y>.51||Math.abs(local.z+.044)>.034)continue
         x=local.x
         const seam=.506-.075*Math.cos(Math.PI*x/.903)
         w=.074*smooth(seam-local.y,.034,.285)*(1-smooth(Math.abs(x),.31,.45))
         axis.copy(rack.fwd)
         break
       }
     }else if(type==='fish'){
       if(point.z>.14&&point.y>.71)w=.043*smooth(.87-point.y,0,.14)
     }else if(type==='gear'&&Math.abs(point.z-.259)<.026&&Math.abs(x)<.38&&
       Math.abs(point.y-(.864+.0021*(x/.071)**2))<.04){
       // The cork line is tied to the uprights at both ends.
       w=.025*(1-smooth(Math.abs(x),.12,.35))
     }else if(point.y>.85&&Math.abs(point.z)>.288){
       w=.034*smooth(.964-point.y,0,.072)
     }
     if(!w)continue
     active=true
     flex.set([axis.x*w,axis.y*w,axis.z*w,x],4*i)
   }
   if(!active)continue
   if(type!=='net'){
     mesh.geometry=geom.clone()
     owned.push(mesh.geometry)
   }
   mesh.geometry.setAttribute('coastalFlex',new BufferAttribute(flex,4))
   const uniforms={uClothTime:wind.time,uClothGust:coastalWind}
   if(ink){
     const m=mesh.material=mesh.material.clone()
     owned.push(m)
     Object.assign(m.uniforms,uniforms)
     m.vertexShader=declarations+m.vertexShader.replace('// @season-scale',shift+'\n// @season-scale')
   }else{
     if(mesh.material===MAT){
       mesh.material=MAT.clone()
       owned.push(mesh.material)
     }
     const m=mesh.material,prior=m.onBeforeCompile,key=m.customProgramCacheKey()
     m.onBeforeCompile=(shader,renderer)=>{
       prior.call(m,shader,renderer)
       Object.assign(shader.uniforms,uniforms)
       shader.vertexShader=declarations+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+shift)
     }
     m.customProgramCacheKey=()=>key+'-harbourCloth'
   }
 }
 return group
}
