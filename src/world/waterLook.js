import {waterInk} from './waterPalette.js'
import {OLD_WORLD} from './flag.js'
import { effectData } from '../memory/effects.js'
import {waveUniforms,waterNoise,waveField,seaVars,seaColour,seaLight,coastUniforms} from './harbourWater.js'
// The shared water look (look A): turquoise shallows to deep blue by distance from shore (attribute aShore, world
// units), slow ripple rings on still water, drifting crests on the river; dusk and night tints as before. Plus the
// lake's lily pads. Spec: docs/superpowers/specs/2026-11-25-ground-water-look-design.md
import * as THREE from 'three'
import { height,SEA_W,R, ZONES, zv, around, wind, waterAt } from '../world.js'
import { RUIN_COLS, LAKE_DOCK_B, WATERFALL } from './zoneLayout.js'
import { rowboatScale, echo, landing, forward, berth, waterRadius } from './lakeRide.js'
import { riverDir } from './river.js'
import { shoreDist } from './shore.js'

// The lake, harbour and waterfall use the same grid. Keep the GPU
// attributes separate so a cap can unmount safely. Validate the actual
// index and UV data because a pole or a partial sphere changes the layout.
function shareCapGrid(g) {
  if (g.type !== 'SphereGeometry' || g.parameters.widthSegments !== 96 ||
      g.parameters.heightSegments !== 24 || !g.index || !g.attributes.uv) return
  const first = effectData('water:96x24', () => ({ index: g.index.array, uv: g.attributes.uv.array }))
  for (const [attribute, data] of [[g.index, first.index], [g.attributes.uv, first.uv]]) {
    const a = attribute.array
    if (a === data || a.length !== data.length || a.constructor !== data.constructor) continue
    let i = 0
    while (i < a.length && Object.is(a[i], data[i])) i++
    if (i === a.length) attribute.array = data
  }
}

// One crossing on each side of the section that runs under the lake.
function crossing(a,b) {
  const centre=zv(ZONES.lake), threshold=Math.cos(ZONES.lake.r)
  for(let i=0;i<18;i++){
    const mid=(a+b)*.5
    if(riverDir(mid).dot(centre)>threshold)b=mid
    else a=mid
  }
  const u=(a+b)*.5, point=riverDir(u)
  // Forward is downstream even where the search bracket runs backwards.
  const forward=riverDir(u+.002).sub(riverDir(u-.002)).projectOnPlane(point).normalize()
  return {point,forward}
}
const normalise = v => v.normalize()
// aShore = -shoreDist (how far out from the shore), clamped to 0..0.9; toWorldDir(v) maps a local vertex to its unit
// direction on the planet
export function bakeShore(geo, toWorldDir = normalise) {
  shareCapGrid(geo)
  const p = geo.attributes.position, a = new Float32Array(p.count), v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    const n=toWorldDir(v.fromBufferAttribute(p,i))
    const dist=-shoreDist(n)
    // In the inlet the nearest sample may be on the river's bank, facing inland.
    const bay=!OLD_WORLD && n.y<-.51 && n.x>.35 && height(n)<SEA_W
    a[i]=Math.min(.9,Math.max(0,bay?Math.abs(dist):dist))
  }
  geo.setAttribute('aShore', new THREE.BufferAttribute(a, 1)); return geo
}

// Only the base pigments are common. Reflection axes, weather inputs and
// boat uniforms are updated independently by each water surface.
const waterPalette = () => ({
  uSh: { value: new THREE.Color('#86e2dc') }, uMid: { value: new THREE.Color('#4fb6e2') },
  uDeep: { value: new THREE.Color('#2f8fd0') },
})
// centre: the water body's middle (unit vector); ripple rings are laid out in its tangent plane so they stay round
export function shoreWater({ flow = false, centre = new THREE.Vector3(0, 1, 0) } = {}) {
  const c = centre.clone().normalize(), e1 = new THREE.Vector3(0, 1, 0).cross(c); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0); e1.normalize(); const e2 = new THREE.Vector3().crossVectors(c, e1)
  const outlet=!OLD_WORLD && (flow || c.distanceToSquared(zv(ZONES.harbour))<1e-8)
  const riverMouth=outlet && flow
  const coast=!OLD_WORLD && !flow && (c.y<-.999 || c.distanceToSquared(zv(ZONES.harbour))<1e-8)
  const lake = c.distanceToSquared(zv(ZONES.lake)) < 1e-8
  const relic = zv(ZONES.ruins).multiplyScalar(lake ? waterRadius : R)
  const pool = WATERFALL && c.distanceToSquared(WATERFALL.foot) < 1e-8
  const inland = flow || lake || pool
  const inlet = inland && crossing(0,.52), exit = inland && crossing(1,.52)
  // The local water plane is tangent to the globe at each prop. Reflect a
  // simplified footprint in this plane, without a second camera or scene pass.
  const mirrors = lake ? {
    uRingUp:{value:relic.clone().normalize()},uRingFace:{value:c.clone().projectOnPlane(relic).normalize()},
    uMoon:{value:0},uShoal:{value:0},uShoalSide:{value:-1},uSunset:{value:0},uLanding:{value:landing.clone().multiplyScalar(waterRadius)},uPierAxis:{value:forward},
    uBoat:{value:berth.clone().multiplyScalar(waterRadius)},uHeading:{value:forward.clone()}
  } : {}
  return new THREE.ShaderMaterial({
    uniforms: { ...(coast ? coastUniforms() : riverMouth ? waveUniforms() : {}), ...mirrors, ...(inland ? {uRain:{value:0},
      uInlet:{value:inlet.point},uExit:{value:exit.point},
      uInDir:{value:inlet.forward},uOutDir:{value:exit.forward},uImpact:{value:WATERFALL?.foot ?? c}} : {}), uEcho:echo, uRelic:{value:new THREE.Vector2(relic.dot(e1),relic.dot(e2))}, uE1: { value: e1 }, uE2: { value: e2 }, uTime: wind.time, uN: { value: 0 }, uD: { value: 0 }, ...effectData('water:palette', waterPalette) },
    polygonOffset: flow, polygonOffsetFactor: flow ? -3 : 0,
    vertexShader: `${inland?'varying vec3 vBasin;':''}
      ${outlet?'varying vec3 vEstuary;':''}
      ${lake || coast ? 'varying vec3 vLocal,vEye;' : ''}
      varying vec3 vWorld; attribute float aShore; uniform vec3 uE1,uE2; varying float vS; varying vec2 vUv; varying vec2 vP;
      ${coast || riverMouth ? waveField:""}
      void main(){
        vec3 surfacePosition=position;
        ${inland?'vBasin=position;':''}
        ${coast?`vec3 radial=normalize(position);
          surfacePosition+=radial*(uSwell.z+uSwell.y*cos(crestPhase(radial)));`:""}
        ${riverMouth?`
          vec3 radial=normalize(position);
          float edgeDist=distance(radial,vec3(.861,-.506,.048))*10.4;
          surfacePosition+=radial*(uSwell.z+uSwell.y*cos(crestPhase(radial)))*(1.-smoothstep(.68,1.65,edgeDist));`:""}
        ${outlet?'vEstuary=position;':''}
        vWorld=(modelMatrix*vec4(surfacePosition,1.)).xyz;
        ${lake || coast ? 'vLocal=surfacePosition; vEye=(cameraPosition-vWorld)*mat3(modelMatrix);' : ''}
        vS = aShore; vUv = uv; vP = vec2(dot(position,uE1), dot(position,uE2)); gl_Position = projectionMatrix*modelViewMatrix*vec4(surfacePosition,1.); }`,
    fragmentShader: `uniform vec3 uE1,uE2; uniform float uEcho; uniform vec2 uRelic; varying vec3 vWorld; uniform float uTime,uN,uD; uniform vec3 uSh,uMid,uDeep; varying float vS; varying vec2 vUv; varying vec2 vP;
      ${outlet?'varying vec3 vEstuary;':''}
      ${coast?seaVars:riverMouth?waveField+waterNoise:inland?waterNoise:""}
      ${lake ? `varying vec3 vLocal,vEye;
      uniform vec3 uRingUp,uRingFace;
      uniform float uMoon,uShoal,uShoalSide,uSunset;
      uniform vec3 uLanding,uPierAxis,uBoat,uHeading;
      vec2 mirrorUV(vec3 anchor,vec3 heading,float lift,vec2 wave){
        vec3 up=normalize(anchor);
        vec3 eye=normalize(vEye);
        vec3 offset=vLocal-anchor;
        vec3 hit=offset-eye*(lift+dot(offset,up))/max(.21,dot(eye,up));
        return vec2(dot(hit,cross(up,heading)),dot(hit,heading))+.018*wave;
      }` : ''}
      ${inland?`varying vec3 vBasin;
      uniform float uRain;
      uniform vec3 uInlet,uExit,uImpact,uInDir,uOutDir;
      const vec3 shoal=${waterInk.shoal}, middle=${waterInk.mid}, abyss=${waterInk.deep};
      // Evaluate both meshes in planet coordinates. Their UVs restart at each bank.
      vec3 connectWater(vec3 pigment, vec3 point, float grazing){
        vec3 n=normalize(point);
        vec2 uv=vec2(dot(n,vec3(.83,-.21,-.51)),dot(n,vec3(.15,.98,-.14)))*10.4;
        float heave=noiseSea(uv*vec2(1.4,2.4)+vec2(.07,-.24)*uTime);
        float chop=noiseSea((uv+.16*heave)*vec2(4.,12.)-vec2(.28,.57)*uTime);
        float ripple=.85*(chop-.5)+.54*(heave-.5);
        vec3 sky=mix(${waterInk.sky},${waterInk.light},smoothstep(.38,.89,heave+.18*chop));
        // The dry bank contour cuts across each opening. Derive channel depth from
        // the river tangent there, so a lake edge cannot paint a sandbar over the flow.
        vec3 fromIn=n-uInlet, fromOut=n-uExit;
        bool entering=dot(fromIn,fromIn)<dot(fromOut,fromOut);
        vec3 delta=10.4*(entering?fromIn:fromOut);
        float reach=1.-smoothstep(.56,1.16,length(delta));
        // Cover the complete pool cap, then let the turbulent tail settle downstream.
        float poolRadius=${((WATERFALL?.poolR || 0)*R).toFixed(5)};
        float fromLip=length(n-uImpact)*10.4;
        float boil=1.-smoothstep(poolRadius+.04,poolRadius+.48,fromLip);
        float overlap=max(reach,boil);
        vec3 tone=pigment;
        if(overlap!=0.){
          vec3 downstream=entering?uInDir:uOutDir;
          float along=dot(delta,downstream);
          float intoLake=entering?along:-along;
          float across=length(delta-along*downstream);
          float width=.46+.33*smoothstep(-.12,.76,intoLake);
          float edge=smoothstep(.22,width+.09,across+.027*ripple);
          vec3 fresh=mix(middle,shoal,.18+.68*edge);
          float current=sin(along*26.-uTime*2.7+3.*ripple+across*4.);
          fresh+=vec3(.065,.078,.074)*smoothstep(.76,1.,current)*smoothstep(.29,.81,chop);
          vec3 plunge=mix(middle,shoal,.28+.18*heave);
          float wake=sin(29.*fromLip-3.*uTime+2.5*ripple);
          plunge=mix(plunge,${waterInk.foam},.24*smoothstep(.66,.96,wake)*smoothstep(.43,.85,chop));
          tone=mix(pigment,mix(fresh,plunge,boil),overlap);
        }
        // The enclosed lake has a quieter surface than the fast channel.
        float movement=mix(${lake?'.32':'.62'},.54,overlap);
        tone=mix(tone,sky,(.037+.26*grazing+.025*ripple)*movement);
        tone+=vec3(.028,.054,.061)*ripple*movement;
        tone=mix(tone,${waterInk.foam},.10*movement*smoothstep(.82,.99,chop)*(1.-uRain));
        return mix(tone,vec3(.49,.53,.54),.29*uRain);
      }`:''}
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
        vec3 waterBody=mix(shoal,middle,smoothstep(.04,.74,waterColumn)*.88)*vec3(1.04,.98,.93);
        vec3 underwater=mix(waterBody,mix(floorTint,${waterInk.sand},.33),visibility*.69);
        float reflection=.024+.095*pow(grazing,2.7);
        float sky=.5+.5*sin(vUv.y*4.-uTime*1.12+sin(vUv.x*12.+uTime*.25)*1.5);
        vec3 channel=mix(underwater,mix(vec3(.13,.32,.32),vec3(.47,.65,.68),sky),reflection);
        channel+=(vec3(.17,.21,.19)*crest-vec3(.025,.041,.036)*trough)*ends*flicker*smoothstep(.34,.78,seed);
        // Fragments of the impact foam follow the current out of the plunge pool.
        float tail=smoothstep(.140,.151,station)*(1.-smoothstep(.155,.194,station));
        float curl=vUv.x-.48-.13*sin(vUv.y*1.8-uTime*.55);
        float foam=exp(-90.*curl*curl)*smoothstep(.45,.91,sin(vUv.y*6.-uTime*2.4+curl*16.))
          *smoothstep(.10,.90,sin(vUv.y*11.-uTime*4.4+curl*37.));
        channel=mix(channel,${waterInk.foam},tail*foam*.65);
        // the bank's sandy foot shows through the last of the shallows
        c=mix(channel,mix(vec3(.30,.27,.165),shoal,.35),.62*(1.-smoothstep(.0,.13,vS+.02*sin(vUv.y*5.))));` : `// slow ripple rings, one per 1.3-unit cell, growing and fading
        ${pool ? "c=mix(shoal,middle,smoothstep(.01,.39,vS));" : ""}
        vec2 q = vP / 1.3, cell = floor(q), f = fract(q) - 0.5 - (vec2(h(cell), h(cell+7.)) - 0.5)*0.4;
        float t = fract(uTime*0.12 + h(cell+3.)), r = t*0.42, d = length(f);
        float ring = (smoothstep(0.022, 0.0, abs(d - r)) + smoothstep(0.018, 0.0, abs(d - r*0.55))*0.7) * (1. - t) * step(0.18, vS);
        ${lake ? `// Ripple-distorted gravel and sky light, no second scene render.
        vec2 wave=vec2(sin(vP.y*36.+uTime*1.4+sin(vP.x*5.)),cos(vP.x*15.-uTime+vP.y*19.));
        // Bed patches are stationary. Refract their outlines without moving the stones.
        vec2 bed=(vP+.006*wave)*8.2;
        vec2 id=floor(bed);
        float seed=h(id+73.);
        vec2 pebble=fract(bed)-.5+.34*(vec2(h(id+2.),h(id+4.))-.5);
        float angle=h(id+5.)*6.283;
        vec2 axis=vec2(cos(angle),sin(angle));
        vec2 qStone=vec2(dot(pebble,axis),dot(pebble,vec2(-axis.y,axis.x)));
        qStone.y*=1.08+1.07*h(id+8.);
        float size=.095+.20*h(id+9.);
        float shape=length(qStone)+.19*abs(qStone.x+.59*qStone.y)+.11*abs(qStone.y);
        float pocket=sin(vP.x*5.+sin(vP.y*6.))+.62*cos(vP.y*8.+vP.x);
        float gravel=step(.66-.18*pocket,seed)*(1.-smoothstep(size-.035,size+.018,shape));
        // A shallow shelf and a longer depth gradient beyond the 0.9-unit shore attribute.
        float radius=length(vP);
        float calm=(1.-uRain*.78)*(1.-uN*.83);
        float reach=smoothstep(.025,.86,vS+.029*wave.x+.035*pocket);
        float deep=1.-smoothstep(.8,3.43,radius+.065*pocket);
        vec3 mineral=mix(vec3(.075,.151,.135),vec3(.40,.365,.232),h(id+23.));
        mineral*=.88+.32*smoothstep(-.07,.09,pebble.y);
        vec3 shallows=mix(shoal,mineral,.71*gravel);
        // Slowly refracted sunlight only reaches the bed along the banks.
        vec2 net=vP*14.+.44*wave.yx+vec2(uTime*.33,-uTime*.24);
        float lace=abs(sin(net.x+sin(net.y*.71))+cos(net.y+.58*sin(net.x*.82)));
        shallows+=vec3(.137,.142,.095)*calm*(1.-smoothstep(.025,.18+fwidth(lace)*.32,lace));
        vec3 stillWater=mix(middle,abyss,deep)*vec3(.92,1.035,.905);
        c=mix(shallows,stillWater,reach);
        float view=1.-clamp(dot(normalize(cameraPosition-vWorld),normalize(vWorld)),0.,1.);
        float cloud=.5+.5*sin(vP.x*2.+sin(vP.y*4.)+.2*wave.x+uTime*.08);
        float grazingSky=pow(view,2.4);
        c=mix(c,vec3(.54,.785,.86),(.025+.09*view*view)*cloud+.07*grazingSky);
        float shoreShade=1.-smoothstep(.015,.29,vS+.024*wave.y);
        c=mix(c,vec3(.042,.19,.143),shoreShade*(.29+.08*wave.x));
        float shoreLine=abs(vS-.085-.013*wave.x);
        c+=vec3(.115,.16,.13)*(1.-smoothstep(.005,.038,shoreLine))*smoothstep(-.5,.92,pocket);
        // Intersect the reflected sightline with the plane of the broken ring.
        // Same tangent frame, opening and radii as keeperRing. No extra render target.
        vec3 rel=vLocal-uRingUp*${waterRadius.toFixed(5)};
        vec3 ray=reflect(-normalize(vEye),normalize(vLocal));
        float facing=dot(ray,uRingFace);
        float travel=-dot(rel,uRingFace)*sign(facing)/max(.045,abs(facing));
        vec3 hit=rel+travel*ray;
        vec2 arch=vec2(dot(hit,cross(uRingUp,uRingFace)),dot(hit,uRingUp)-.641);
        arch+=wave*vec2(.025,.045)*(.5+abs(travel));
        float arc=1.-smoothstep(.075,.125,abs(length(arch)-.548));
        arc*=1.-smoothstep(.0,.06,min(arch.x-.29*arch.y,arch.y-.34*arch.x));
        float reflection=arc*smoothstep(.0,.09,travel)*(1.-smoothstep(1.5,2.65,travel));
        c=mix(c,vec3(.63,.625,.413),reflection*(.23+.07*wave.x)*calm);
        // Contact ripples at the ring footings, falling away before the open water.
        vec2 base=vec2(dot(rel,cross(uRingUp,uRingFace)),dot(rel,uRingFace));
        // Broken limestone courses on the lake bed. Keep them in the water
        // pass so the existing opaque lake, reflections and boat depth still agree.
        float sealLight=0.;
        if(dot(base,base)<3.1){
          vec2 bedPoint=base+.014*wave+.006*sin(base.yx*21.+uTime);
          float dist=length(bedPoint);
          float sector=atan(bedPoint.y,bedPoint.x+.00001)*3.81972+12.;
          float block=floor(sector);
          float wear=h(vec2(block,8.));
          vec2 edge=vec2(abs(fract(sector)-.5)*.27,abs(dist-.94-.084*(wear-.5)));
          float cut=max(edge.x-.116,edge.y-.148+.04*wear);
          float pieces=step(.19,wear);
          float paving=(1.-smoothstep(-.003,.019,cut))*pieces;
          float reveal=(1.-.76*view)*(1.-.46*uRain);
          c*=1.-.21*reveal*pieces*(1.-smoothstep(.01,.068,cut));
          vec3 lime=vec3(.24,.44,.38)+vec3(.075,.09,.064)*(wear+smoothstep(-.035,.004,cut));
          c=mix(c,lime,paving*reveal*.58);
          // Fallen fluted shafts with chipped collars and a darker far edge.
          for(int k=0;k<2;k++){
            vec2 q=bedPoint-(k==0?vec2(-1.23,.43):vec2(1.28,-.18));
            vec2 axis=k==0?vec2(.48,.877):vec2(-.32,.947);
            vec2 f=vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x)));
            float collar=smoothstep(.21,.23,abs(f.x));
            float shaft=max(abs(f.x)-.32+.16*f.y,abs(f.y)-.091-.04*collar);
            float relief=.48+.19*cos(f.y*88.)+.26*collar-f.y*3.;
            c*=1.-.24*reveal*(1.-smoothstep(.0,.066,shaft));
            c=mix(c,vec3(.22,.41,.37)+.13*relief,.69*reveal*(1.-smoothstep(-.004,.02,shaft)));
          }
          float etch=abs(dist-.94-.025*sin(6.283*sector));
          float echoGlow=1.-smoothstep(.0,.6,abs(uEcho-.6-.08*block));
          float moonGlow=uMoon*(1.-smoothstep(.0,1.6,abs(mod(uTime,83.)-5.-.09*block)));
          sealLight=paving*(1.-smoothstep(.005,.022,etch))*max(echoGlow,moonGlow);
          sealLight+=.13*uN*paving*(.6+.4*sin(3.*sector+uTime*.84));
          c+=vec3(.08,.125,.105)*paving*calm*(1.-smoothstep(.03,.24,lace));
        }
        float rippleD=length(vec2(abs(base.x)-.50,base.y)*vec2(1.,1.21));
        float ripples=sin(34.*rippleD-2.3*uTime+.4*wave.x);
        c+=vec3(.15,.21,.18)*smoothstep(.82,1.,ripples)*(1.-smoothstep(.19,.57,rippleD))*calm;
        vec2 pier=mirrorUV(uLanding,uPierAxis,.15,wave);
        float timber=1.-smoothstep(.0,.033,max(abs(pier.x)-.235,abs(pier.y-.57)-.67));
        vec2 boat=mirrorUV(uBoat,uHeading,.073,wave)/${rowboatScale.toFixed(4)};
        float hull=1.-smoothstep(.86,1.1,length(boat*vec2(5.3,2.52)));
        c=mix(c,vec3(.112,.071,.041),max(timber,hull)*(.41+.09*wave.x));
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
        float span=smoothstep(.5,.9,trail.x)*(1.-smoothstep(1.75,2.1,trail.x));
        if(span!=0.){
          vec2 tile=vec2(fract(trail.x/.28)-.5,trail.y/.36);
          float stone=1.-smoothstep(.37,.49,max(abs(tile.x),abs(tile.y)));
          // A chime sends three waves through the broken, submerged paving.
          float slab=floor(trail.x/.28);
          float broken=step(.13,h(vec2(slab,6.)));
          float signal=0.;
          for(int j=0;j<3;j++){
            float lag=uEcho-1.45*float(j)-slab*.16;
            signal+=1.-smoothstep(0.,.54,abs(lag));
          }
          float shard=1.-smoothstep(.36,.51,max(abs(tile.x+.19*tile.y),abs(tile.y+.12*sin(slab))));
          c+=vec3(.30,.44,.29)*shard*span*broken*(.12+.70*uN);
          c+=vec3(.63,.45,.16)*stone*span*signal;
          // A quiet pulse runs inwards on selected nights. Player echoes take priority.
          if(uMoon!=0.){
            float beat=mod(uTime,83.)-(7.-slab)*.47;
            c+=vec3(.48,.79,.71)*span*shard*broken*uMoon*(1.-smoothstep(.0,.85,abs(beat-.92)));
          }
        }
        if(uSunset!=0.){
          float streak=sin(vP.y*27.+wave.x*1.7+uTime*.6)*.5+.5;
          float lightBand=1.-smoothstep(0.,1.55,abs(vP.x+.52*vP.y+.17*wave.y));
          c+=vec3(.62,.244,.058)*uSunset*lightBand*(.19+.46*streak+.26*shine);
        }
        // Two shoals alternate banks. Escape fans away from the actual hull position.
        if(uShoal>.001){
          float a=uTime*.39, sideSign=uShoalSide;
          vec2 centre=vec2(1.98*sideSign+.35*cos(a),-1.06+.52*sin(a));
          vec2 fromBoat=centre-vec2(dot(uBoat,uE1),dot(uBoat,uE2));
          float scare=1.-smoothstep(.38,1.45,length(fromBoat));
          vec2 away=fromBoat/max(.01,length(fromBoat));
          vec2 dir=normalize(vec2(-.35*sin(a),.52*cos(a))+away*scare*1.2+vec2(.001));
          vec2 side=vec2(-dir.y,dir.x);
          if(distance(vP,centre)<1.42){
            for(int i=0;i<4;i++){
              float k=float(i);
              vec2 flee=away*(.45+.09*k)+side*(k-1.5)*.19;
              vec2 d=vP-centre-scare*flee+.004*wave;
              vec2 f=vec2(dot(d,dir)+.125*k,dot(d,side)+.123*sin(k*4.+.27*a));
              f.y+=.009*sin(31.*f.x+uTime*4.+k);
              float body=length(f*vec2(12.,37.));
              float tail=max(abs(f.x+.091)*40.,abs(f.y)*39.+(f.x+.11)*17.);
              c*=1.-.28*uShoal*(1.-smoothstep(.74,1.,min(body,tail)));
            }
          }
        }
        c=mix(c,vec3(.78,.97,1.),ring*(.055+.105*uRain));
        ` : coast ? seaColour : pool ? "c=mix(c,vec3(.9,1.,.98),ring*.18);" : "c = mix(c, vec3(1.), ring*0.8);"}`}
        ${inland?`c=connectWater(c,vBasin,pow(1.-clamp(dot(normalize(cameraPosition-vWorld),normalize(vWorld)),0.,1.),3.));`:''}
        ${outlet?`
        // A shared current crosses the mesh boundary. Use the same coordinates
        // on both surfaces so neither the glints nor the bed jump at the join.
        vec3 mouthN=normalize(vEstuary);
        vec3 mouthD=(mouthN-vec3(.861,-.506,.048))*10.4;
        if(dot(mouthD,mouthD)<4.){
          float down=dot(mouthD,vec3(-.415,-.747,-.518));
          float across=dot(mouthD,vec3(.287,.407,-.867))-.115*down*down;
          float fan=smoothstep(-.22,1.40,down);
          float lateral=across/(.56+.46*fan);
          float mixZone=(1.-smoothstep(.99,1.56,abs(lateral)))*
            smoothstep(-1.24,-.46,down)*(1.-smoothstep(.32,1.46,down));
          if(mixZone!=0.){
            // Travel time grows faster in the widening pool. The banks lag
            // behind the deeper centre without shearing the texture over time.
            float t=uSwell.x;
            float travel=down+.36*pow(max(0.,down+.1),2.)+.21*lateral*lateral;
            float incoming=sin(crestPhase(mouthN));
            vec2 drift=vec2(lateral,travel-.32*t);
            float curl=noiseSea(drift*vec2(2.7,3.6)+vec2(.12*t,0.))-.5;
            float shear=noiseSea(vec2(5.3*lateral,6.4*travel-1.47*t)+curl*1.34)-.5;
            vec2 flowUV=drift+vec2(.11*curl,.064*shear+.024*incoming*fan);
            float fold=noiseSea(flowUV*vec2(6.3,17.4))-.5;
            float grain=noiseSea(flowUV*vec2(14.,31.)+vec2(.24*t,.91*t)+fold*.79)-.5;
            // Slower side water blends into the main current. A second
            // velocity avoids stretching the texture after a long session.
            float bank=smoothstep(.42,1.14,abs(lateral));
            float sideWave=noiseSea(vec2(across*19.+curl,down*23.-t*2.2+shear))-.5;
            fold=mix(fold,sideWave,bank*.74);
            float chop=clamp(uSwell.w*.4,.52,1.4);
            float rippleHeight=(fold*.59+grain*.37+shear*.32)*chop;
            float reach=smoothstep(-.61,1.18,down+.25*curl+.08*shear);
            vec3 currentWater=mix(vec3(.039,.214,.217),vec3(.034,.339,.415),reach);
            float shallows=smoothstep(.48,1.31,abs(lateral)+.16*curl);
            currentWater=mix(currentWater,vec3(.17,.48,.423),shallows*.68);
            // A soft, broken reflection beneath the timber eases into sky colour.
            float cover=1.-smoothstep(.12,.54,abs(down+.30-.48*across+.08*shear));
            currentWater*=1.-.26*cover;
            currentWater+=vec3(.043,.083,.096)*(curl+.56*shear+1.35*rippleHeight);
            float glints=smoothstep(.195,.43,rippleHeight+.065*incoming*fan);
            currentWater+=vec3(.41,.49,.46)*glints*(.76-.47*cover)*(1.-.55*bank);
            c=mix(c,currentWater,mixZone);
          }
        }`:""}
        // tints are in linear space (the output is converted to sRGB below): dusk warms, night goes deep blue
        c = mix(c, c*vec3(1.,.72,.66)+vec3(.03,.01,.012), uD*.5); c = mix(c, vec3(.012,.022,.075) + vec3(.02,.03,.05)*(c.b-.3), uN*.85);
        ${lake?"c+=vec3(.38,.81,.70)*sealLight;":""}
        ${coast?seaLight:""}
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }` })
}

// lily pads on the open east half of the lake, clear of the drowned ruins and the dock
export const LILY_PADS = (() => {
  const c = zv(ZONES.lake), r = ZONES.lake.r, dock = around(c, r * 1.06, LAKE_DOCK_B), out = []
  for (let k = 0; k < 40 && out.length < 7; k++) {
    const n = around(c, r * (0.35 + 0.45 * ((k * 0.618) % 1)), -1.2 + ((k * 0.382) % 1) * 2.4)
    if (!waterAt(n) || shoreDist(n) > -0.12 || RUIN_COLS.some(col => col.n.angleTo(n) * R < 0.45) || dock.angleTo(n) * R < 1.5 || berth.angleTo(n) * R < .81 || out.some(o => o.n.angleTo(n) * R < 0.35)) continue
    out.push({ n, s: 0.09 + 0.04 * ((k * 0.73) % 1), spin: k * 1.7, flower: k % 2 === 0 })
  }
  return out
})()
