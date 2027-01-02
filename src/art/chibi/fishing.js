// Her fishing: her pose follows the player's own hand, move for move (docs/fishing.md). She winds the rod back with the
// drag, casts with the flick, takes the rod in her left hand once a fish is on and turns the reel with her right, leans
// against a run, and holds the kicking fish up on the line. Lazy chunk (her module).
// Phase source: `G.ui.fish.reel`, the session in systems/handline.js. Studio: window.__herFish = { phase, k }.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {SPR,integrate} from '../../physics/springs.js'
import {swell,waveHeight} from '../../world/harbourSwell.js'
import { planetRef } from '../../common.jsx'
import { R, LAKE_W, HARB_W, height } from '../../world.js'
import { reachHand } from './cartGrip.js'
import { HANDS, struggle } from '../../systems/handline.js'
import { WATER_DROP } from '../../world/shoreSetting.js' // water is drawn this much below its gameplay level

const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const lerp = (a, b, k) => a + (b - a) * k
const HANG=.085 // how far below the rod tip a landed fish hangs
export const ROD_L = 0.345 // rod length in her body units (she is ~0.37 tall)

const WAVY=new Set(['sea','rocks','coast']) // water that rises and falls with the swell
// Her whole body follows the fight on springs, so every tug has a start, a push and a settle.
const newBody=()=>({lean:SPR(),side:SPR(),squat:SPR(),turn:SPR(),hop:SPR(),at:new THREE.Vector3()})
// The rig resets her height and lean each frame but not her roll, so only the change is added.
function roll(B,L,to){B.root.rotation.z+=to-(L.fishRoll||0);L.fishRoll=to}
function body(F,H,L,B,dt,t,w,standing){
  const b=L.body??=newBody(),P=F.phase,s=F.t||0,mood=H.lure?.mood
  let lean=0,side=0,squat=0,turn=0,hop=0,step=0,nod=0
  if(P==='wait'){
    // Shifts her weight while nothing stirs, bends down to look when one comes, and holds her breath when it noses the float.
    const keen=mood==='come'?.5:mood==='look'?.8:mood==='still'?1:0,idle=1-keen
    side=.05*Math.sin(t*.8)*idle;turn=.06*Math.sin(t*.53)*idle;lean=.02*Math.sin(t*1.6)*idle+.13*keen;squat=.12*Math.max(0,Math.sin(t*.8))*idle+.55*keen;nod=.07*keen
    if(mood==='scared'){lean=-.12;squat=.1}
    lean-=.05*(F.nibble||0)
  }else if(P==='bite'){lean=.2;squat=.75;turn=.05*Math.sin(t*26)}
  else if(P==='reel'){
    const wind=Math.min(1,H.rate),heavy=.7+.3*Math.min(2.5,H.heft||1),load=Math.max(0,H.flex?.x||0)
    lean=-.24*H.yank-.07*load;squat=.35+.5*H.yank+.3*load
    // Winding is done with the shoulders and knees as well as the hand.
    lean+=.075*Math.sin(H.crank)*wind;turn+=.15*Math.cos(H.crank)*wind;side+=.045*Math.sin(H.crank+.8)*wind;squat+=.3*(.5+.5*Math.cos(H.crank*2))*wind;nod=.05*Math.sin(H.crank)*wind
    if(H.run?.free){
      const st=H.run.stamina??1,air=H.air||0
      if(H.run.way==='leap'){lean+=.06+.24*air;squat+=.45+.35*air;nod=-.24*air} // she bows to a jumping fish and watches it over
      else{lean+=.1+.03*Math.sin(t*21)*st;squat+=.5;step=.3*st;turn+=.05*Math.sin(t*23)*st} // both hands on, and it takes the line
    }else if(H.run){
      const g=H.run.against||0,left=1-g,st=H.run.stamina??1
      // Not pulling: it tows her toward the water on quick little steps. Pulling: heels in, hips low, all her weight against it.
      lean+=(.17*left-.1*g)*heavy;squat+=.75*g;step=left*(.5+.5*st)
      side+=.12*H.lean*heavy;turn+=-.05*H.lean
      lean+=.035*Math.sin(t*19)*st;turn+=.05*Math.sin(t*23)*st
    }else{side+=.06*H.lean;turn+=-.08*H.lean}
  }else if(P==='lift'){squat=.95+.25*Math.sin(s*9);lean=.05+.05*Math.sin(s*9)}
  else if(P==='caught'){
    // Heaves it out, hops twice, then rocks with its kicks.
    const kick=struggle(s)*Math.sin(s*10.5)
    lean=-.26*Math.exp(-s*3)-.06;hop=s<1.25?Math.max(0,Math.sin(s*5.2)):0;squat=s<1.25?.45*Math.max(0,-Math.sin(s*5.2)):.18;side=.075*kick;turn=.09*kick
  }else if(P==='slipped'){lean=-.34*Math.exp(-s*2.6)+.1*Math.min(1,s*1.4);squat=.5*Math.exp(-s*3);step=Math.max(0,1-s*2.4)} // the line goes light and she staggers back
  const go=(x,to,rate,loose)=>integrate(x,to,rate,loose,Math.min(dt,.1))
  const l=go(b.lean,lean,11,.5)*w,z=go(b.side,side,10,.55)*w,q=Math.max(-.2,go(b.squat,squat,12,.5))*w,y=go(b.turn,turn,12,.55)*w,h=Math.max(0,go(b.hop,hop,24,.6))*w
  B.chest.rotation.x+=l*.7;B.chest.rotation.y+=y;B.chest.rotation.z+=z*.8;B.head.rotation.x+=(nod-l*.45)*w;B.head.rotation.z-=z*.5
  roll(B,L,standing?z*.55:0)
  // How far all this carries her hands, so the rod goes with them.
  b.at.set(-.14*z,standing?.034*h-.02*q:0,(standing?.155:.04)*l)
  if(!standing)return
  B.root.rotation.x+=l*.6
  B.root.position.y+=.034*h-.02*q
  // Knees fold as she sinks. When she is towed her feet patter.
  const pat=Math.sin(t*17)*step*w
  B.thL.rotation.x-=.62*q+.34*pat;B.shLn.rotation.x+=.95*q+.4*Math.max(0,pat);B.ftL.rotation.x-=.3*q
  B.thR.rotation.x-=.42*q-.34*pat;B.shRn.rotation.x+=.8*q+.4*Math.max(0,-pat);B.ftR.rotation.x-=.36*q
}
const HELD={pull:0,power:0,lean:0,yank:0,lift:0,crank:0,rate:0}
// ---- which phase she is in ----
export function fishPhase() {
  const w = typeof window !== 'undefined' ? window : {}
  if (w.__herFish) return { hands: HELD, ...w.__herFish }
  const cast=w.__game?.G?.ui?.fish,s=cast?.reel
  if(!cast)return null
  if(!s)return {phase:'ready',k:0,hands:HELD}
  return {phase:s.state,k:s.state==='ready'?0:s.state==='cast'?.435+.565*Math.min(1,s.t/HANDS.castS):Math.min(1,s.t/HANDS.missS),t:s.t,
    prog:s.prog,fx:s.fx,hold:s.holding,tension:s.tension,nibble:s.nibble,hands:s}
}

// ---- the pose (called from ext.life after the life layer; additive easing toward the targets by the session weight) ----
export function fishPose(F, B, st, dt, t, L) {
  const P = F ? F.phase : null, k = F?.k ?? 0
  L.fw = (L.fw ?? 0) + ((P ? 1 : 0) - (L.fw ?? 0)) * Math.min(1, dt * (P ? 7 : 4)); const w = L.fw
  st.fishing = w > 0.02; if (!st.fishing) { L.rodP = 0.35; if (L.body) { roll(B, L, 0); L.body = null } return }
  const m = (o, a, v) => { o.rotation[a] += (v - o.rotation[a]) * w }
  // rod pitch (rad above horizontal, in her root frame), set per phase; the rod is posed from it in fishPost
  let rp = 0.45, ry = 0, lean = 0.02, twist = 0, upR = -0.95, foR = -0.55, zR = 0.12, upL = -0.38, foL = -0.65, zL = -0.15, head = 0.06, mood = null
  const H=F?.hands
  if (P === 'cast' || P === 'ready') {
    const grip = sst(0, 0.12, k), back = P==='ready' ? H.pull : .3+.7*(H.power||0), snap = sst(0.435, 0.625, k), settle = sst(0.62, 0.95, k)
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
  else if (P === 'reel' || P === 'lift') { // braced; the rod answers the thumb's side pull and each turn of the reel. Under load she lifts the butt, so the tip is dragged down into an arc
    const lean2=H.lean,beat=Math.sin(H.crank)*Math.min(1,H.rate),back=Math.max(0,H.drag||0),high=Math.max(0,-(H.drag||0)),pulled=(H.out||0)*(1-back),work=Math.min(1,Math.abs(lean2)+H.yank+back+high)
    const shake=H.run?(H.run.stamina??1)*.035*Math.sin(t*23):0 // the fish's own beats come up the rod
    rp=.72+.5*H.yank+.16*Math.abs(lean2)-.26*(F.tension||0)+.78*Math.max(0,Math.min(1.1,H.flex?.x||0))+.035*beat+shake+.3*back+.52*high-.3*pulled-.2*(H.deep||0)*(1-high); rp-=.45*(H.air||0);ry=-.72*lean2+((F.fx??.5)-.5)*.28
    lean=-.05-.1*work-.07*back+.13*pulled+.02*beat; twist=-.2*lean2+.12; head=.05-.05*H.yank
    upR=-.95-.4*H.yank-.12*work-.35*high; foR=-.8; zR=-.05; upL=-.95; foL=-1; zL=.4
    mood=H.run||(F.tension||0)>.6?'strain':H.yank>.3?'wow':null; st.brace=.55+.45*work }
  else if (P === 'caught') { // she holds it up on the line, both hands on the rod, and it fights all the way
    const up=sst(0,.4,k),kick=struggle(F.t||0)*Math.sin((F.t||0)*21)
    rp=lerp(.8,1.02,up)+.05*kick;ry=.05*Math.sin((F.t||0)*13)*struggle(F.t||0);lean=-.1-.03*kick;twist=.12;head=-.1
    upR=-1.15;foR=-.8;upL=-1.1;foL=-1;zL=.4;mood='wow';st.brace=.5;st.hop=st.act==='sit'?0:Math.sin(Math.min(1,k*1.6)*Math.PI)*.7 }
  else if (P === 'slipped') { const sl = sst(0, 0.3, k); rp = lerp(0.85, 0.25, sl); lean = 0.08 * sl; head = 0.2 * sl; upR = -0.85; foR = -0.45 }
  if(P==='wait'){const tw=Math.sin((H.twitch||0)*Math.PI);rp+=.35*H.lift+.26*tw;upR-=.16*tw;head-=.03*tw}
  if(P==='ready'||P==='cast'){const turn=-.55*(H.side||0);ry+=turn*(P==='ready'?1:1-sst(.5,.9,k));twist+=turn*.4}
  L.rodP = rp; L.rodY = ry; st.actMood = mood
  m(B.upR, 'x', upR); m(B.foR, 'x', foR); m(B.upR, 'z', zR); m(B.upL, 'x', upL); m(B.foL, 'x', foL); m(B.upL, 'z', zL)
  m(B.chest, 'y', twist); m(B.root, 'x', lean); m(B.chest, 'x', lean * 0.6); B.head.rotation.x += (head - 0.04) * w
  if (st.footBack) { B.thR.rotation.x += 0.20 * st.footBack * w; B.thL.rotation.x -= 0.2 * st.footBack * w } st.footBack = 0
  if (st.brace && st.act!=='sit') { const b = st.brace * w // braced stance: knees bent, feet apart, weight back
    B.root.position.y -= 0.012 * b; B.thL.rotation.x -= 0.45 * b; B.thR.rotation.x -= 0.15 * b; B.shLn.rotation.x += 0.55 * b; B.shRn.rotation.x += 0.35 * b
    B.thL.rotation.z -= 0.12 * b; B.thR.rotation.z += 0.12 * b; B.ftL.rotation.x -= 0.1 * b } st.brace = 0
  if (st.hop) { B.root.position.y += 0.008 * st.hop * w } st.hop = 0
  if (F) body(F, H, L, B, dt, t, w, st.act!=='sit')
  else if (L.body) roll(B, L, L.fishRoll * (1 - Math.min(1, dt * 8)))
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
  const cyl = (r0, r1, len, z0, hex, seg = 8, rows = 1) => { const g = new THREE.CylinderGeometry(r1, r0, len, seg, rows); g.rotateX(Math.PI / 2); g.translate(0, 0, z0 + len / 2); return col(g, hex) }
  const parts=[cyl(.0068,.006,.074,-.037,grip),cyl(.007,.007,.006,-.04,trim),
    cyl(.0062,.005,.029,.034,wrap),cyl(.0047,.00165,ROD_L-.063,.063,shaft,8,10)] // rows along the shaft, so it can bend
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
  const cork = new THREE.Group(); cork.add(red, wht); bob.add(cork); bob.scale.setScalar(1.43); bob.visible = false
  const ripple=new THREE.Mesh(new THREE.RingGeometry(.93,1,48),new THREE.MeshBasicMaterial({color:'#f2fff9',transparent:true,depthWrite:false,side:THREE.DoubleSide}))
  ripple.rotation.x=-Math.PI/2
  bob.add(ripple)
  return { crank, rodMeshes:[body,ink], rod, line, bob, cork, halves:[red,wht], mine:null, ripple, slack:SPR(.02), twang:0, swing:null, tgt: new THREE.Vector3(), from: new THREE.Vector3(), land: 0, has: false }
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
  const side=Math.sign(window.__game?.G?.ui?.fish?.view?.yaw??-1)
  FS.crank.rotation.x=side<0?Math.PI-(H.crank||0):H.crank||0 // clockwise on screen from whichever side we watch
  // Bend toward the float by how hard the line pulls. On the cast the tip lags behind the snap.
  let amount=0
  const P=F.phase
  if(H.flex&&P!=='cast'&&P!=='ready')amount=(P==='reel'||P==='lift'?.022:0)+.185*H.flex.x // the rod is a spring: it gives, and whips back (systems/handline.js)
  else if(P==='reel'||P==='lift')amount=.025+.13*(F.tension||0)+.05*H.yank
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
  if(L.body)_grip.add(L.body.at)
  _grip.z+=.035*Math.max(0,H.out||0)*(1-Math.max(0,drag)) // towed: her arms are drawn out straight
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
  const level=sp.zone==='river'?Math.min(sp.surface+.08,R+height(p)-.012-WATER_DROP+.005):WAVY.has(sp.zone)?Math.max(sp.surface,sp.surface+waveHeight(p,swell)):sp.surface
  p.multiplyScalar(level).applyMatrix4(world)
}

/** after her pose: hold the rod in her right fist, string the line from the tip to the bobber, fly / bob / pull the bobber */
export function fishPost(FS, B, F, L, t, dt, root) {
  const w = L.fw ?? 0, vis = w > 0.02; FS.rod.visible = FS.line.visible = FS.bob.visible = vis; if (!vis) { FS.has = false; FS.design=null; FS.was=null; return }
  const choice=window.__game?.G?.ui?.fish?.design || window.__herFish?.design || FS.design || 'willow'
  FS.design=choice
  const geometry=rodGeo(Object.hasOwn(rods,choice)?choice:'willow')
  F=F??FS.was??{phase:'wait',k:1,hands:HELD} // she lowers the rod as the last pose fades
  FS.was=F
  const H=F.hands
  FS.crank.visible=true
  if(FS.bent?.source!==geometry){FS.bent?.geo.dispose();FS.bent={source:geometry,geo:geometry.clone(),x:9,y:9}}
  for(const mesh of FS.rodMeshes)mesh.geometry=FS.bent.geo
  // rod: hand position is the rod group's origin (it is a child of the forearm at the hand); orient it in the root frame
  root.updateWorldMatrix(true, false); B.foR.updateWorldMatrix(true, false)
  root.getWorldQuaternion(_q); _e.set(-(L.rodP ?? 0.45), L.rodY ?? 0, 0, 'YXZ'); _q2.setFromEuler(_e); _q.multiply(_q2)
  if(L.rig)twoHands(FS,F,H,B,L,dt,root)
  B.foR.getWorldQuaternion(_q2).invert(); FS.rod.quaternion.copy(_q2.multiply(_q)); FS.rod.updateWorldMatrix(true, false)
  flexRod(FS,F,H,B,L)
  const tip = _a.set(FS.bent.x, FS.bent.y, ROD_L-.35*Math.hypot(FS.bent.x,FS.bent.y)).applyMatrix4(FS.rod.matrixWorld)
  // target on the water: the fishing spot, else (studio) a point ahead of her on the ground
  root.getWorldPosition(_b); _up.set(0, 1, 0).applyQuaternion(root.getWorldQuaternion(_q)); _f.set(0, 0, 1).applyQuaternion(_q)
  const sp = typeof window !== 'undefined' && window.__game?.G?.ui?.fish && (window.__game.G.ui.fish.target || window.__layout?.spots?.find(s => s.id === window.__game.G.ui.fish.spot))
  if (sp && sp.n && planetRef.current) { const wl = sp.zone === 'harbour' ? HARB_W : sp.zone === 'lake' ? LAKE_W : null // float on the water surface (the spot itself sits under it)
    const lift=WAVY.has(sp.zone)?waveHeight(sp.n,swell):0
    FS.tgt.copy(sp.n).multiplyScalar(lift+(sp.surface ?? (wl != null ? R + wl - WATER_DROP + 0.004 : sp.pos.length()))).applyMatrix4(planetRef.current.matrixWorld) }
  else if (!FS.has || !sp) FS.tgt.copy(_b).addScaledVector(_f, 0.62)
  FS.has = true
  const P = F.phase, k = F.k ?? 1, bp = _v
  const cast=window.__game?.G?.ui?.fish,session=cast?.reel
  let sag = 0.05,dip=0
  if(session){
    // Reel along the water plane. Keep the landing outboard of her face.
    const reach=FS.tgt.distanceTo(_b)
    const haul=Math.min(.59,Math.max(0,1-.34/Math.max(.01,reach)))
    _f.copy(_b).sub(FS.tgt).projectOnPlane(_up)
    FS.tgt.addScaledVector(_f,haul*session.prog-.3*(session.out||0)*(.35+.65*session.prog))
    _f.cross(_up).normalize()
    FS.tgt.addScaledVector(_f,(session.fx-.5)*.36)
    if(sp?.surface&&planetRef.current)keepAfloat(FS.tgt,sp)
  }
  if (P === 'cast' || P === 'ready') { const fly = THREE.MathUtils.clamp((k-.56)/.37,0,1)
    if (fly <= 0) { bp.copy(tip).addScaledVector(_up, -0.042); FS.from.copy(bp); FS.released=false; sag = 0 } // hanging at the tip while she winds up
    else { if(!FS.released){FS.from.copy(tip).addScaledVector(_up,-.042);FS.released=true}
      bp.copy(FS.from).lerp(FS.tgt,fly).addScaledVector(_up,.65*fly*(1-fly));sag=.015+.035*fly }
    if (k > 0.92 && FS.land < 0.5) FS.land = 1 }
  else if(P==='caught'){
    // Straight out of the water to hang under the rod tip, swinging as it kicks.
    const s=F.t||0,rise=sst(.0,.34,k),kick=struggle(s)*Math.sin(s*11)
    // A weight on a string: it swings in toward her as it comes out, kicks itself about, and slowly settles.
    const w2=FS.swing??={x:SPR(),z:SPR()}
    if(!w2.on){w2.on=true;w2.x.x=w2.z.x=0;w2.x.v=.12;w2.z.v=.5}
    integrate(w2.x,0,8.6,.07,Math.min(dt,.1),2*kick,.066);integrate(w2.z,0,8.6,.07,Math.min(dt,.1),.8*kick,.066)
    _pull.crossVectors(_up,_f).normalize()
    bp.copy(tip).addScaledVector(_f,w2.x.x).addScaledVector(_pull,w2.z.x).addScaledVector(_up,-Math.sqrt(Math.max(.001,HANG*HANG-w2.x.x**2-w2.z.x**2)))
    _b.copy(FS.tgt).addScaledVector(_up,.1*Math.sin(rise*Math.PI))
    bp.lerp(_b,1-rise)
    sag=0
  }else{
    if(P==='reel'||P==='lift'){dip=.008+.006*Math.sin(t*9)+.03*(H.deep||0)
      // Stop winding and the line falls slack on the water. Load it and it snaps straight, and hums.
      const loose=H.run||P==='lift'?0:Math.min(.085,.07*Math.min(1,Math.max(H.idle||0,H.chase?.dare||0)))*(1-Math.min(1,F.tension||0))
      const had=FS.slack.x;sag=Math.max(0,integrate(FS.slack,.026-.024*(F.tension||0)+loose,H.run||H.yank>.3?26:7,.45,Math.min(dt,.1)))
      if(had>.018&&FS.slack.v<-.35)FS.twang=Math.max(FS.twang,.6)
      if(H.air){dip=-H.air*(.17+Math.min(.3,.09+.002*(H.size||10)));sag=.075}} // clear of the water, with the float at its mouth
    else if(P==='bite'){dip=.03+.004*Math.sin(t*11);sag=.009}
    else if(P==='slipped'){dip=-.003*Math.sin(k*9);sag=.092}
    else{const n=F?.nibble||0;dip=.012*n-.0045*Math.sin(t*2.4)-.002*Math.sin(t*3.7+1)-.026*Math.sin((H.twitch||0)*Math.PI);if(session?.lure&&n)FS.tgt.addScaledVector(_f,.007*Math.sin(t*43)*n)}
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
  FS.line.material.color.set((F.tension||0)>.78?'#ff9a7d':'#fbf8f0')
  const mine=window.__game?.G?.ownFloat||null
  if(mine!==FS.mine){ // her own float, once Nagi has made her one (stories/Coast.jsx owns it)
    FS.mine?.removeFromParent();FS.mine=mine
    for(const half of FS.halves)half.visible=!mine
    if(mine)FS.cork.add(mine)
  }
  FS.bob.position.copy(bp); FS.bob.quaternion.copy(root.getWorldQuaternion(_q))
  if(P==='caught')FS.bob.quaternion.premultiply(_q2.setFromUnitVectors(_up,_pull.copy(tip).sub(bp).normalize()))
  else if(FS.swing)FS.swing.on=false
  // The cork rocks as the water passes under it, more on the swell, and leans over in a current.
  const rock=P==='wait'?(sp&&WAVY.has(sp.zone)?.3:sp?.zone==='river'?.22:.13):0
  FS.cork.rotation.set(rock*Math.sin(t*2.1+.6)+(P==='wait'?.5*(F.nibble||0):0),0,rock*Math.sin(t*1.6)+(P==='wait'?.4*(session?.current||0):0))
  FS.twang=H.yank>.85&&P==='reel'?1:FS.twang*Math.exp(-dt*4.5)
  if(session)cast.waterView?.draw(FS.bob,session,dip,dt,cast.view?.yaw)
  if(cast)(cast.floatAt??=new THREE.Vector3()).copy(P==='cast'||P==='ready'?FS.tgt:bp) // the camera keeps this in view
  // line: tip -> bobber with a parabolic sag (planet-local "down")
  const arr = FS.line.geometry.attributes.position.array
  for (let i = 0; i <= BOB_N; i++) { const u = i / BOB_N; const x = tip.x + (bp.x - tip.x) * u, y = tip.y + (bp.y - tip.y) * u, z = tip.z + (bp.z - tip.z) * u, hum = FS.twang * .013 * Math.sin(u * Math.PI) * Math.sin(t * 88 + u * 9)
    // A slack line lies on the water rather than hanging through it.
    let s = -4 * sag * u * (1 - u); if (P === 'reel') s = Math.max(s, .004 - ((x - bp.x) * _up.x + (y - bp.y) * _up.y + (z - bp.z) * _up.z))
    arr[i * 3] = x + _up.x * s + _f.x * hum; arr[i * 3 + 1] = y + _up.y * s + _f.y * hum; arr[i * 3 + 2] = z + _up.z * s + _f.z * hum }
  FS.line.geometry.attributes.position.needsUpdate = true
}
