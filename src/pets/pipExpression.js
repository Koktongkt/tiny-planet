import { Vector2, Vector4 } from 'three'
import { spring } from './gait.js'

const clamp = value => Math.min(1, Math.max(0, value))
const ease = x => { x = clamp(x); return x*x*(3-2*x) }
const axis = () => ({ x:0, v:0 })

// Only the two live Pips own these springs. The title has its own poses.
export function newExpression() {
  return {
    left:axis(), right:axis(), wag:axis(), tip:axis(), drop:axis(),
    eyes:1, mouth:0, wagPhase:0, air:0, wake:0, sleeping:false,
    ears:{ value:new Vector4() }, tail:{ value:new Vector4() },
    face:{ value:new Vector2(1,0) },
  }
}

export function express(e, st, r, dt) {
  const {p,goal,blink,twL,twR} = st
  const sleeping = r.asleep
  if (e.sleeping && !sleeping) e.wake = 1
  e.sleeping = sleeping
  e.wake = Math.max(0,e.wake-dt*1.65)
  const wake = Math.sin(Math.PI*e.wake)
  // Ease through a half lid before the chin comes to rest. A blink never
  // writes back to the routine, so it cannot start a nap.
  const lid = ease((blink-.078)/.105)+ease((.055-blink)/.06)
  const target = sleeping ? 1-ease(r.sleep*1.3) : clamp(goal.eyes)
  e.eyes += (target-e.eyes)*(1-Math.exp(-dt*(sleeping ? 12 : 17)))
  const jaw = Math.max(p.mouth*1.55, (p.tongue-.18)*1.6, p.pant*(.74+.16*Math.sin(st.t*14)))
  e.mouth += (clamp(jaw)-e.mouth)*(1-Math.exp(-dt*18))
  e.face.value.set(Math.min(lid,e.eyes),e.mouth)

  // A single continuously integrated respiratory phase avoids jumps when
  // panting turns into a sigh. The shoulder follows the chest.
  e.air = r.breath
  const turn = Math.max(-1,Math.min(1,p.headYaw))
  const lay = .34*r.chin + .32*p.earBack + .11*p.stretch
  const flick = .27*(1-.8*r.chin)
  const l = spring(e.left,lay-.13*turn+flick*twL+.32*r.dream-.21*wake,215,.65,dt)
  const h = spring(e.right,lay+.13*turn+flick*twR-.12*r.dream-.11*wake,165,.68,dt)
  e.ears.value.set(l,h,.5*l+.14*twL,.46*h+.14*twR)
  // The root follows the mood. The tip trails the root and recoils when
  // he lifts his head. Integrating wag speed keeps the phase continuous.
  e.wagPhase += dt*p.tailSpeed
  const wag = Math.sin(e.wagPhase)*p.tailWag*(1-.58*r.fold)+.28*wake
  spring(e.wag,wag,245,.77,dt)
  spring(e.tip,e.wag.x+.52*r.dream,104,.67,dt)
  spring(e.drop,r.fold*.42+r.chin*.72,55,.76,dt)
  e.tail.value.set(.42*(e.tip.x-e.wag.x)+.09*r.dream,.1*e.air*r.fold+.17*wake,0,0)
}

export function followThrough(e, rig, r, p) {
  const {head,curl,torso} = rig
  const still = 1-Math.max(p.roll,p.hop,p.stretch)
  const air = e.air*r.fold
  torso.rotation.x -= .019*air
  torso.position.y += .00095*air
  head.rotation.z += .018*still*Math.sin(r.phase-.5)
  head.rotation.x += .014*still*Math.sin(r.phase-.35) - .046*Math.sin(Math.PI*e.wake)
  head.position.y += .001*air*(1-r.chin)
  curl.rotation.z = .25*e.wag.x-e.drop.x+.08*r.dream
  curl.position.x = .006*e.wag.x-.018*r.fold
}

// Bend in rest coordinates so the pink ear and spiral markings follow the
// surface. The identical deformation runs on the inverted outline hull.
export const earMotion = `
  float side = sign(point.x);
  float fold = point.x>0. ? uPip.x : uPip.y;
  float back = point.x>0. ? uPip.z : uPip.w;
  float w = smoothstep(.56,1.02,point.y)*smoothstep(.22,.55,abs(point.x));
  vec3 base = vec3(side*.56,.5,-.14);
  point -= base;
  turnPip(point.xy, norm.xy, -side*fold*w);
  turnPip(point.yz, norm.yz, -back*w);
  point += base;`
export const tailMotion = `
  float w = smoothstep(.08,1.84,point.y);
  turnPip(point.xy,norm.xy,uPip.x*w);
  turnPip(point.yz,norm.yz,uPip.y*w);`

export function movingSurface(source, control, bend, outline=false) {
  const m = source.clone()
  // Keep shared lighting live and retain the active viewport callback.
  m.uniforms = { ...source.uniforms, uPip:control }
  m.onBeforeRender = source.onBeforeRender
  const prefix = `
    uniform vec4 uPip;
    void turnPip(inout vec2 v, inout vec2 n, float angle) {
      float c=cos(angle), s=sin(angle);
      mat2 rot=mat2(c,s,-s,c);
      v=rot*v; n=rot*n;
    }
    void pipBend(inout vec3 point,inout vec3 norm){${bend}}
  `
  const hook = outline ? 'vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*normal);' : 'vO = position;'
  if (!m.vertexShader.includes(hook)) throw new Error('Pip vertex shader changed')
  m.vertexShader = prefix + m.vertexShader.replace(hook, outline
    ? 'vec3 pt=position, nn=normal; pipBend(pt,nn); vec4 mv=modelViewMatrix*vec4(pt,1.); vec3 n=normalize(normalMatrix*nn);'
    : 'pipBend(transformed,objectNormal); vO = position;')
  return m
}

// Use the same four painted cells, clipping the open eye with a moving arc
// and revealing the closed lash. Leave cheeks, brows and nose stationary.
export function animateFace(m, control) {
  m.uniforms.uPipFace = control
  m.fragmentShader = `uniform vec2 uPipFace;
    uniform sampler2D map;
    uniform vec3 uLight,uAmb;
    varying vec2 vUv;
    vec4 paintPip(vec2 uv, vec2 offset){
      return texture2D(map,(clamp(uv,.004,.996)+offset)*.5);
    }
    void main(){
      vec2 uv=vUv;
      vec2 p=uv*vec2(2.10,1.52)-vec2(1.05,.9);
      float lid=uPipFace.x, jaw=uPipFace.y;
      vec4 c=paintPip(uv,vec2(1.,0.));
      float dx=(abs(p.x)-.44)/.165;
      if(abs(dx)<1.16 && p.y>-.13 && p.y<.27 && lid>.001){
        vec4 eye=paintPip(uv,vec2(1.,1.));
        float halfLid=4.*lid*(1.-lid);
        float edge=.023+.042*dx*dx+lid*(.235-.085*dx*dx)-halfLid*.044*dx;
        float bottom=.018+.038*dx*dx-.19*lid;
        float visible=1.-smoothstep(edge-.008,edge+.008,p.y);
        float lower=smoothstep(bottom-.006,bottom+.006,p.y);
        eye.a*=visible*lower;
        eye.rgb=mix(vec3(.035,.012,.006),eye.rgb,smoothstep(bottom,bottom+.018,p.y));
        c=mix(c,eye,smoothstep(.025,.16,lid));
        float line=(1.-smoothstep(.014,.024,abs(p.y-edge)))*smoothstep(.05,.24,lid)*(1.-smoothstep(.7,1.,lid));
        if(abs(dx)<.96 && eye.a>.1) c=mix(c,vec4(.035,.012,.006,1.),line);
      }
      if(abs(p.x)<.15 && p.y<-.20 && jaw>.001){
        uv.y=(min(p.y+.225,0.)/max(.12,jaw)+max(p.y+.225,0.)+.675)/1.52;
        c=mix(c,paintPip(uv,vec2(0.,0.)),smoothstep(.015,.18,jaw));
      }
      if(c.a<.01)discard;
      gl_FragColor=vec4(c.rgb*(uLight*.92+uAmb),c.a);
      #include <colorspace_fragment>
    }`
  return m
}
