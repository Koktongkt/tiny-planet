import * as THREE from 'three'
import { memory } from '../memory/index.js'
import { effectData } from '../memory/effects.js'
import { mulberry32 } from './scatter.js'

// The court, spring, woodland and lake have different floor profiles. The
// particle seeds and sizes are identical, but the positions are site-local.
function motes(floorY, overWater) {
  const count = 36, rng = mulberry32(9001), pos = new Float32Array(count * 3), seed = []
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2, r = .15 + .65 * Math.sqrt(rng())
    const x = Math.cos(a) * r, z = -.1 + Math.sin(a) * r * .9
    pos[3*i] = x
    pos[3*i+1] = floorY(x, z) + (overWater ? .06 : .02)
    pos[3*i+2] = z
    seed.push(rng())
  }
  const seeds = effectData('motes:seed', () => new Float32Array(seed))
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.BufferAttribute(pos, 3))
    .setAttribute('seed', new THREE.BufferAttribute(seeds, 1))
}

function mist(floorY, overWater) {
  const count = 46, rng = mulberry32(4207), pos = new Float32Array(count * 3), seed = [], size = []
  for (let i = 0; i < count; i++) {
    const spill = i >= count * .65, a = rng() * Math.PI * 2
    const r = spill ? 1.08 + .22 * rng() : .72 + .28 * rng()
    const x = Math.cos(a) * r, z = Math.sin(a) * r * .88
    const rx = Math.cos(a) * Math.min(r, .95), rz = Math.sin(a) * Math.min(r, .95) * .88
    // Outer wisps spill off dry ledges but skim the curved surface at the lake.
    pos[3*i] = x
    pos[3*i+1] = overWater ? floorY(x,z) + .035 + .055 * rng() : floorY(rx,rz) + (spill ? -.06 - .22 * rng() : .03 + .05 * rng())
    pos[3*i+2] = z
    seed.push(rng())
    size.push(spill ? .55 + .35 * rng() : .32 + .3 * rng())
  }
  const data = effectData('mist:pattern', () => ({ seeds: new Float32Array(seed), sizes: new Float32Array(size) }))
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.BufferAttribute(pos, 3))
    .setAttribute('seed', new THREE.BufferAttribute(data.seeds, 1))
    .setAttribute('size', new THREE.BufferAttribute(data.sizes, 1))
}

const moteMaterial = () => new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      uniforms:{uTime:{value:0},uGlow:{value:.4},uRise:{value:.75}},
      vertexShader:`attribute float seed; uniform float uTime,uRise; varying float vA;
        void main(){ float t=fract(uTime*(.05+.04*seed)+seed); vec3 p=position;
          p.y+=t*uRise; p.x+=.05*sin(uTime*.7+seed*40.); p.z+=.05*cos(uTime*.6+seed*23.);
          vA=smoothstep(0.,.2,t)*(1.-smoothstep(.65,1.,t))*(.6+.4*sin(uTime*2.+seed*60.));
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=(7.+5.*seed)*(4./-mv.z); }`,
      fragmentShader:`uniform float uGlow; varying float vA;
        void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(vec3(1.,.93,.72)*a*vA*uGlow,1.); }`})

const mistMaterial = () => new THREE.ShaderMaterial({transparent:true,depthWrite:false,
      uniforms:{uTime:{value:0},uAmt:{value:.5},uScale:{value:400},uCol:{value:new THREE.Color('#f2f4f1')}},
      vertexShader:`attribute float seed; attribute float size; uniform float uTime; uniform float uScale; varying float vS; varying float vA;
        void main(){ vec3 p=position; float a=uTime*.025*(seed-.5);
          p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz; p.y+=.02*sin(uTime*.3+seed*30.);
          vS=seed; vA=.75+.25*sin(uTime*.2+seed*17.);
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=size*uScale/-mv.z; }`,
      fragmentShader:`uniform float uAmt; uniform float uTime; uniform vec3 uCol; varying float vS; varying float vA;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        void main(){ vec2 c=gl_PointCoord-.5; c.y*=1.6; float d=length(c);
          float w=n(c*3.+vS*20.+uTime*.05)*.6+n(c*7.-vS*9.)*.4;
          float a=smoothstep(.5,.05,d+.18*(w-.5))*uAmt*vA*.34;
          if(a<.004) discard; gl_FragColor=vec4(uCol,a); }`})

const day = new THREE.Color('#f2f4f1'), dusk = new THREE.Color('#f6dfcf'), night = new THREE.Color('#9fb2c6')

// Each site keeps its mount-relative clock even while hidden. Set the
// shared uniforms immediately before its draw, including consecutive draws
// with the same material, so the lake never changes a dry site's appearance.
export function keeperParticles(kind, floorY, overWater) {
  const isMist = kind === 'mist'
  const shape = (isMist ? mist : motes)(floorY, overWater)
  const create = isMist ? mistMaterial : moteMaterial
  const shared = memory.active
  const material = shared ? memory.resources.acquire(memory.world, 'keeper:' + kind, create) : create()
  const object = new THREE.Points(shape, material)
  object.frustumCulled = false
  if (isMist) object.renderOrder = 3
  const u = material.uniforms
  let time = 0, scale = 400, glow = .4, amount = .5, duskMix = 0, nightMix = 0
  object.onBeforeRender = () => {
    u.uTime.value = time
    if (isMist) {
      u.uScale.value = scale
      u.uAmt.value = amount
      u.uCol.value.copy(day).lerp(night, nightMix).lerp(dusk, duskMix)
    } else {
      u.uGlow.value = glow
      u.uRise.value = overWater ? 1.26 : .75
    }
    material.uniformsNeedUpdate = true
  }
  return {
    object,
    step(dt, state, sky, daylight) {
      time += dt
      if (isMist) {
        scale = state.size.height * state.camera.projectionMatrix.elements[5] * .5
        amount = (overWater ? .46 : .35) + .75 * sky.dusk + .25 * sky.night
        duskMix = sky.dusk * .7
        nightMix = sky.night * .8
      } else glow = (overWater ? .55 : .35) + .65 * (1 - daylight)
    },
    dispose() {
      shape.dispose()
      if (!shared) material.dispose()
    },
  }
}
