// Market crowns share a screen-space pen so camera height and render resolution
// do not change their visual weight. The rear surface sits slightly deeper to
// keep the shading on intersecting crown lobes visible.
import * as THREE from 'three'
import { PAL } from '../props/kit.js'

export function marketTreeInk(pixels, windShader = '', windUniforms = {}) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uInk: { value: new THREE.Color(PAL.ink) },
      uHeight: { value: 720 },
      uPixels: { value: pixels },
      ...windUniforms,
    },
    vertexShader: `
      uniform float uHeight, uPixels;
      #ifdef USE_INSTANCING
        uniform float uTime;
        attribute float leafMask;
      #endif
      void main() {
        vec3 transformed = position;
        mat4 modelView = modelViewMatrix;
        vec3 n = normal;
        #ifdef USE_INSTANCING
          ${windShader}
          modelView *= instanceMatrix;
          n = mat3(instanceMatrix) * n;
        #endif
        vec4 mv = modelView * vec4(transformed, 1.);
        vec3 viewNormal = normalize(normalMatrix * n);
        float depth = -mv.z;
        float fade = 1. - smoothstep(13., 24., depth);
        float worldPerPixel = 2. * depth / (projectionMatrix[1][1] * uHeight);
        mv.xy += viewNormal.xy * worldPerPixel * uPixels * fade;
        vec4 clip = projectionMatrix * mv;
        // Push only depth, preserving the projected position at oblique angles.
        vec4 behind = projectionMatrix * vec4(mv.xyz - vec3(0., 0., .12), 1.);
        clip.z = behind.z / behind.w * clip.w;
        gl_Position = clip;
      }`,
    fragmentShader: `uniform vec3 uInk;
      void main() {
        gl_FragColor = vec4(uInk, 1.);
        #include <colorspace_fragment>
      }`,
  })
  material.onBeforeRender = renderer => {
    material.uniforms.uHeight.value = renderer.domElement.clientHeight || 1
  }
  return material
}

export const matureTreeInk = marketTreeInk(1)
export const smallTreeInk = marketTreeInk(.75)
