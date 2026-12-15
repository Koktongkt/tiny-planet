import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { HOME } from './state.js'
import { fireHeat } from './household.js'

// One transparent plane behind the brass lip. Mask both the flame tips and
// the ember bed to the inner arch. The floor spill is a separate decal.
const vertexShader = `
varying vec2 v;
void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`
const fragmentShader = `
varying vec2 v;
uniform float t, heat;
float flame(vec2 p, float x, float h, float w, float seed){
  float u=t+seed;
  float y=p.y/(h*(.87+.10*sin(u*5.)+.06*sin(u*8.3))*(.14+.86*heat));
  float drift=y*(.07*sin(u*4.-y*3.)+.04*sin(u*6.3-y*4.));
  return 1.-smoothstep(.75,1.,abs(p.x-x-drift)/w+y*y);
}
void main(){
  vec2 p=vec2(v.x*2.-1.,v.y);
  if(length(vec2(p.x,max(0.,p.y-.38)*1.62))>.92) discard;
  float a=flame(p,-.34,.56,.33,2.);
  float b=flame(p,.02,.91,.39,4.);
  float c=flame(p,.38,.62,.28,0.);
  float f=max(max(a,b),c);
  float ember=exp(-abs(p.y-.11)*10.)*(.77+.2*sin(p.x*14.+t*3.));
  float core=flame(p,-.08,.44,.34,4.)+.5*ember;
  vec3 col=mix(vec3(1.,.095,.009),vec3(1.,.58,.058),f*(1.-.8*p.y));
  col=mix(col,vec3(1.,.86,.38),min(1.,core));
  gl_FragColor=vec4(col,heat*min(1.,f+ember+.23*(1.-p.y)));
  #include <colorspace_fragment>
}`
export function Hearth({stove}) {
  const mesh = useRef()
  const uniforms = useMemo(() => ({ t: {value: 0}, heat: {value: 0} }), [])
  useFrame((_, dt) => {
    if (!HOME.inside) return
    HOME.heat = fireHeat(HOME.fire, HOME.heat, Math.min(.08, dt))
    mesh.current.visible = HOME.heat > .001
    uniforms.heat.value = HOME.heat
    uniforms.t.value = performance.now() / 1000
  })
  return <group position={[stove.x,0,stove.z]} rotation-y={stove.yaw}>
    <mesh ref={mesh} visible={false} position={[0,.1525,.121]} renderOrder={4}>
      <planeGeometry args={[.13,.105]} />
      <shaderMaterial transparent depthWrite={false} toneMapped={false} uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader} />
    </mesh>
  </group>
}
