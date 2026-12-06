import {R,height} from '../world.js'
import {studioSpot,studioFacing} from './square.js'

export const pondBank=studioSpot(-2.30,1.72)
export const pondForward=studioFacing(-2.30,1.72,0)
const right=pondBank.clone().cross(pondForward).normalize()
const localX=right.clone().multiplyScalar(Math.cos(-.18)).addScaledVector(pondForward,-Math.sin(-.18))
const localZ=pondForward.clone().multiplyScalar(Math.cos(-.18)).addScaledVector(right,Math.sin(-.18))
const centre=pondBank.clone().multiplyScalar(R+height(pondBank))
export const shoreShape = angle => 1+.038*Math.cos(3*angle-.5)-.026*Math.sin(2*angle)
export function insideBakeryPond(n, clearance=0) {
  if (n.dot(pondBank)<.995) return false
  const x=n.dot(localX)*centre.length()/(.83*.46+clearance)
  const z=n.dot(localZ)*centre.length()/(.83*.435+clearance)
  return Math.hypot(x,z)<.966*shoreShape(Math.atan2(z,x))
}
// The basin overlaps the opening on all sides. Only expose it while its meshes are mounted.
export const pondOpening={value:0}
export function openPondInGround(material){
  const compile=material.onBeforeCompile, cacheKey=material.customProgramCacheKey()
  material.onBeforeCompile=(shader,renderer)=>{
    compile.call(material,shader,renderer)
    shader.uniforms.uPondCentre={value:centre}
    shader.uniforms.uPondOpening=pondOpening
    shader.uniforms.uPondX={value:localX}
    shader.uniforms.uPondZ={value:localZ}
    shader.vertexShader='varying vec3 pondGroundPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npondGroundPosition=position;')
    const mask = `#include <clipping_planes_fragment>
      vec3 offsetFromPond = pondGroundPosition - uPondCentre;
      if (dot(offsetFromPond, offsetFromPond) < uPondOpening) {
        vec2 p = vec2(dot(offsetFromPond, uPondX) / (.83 * .46),
                      dot(offsetFromPond, uPondZ) / (.83 * .435));
        float angle = atan(p.y, p.x);
        float shore = .985 * (1. + .038 * cos(3. * angle - .5) - .026 * sin(2. * angle));
        if (dot(p, p) < shore * shore) discard;
      }`
    shader.fragmentShader = `varying vec3 pondGroundPosition;
      uniform vec3 uPondCentre, uPondX, uPondZ;
      uniform float uPondOpening;
      ` + shader.fragmentShader.replace('#include <clipping_planes_fragment>', mask)
  }
  material.customProgramCacheKey=()=>cacheKey+'pondOpening'
  return material
}
