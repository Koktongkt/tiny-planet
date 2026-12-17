import * as THREE from 'three'
import {R,height} from '../world.js'
import {millYard,WIND_DIR} from './meadowLayout.js'
import {mulberry32} from './scatter.js'

// One transparent batch. Mist ribbons sit in the hollows, seeds and petals
// drift downwind. Fade each particle before recycling its position.
export function meadowAir(){
  const rand=mulberry32(8217)
  const geo=new THREE.PlaneGeometry()
  const count=72, mist=10
  const fade=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
  geo.setAttribute("fade",fade)
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`
      attribute float fade;
      varying vec2 st; varying vec4 tint;
      void main(){
        st=uv*2.-1.;
        tint=vec4(instanceColor,fade);
        vec4 p=instanceMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p.xyz,1.);
      }`,
    fragmentShader:`
      varying vec2 st; varying vec4 tint;
      void main(){
        float d=max(0.,1.-dot(st,st));
        gl_FragColor=vec4(tint.rgb,tint.a*d*d);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const mesh=new THREE.InstancedMesh(geo,material,count)
  mesh.frustumCulled=false
  const obj=new THREE.Object3D(),up=new THREE.Vector3(0,1,0)
  const particles=Array.from({length:count},(_,i)=>{
    const fog=i<mist
    const n=millYard((rand()-.5)*(fog?4.6:8),fog?-3.65+rand()*1.45:rand()*7-4).n
    const origin=n.clone().multiplyScalar(R+height(n))
    const dir=WIND_DIR.clone().projectOnPlane(n).normalize()
    const q=new THREE.Quaternion().setFromUnitVectors(up,n)
    mesh.setColorAt(i,new THREE.Color(fog?'#f6ead5':i%3?'#fff4ca':'#ffa691'))
    return {origin,n,dir,q,phase:rand(),speed:.07+.06*rand(),size:.02+.019*rand()}
  })
  function update(t,light,day,rain,age){
    const pulse=age<8?Math.sin(Math.PI*age/8):0
    mesh.visible=light.dawn>.01||day*(1-rain)>.03||pulse>.02
    if(!mesh.visible)return
    for(let i=0;i<count;i++){
      const {origin,n,dir,q,phase,speed,size}=particles[i]
      const fog=i<mist,u=(phase+t*speed*(fog?.35:1))%1
      const strength=fog?.12*light.dawn:Math.min(1,.72*day*(1-rain)+pulse)
      obj.position.copy(origin).addScaledVector(dir,(u-.5)*(fog?1:1.65))
        .addScaledVector(n,fog?.19:.25+.36*u+.075*Math.sin(6*u+phase*15))
      obj.quaternion.copy(q)
      obj.rotateY(phase*6+t*(fog?.03:1.4))
      obj.rotateX(fog?.26:.47+Math.sin(8*u)*.65)
      if(fog)obj.scale.set(2.1,.39,1)
      else obj.scale.set(size,size*(i%3?.39:.7),1)
      obj.updateMatrix()
      fade.array[i]=strength*Math.sin(Math.PI*u)**2
      mesh.setMatrixAt(i,obj.matrix)
    }
    fade.needsUpdate=true
    mesh.instanceMatrix.needsUpdate=true
  }
  return {mesh,update}
}
