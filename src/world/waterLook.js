// The shared water look (look A): turquoise shallows to deep blue by distance from shore (attribute aShore, world
// units), slow ripple rings on still water, drifting crests on the river; dusk and night tints as before. Plus the
// lake's lily pads. Spec: docs/superpowers/specs/2026-11-25-ground-water-look-design.md
import * as THREE from 'three'
import { R, ZONES, zv, around, wind, waterAt } from '../world.js'
import { RUIN_COLS, LAKE_DOCK_B, WATERFALL } from './zoneLayout.js'
import { shoreDist } from './shore.js'

// aShore = -shoreDist (how far out from the shore), clamped to 0..0.9; toWorldDir(v) maps a local vertex to its unit
// direction on the planet
export function bakeShore(geo, toWorldDir) {
  const p = geo.attributes.position, a = new Float32Array(p.count), v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) a[i] = Math.min(0.9, Math.max(0, -shoreDist(toWorldDir(v.fromBufferAttribute(p, i)))))
  geo.setAttribute('aShore', new THREE.BufferAttribute(a, 1)); return geo
}

const C3 = (h) => new THREE.Color(h)
// centre: the water body's middle (unit vector); ripple rings are laid out in its tangent plane so they stay round
export function shoreWater({ flow = false, centre = new THREE.Vector3(0, 1, 0) } = {}) {
  const c = centre.clone().normalize(), e1 = new THREE.Vector3(0, 1, 0).cross(c); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0); e1.normalize(); const e2 = new THREE.Vector3().crossVectors(c, e1)
  const lake = c.distanceToSquared(zv(ZONES.lake)) < 1e-8
  const relic = zv(ZONES.ruins).multiplyScalar(R)
  const pool = WATERFALL && c.distanceToSquared(WATERFALL.foot) < 1e-8
  return new THREE.ShaderMaterial({
    uniforms: { uRelic:{value:new THREE.Vector2(relic.dot(e1),relic.dot(e2))}, uE1: { value: e1 }, uE2: { value: e2 }, uTime: wind.time, uN: { value: 0 }, uD: { value: 0 }, uSh: { value: C3('#86e2dc') }, uMid: { value: C3('#4fb6e2') }, uDeep: { value: C3('#2f8fd0') } },
    polygonOffset: flow, polygonOffsetFactor: flow ? -3 : 0,
    vertexShader: `varying vec3 vWorld; attribute float aShore; uniform vec3 uE1,uE2; varying float vS; varying vec2 vUv; varying vec2 vP;
      void main(){ vWorld=(modelMatrix*vec4(position,1.)).xyz; vS = aShore; vUv = uv; vP = vec2(dot(position,uE1), dot(position,uE2)); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec2 uRelic; varying vec3 vWorld; uniform float uTime,uN,uD; uniform vec3 uSh,uMid,uDeep; varying float vS; varying vec2 vUv; varying vec2 vP;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){
        vec3 c = mix(uSh, uMid, smoothstep(0.02, 0.25, vS)); c = mix(c, uDeep, smoothstep(0.25, 0.6, vS));
        ${flow ? `
        float edge = abs(vUv.x * 2. - 1.);
        float station=vUv.y/125.663706;
        // Shallow gravel is fixed to the bed. Small surface waves shift its apparent position.
        vec3 up=normalize(vWorld), eye=normalize(cameraPosition-vWorld);
        float depth=1.-smoothstep(.12,.98,edge+.07*sin(vUv.y*.48));
        float grazing=1.-max(0.,dot(up,eye));
        vec3 bedPoint=vWorld-.085*(.25+depth)*(eye-up*dot(eye,up));
        vec2 bed=vec2(dot(bedPoint,normalize(vec3(.91,0.,-.42))),
                      dot(bedPoint,normalize(vec3(-.24,.86,-.44))))*18.;
        bed+=.048*vec2(sin(vUv.y*2.9+uTime),cos(vUv.x*12.-uTime*.72));
        float gravel=0.,pebbleShadow=0.;
        vec2 base=floor(bed), fracBed=fract(bed);
        for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
          vec2 tile=vec2(float(i),float(j)),id=base+tile;
          vec2 centre=tile+.16+.68*vec2(h(id),h(id+17.));
          vec2 delta=fracBed-centre;
          float size=mix(.095,.35,h(id+28.));
          vec2 axes=vec2(1.,1.38);
          gravel=max(gravel,(1.-smoothstep(size*.60,size,length(delta*axes)))*(.45+.55*h(id+32.)));
          pebbleShadow=max(pebbleShadow,1.-smoothstep(size*.72,size*1.15,length((delta-vec2(.026,.048))*axes)));
        }
        float silt=.5+.5*sin(bed.x*.52+sin(bed.y*.67))*cos(bed.y*.37);
        float track=vUv.x*5.+.13*sin(vUv.y*.45);
        float laneId=floor(track);
        float speed=mix(.16,.44,1.-abs(laneId-2.)*.5);
        vec2 cell=vec2(track,vUv.y*.54-uTime*speed+h(vec2(laneId,8.)));
        float seed=h(floor(cell)); vec2 p=fract(cell)-.5;
        // Short transverse crests catch the sky as they travel down each lane.
        float across=p.x+.16*(seed-.5);
        float span=mix(.18,.39,seed);
        float ends=1.-smoothstep(.42,1.,abs(across)/span);
        float crestY=p.y+.17*across+.78*across*across+.012*sin(across*13.+seed*9.);
        float blur=max(.009,min(.03,fwidth(crestY)));
        float crest=1.-smoothstep(.002,.012+blur,abs(crestY));
        float trough=1.-smoothstep(.004,.026+blur,abs(crestY+.027));
        float flicker=.62+.38*sin(6.28*p.y+seed*12.);
        // Tilt the depth profile through bends so the centreline wanders between gravel shelves.
        float crossFlow=vUv.x*2.-1.;
        float bar=.19*sin(vUv.y*.52)+.09*sin(vUv.y*1.1);
        float bankDistance=1.-abs(crossFlow-bar*(1.-crossFlow*crossFlow));
        float waterColumn=.045+.72*smoothstep(.01,.85,bankDistance);
        float visibility=exp(-waterColumn*(2.7+1.05*grazing));
        float sand=.5+.5*sin(bed.x*.85+1.7*sin(bed.y*.62));
        vec3 floorTint=mix(vec3(.24,.26,.158),vec3(.51,.47,.285),.50*silt+.50*sand);
        floorTint+=gravel*vec3(.36,.34,.28)-pebbleShadow*.17;
        float lightBands=sin(bed.x*.92+bed.y*.48+uTime*.64+
          2.*sin(bed.y*.60-uTime*.42))+sin(bed.y*1.2-bed.x*.40-uTime*.60);
        floorTint+=vec3(.12,.14,.10)*smoothstep(1.25,1.85,lightBands);
        vec3 underwater=mix(vec3(.018,.158,.167),floorTint,visibility);
        float reflection=.05+.38*pow(grazing,2.7);
        float sky=.5+.5*sin(vUv.y*4.-uTime*1.12+sin(vUv.x*12.+uTime*.25)*1.5);
        vec3 channel=mix(underwater,mix(vec3(.13,.32,.32),vec3(.47,.65,.68),sky),reflection);
        channel+=(vec3(.17,.21,.19)*crest-vec3(.025,.041,.036)*trough)*ends*flicker*smoothstep(.34,.78,seed);
        // Fragments of the impact foam follow the current out of the plunge pool.
        float tail=smoothstep(.140,.151,station)*(1.-smoothstep(.155,.194,station));
        float curl=vUv.x-.48-.13*sin(vUv.y*1.8-uTime*.55);
        float foam=exp(-90.*curl*curl)*smoothstep(.45,.91,sin(vUv.y*6.-uTime*2.4+curl*16.))
          *smoothstep(.10,.90,sin(vUv.y*11.-uTime*4.4+curl*37.));
        channel=mix(channel,vec3(.66,.84,.75),tail*foam*.65);
        c=channel;` : `// slow ripple rings, one per 1.3-unit cell, growing and fading
        ${pool ? "c=mix(vec3(.30,.48,.30),vec3(.042,.255,.27),smoothstep(.01,.39,vS));" : ""}
        vec2 q = vP / 1.3, cell = floor(q), f = fract(q) - 0.5 - (vec2(h(cell), h(cell+7.)) - 0.5)*0.4;
        float t = fract(uTime*0.12 + h(cell+3.)), r = t*0.42, d = length(f);
        float ring = (smoothstep(0.022, 0.0, abs(d - r)) + smoothstep(0.018, 0.0, abs(d - r*0.55))*0.7) * (1. - t) * step(0.18, vS);
        ${lake ? `// Ripple-distorted gravel and sky light, no second scene render.
        vec2 wave=vec2(sin(vP.y*36.+uTime*1.4+sin(vP.x*5.)),cos(vP.x*15.-uTime+vP.y*19.));
        vec2 bed=(vP+.009*wave)*9.;
        vec2 rock=fract(bed)-.5+.24*(vec2(h(floor(bed)+2.),h(floor(bed)+4.))-.5);
        float seed=h(floor(bed));
        float gravel=(1.-smoothstep(.25,.36,length(rock*vec2(1.,1.32))))*seed;
        float reach=smoothstep(.01,.89,vS+.032*wave.x);
        vec3 shallows=mix(vec3(.055,.47,.408),vec3(.30,.44,.31),gravel);
        float lace=abs(sin(bed.x+wave.y*.28)+cos(bed.y+wave.x*.28));
        shallows+=.062*(1.-smoothstep(.0,.13,lace));
        c=mix(shallows,vec3(.024,.183,.35),reach);
        float view=1.-clamp(dot(normalize(cameraPosition-vWorld),normalize(vWorld)),0.,1.);
        float cloud=.5+.5*sin(vP.x*2.+sin(vP.y*4.)+.2*wave.x+uTime*.08);
        c=mix(c,vec3(.40,.66,.79),(.08+.48*view*view)*cloud);
        // Sparse, short glints scattered within independently phased patches.
        vec2 patchUV=vP*vec2(2.6,6.4);
        vec2 patchId=floor(patchUV);
        float phase=h(patchId+17.);
        vec2 offset=fract(patchUV)-.5+.34*(vec2(phase,h(patchId))-.5);
        offset.y+=.035*wave.y+.045*sin(uTime*1.3+phase*41.);
        float shine=1.-smoothstep(.0,1.,length(offset*vec2(4.2,16.)));
        c+=vec3(.18,.23,.23)*shine*smoothstep(.56,.98,sin(uTime*1.7+phase*83.));
        // The submerged causeway points east from the seal. Light follows its joints at night.
        vec2 trail=vP-uRelic+.009*wave;
        vec2 tile=vec2(fract(trail.x/.28)-.5,trail.y/.36);
        float stone=1.-smoothstep(.37,.49,max(abs(tile.x),abs(tile.y)));
        float span=smoothstep(.5,.9,trail.x)*(1.-smoothstep(1.75,2.1,trail.x));
        c+=vec3(.30,.44,.29)*stone*span*(.045+.80*uN);
        // A pair of fish below the surface, fading into deeper water.
        vec2 fry=vP-vec2(1.42+.67*sin(uTime*.26),.68+.27*cos(uTime*.26))+.004*wave;
        for(int i=0;i<2;i++){
          vec2 f=fry+float(i)*vec2(.17,.127);
          f.x*=cos(uTime*.26)>0.?1.:-1.;
          f.y+=.009*sin(31.*f.x+uTime*4.);
          float body=length(f*vec2(12.,37.));
          float tail=max(abs(f.x+.091)*40.,abs(f.y)*39.+(f.x+.11)*17.);
          c*=.76+.24*smoothstep(.74,1.,min(body,tail));
        }
        c=mix(c,vec3(.78,.97,1.),ring*.115);
        // Where the cap extends into the inlet and outlet, fade to river colour.
        c=mix(c,vec3(.112,.257,.251),smoothstep(3.15,3.35,length(vP)));` : "c = mix(c, vec3(1.), ring*0.8);"}`}
        // tints are in linear space (the output is converted to sRGB below): dusk warms, night goes deep blue
        c = mix(c, c*vec3(1.,.72,.66)+vec3(.03,.01,.012), uD*.5); c = mix(c, vec3(.012,.022,.075) + vec3(.02,.03,.05)*(c.b-.3), uN*.85);
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }` })
}

// lily pads on the open east half of the lake, clear of the drowned ruins and the dock
export const LILY_PADS = (() => {
  const c = zv(ZONES.lake), r = ZONES.lake.r, dock = around(c, r * 1.06, LAKE_DOCK_B), out = []
  for (let k = 0; k < 40 && out.length < 7; k++) {
    const n = around(c, r * (0.35 + 0.45 * ((k * 0.618) % 1)), -1.2 + ((k * 0.382) % 1) * 2.4)
    if (!waterAt(n) || shoreDist(n) > -0.12 || RUIN_COLS.some(col => col.n.angleTo(n) * R < 0.45) || dock.angleTo(n) * R < 0.5 || out.some(o => o.n.angleTo(n) * R < 0.35)) continue
    out.push({ n, s: 0.09 + 0.04 * ((k * 0.73) % 1), spin: k * 1.7, flower: k % 2 === 0 })
  }
  return out
})()
