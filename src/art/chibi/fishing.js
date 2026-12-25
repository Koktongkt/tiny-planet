// Her fishing (anim pass 5, KT): a rod in her hands for the whole session, a real cast (wind up over the shoulder,
// snap forward, the line and bobber fly out and land on the water), then a pose for each phase of the reel game:
// wait (tip bobbing), bite (tip yanked down, she leans in), reel (lean back, cranking, rod fighting the fish),
// caught (rod whips up) or slipped (slack line, a little slump). Lazy chunk (her module).
// Phase source: the cast is act 'cast' with item 'rod' (World.jsx); the rest is the reel game's window.__fishSt.state
// while G.ui.fish is open; the landing is act 'reel' with item 'caught' | 'slipped'. Studio: window.__herFish = { phase, k }.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {REEL} from '../../systems/fish.js'
import { CAST_SECONDS } from '../../game/castSites.js'
import {swell,waveHeight} from '../../world/harbourSwell.js'
import { planetRef } from '../../common.jsx'
import { R, LAKE_W, HARB_W, height } from '../../world.js'
import { reachHand } from './cartGrip.js'
import { HANDS, struggle } from '../../systems/handline.js'
import { WATER_DROP } from '../../world/shoreSetting.js' // water is drawn this much below its gameplay level

const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const lerp = (a, b, k) => a + (b - a) * k
export const ROD_L = 0.345 // rod length in her body units (she is ~0.37 tall)
export const CAST_DUR = CAST_SECONDS

const HELD={pull:0,power:0,lean:0,yank:0,lift:0,crank:0,rate:0}
// ---- which phase she is in ----
export function fishPhase(st) {
  const w = typeof window !== 'undefined' ? window : {}
  if (w.__herFish) return w.__herFish
  const session=w.__game?.G?.ui?.fish
  const active=session?.reel
  if(session?.hands){ // her pose follows the player's own hand, move for move
    if(!active)return {phase:'ready',k:0,hands:HELD}
    const phase=active.state
    return {phase,k:phase==='cast'?.435+.565*Math.min(1,active.t/HANDS.castS):Math.min(1,active.t/REEL.landingS),t:active.t,
      prog:active.prog,fx:active.fx,hold:active.holding,tension:active.tension,nibble:active.nibble,hands:active}
  }
  if(active){
    const phase=active.state
    const k=phase==='cast'?active.t/CAST_DUR:Math.min(1,active.t/REEL.landingS)
    return {phase,k,prog:active.prog,fx:active.fx,hold:active.holding,tension:active.tension,nibble:active.nibble}
  }
  if(session?.castStart!=null){
    const k=(performance.now()-session.castStart)/(CAST_DUR*1000)
    if(k<1)return {phase:'cast',k:Math.max(0,k)}
  }
  if (st.act === 'cast' && st.actItem === 'rod') return { phase: 'cast', k: Math.min(1, (st.actT || 0) / (st.actDur || CAST_DUR)) }
  if (st.act === 'reel' && (st.actItem === 'caught' || st.actItem === 'slipped')) return { phase: st.actItem, k: Math.min(1, (st.actT || 0) / (st.actDur || 0.9)) }
  const f = w.__game?.G?.ui?.fish, s = w.__fishSt
  if (f && s) return { phase: s.state === 'cast' ? 'wait' : s.state, prog: s.prog || 0, fx: s.fx ?? 0.5, hold: !!s.holding }
  return null
}

// ---- the pose (called from ext.life after the life layer; additive easing toward the targets by the session weight) ----
export function fishPose(F, B, st, dt, t, L) {
  const P = F ? F.phase : null, k = F?.k ?? 0
  L.fw = (L.fw ?? 0) + ((P ? 1 : 0) - (L.fw ?? 0)) * Math.min(1, dt * (P ? 7 : 4)); const w = L.fw
  st.fishing = w > 0.02; if (!st.fishing) { L.rodP = 0.35; return }
  const m = (o, a, v) => { o.rotation[a] += (v - o.rotation[a]) * w }
  // rod pitch (rad above horizontal, in her root frame), set per phase; the rod is posed from it in fishPost
  let rp = 0.45, ry = 0, lean = 0.02, twist = 0, upR = -0.95, foR = -0.55, zR = 0.12, upL = -0.38, foL = -0.65, zL = -0.15, head = 0.06, mood = null
  const H=F?.hands
  if (P === 'cast' || P === 'ready') {
    const grip = sst(0, 0.12, k), back = P==='ready' ? H.pull : H ? .3+.7*H.power : sst(0.09, 0.415, k), snap = sst(0.435, 0.625, k), settle = sst(0.62, 0.95, k)
    const wind = back * (1 - snap) // 1 = fully wound up
    rp = lerp(lerp(0.45, 2.03, wind), lerp(0.05, 0.45, settle), snap) // tip back over her shoulder, then whipped forward, then up to rest
    ry = -0.34 * wind // wound up, the rod sits over her right shoulder (clear of her head and hair)
    upR = lerp(-0.95, -2.55, wind) * (1 - snap) + lerp(-1.25, -0.95, settle) * snap; foR = lerp(-0.55, -1.15, wind) * (1 - snap) + -0.25 * snap * (1 - settle) + -0.55 * snap * settle
    zR = lerp(0.12, 0.35, wind); upL = lerp(-0.38, -0.16, wind); foL = lerp(-0.65, -0.48, wind); zL = lerp(-0.15, -0.1, wind)
    lean = lerp(-0.1 * wind, 0.14 * (1 - settle) + 0.03, snap); twist = lerp(-0.35 * wind, 0.15 * (1 - settle), snap); head = lerp(-0.1 * wind, 0.12, snap)
    mood = wind > 0.4 ? 'strain' : snap > 0.5 ? 'wow' : null
    if(st.act!=='sit')st.footBack = wind * (1 - snap)
  } else if (P === 'wait') { rp = 0.45 + 0.04 * Math.sin(t * 1.7); head = 0.1 + 0.02 * Math.sin(t * 0.7)+.055*(F.nibble||0);rp-=.075*(F.nibble||0) }
  else if (P === 'bite') { const yank = .14* Math.exp(-k*6)+.035*Math.sin(t*8); rp = 0.2 - yank; lean = 0.1; head = 0.16; upR = -1.0; foR = -0.45; mood = 'wow' }
  else if (H && (P === 'reel' || P === 'lift')) { // braced; the rod answers the thumb's side pull, the fish's weight and each turn of the reel
    const lean2=H.lean,beat=Math.sin(H.crank)*Math.min(1,H.rate),back=Math.max(0,H.drag||0),high=Math.max(0,-(H.drag||0)),pulled=(H.out||0)*(1-back),work=Math.min(1,Math.abs(lean2)+H.yank+back+high)
    const shake=H.run?(H.run.stamina??1)*.035*Math.sin(t*23):0 // the fish's own beats come up the rod
    rp=.72+.5*H.yank+.16*Math.abs(lean2)-.26*(F.tension||0)+.035*beat+shake+.3*back+.52*high-.3*pulled-.2*(H.deep||0)*(1-high); ry=-.72*lean2+((F.fx??.5)-.5)*.28
    lean=-.05-.17*work-.12*back+.13*pulled+.02*beat; twist=-.42*lean2+.12; head=.05-.05*H.yank
    upR=-.95-.4*H.yank-.12*work-.35*high; foR=-.8; zR=-.05; upL=-.95; foL=-1; zL=.4
    mood=H.run||(F.tension||0)>.6?'strain':H.yank>.3?'wow':null; st.brace=.55+.45*work }
  else if (P === 'reel') { // KT: both hands on the rod, heaving it up in pumps from a braced, knees-bent stance
    const pp = 0.5 + 0.5 * Math.sin(t * 4.2), hard = F.hold ? 1 : 0.6, side = ((F.fx ?? 0.5) - 0.5) * 0.8
    rp = 0.5 + 0.55 * pp * hard - .3*(F.tension||0); ry = side; lean = -0.06 - 0.16 * pp * hard; twist = -side * 0.35 + 0.22
    upR = -0.85 - 0.45 * pp * hard; foR = -0.75 - 0.2 * pp; zR = -0.18; upL = -1.05 - 0.45 * pp * hard; foL = -1.0 - 0.2 * pp; zL = 0.62 // left hand across onto the rod, just above the right
    head = -0.04 * pp; mood = 'strain'; st.brace = 1 }
  else if (H && P === 'caught') { // she holds it up on the line, both hands on the rod, and it fights all the way
    const up=sst(0,.4,k),kick=struggle(F.t||0)*Math.sin((F.t||0)*21)
    rp=lerp(.8,1.02,up)+.05*kick;ry=.05*Math.sin((F.t||0)*13)*struggle(F.t||0);lean=-.1-.03*kick;twist=.12;head=-.1
    upR=-1.15;foR=-.8;upL=-1.1;foL=-1;zL=.4;mood='wow';st.brace=.5;st.hop=st.act==='sit'?0:Math.sin(Math.min(1,k*1.6)*Math.PI)*.7 }
  else if (P === 'caught') { const up = sst(0, 0.35, k); rp = lerp(0.85, 1.45, up); lean = -0.08; upR = -1.5; foR = -1.05; upL = -1.4; foL = -1.2; head = -0.06; mood = 'wow'; st.hop = st.act==='sit'?0:Math.sin(Math.min(1, k * 1.6) * Math.PI) }
  else if (P === 'slipped') { const sl = sst(0, 0.3, k); rp = lerp(0.85, 0.25, sl); lean = 0.08 * sl; head = 0.2 * sl; upR = -0.85; foR = -0.45 }
  if(H&&P==='wait')rp+=.35*H.lift
  L.rodP = rp; L.rodY = ry; st.actMood = mood
  m(B.upR, 'x', upR); m(B.foR, 'x', foR); m(B.upR, 'z', zR); m(B.upL, 'x', upL); m(B.foL, 'x', foL); m(B.upL, 'z', zL)
  m(B.chest, 'y', twist); m(B.root, 'x', lean); m(B.chest, 'x', lean * 0.6); B.head.rotation.x += (head - 0.04) * w
  if (st.footBack) { B.thR.rotation.x += 0.20 * st.footBack * w; B.thL.rotation.x -= 0.2 * st.footBack * w } st.footBack = 0
  if (st.brace && st.act!=='sit') { const b = st.brace * w // braced stance: knees bent, feet apart, weight back
    B.root.position.y -= 0.012 * b; B.thL.rotation.x -= 0.45 * b; B.thR.rotation.x -= 0.15 * b; B.shLn.rotation.x += 0.55 * b; B.shRn.rotation.x += 0.35 * b
    B.thL.rotation.z -= 0.12 * b; B.thR.rotation.z += 0.12 * b; B.ftL.rotation.x -= 0.1 * b } st.brace = 0
  if (st.hop) { B.root.position.y += 0.008 * st.hop * w } st.hop = 0
}

// ---- rod geometry: cork grip, a little reel, a tapered blank with two guides and a red tip (one mesh) ----
export const rods={
  pearlrod:{name:'Pearl',shaft:'#f9e5d2',wrap:'#5bada3',trim:'#fbd283',grip:'#95634c',bands:7},
  goldrod:{name:'Golden koi',shaft:'#f7bc42',wrap:'#b83829',trim:'#fff0af',grip:'#73402d',bands:9},
  willow:{name:'Willow',shaft:'#ad6a32',wrap:'#358878',trim:'#f9c357',grip:'#e2a662',bands:5},
  tide:{name:'Tide',shaft:'#21506a',wrap:'#e6533a',trim:'#fff1ce',grip:'#855038',bands:3},
  blossom:{name:'Blossom',shaft:'#814359',wrap:'#ef8797',trim:'#ffd77b',grip:'#ffc297',bands:4}
}
const cache=new Map()
export function rodGeo(id='willow') {
  if(cache.has(id))return cache.get(id)
  const {shaft,wrap,trim,grip,bands}=rods[id]
  const col = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n), 1)); g.deleteAttribute('uv'); return g.toNonIndexed() }
  const cyl = (r0, r1, len, z0, hex, seg = 8) => { const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1); g.rotateX(Math.PI / 2); g.translate(0, 0, z0 + len / 2); return col(g, hex) }
  const parts=[cyl(.0068,.006,.074,-.037,grip),cyl(.007,.007,.006,-.04,trim),
    cyl(.0062,.005,.029,.034,wrap),cyl(.0047,.00165,ROD_L-.063,.063,shaft,12)]
  for(let i=0;i<bands;i++){
    const z=.064+i*(ROD_L-.08)/(bands-1), r=.00535-.003*i/(bands-1)
    parts.push(cyl(r,r,.011,z,wrap),cyl(r+.0002,r+.0002,.003,z+.011,trim))
  }
  for(const [x,r,c] of [[0,.015,shaft],[.006,.014,trim],[-.006,.014,trim],[.009,.01,wrap],[-.009,.01,wrap]]){
    const reel=new THREE.CylinderGeometry(r,r,x?.003:.011,18)
    reel.rotateZ(Math.PI/2);reel.translate(x,-.016,.031);parts.push(col(reel,c))
  }
  const knob=new THREE.SphereGeometry(.004,8,6);knob.translate(.012,-.02,.034);parts.push(col(knob,trim))
  for(const z of [.115,.22,.31]){
    const guide=new THREE.TorusGeometry(.0034,.001,5,10);guide.translate(0,-.005,z);parts.push(col(guide,trim))
  }
  if(id==='blossom')for(let i=0;i<5;i++){
    const petal=new THREE.SphereGeometry(.004,7,5);petal.translate(-.007,.009*Math.cos(i*1.257),.052+.009*Math.sin(i*1.257));parts.push(col(petal,wrap))
  }
  if(id==='blossom'){
    const centre=new THREE.SphereGeometry(.005,8,6)
    centre.translate(-.009,0,.052);parts.push(col(centre,trim))
  }
  const geo=mergeGeometries(parts)
  geo.computeVertexNormals();geo.computeBoundingSphere();cache.set(id,geo);return geo
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _f = new THREE.Vector3(), _up = new THREE.Vector3()
const BOB_N = 20

// ---- the rod in her right hand: oriented each frame in her root frame (pitch rodP, yaw rodY), so the cast reads cleanly ----
export function makeFishing(celMat, inkMat) {
  const rod = new THREE.Group(), body = new THREE.Mesh(rodGeo(), celMat), ink = new THREE.Mesh(body.geometry, inkMat); rod.add(body, ink); rod.visible = false
  const crank=makeCrank(celMat,inkMat); crank.visible=false; rod.add(crank)
  const lineGeo = new THREE.BufferGeometry(); lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((BOB_N + 1) * 3), 3))
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#fbf8f0' })); line.frustumCulled = false; line.visible = false
  const bob = new THREE.Group(), red = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e0503f' })), wht = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fbf6ec' }))
  bob.add(red, wht); bob.scale.setScalar(1.43); bob.visible = false
  const ripple=new THREE.Mesh(new THREE.RingGeometry(.93,1,48),new THREE.MeshBasicMaterial({color:'#f2fff9',transparent:true,depthWrite:false,side:THREE.DoubleSide}))
  ripple.rotation.x=-Math.PI/2
  bob.add(ripple)
  return { crank, rodMeshes:[body,ink], rod, line, bob, ripple, tgt: new THREE.Vector3(), from: new THREE.Vector3(), land: 0, has: false }
}

// Once a fish is on, the rod passes to her left fist and her right hand winds, like a right-handed angler. The
// handle turns with the player's circles, and that hand stays on the knob.
const CRANK_R=.025
function makeCrank(cel,ink){
  const tint=(g,hex)=>{const c=new THREE.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));g.setAttribute('aKind',new THREE.BufferAttribute(new Float32Array(n),1));g.deleteAttribute('uv');return g.toNonIndexed()}
  const arm=new THREE.CylinderGeometry(.0024,.0024,CRANK_R,6);arm.rotateX(Math.PI/2);arm.translate(.015,0,CRANK_R/2)
  const knob=new THREE.SphereGeometry(.0062,10,8);knob.translate(.02,0,CRANK_R)
  const geo=mergeGeometries([tint(arm,'#fbd283'),tint(knob,'#e6533a')]),g=new THREE.Group()
  g.add(new THREE.Mesh(geo,cel),new THREE.Mesh(geo,ink));g.position.set(0,-.01,.036)
  return g
}
const _knob=new THREE.Vector3(),_pull=new THREE.Vector3(),_rest=new THREE.Vector3()
function flexRod(FS,F,H,B,L){
  const side=window.__game?.G?.ui?.fish?.viewSide??-1
  FS.crank.rotation.x=side<0?Math.PI-H.crank:H.crank // clockwise on screen from whichever side we watch
  // Bend toward the float by how hard the line pulls. On the cast the tip lags behind the snap.
  let amount=0
  const P=F.phase
  if(P==='reel'||P==='lift')amount=.025+.13*(F.tension||0)+.05*H.yank
  else if(P==='bite')amount=.035
  else if(P==='caught')amount=.045+.075*Math.min(1,(H.size||10)/70)+.018*struggle(F.t||0)*Math.sin((F.t||0)*21)
  if(P==='cast')_pull.set(0,1,0),amount=.075*H.power*Math.max(0,1-Math.abs(F.k-.53)/.1)
  else if(P==='ready')_pull.set(0,-1,0),amount=.02*H.pull
  else{_pull.copy(FS.bob.position);FS.rod.worldToLocal(_pull);_pull.z=0;if(_pull.lengthSq()<1e-6)_pull.y=-1;_pull.normalize()}
  const b=FS.bent,x=_pull.x*amount,y=_pull.y*amount
  if(b.x>1){b.x=x;b.y=y}else{b.x+=(x-b.x)*.35;b.y+=(y-b.y)*.35}
  const from=b.source.attributes.position.array,to=b.geo.attributes.position.array,d=Math.hypot(b.x,b.y)
  for(let i=0;i<from.length;i+=3){
    const u=Math.max(0,(from[i+2]-.07)/(ROD_L-.07)),k=u*u
    to[i]=from[i]+b.x*k;to[i+1]=from[i+1]+b.y*k;to[i+2]=from[i+2]-.35*d*k
  }
  b.geo.attributes.position.needsUpdate=true
}

const GRIP=new THREE.Vector3(-.002,.19,.058),_hand=new THREE.Vector3(),_grip=new THREE.Vector3(),_turn=new THREE.Quaternion()
// _q holds the rod's world turn. Place the rod first, bring both hands to it, then hang it back on the moved forearm.
function twoHands(FS,F,H,B,L,dt,root){
  const on=F.phase==='reel'||F.phase==='lift'||F.phase==='caught'
  FS.swap=(FS.swap||0)+((on?1:0)-(FS.swap||0))*Math.min(1,dt*9)
  if(FS.swap<.01){FS.rod.position.set(0,0,0);return}
  const k=FS.swap
  FS.rod.parent.getWorldPosition(_hand)
  _grip.copy(GRIP)
  const drag=F.phase==='caught'?-.5:H.drag||0
  _grip.y+=.018*H.yank+.03*Math.max(0,-drag);_grip.z-=.012*(F.tension||0)+.02*Math.max(0,drag);_grip.x-=.012*H.lean
  root.localToWorld(_grip);_grip.lerpVectors(_hand,_grip,k)
  const angle=FS.crank.rotation.x,size=root.getWorldScale(_rest).x
  _knob.set(.026,-CRANK_R*Math.sin(angle),CRANK_R*Math.cos(angle)).add(FS.crank.position).multiplyScalar(size).applyQuaternion(_turn.copy(_q)).add(_grip)
  reachHand(B,L.rig,'R',_knob.lerp(_hand,1-k))
  _knob.copy(B.foL.localToWorld(_rest.copy(L.rig.hdL).sub(L.rig.elL))).lerp(_grip,k)
  reachHand(B,L.rig,'L',_knob)
  B.foR.updateWorldMatrix(true,true)
  FS.rod.position.copy(FS.rod.parent.worldToLocal(_grip))
}

// Wound in along a straight line, the float would sink under a curved lake or a sloping river. Set it back on the water.
function keepAfloat(p,sp){
  const world=planetRef.current.matrixWorld,length=planetRef.current.worldToLocal(p).length()
  p.divideScalar(length)
  const level=sp.zone==='river'?Math.min(sp.surface+.08,R+height(p)-.012-WATER_DROP+.005):sp.zone==='sea'||sp.zone==='rocks'?Math.max(sp.surface,sp.surface+waveHeight(p,swell)):sp.surface
  p.multiplyScalar(level).applyMatrix4(world)
}

/** after her pose: hold the rod in her right fist, string the line from the tip to the bobber, fly / bob / pull the bobber */
export function fishPost(FS, B, F, L, t, dt, root) {
  const w = L.fw ?? 0, vis = w > 0.02; FS.rod.visible = FS.line.visible = FS.bob.visible = vis; if (!vis) { FS.has = false; FS.design=null; return }
  const choice=window.__game?.G?.ui?.fish?.design || window.__herFish?.design || FS.design || 'willow'
  FS.design=choice
  const geometry=rodGeo(Object.hasOwn(rods,choice)?choice:'willow')
  const H=F?.hands
  FS.crank.visible=!!H
  if(H){if(FS.bent?.source!==geometry){FS.bent?.geo.dispose();FS.bent={source:geometry,geo:geometry.clone(),x:9,y:9}}}
  for(const mesh of FS.rodMeshes)mesh.geometry=H?FS.bent.geo:geometry
  // rod: hand position is the rod group's origin (it is a child of the forearm at the hand); orient it in the root frame
  root.updateWorldMatrix(true, false); B.foR.updateWorldMatrix(true, false)
  root.getWorldQuaternion(_q); _e.set(-(L.rodP ?? 0.45), L.rodY ?? 0, 0, 'YXZ'); _q2.setFromEuler(_e); _q.multiply(_q2)
  if(H&&L.rig)twoHands(FS,F,H,B,L,dt,root)
  else{FS.rod.position.set(0,0,0);FS.swap=0}
  B.foR.getWorldQuaternion(_q2).invert(); FS.rod.quaternion.copy(_q2.multiply(_q)); FS.rod.updateWorldMatrix(true, false)
  if(H)flexRod(FS,F,H,B,L)
  const tip = _a.set(H?FS.bent.x:0, H?FS.bent.y:0, ROD_L-(H?.35*Math.hypot(FS.bent.x,FS.bent.y):0)).applyMatrix4(FS.rod.matrixWorld)
  // target on the water: the fishing spot, else (studio) a point ahead of her on the ground
  root.getWorldPosition(_b); _up.set(0, 1, 0).applyQuaternion(root.getWorldQuaternion(_q)); _f.set(0, 0, 1).applyQuaternion(_q)
  const sp = typeof window !== 'undefined' && window.__game?.G?.ui?.fish && (window.__game.G.ui.fish.target || window.__layout?.spots?.find(s => s.id === window.__game.G.ui.fish.spot))
  if (sp && sp.n && planetRef.current) { const wl = sp.zone === 'harbour' ? HARB_W : sp.zone === 'lake' ? LAKE_W : null // float on the water surface (the spot itself sits under it)
    const lift=sp.zone==='sea'||sp.zone==='rocks'?waveHeight(sp.n,swell):0
    FS.tgt.copy(sp.n).multiplyScalar(lift+(sp.surface ?? (wl != null ? R + wl - WATER_DROP + 0.004 : sp.pos.length()))).applyMatrix4(planetRef.current.matrixWorld) }
  else if (!FS.has || !sp) FS.tgt.copy(_b).addScaledVector(_f, 0.62)
  FS.has = true
  const P = F ? F.phase : 'wait', k = F?.k ?? 1, bp = _v
  const cast=window.__game?.G?.ui?.fish,session=cast?.reel
  let sag = 0.05,dip=0
  if(session){
    // Reel along the water plane. Keep the landing outboard of her face.
    const reach=FS.tgt.distanceTo(_b)
    const haul=Math.min(.59,Math.max(0,1-.34/Math.max(.01,reach)))
    _f.copy(_b).sub(FS.tgt).projectOnPlane(_up)
    FS.tgt.addScaledVector(_f,haul*session.prog-.3*(session.out||0)*(.35+.65*session.prog))
    _f.cross(_up).normalize()
    FS.tgt.addScaledVector(_f,(session.fx-.5)*.29)
    if(H&&sp?.surface&&planetRef.current)keepAfloat(FS.tgt,sp)
  }
  if (P === 'cast' || P === 'ready') { const fly = THREE.MathUtils.clamp((k-.56)/.37,0,1)
    if (fly <= 0) { bp.copy(tip).addScaledVector(_up, -0.042); FS.from.copy(bp); FS.released=false; sag = 0 } // hanging at the tip while she winds up
    else { if(!FS.released){FS.from.copy(tip).addScaledVector(_up,-.042);FS.released=true}
      bp.copy(FS.from).lerp(FS.tgt,fly).addScaledVector(_up,.65*fly*(1-fly));sag=.015+.035*fly }
    if (k > 0.92 && FS.land < 0.5) FS.land = 1 }
  else if(H&&P==='caught'){
    // Straight out of the water to hang under the rod tip, swinging as it kicks.
    const s=F.t||0,rise=sst(.0,.34,k),kick=struggle(s)
    bp.copy(tip).addScaledVector(_up,-.055).addScaledVector(_f,.022*kick*Math.sin(s*11)+.05*Math.exp(-s*1.5)*Math.sin(s*6))
    _b.copy(FS.tgt).addScaledVector(_up,.1*Math.sin(rise*Math.PI))
    bp.lerp(_b,1-rise)
    sag=0
  }else if(P==='caught'){
    const lift=sst(.04,.68,k)
    bp.copy(FS.tgt).addScaledVector(_up,lift*(session?.size>=55?.128:.185))
    bp.addScaledVector(_f,.012*Math.sin(k*8)*lift)
    sag=.006
  }else{
    if(P==='reel'||P==='lift'){dip=.008+.006*Math.sin(t*9)+.03*(H?.deep||0);sag=.026-.024*(F.tension||0)}
    else if(P==='bite'){dip=.03+.004*Math.sin(t*11);sag=.009}
    else if(P==='slipped'){dip=-.003*Math.sin(k*9);sag=.092}
    else dip=.012*(F?.nibble||0)-.003*Math.sin(t*2.4)
    bp.copy(FS.tgt).addScaledVector(_up,-dip)
  }
  if(P==='cast'&&k<=.92)FS.land=0
  if(FS.land===1){FS.splash=t;FS.land=2}
  const age=t-(FS.splash??-10)
  FS.ripple.visible=(P==='wait'||P==='cast'&&k>.93)&&age>=0&&age<1.15
  if(FS.ripple.visible){
    FS.ripple.scale.setScalar(.012+.102*Math.sqrt(age))
    FS.ripple.material.opacity=.88*(1-age/1.15)
  }
  FS.line.material.color.set(H&&(F.tension||0)>.78?'#ff9a7d':'#fbf8f0')
  FS.bob.position.copy(bp); FS.bob.quaternion.copy(root.getWorldQuaternion(_q))
  if(session&&H)cast.waterView?.draw(FS.bob,session,dip,dt,cast.viewYaw)
  else if(session)cast.waterView?.draw(FS.bob,session,dip,B.foL,FS.rod.parent?.position)
  if(H&&cast)(cast.floatAt??=new THREE.Vector3()).copy(P==='cast'||P==='ready'?FS.tgt:bp) // the camera keeps this in view
  // line: tip -> bobber with a parabolic sag (planet-local "down")
  const arr = FS.line.geometry.attributes.position.array
  for (let i = 0; i <= BOB_N; i++) { const u = i / BOB_N; const x = tip.x + (bp.x - tip.x) * u, y = tip.y + (bp.y - tip.y) * u, z = tip.z + (bp.z - tip.z) * u, s = -4 * sag * u * (1 - u)
    arr[i * 3] = x + _up.x * s; arr[i * 3 + 1] = y + _up.y * s; arr[i * 3 + 2] = z + _up.z * s }
  FS.line.geometry.attributes.position.needsUpdate = true
}
