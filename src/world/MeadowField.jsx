import { T, VIEW } from "../common.jsx"
import {meadowBloom,meadowFlowerScale,bloomColours,meadowGust,sailSpeed} from './meadowBloom.js'
import {meadowPlant, meadowCrown} from './meadowPlants.js'
import {SU} from '../art/season/hooks.js'
import {fieldDistance} from './meadowRelief.js'
import {inField} from './meadowLayout.js'
import {fillWalkers} from './footfall.js'
import {NPCS} from '../talk/state.js'
import {LOCALS} from '../npc/neighbours.js'
import {buildHouse} from '../props/houses/buildHouse.js'
import {enableOutdoorShadows} from './outdoorLight.js'
import '../props/items/market.js'
import {sailCloth, axleVolume} from './millCanvas.js'
import {MillTable, buildYardEquipment} from '../art/chibi/MillProps.jsx'
import { FarmKeep } from './FarmKeep.jsx'
import {WellRig} from './WellRig.jsx'
import {millBucket} from './wellBucket.js'
// The meadow's sea of tall grass and its windmill (KT, Dec 2026; layout in world/meadowLayout.js). A lazy chunk.
// Folded blades and flower heads grow above low cover. The underlayer uses cards that turn about their own
// up to face the camera. The fragment shader draws each card's grass: a soft mass and tapered round-tipped blades,
// sage at the root to gold at the tips, toon-lit, with the warm ink edge (fading out with distance). The shared wind
// clock bends every card the same way (the sea breeze, uphill), a brighter band rolls across the field on each gust,
// and the grass leans away from her as she walks through. Own seed: nothing else moves. Kept out of the shadow pass.
// The mill: windmillDutch (props/items/windmill.js) with its sails as a second prop, turning.
import * as THREE from 'three'
import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { R, place, pathDir, distToCurve, height } from '../world.js'
import { RAMP, PAL, makeProp, CATALOG, composeStatic as compose } from '../props/kit.js'
import { dutchHub } from '../props/items/windmill.js'
import { wind } from './wind.js'
import { mulberry32 } from './scatter.js'
import { meadowEdge } from '../beefarm/planting.js'
import {homestead,washing} from './millHomestead.js'
import { countryside } from './countryside.js'
import { meadowDestinations } from './meadowDestinations.js'
import { WIND_COMPASS, RIDGE_TREE, KITE_MAT, WIND_PILLARS, COUNTRYSIDE, HOMESTEAD, LAUNDRY, cottageGrass, MILL_WALK, MILL_EQUIPMENT, lookoutGrassScale, MILL_HOME,MILL_WELL,MILL_TABLE, meadowAt, WIND_DIR, WIND_SIDE, FIELD_R, GRASS_H, ROAD_VERGE, MILL, millFrame, pathGrass, MILL_BENCH, HOLLOWS, HOLLOW_R, KITE_STAKE } from './meadowLayout.js'

const HOME_S = 1.25 // prop room units -> world units (her true size)
// [root, middle, tips]: KT's pick, sage and gold
const TONE = ['#8fb85a', '#b9cf72', '#ecd98a']
import { awakening, skyLight, bellStrike, pulseDuration } from './meadowWeather.js'
import { meadowAir } from './meadowAir.js'
const sealPos=WIND_COMPASS.n.clone().multiplyScalar(R+height(WIND_COMPASS.n))
const ridgePos=RIDGE_TREE.n.clone().multiplyScalar(R+height(RIDGE_TREE.n))
const light={}
const ASPECT = 2.2 // a card is ASPECT times as wide as it is tall

// open: [{ n, r, mown }] (world units): bare round n out to r + 0.1, then short mown grass growing back to full height
// over `mown` (the room round the island groves' trunks, the bench, hollows and kite stake)
function field(open = []) {
  // the mill bench's patch, the hollows she lies in, the kite's stake
  open = [...open,
    {n:WIND_COMPASS.n,r:.31,mown:.31},
    ...WIND_PILLARS.map(({n,r})=>({n,r:r*R-.21,mown:.16})),
    {n:RIDGE_TREE.n,r:.05,mown:.21},
    {n:KITE_MAT.n,r:.047,mown:.14},
    ...COUNTRYSIDE.map(({n,hw})=>({n,r:hw ? .12:-.05,mown:.19})),
    ...HOMESTEAD.filter(s=>s!==LAUNDRY).map(({n,hw,hd,r})=>({n,r:(hw?Math.hypot(hw,hd):r*R)-.076,mown:.13})),
    ...MILL_EQUIPMENT.map(({n,r,hw,hd}) => ({n, r:(r ? r*R : Math.hypot(hw,hd))-.05, mown:.23})),
    ...MILL_WALK.map(n=>({n,r:.055,mown:.18})),
    {n:MILL_TABLE.n,r:.31,mown:.22},{n:MILL_WELL.n,r:.365,mown:.2},
    {n:MILL_HOME.n.clone().addScaledVector(MILL_HOME.fwd,.93/R).normalize(),r:.39,mown:.34},
    { n: MILL_BENCH.n, r: 0.21, mown: 0.22 }, ...HOLLOWS.map(n => ({ n, r: HOLLOW_R - 0.1, mown: 0.22, low:true })), { n: KITE_STAKE, r: 0.015, mown: 0.19 }]
  const rng = mulberry32(20261211), items = []
  for (let i = 0, N = Math.round(8200 * (FIELD_R / 0.45) ** 2); i < N; i++) { // same density at any radius
    const d = Math.sqrt(rng()) * FIELD_R, b = rng() * Math.PI * 2, n = meadowAt(d, b)
    const boundary=fieldDistance(n,d)
    const edge = THREE.MathUtils.smoothstep(boundary, FIELD_R * 0.84, FIELD_R) // thins and shortens toward the rim
    const s = (0.8 + rng() * 0.35) * (1 - 0.45 * edge), keep = rng(), shade = 0.9 + rng() * 0.12
    if (boundary>=FIELD_R || keep < edge * 0.6) continue
    if (distToCurve(n, pathDir, 400) < ROAD_VERGE / R) continue // the road keeps short verges
    if (MILL.angleTo(n) < 0.7 / R) continue
    let cut = Math.min(cottageGrass(n),pathGrass(n))
    for (const o of open) { const e = n.angleTo(o.n) * R - o.r; if (e > o.mown + 0.1) continue; if (e < .035) { if(o.low){cut=Math.min(cut,.27);continue} cut = 0; break } cut = Math.min(cut, 0.28 + 0.72 * THREE.MathUtils.smoothstep(e, 0.1, o.mown + 0.1)) }
    if (!cut) continue
    const x=R*d*Math.sin(b), y=R*d*Math.cos(b)
    const patch=Math.sin(x*1.36+y*.52)*Math.cos(y*1.9-x*.44)
    const family=cut===1 && edge<.4 ? meadowBloom(x,y,(shade-.9)/.12) : -1
    const gold=Math.max(0,1-((x-5.79)**2+(y-1.28)**2)/2,1-((x+5.23)**2+(y-4.06)**2)/3)
    items.push({ family,flowerScale:family<0 ? 1 : meadowFlowerScale(x,y), ...place(n, -0.01, 0), s: Math.max(.02,s * cut * lookoutGrassScale(n) * GRASS_H * (.91+.18*patch)), c: new THREE.Color(.91+.16*patch+.39*gold,1,.96-.06*patch-.21*gold).multiplyScalar(shade) })
  }
  items.push(...meadowEdge()) // where the field thins out beside the bee farm
  return items
}

const TRAIL_N = 8 // her trail points (see U below)
const WALK_N = 4 // villagers and Pip in the grass near her
const ROOT = `
  vec4 mg_wp = instanceMatrix * vec4(0., 0., 0., 1.);
  mat3 mg_im = mat3(instanceMatrix);
  float mg_s2 = dot(mg_im[0], mg_im[0]);
`
const CARD = `
  vec3 mg_lc = transpose(mg_im) * (uCam - mg_wp.xyz) / mg_s2;
  vec2 mg_tc = normalize(mg_lc.xz + vec2(1e-5));
  // At steep camera angles, upright cards project to hairlines. Lean
  // the tips away from the camera and vary azimuth to break radial rings.
  float mg_top = smoothstep(.68, .995, normalize(mg_lc).y);
  float mg_twist = mg_top * sin(dot(mg_wp.xyz,vec3(43.1,71.7,99.3))) * .88;
  float mg_c=cos(mg_twist), mg_s=sin(mg_twist);
  mg_tc=mat2(mg_c,mg_s,-mg_s,mg_c)*mg_tc;
  vec3 mg_right = vec3(mg_tc.y, 0., -mg_tc.x);
  float mg_h = position.y, mg_bend = mg_h * mg_h;
  transformed = mg_right * max(1.,.12/sqrt(mg_s2)) * position.x * ${ASPECT.toFixed(2)} + vec3(-mg_tc.x*.61*mg_top, .77-.16*mg_top, -mg_tc.y*.61*mg_top) * mg_h;
`
const BEND = `
  vec3 mg_n = normalize(mg_wp.xyz);
  float mg_along = dot(mg_wp.xyz, uWind), mg_across = dot(mg_wp.xyz, uSide);
  float mg_ph = mg_along * .94 - uTime * 1.18 + sin(mg_across * 0.55 + uTime * 0.13) * 1.1;
  float mg_band = pow(0.5 + 0.5 * sin(mg_ph), 5.) * (1.+.28*uSky.w);
  if(uPulse.w>=0.){
    float wave=abs(distance(mg_wp.xyz,uPulse.xyz)-uPulse.w*1.43);
    mg_band+=.95*(1.-smoothstep(.05,.78,wave))*(1.-smoothstep(5.,8.,uPulse.w));
  }
  float mg_breeze = 0.35 + 0.25 * sin(uTime * 1.7 + mg_wp.x * 3.1 + mg_wp.z * 2.3);
  float mg_H = sqrt(mg_s2);
  vec3 mg_disp = (uWind * (0.18 * mg_breeze + 0.49 * mg_band) + uSide * 0.06 * sin(uTime * 2.3 + mg_wp.y * 5.)) * mg_H * mg_bend;
  // walking through: the strongest of her trail points pushes the card outward from where she was; it stays bent a
  // moment after she passes, then springs back upright with a small damped overshoot
  float mg_pw = 0.; vec3 mg_pd = vec3(0.);
  for (int i = 0; i < ${TRAIL_N}; i++) {
    vec4 tp = uTrail[i]; vec3 dh = mg_wp.xyz - tp.xyz; dh -= mg_n * dot(dh, mg_n); float dl = length(dh);
    float k = (1. - smoothstep(0.04, 0.24, dl)) * exp(-tp.w * 2.2) * cos(tp.w * 5.5);
    if (abs(k) > abs(mg_pw)) { mg_pw = k; mg_pd = dl > 1e-4 ? dh / dl : vec3(0.); }
  }
  // villagers and Pip part it too. The loop ends at once when none of them are in the grass
  float mg_her = 1.;
  for (int i = 0; i < ${WALK_N}; i++) {
    if (float(i) >= uWalkN) break;
    vec3 dh = mg_wp.xyz - uWalk[i].xyz; dh -= mg_n * dot(dh, mg_n); float dl = length(dh);
    float k = uWalk[i].w * (1. - smoothstep(0.04, 0.22, dl));
    if (k > abs(mg_pw)) { mg_pw = k; mg_her = 0.; mg_pd = dl > 1e-4 ? dh / dl : vec3(0.); }
  }
  // pushed outward, a little forward with her stride (only while bent, not on the rebound), and pressed down
  mg_disp += (mg_pd * 0.6 + uHerVel * 0.35 * mg_her * max(mg_pw, 0.)) * mg_pw * mg_H * mg_bend;
  vPush = max(mg_pw, 0.) * mg_h;
  // a bent blade keeps its length: it leans over (capped well short of flat) and its tip comes down to match
  float mg_L = mg_H * mg_h, mg_D = length(mg_disp), mg_cap = 0.7 * mg_L;
  if (mg_D > mg_cap) { mg_disp *= mg_cap / mg_D; mg_D = mg_cap; }
  mg_disp -= mg_n * (mg_L - sqrt(max(mg_L * mg_L - mg_D * mg_D, 0.)));
  transformed += transpose(mg_im) * mg_disp / mg_s2;
  vCard = vec3(uv, fract(sin(dot(mg_wp.xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453));

  float room=1.;
  for(int j=0;j<9;j++){
    vec3 delta = uFlock[j] - mg_wp.xyz;
    float d2 = dot(delta,delta);
    if(d2 < .1296) room = min(room,smoothstep(j<4 ? .14 : .135,j<4 ? .36 : .316,sqrt(d2)));
  }
  transformed.y*=mix(.06,1.,room);
        vGust = mg_band * mg_h;`
const VERT=ROOT+CARD+BEND
// Fragment: the card's grass as a little signed-distance drawing in card units (height 1, width ASPECT): a low soft mass
// and thirteen tapered blades with round tips (no spiky blades), each a slightly different shade.
const FRAG = `
  float mg_hash(float a) { return fract(sin(a * 91.345 + vCard.z * 47.13) * 9547.31); }
  float mg_ell(vec2 p, vec2 r) { return (length(p / r) - 1.) * min(r.x, r.y); }
  float mg_box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
  float mg_shadeB;
  void mg_shape(out float dAll, out float dBlade) {
    vec2 p = vec2((vCard.x - 0.5) * ${ASPECT.toFixed(2)}, vCard.y);
    float w = ${(ASPECT / 2).toFixed(2)} * 0.88;
    float d = mg_box(p - vec2(0., 0.12), vec2(w * 0.86, 0.14));
    for (int k = 0; k < 5; k++) { float f = float(k);
      vec2 c = vec2((f / 4. - 0.5) * w * 1.6 + (mg_hash(f) - 0.5) * 0.12, 0.2 + mg_hash(f + 7.) * 0.1);
      d = min(d, mg_ell(p - c, vec2(0.2 + mg_hash(f + 3.) * 0.06, 0.17 + mg_hash(f + 5.) * 0.06))); }
    float e = 1e3; mg_shadeB = 1.;
    for (int k = 0; k < 13; k++) { float f = float(k);
      float top = 0.5 + mg_hash(f + 11.) * 0.5, x = ((f + 0.5) / 13. - 0.5) * w * 1.85 + (mg_hash(f + 13.) - 0.5) * 0.08;
      float lean = (mg_hash(f + 17.) - 0.5) * 0.3, r = 0.032 + mg_hash(f + 19.) * 0.018;
      vec2 q = p - vec2(x, 0.); q.x -= lean * q.y * q.y;
      float t = clamp(q.y / top, 0., 1.), rr = r * (1.15 - 0.55 * t * t);
      float bd = mg_box(q - vec2(0., top * 0.5), vec2(rr, top * 0.5 - rr)) - rr;
      if (bd < e) { e = bd; mg_shadeB = 0.84 + 0.28 * mg_hash(f + 23.); } }
    dBlade = e; dAll = min(d, e);
  }`
const HEAD = `uniform float uTime; uniform vec4 uSky; uniform vec4 uPulse; uniform vec3 uWind; uniform vec3 uSide; uniform vec4 uTrail[${TRAIL_N}]; uniform vec4 uWalk[${WALK_N}]; uniform float uWalkN; uniform vec3 uHerVel; uniform vec3 uCam; uniform vec3 uFlock[9];\nvarying float vGust; varying float vPush; varying vec3 vCard;\n`
// her trail: uTrail[0] is where she is now, the rest where she was (xyz planet space, w its age in seconds)
const STEP = 0.09, OLD = 9
const TRAIL = Array.from({ length: TRAIL_N }, () => new THREE.Vector4(0, 0, 0, OLD))
const WALK = Array.from({ length: WALK_N }, () => new THREE.Vector4()), COMPANY = []
const inGrass = o => inField(o.n) && !o.st?.millHidden
// the point trails a little behind a moving walker, so the parting closes after them
const standAt = (slot, o) => { _w.copy(o.n); if (o.velocity) _w.addScaledVector(o.velocity, -.1 / R); _w.normalize().multiplyScalar(R + height(_w)); slot.set(_w.x, _w.y, _w.z, o.st ? 1 : .8) }
const _w = new THREE.Vector3()
const U = { uWalk: { value: WALK }, uWalkN: { value: 0 }, uFlock: {value: window.flockGrass=Array.from({length:9},()=>new THREE.Vector3())}, uTime: wind.time, uSky:{value:new THREE.Vector4()}, uPulse:{value:new THREE.Vector4(sealPos.x,sealPos.y,sealPos.z,-1)}, uWind: { value: WIND_DIR }, uSide: { value: WIND_SIDE }, uTrail: { value: TRAIL }, uHerVel: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() } }
const glslColor = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})` }

function grassMaterial() {
  const mat = new THREE.MeshToonMaterial({ gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: 0.18, side: THREE.DoubleSide })
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U)
    sh.vertexShader = HEAD + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', 'vec3 transformed;\n' + VERT)
    sh.fragmentShader = HEAD + FRAG + '\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float mg_d, mg_e; mg_shape(mg_d, mg_e);
        if (mg_d > 0.) discard;
        float mg_y = vCard.y;
        vec3 mg_col = mix(${glslColor(TONE[0])}, ${glslColor(TONE[1])}, smoothstep(0.05, 0.5, mg_y));
        mg_col = mix(mg_col, ${glslColor(TONE[2])}, smoothstep(0.5, 0.95, mg_y) * (mg_e < 0. ? 1. : 0.4));
        mg_col *= (0.82 + 0.18 * smoothstep(0., 0.25, mg_y)) * (mg_e < 0. ? mg_shadeB : 0.9) * (1. - 0.14 * clamp(vPush, 0., 1.)); // pushed blades show their shaded side
        float tip=smoothstep(.48,.98,mg_y);
        mg_col *= 1.-.13*uSky.w;
        mg_col += tip*(uSky.y*vec3(.25,.094,.012)+uSky.z*vec3(.02,.07,.14));
        diffuseColor.rgb *= mg_col;`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 1.15 + vec3(0.07, 0.06, 0.0), clamp(vGust, 0., 1.));
        float dew=smoothstep(.94,.99,vCard.z)*smoothstep(.76,.92,mg_y);
        gl_FragColor.rgb+=vec3(.38,.49,.52)*dew*uSky.x*(.4+.6*vGust);
        gl_FragColor.rgb+=vec3(.004,.012,.026)*uSky.z*tip;
        float mg_iw = min(fwidth(mg_d), 0.02) * 1.2, mg_fade = 1. - smoothstep(3.5, 8., -vViewPosition.z);
        if (mg_d > -mg_iw && mg_y > 0.1) gl_FragColor.rgb = mix(gl_FragColor.rgb, ${glslColor(PAL.ink)}, mg_fade * 0.51);`)
  }
  mat.customProgramCacheKey = () => 'meadowGrass'
  return mat
}

/** the tall grass. P: the player (P.n her unit normal, P.h her height off the ground), for the grass to part round her. */
const _p = new THREE.Vector3(), _last = new THREE.Vector3(), _prev = new THREE.Vector3(), _v = new THREE.Vector3()
// Share wind, flock and player response with the undergrowth. These vertices
// stay in the plant's local frame when the camera rotates.
const plantBend = ROOT +
  '  float mg_h=position.y, mg_bend=mg_h*mg_h; transformed=position; transformed.xz *= max(1.,.125/sqrt(mg_s2));\n' +
  BEND
/** the meadow's folded flowers as one mesh per family. under: which plants also get a folded grass tuft.
 *  The bee farm draws its own set and the tufts of the field's eastern edge (planting.js), so its plants never stretch these bounds;
 *  they share this module's wind, dusk and footstep uniforms, which the always-mounted field keeps up to date. */
export function wildflowers(items, under = items.filter(it => !it.edge)) {
  const group=new THREE.Group(), o=new THREE.Object3D()
  const mat=new THREE.MeshToonMaterial({gradientMap:RAMP,side:THREE.DoubleSide,vertexColors:true})
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,U,{uSeason:SU.uSeason})
    sh.vertexShader=HEAD+'uniform vec4 uSeason;\n'+sh.vertexShader
      .replace('#include <begin_vertex>', 'vec3 transformed;\n'+plantBend+'\ntransformed *= 1.-.19*uSeason.w;')
    sh.fragmentShader=HEAD+sh.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.rgb *= .94+.13*vGust;')
  }
  mat.customProgramCacheKey=()=>'meadowFoldedPlants'
  for(let family=-1;family<bloomColours.length;family++){
    const plants=family<0?under.filter((it,i)=>i%3===0 || it.s<.09):items.filter(it=>it.family===family)
    if(!plants.length)continue
    // A single sphere for the whole meadow submitted nearly 9,000 grass
    // clumps even when just one edge was in view. Preserve original yaw indices.
    const split=family<0&&plants.length>2000
    const cells=new Map(), geometry=meadowPlant(family)
    plants.forEach((it,i)=>{
      const cell=split?Math.floor(it.pos.dot(WIND_DIR)/2)+','+Math.floor(it.pos.dot(WIND_SIDE)/2):''
      if(!cells.has(cell))cells.set(cell,[])
      cells.get(cell).push(i)
    })
    for(const indices of cells.values()){
      const mesh=new THREE.InstancedMesh(geometry,mat,indices.length)
      indices.forEach((i,j)=>{
        const it=plants[i]
        o.position.copy(it.pos)
        o.quaternion.copy(it.q)
        o.rotateY(i*2.39996)
        o.scale.setScalar(family<0?it.s*1.12:(.19+it.s*.55)*it.flowerScale)
        o.updateMatrix()
        mesh.setMatrixAt(j,o.matrix)
      })
      mesh.computeBoundingSphere()
      mesh.boundingSphere.radius+=.45
      mesh.userData.close = geometry
      mesh.userData.far = family < 0 ? null : meadowCrown(family)
      group.add(mesh)
    }
  }
  return group
}

/** One rule for the meadow and the bee farm: folded flowers in every walking view, small coloured crowns only in planet view.
 *  Crowns seen at walking height read as flat confetti (KT, 23 December 2026), so there is no distance switch. */
export function flowerDetail(blooms) {
  const far = VIEW.mode === 'orbit'
  if (blooms.userData.far === far) return
  blooms.userData.far = far
  for (const m of blooms.children) { m.visible = !far || !!m.userData.far; m.geometry = far && m.userData.far ? m.userData.far : m.userData.close }
}

export default function MeadowGrass({ P, open, home }) {
  const ref = useRef()
  const destinations=useMemo(meadowDestinations,[])
  const air=useMemo(meadowAir,[])
  const lastBell=useRef(-Infinity)
  const [mesh, blooms] = useMemo(() => {
    const items = field(open)
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), grassMaterial(), items.length), o = new THREE.Object3D()
    items.forEach((it, i) => { o.position.copy(it.pos); o.quaternion.copy(it.q); o.scale.setScalar(it.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, it.c) })
    m.computeBoundingSphere(); m.boundingSphere.radius += 0.4
    m.castShadow = m.receiveShadow = false
    return [m,wildflowers(items)]
  }, [])
  useFrame(({ camera }, delta) => {
    if (!ref.current) return
    const t=wind.time.value, rain=T.rain||0, age=t-awakening.start
    skyLight(light,T.phase,rain,T.wet,T.kind==='cloudy'?1:0)
    U.uSky.value.set(light.dew,light.gold,light.moon,rain)
    U.uPulse.value.w=age<pulseDuration?age:-1
    air.update(t,light,T.day,rain,age)
    const gust=meadowGust(ridgePos.dot(WIND_DIR),ridgePos.dot(WIND_SIDE),t)
    destinations.tree.rotation.x=(.006+.019*gust+.008*rain)*Math.sin(t*1.63)
    destinations.bell.rotation.z=(.064+.41*gust+.12*rain)*Math.sin(4.6*t)
    const range=P.n.angleTo(RIDGE_TREE.n)*R
    if(VIEW.mode!=='orbit'&&bellStrike(t,lastBell.current,gust,range,!home.inside&&!home.alt&&!window.__museum?.inside)){
      lastBell.current=t
      window.__tpAudio?.fx?.('tea_chime',{source:RIDGE_TREE.n,range:2.65,vol:.49,rate:.79})
    }
    const breeze=meadowGust(sealPos.dot(WIND_DIR),sealPos.dot(WIND_SIDE),t)
    destinations.engraving.emissiveIntensity=.025+.23*breeze+(age<8?1.12*Math.sin(Math.PI*age/8):0)
    const orbit = VIEW.mode === 'orbit'
    flowerDetail(blooms)
    U.uCam.value.copy(camera.position); ref.current.worldToLocal(U.uCam.value)
    // her trail: the live point follows her (off the grass while she is in the air); a new point every STEP units
    const live = TRAIL[0], dt = Math.min(delta, 0.1)
    _p.copy(P.n).normalize().multiplyScalar(R + height(P.n))
    for (let i = 1; i < TRAIL_N; i++) TRAIL[i].w = Math.min(OLD, TRAIL[i].w + dt)
    if (_last.distanceTo(_p) > STEP) { for (let i = TRAIL_N - 1; i > 1; i--) TRAIL[i].copy(TRAIL[i - 1]); TRAIL[1].set(_last.x, _last.y, _last.z, 0); _last.copy(_p) }
    live.set(_p.x, _p.y, _p.z, (P.h || 0) > 0.12 ? OLD : 0)
    COMPANY.length = 0
    if (!orbit) { for (const o of NPCS) if (o.ready && o.obj?.visible) COMPANY.push(o); for (const o of LOCALS) if (o.ready && o.obj?.visible) COMPANY.push(o) }
    if (!orbit && window.__dog?.n && window.__dog.state !== 'onBike') COMPANY.push(window.__dog)
    U.uWalkN.value = fillWalkers(WALK, P.n, COMPANY, 6 / R, standAt, inGrass)
    // her stride direction, smoothed (planet space, world units per second, capped)
    _v.copy(_p).sub(_prev).divideScalar(Math.max(dt, 1e-3)); if (_v.length() > 3) _v.setLength(3); _prev.copy(_p)
    U.uHerVel.value.lerp(_v.multiplyScalar(0.25), 1 - Math.exp(-dt * 6))
  })
  return <group ref={ref}><primitive object={mesh} /><primitive object={blooms} /><primitive object={destinations.group}/><primitive object={air.mesh}/></group>
}

/** the windmill on the rise: the baked body and its sails, turning slowly into the breeze */
export function MeadowMill({player, home}) {
  const sail = useRef(), speed = useRef(.47)
  const parts = useMemo(() => {
    const o = CATALOG.windmillDutch.opts, hub = dutchHub(o)
    return { cloth: sailCloth(o.sail), frame: millFrame(MILL), body: makeProp('windmillDutch', { sails: false }), sails: makeProp('windmillSails', { ...o.sail, pal: CATALOG.windmillDutch.pal }), hub, s: o.s }
  }, [])
  const along=parts.frame.pos.dot(WIND_DIR), across=parts.frame.pos.dot(WIND_SIDE)
  useFrame((_,dt)=>{
    const t=wind.time.value
    const gust=meadowGust(along,across,t)
    const step = Math.min(dt, .1)
    speed.current = sailSpeed(speed.current, gust, Math.max(T.dusk, T.night) * (1 - (T.rain || 0)), step)
    parts.cloth.update(t,gust)
    if (!sail.current) return
    const rotor = sail.current.rotation
    const before = Math.floor(-rotor.z / Math.PI)
    const angularSpeed = speed.current * (1+1.65*(window.meadowLife?.gust||0)+Math.min(1,Math.max(0,(window.__game?.G.sailUntil||0)-t)))
    rotor.z -= step * angularSpeed
    // One sound per half-turn, so the cadence follows the actual axle.
    if (Math.floor(-rotor.z / Math.PI) !== before && VIEW.mode !== 'orbit' && player && !home?.inside && !home?.alt && !window.__museum?.inside) {
      const vol = axleVolume(player.n.angleTo(MILL) * R)
      if (vol > 0) window.__tpAudio?.fx?.(before%2 ? 'mill_axle_b' : 'mill_axle', {source:MILL, vol, rate:Math.min(1.14,.83+.29*angularSpeed)})
    }
  })
  const { frame, body, sails, hub, s } = parts
  return <><MillYard/><group position={frame.pos} quaternion={frame.q} scale={HOME_S}>
    <primitive object={body} />
    <group position={[0, hub.y * s, hub.z * s]} rotation={[-hub.tilt, 0, 0]} scale={s}><group ref={sail}>
      <primitive object={sails} />
      <mesh geometry={parts.cloth.geo}><meshToonMaterial color="#eed9ac" side={THREE.DoubleSide} gradientMap={RAMP}/></mesh>
    </group></group>
  </group></>
}
function yardFrame({n,fwd},lift) {
  return {position:n.clone().multiplyScalar(R+height(n)+lift), quaternion:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(n.clone().cross(fwd).normalize(),n,fwd))}
}
function WashingLine(){
  const cloth=useMemo(washing,[])
  const line=useMemo(()=>yardFrame(LAUNDRY,.493),[])
  useFrame(()=>{
    const t=wind.time.value
    const gust=meadowGust(line.position.dot(WIND_DIR),line.position.dot(WIND_SIDE),t)
    cloth.rotation.x=(.125+.062*Math.sin(3.7*t)+.035*Math.sin(1.92*t))*(.4+gust)
  })
  return <group {...line}><primitive object={cloth}/></group>
}
function MillYard(){
  const equipment=useMemo(()=>{
    const group = enableOutdoorShadows(buildYardEquipment(MILL_EQUIPMENT, yardFrame))
    group.add(enableOutdoorShadows(compose(k=>countryside(k,yardFrame))))
    // Batch the garden dressing and contact shadows in the same yard frames.
    group.add(compose(k=>{
      homestead(k,yardFrame)
      for(const site of [...MILL_EQUIPMENT,MILL_TABLE]) {
        const {position, quaternion}=yardFrame(site,.008)
        const local=new THREE.Matrix4().makeRotationFromQuaternion(quaternion).setPosition(position)
        const w=site.hw ?? site.r*R, d=site.hd ?? site.r*R
        k.within(local,()=>k.shadow(w*2.95,d*3.1))
      }
    }))
    return group
  },[])
  const home=useMemo(()=>enableOutdoorShadows(buildHouse('mill-cottage',{scale:HOME_S})),[])
  const well=useMemo(()=>enableOutdoorShadows(makeProp('market-well',{movingBucket:true})),[])
  return <><WashingLine/><FarmKeep at="mill"/><primitive object={equipment}/><group {...yardFrame(MILL_TABLE,.005)}><MillTable/></group>
    <group {...yardFrame(MILL_HOME,-.033)}><primitive object={home}/></group>
    <group {...yardFrame(MILL_WELL,.005)} scale={.6*HOME_S}><primitive object={well}/><WellRig state={millBucket}/></group></>
}
