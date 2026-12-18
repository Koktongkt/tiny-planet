// Hana, the flower-picking 'basket girl' (Cozy Chibi). In the game for the 'basket girl' walker (App.jsx, lazy chunk);
// studio: ?view=charstudio&dev=chibi-drafts&char=hana
import { BUTTERFLY_SPAN } from '../../butterflies.js'
import * as THREE from 'three'
import React, { useLayoutEffect, useRef } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Character, cel, M, Merge, mkOutline, spec } from '../../GhibliPerson.jsx'
import { CHEEK, MIDFACE, MID_FADE, childEyes, makeFace, headSDF } from '../../art/chibi/castFace.jsx'
import { part, tagAW, mergeHair, makeHairMat, makeHairInk, sm, helmetGeo } from '../../art/chibi/castHair.js'
import { HANA_MOTION } from '../motion.js'
import { makeLife, lifeStep, lifePost } from '../../animation/life.js'
import { hanaActs } from './hanaActs.js'
import { q } from '../../common.jsx'

const SKIN = '#f8cdaa', PINK = '#ec8290', CREAM = '#fff0d9', CORAL = '#df6667', STRAW = '#efc477', RIBBON = '#c75355', COLLAR = '#fffaf1'
const BALL = new THREE.SphereGeometry(1, 20, 14)
const OFF = new Float32Array(12)
const Face = makeFace({ kind: 'hana', eyeS: 1.18, blush: 0.93, featOff: { eyeDx: .0020, mouthW: 1.32, mouthH: 1.45 } })
const hairMat = makeHairMat(SKIN, PINK, '#f9a1a0', OFF, [.75, .49, .47])
const hairInk = makeHairInk(OFF)
const lathe = (rows, n = 48) => new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), n)

// Hair (sheet): her shared helmet builder with Hana's own locks. A full fringe of soft pointed locks down to the brows,
// parted a little left of centre; slim side locks framing the face down to the cheeks; the back smooth to the nape
// (only a slight curl, no bob flare); the ears show between the side locks and the pigtails. Low pigtails behind the
// ears stick out sideways, fluffy, ending in pointed tips, with a small tie at the root.
// [a0, a1, tipY, rise, bulge, slope] (azimuth a: 0 = front, -x = her right / viewer's left)
const LOCKS = [ // pass 3 (KT: flat, follow the sheet's fringe line, thin edge): pointed tips lying on the forehead,
  // a small part just left of centre, the edge stepping down toward the temples into the side locks
  [-1.30, -.86, -.052, .020, .006, .004],  // side lock framing the face, down past the cheek to the jaw
  [-.92, -.60, .0030, .0085, .006, .0050], // outer lock, longest, sweeping down at the temple
  [-.66, -.28, .0080, .0080, .006, -.0015],
  [-.31, .03, .0105, .0085, .006, .0020],   // the part sits at its left edge
  [.00, .37, .0090, .0080, .006, -.0010],
  [.34, .70, .0075, .0080, .006, .0015],
  [.60, .92, .0030, .0085, .006, -.0050],
  [.86, 1.30, -.052, .020, .006, -.004]]
const baseY = t => { let y = .036 + (-.004 - .036) * sm(.86, 1.12, t); y += (-.050 - y) * sm(1.32, 1.66, t); return y }
const TIP = (() => { // a pointed lock: an egg pinched to a point at its lower end
  const g = new THREE.SphereGeometry(1, 16, 12), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y < 0 ? 1 + y * .88 : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
  g.computeVertexNormals(); return g })()
const sidePart = [
  [-1.32,-.80,-.052,.029,.007,.007],
  [-1.04,-.18,.003,.018,.006,.014],
  [-.37,.15,.013,.018,.007,-.012],
  [-.17,.34,.013,.015,.007,-.012],
  [.22,1.04,.003,.018,.006,-.014],
  [.80,1.32,-.052,.029,.007,-.007],
]
function hairGeo(refine=false) {
  const hel = helmetGeo({ headSDF, locks: refine?sidePart:LOCKS, baseY, RH: [.0685, .0705, .0665], HC: [0, .003, -.005], tuck: .95, fl: .03, flBack: .02, hang: .92, pole: 1.0, front: .010, lip: .0015, tipPow: refine?1.18:1.35, tipBand: 8, level: .018, grooves: false, hug: [.75, 1.2, .0060, 1.55, 1.15] })
  const bits = [tagAW(hel, (x, y, z) => [3, sm(.03, -.04, y) * sm(-.01, .035, z)])] // the fringe and side locks ride spring 3
  for (const d of [-1, 1]) {
    const sp = d < 0 ? 0 : 1, R = [d * .068, -.036, -.012] // pigtail root, behind and below the ear
    // little ears between the side lock and the pigtail
    bits.push(tagAW(part(BALL, [d * .066, -.017, .001], [.0046, .0118, .0076], [0, d * .70, d * .08], 1), () => [3, 0]))
    const w = (x, y) => [sp, Math.min(1, Math.hypot(x - R[0], y - R[1]) / .03)]
    // fluffy body: a core puff swung out and down, plus three pointed tips fanning from its outer end
    bits.push(tagAW(part(BALL, [d * .085, refine?-.052:-.048, -.014], [.0215, .0200, .0190], [0, 0, d * .45]), w))
    bits.push(tagAW(part(BALL, [d * .073, -.038, -.013], [.0105, .0100, .0110]), w)) // neck of the tail at the tie
    if (refine) {
      // Roll each tip back toward the cheek on the same spring as its root.
      for (const [x,y,z,roll,r,h] of [[.080,-.059,-.008,.22,.012,.020],[.093,-.057,-.010,.17,.012,.020],[.101,-.047,-.016,.80,.009,.018],[.086,-.047,-.024,.36,.013,.020]]) {
        const geo = BALL.clone(), attr=geo.attributes.position
        for(let i=0;i<attr.count;i++){
          const v=Math.max(0,-attr.getY(i))
          attr.setX(i,attr.getX(i)*(1-.66*v*v)-d*.94*v**3)
        }
        geo.computeVertexNormals()
        bits.push(tagAW(part(geo,[d*x,y,z],[r,h,r],[0,0,d*roll]),w))
      }
    } else for (const [ax, ay, az, rot, sz] of [[.088, -.062, -.010, .22, 1], [.099, -.057, -.016, .62, .9], [.077, -.062, -.020, -.18, .85]])
      bits.push(tagAW(part(TIP, [d * ax, ay, az], [.0115 * sz, .0150 * sz, .0110 * sz], [0, 0, d * rot]), w))
  }  return mergeHair(bits)
}
const HAIR = hairGeo()
function puffSleeve() {
  const prof = curve([[0,-.037],[.020,-.0375],[.0305,-.0345],[.0272,-.0300],[.0300,-.0200],[.0300,-.0060],[.0240,.0090],[.0120,.0145],[0,.0155]], 30)
  const n = 40, pos = [], idx = []
  for (let j = 0; j < prof.length; j++) for (let i = 0; i <= n; i++) {
    const a = i * 2 * Math.PI / n, v = prof[j], frill = sm(-.029, -.0345, v.y) * sm(.005, .02, v.x)
    const r = v.x * (1 + .07 * frill * Math.abs(Math.cos(a * 4))) // soft ruffle lobes round the cuff
    pos.push(r * Math.sin(a), v.y, r * Math.cos(a))
    if (j < prof.length - 1 && i < n) { const k = j * (n + 1) + i; idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
// Sun hat (sheet): a round domed crown, a thin wide brim that curves down toward its edge, a broad coral band.
const curve = (pts, n) => new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(n)
const brim = new THREE.LatheGeometry([...curve([[.058,.034],[.070,.029],[.082,.023],[.092,.016],[.0985,.010]], 14), new THREE.Vector2(.1000,.0112),
  ...curve([[.0990,.0135],[.0925,.0196],[.0825,.0262],[.0705,.0322],[.060,.037],[.058,.041]], 14)], 72)
const crown = new THREE.LatheGeometry(curve([[.0605,.034],[.0626,.043],[.0620,.053],[.0592,.0625],[.0540,.0710],[.0455,.0778],[.0335,.0827],[.018,.0855],[0,.0863]], 20), 64)
const band = new THREE.LatheGeometry(curve([[.0628,.0355],[.0646,.0372],[.0646,.0455],[.0634,.0505],[.0618,.0522]], 8), 64)
// pressed straw rings: two on the brim, following its slope, and one round the top of the crown
const ring = (r, y, w = .0012) => lathe([[r - w, y - .0002],[r, y + .0005],[r + w, y - .0002]], 64)
const hatStitch = mergeGeometries([ring(.0880, .0208), ring(.0765, .0292), ring(.0400, .0806, .0010)])
const tie = lathe([[.009,-.004],[.011,-.003],[.011,.003],[.009,.004]], 24)
// how the hat sits: tipped back to show the fringe (KT kept this tilt), lowered to sit close on her head (KT picked
// from a height ladder: .013 / .008 / .004 / .000; at .000 the brim starts to cover the fringe)
const HAT_ROT = [-.27, 0, -.025], HAT_POS = [0, .004, -.008]
const NOHAT = q.has('nohat') // dev: review the hair without the hat
const TILT=[-.452,0,-.01], SEAT=[0,.003,-.006]
function curveBrim(source){
  const geo=source.clone(), p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const r=Math.hypot(p.getX(i),p.getZ(i))
    p.setY(i,p.getY(i)-.009*THREE.MathUtils.smoothstep(r,.065,.102))
  }
  geo.computeVertexNormals()
  return geo
}
const curvedBrim=curveBrim(brim), curvedStitch=curveBrim(hatStitch)
function HanaHair({ set,refine=false }) {
  const locks = React.useMemo(()=>refine?hairGeo(true):HAIR,[refine])
  return <group ref={set('hair')}>
    <mesh geometry={locks} material={hairMat}/><mesh geometry={locks} material={hairInk}/>
    <Merge>
      {!NOHAT && <group rotation={refine?TILT:HAT_ROT} position={refine?SEAT:HAT_POS}>
        <M geo={refine?curvedBrim:brim} mat={cel(STRAW)}/>
        <M geo={crown} mat={cel(STRAW)}/>
        <M geo={band} mat={cel(RIBBON)} outline={false}/>
        <M geo={refine?curvedStitch:hatStitch} mat={cel('#dca85c')} outline={false}/>
      </group>}
      {[-1,1].map(d => <M key={d} geo={tie} mat={cel(RIBBON)} outline={false} position={[d*.069,-.036,-.012]} rotation={[0,0,d*(Math.PI/2+.65)]}/>)}
    </Merge>
  </group>
}

const LIFE_OFF = q.has('still') && !q.has('life')
export const HANA = {
  name: 'basket girl', age: 'kid', motion: HANA_MOTION,
  body: { H: .79, head: 1.45, torso: 1.04, leg: .91, arm: 1.26, girth: 1.08, chestW: 1.06, bellyZ: .84, shX: 1.19, armA: .42,
    armR: [1.08,1.23,1.32], legR: 1.12, legX: 1.01, foot: 1.15, hand: 1.15, bootW: 1.28, bootH: 1.04, bootL: 1.01,
    anY: .036, footY: .015, soleY: .0012, cheek: CHEEK, midface: MIDFACE, midfaceFade: MID_FADE },
  hair: { style: 'chibi', c: PINK },
  outfit: { type: 'pinafore', skin: SKIN, top: '#fde8c8', bottom: CORAL, shoe: '#764630', shoeY: .028, bare: true, legHem: .18, bibW: .038, hemY: .195, sleeve: 'short' },
  walk: { rate: 11, stride: .51, knee: .75, bounce: .010, smooth: true, land: .30, arm: .78, sway: .075, twist: .11, idle: 'contra' },
  ext: { Face, Hair: HanaHair, sleeveGeo: puffSleeve(),
    life: (B, st, dt, t, R, mem, state) => { const L = mem.life || (mem.life = makeLife(Math.random,HANA_MOTION)); st.life = L; L.B = B; L.R = R; L.hairOff = OFF
      if (typeof window !== 'undefined' && q.get('char') === 'hana') { window.__herLife = L // studio captures: __hanaGreet(), __hanaBasket(on), __hanaDo('twirl')
        window.__hanaGreet = () => { st.greetN = (st.greetN || 0) + 1 }; window.__hanaBasket = (on) => { L.basket = !!on; L.basketAuto = false }
        window.__hanaDo = (f) => { L.idle = Math.max(L.idle, 5); L.fid = f; L.fu = 0; L.fidPrev = f; L.fidN = 6 } }
      if (L.basket == null && q.has('basket')) { L.basket = q.get('basket') !== '0'; L.basketAuto = false }
      L.bfH = L.bfH || S.headC.y // face height for the butterfly's loop
      if (!LIFE_OFF) { lifeStep(L,B,st,dt,t,R,state.camera); hanaActs(L,B,st,dt) } },
    post: (R,st,dt,t) => { if (!LIFE_OFF) lifePost(st.life,R,st,dt,t) }
  }
}

const S = spec(HANA.body)
const ink = mkOutline(false)
const mat = cel('#ffffff').clone()
mat.vertexColors = true; mat.defines = { KIND: 1 }
function colored(g, c) {
  const geo = g.index ? g.toNonIndexed() : g.clone(), col = new THREE.Color(c)
  geo.deleteAttribute('uv')
  const a = new Float32Array(geo.attributes.position.count * 3)
  for (let i = 0; i < a.length; i += 3) a.set([col.r,col.g,col.b],i)
  geo.setAttribute('color',new THREE.BufferAttribute(a,3)); return geo
}
function batch(entries) {
  const group = new THREE.Group(), colors = [], lines = []
  for (const [g,c,outlined = true] of entries) {
    const p = colored(g,c); colors.push(p)
    if (outlined) lines.push(p.clone().deleteAttribute('color'))
  }
  group.add(new THREE.Mesh(mergeGeometries(colors),mat))
  if (lines.length) group.add(new THREE.Mesh(mergeGeometries(lines),ink))
  colors.forEach(g=>g.dispose()); lines.forEach(g=>g.dispose()); return group
}
const oval = (x,y,z,rx,ry,rz,rot=0) => BALL.clone().scale(rx,ry,rz).rotateZ(rot).translate(x,y,z)
const skirtTop = S.bellyY + .005, skirtBottom = S.knY - .012
function skirtPoint(a,t,offset=0) {
  const r = .068 + .034*Math.min(t,1.1)**.9 + .0032 * Math.cos(a*10)*t**1.4
  const y = THREE.MathUtils.lerp(skirtTop,skirtBottom,t) + .0018 * Math.cos(a*10) * t**5
  return new THREE.Vector3((r+offset)*Math.sin(a),y,(r*.86+offset)*Math.cos(a)+.004)
}
function skirtSurface(lo,hi,off=0,scallop=0) {
  const p=[], ind=[], n=scallop?144:96, m=14
  for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
    const a=i*2*Math.PI/n, v=skirtPoint(a,THREE.MathUtils.lerp(lo,hi,j/m),off)
    // scallop: round lobes hanging from the petticoat's edge (cusps between them), only on the last rows
    if(scallop) v.y -= scallop*Math.sin(Math.PI*((a*18/(2*Math.PI))%1))*(j/m)**2
    p.push(...v.toArray())
    if(j<m&&i<n){const k=j*(n+1)+i;ind.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ind);g.computeVertexNormals();return g
}
// Printed petals follow the cloth instead of floating as raised flower props.
function flower(a,t,size) {
  const geos=[]
  for(let j=0;j<6;j++){
    const theta=j*Math.PI*2/5, x=j===5?0:Math.cos(theta)*size*.58, y=j===5?0:Math.sin(theta)*size*.58
    const r=j===5?size*.27:size*.43, pos=[], ind=[]
    const put=(u,v)=>pos.push(...skirtPoint(a+(x+u)/.085,t-(y+v)/(skirtTop-skirtBottom),j===5?.0018:.0012).toArray())
    put(0,0); for(let i=0;i<12;i++)put(r*Math.cos(i*Math.PI/6),r*Math.sin(i*Math.PI/6))
    for(let i=0;i<12;i++)ind.push(0,i+1,(i+1)%12+1)
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ind);g.computeVertexNormals()
    geos.push([g,j===5?'#f1bd72':CREAM,false])
  }
  return geos
}
function dress() {
  const entries=[[skirtSurface(0,1),CORAL],[skirtSurface(.90,1.07,-.0012,.0042),CREAM]]
  // Deterministic staggered print on all sides. Keep a little negative space at the waist.
  for(let row=0;row<3;row++)for(let i=0;i<7;i++){
    const a=(i+row*.5)*Math.PI*2/7, t=.25+row*.25
    entries.push(...flower(a,t,.0105+((i+row)%3)*.0022))
  }
  // waist band and back bow, softly rounded lobes, separate short ribbon tails
  const band=lathe([[.068,skirtTop-.009],[.071,skirtTop-.008],[.071,skirtTop+.003],[.068,skirtTop+.005]]).scale(1,1,.84).translate(0,0,.004)
  entries.push([band,'#ce5859'])
  const z=-.0640, y=skirtTop+.005
  const loop=d=>new THREE.TorusGeometry(.0128,.0060,10,28).scale(1.40,.86,.55).rotateZ(d*.24).translate(d*.0215,y+.004,z)
  const tail=d=>{const g=BALL.clone().scale(.0080,.027,.0028).translate(0,-.026,0);const p=g.attributes.position
    for(let i=0;i<p.count;i++){const yy=p.getY(i),w=sm(-.014,-.052,yy);p.setX(i,p.getX(i)*(1+.55*w));if(yy<-.044)p.setY(i,yy+.007*(1-Math.abs(p.getX(i))/.011)*w)} // widens, V-notch at the end
    g.computeVertexNormals();return g.rotateZ(d*.40).rotateX(.20).translate(d*.005,y-.004,z-.0010)}
  entries.push([oval(0,y+.002,z-.002,.0090,.0100,.0065),RIBBON],[loop(-1),RIBBON],[loop(1),RIBBON],[tail(-1),RIBBON],[tail(1),RIBBON])
  const g=batch(entries);g.position.y=-S.hipY;return g
}
// Peter Pan collar (sheet): two flat round-ended flaps lying on the blouse, their straight edges meeting under the chin
// and curving round the neckline; a shade whiter than the blouse, no ink (KT), so only the cel shading sets it apart.
function collar() {
  const y=S.neckY-.0165, z=.0400
  const flap=d=>{const g=BALL.clone().scale(.0150,.0100,.0026);const p=g.attributes.position
    for(let i=0;i<p.count;i++){const yy=p.getY(i);if(yy>.0045)p.setY(i,.0045+(yy-.0045)*.25)} // flat top edge on the neckline
    g.computeVertexNormals();return g.rotateZ(d*.38).rotateX(-.42).rotateY(d*.38).translate(d*.0128,y,z)}
  const back=new THREE.TorusGeometry(.0245,.0026,8,40,Math.PI*1.3).rotateZ(-Math.PI*.15).rotateX(-Math.PI/2).rotateX(.30).translate(0,y+.008,.010)
  return batch([[flap(-1),COLLAR,false],[flap(1),COLLAR,false],[back,COLLAR,false]])
}
function sock(d) {
  const k=d<0?'L':'R', ankle=S['an'+k], knee=S['kn'+k], rr=S.lr[1]*.96
  const g=lathe([[rr*.83,-.008],[rr*.99,-.005],[rr,.006],[rr*1.03,.018],[rr*1.04,.023],[rr*.99,.024]],28).translate(ankle.x-knee.x,ankle.y-knee.y,ankle.z-knee.z)
  return batch([[g,CREAM,false]])
}
function maryJane(d) {
  const entries=[[oval(0,-.0035,.0105,.0215,.0034,.0062),'#4c2d1e',false],[oval(d*.0175,-.0035,.0128,.0028,.0028,.0022),'#e8c27a',false]]
  return batch(entries)
}
// props for her moves (hanaActs.js shows and hides them): a picked flower in her right hand, the day's flower in her hat
// band, and the basket of flowers hanging from her left hand (with room for the ones she picks)
function flowerGeo(petal, centre, s = 1, stem = true) {
  const e = []
  for (let i = 0; i < 5; i++) { const a = i * TAU5; e.push([oval(Math.cos(a) * .0052 * s, Math.sin(a) * .0052 * s, 0, .0042 * s, .0030 * s, .0015 * s, a), petal]) }
  e.push([oval(0, 0, .0012 * s, .0024 * s, .0024 * s, .0016 * s), centre])
  if (stem) e.push([BALL.clone().scale(.0011, .016, .0011).translate(0, -.016, -.001), '#6ea04a'])
  return e
}
const TAU5 = Math.PI * 2 / 5
function handFlower() { // held by the stem in the right fist, the head up and out in front
  const g = batch(flowerGeo('#ffffff', '#f2c14e', 1.1)); g.name = 'hanaHandFlower'; g.visible = false
  // the forearm's -y runs on past the fist: the flower head sits just beyond it, the stem back down through the fist
  const h = S.hdR.clone().sub(S.elR); g.position.set(h.x, h.y - .022, h.z + .004); g.rotation.set(Math.PI - .35, 0, 0); return g
}
function hatFlower(headBone,refine) {
  const rot=refine?TILT:HAT_ROT, pos=refine?SEAT:HAT_POS
   // tucked into the hat band on her right side, facing out
  const g = batch(flowerGeo('#ffffff', '#f2c14e', 1.15, false)); g.name = 'hanaHatFlower'; g.visible = false
  const rest = headBone.userData.rest, hd = HANA.body.head, a = .72
  const v = new THREE.Vector3(.0668 * Math.sin(a), .042, .0668 * Math.cos(a)).applyEuler(new THREE.Euler(...rot)).add(new THREE.Vector3(...pos))
  const n = new THREE.Vector3(Math.sin(a), .1, Math.cos(a)).applyEuler(new THREE.Euler(...rot))
  v.multiplyScalar(1.17 * hd).add(new THREE.Vector3(0, S.headC.y - rest.y, S.headC.z - rest.z))
  g.position.copy(v); g.lookAt(v.clone().add(n)); g.scale.setScalar(1.17 * hd * .62); return g
}
function basket() { // a small round wicker basket with a handle, flowers on top; hangs from the left hand
  const body = lathe([[0, -.026], [.020, -.026], [.025, -.020], [.027, -.008], [.028, .000], [.025, .001], [.023, -.006], [0, -.006]], 24)
  const rim = new THREE.TorusGeometry(.0262, .0025, 6, 28).rotateX(Math.PI / 2)
  const band = lathe([[.0255, -.017], [.0262, -.0155], [.0262, -.012], [.0255, -.0105]], 24)
  const handle = new THREE.TorusGeometry(.024, .0022, 6, 20, Math.PI)
  const e = [[body, '#d1a062'], [rim, '#b78446'], [band, '#b78446', false], [handle, '#b78446']]
  const at = (x, z, c, s) => flowerGeo(c, '#f2c14e', s, false).map(([g, col, o]) => [g.clone().rotateX(-Math.PI / 2 + .25).translate(x, .002, z), col, o])
  e.push(...at(-.010, .004, '#ffffff', .95), ...at(.009, -.006, '#f6a6b6', .9), ...at(.002, .011, '#ffd166', .85), [oval(.0, .001, -.002, .016, .004, .012), '#7fb35a'])
  const g = batch(e); g.name = 'hanaBasket'
  const extra = batch(at(.012, .010, '#ffffff', .95)); extra.name = 'hanaBasketExtra'; extra.visible = false; g.add(extra)
  const outer = new THREE.Group(); outer.add(g); g.position.y = -.004 // the handle runs through the fist
  const h = S.hdL.clone().sub(S.elL); outer.position.set(h.x, h.y - .004, h.z + .004); outer.name = 'hanaBasket'; g.name = 'hanaBasketBody'; outer.visible = false
  return outer
}
function groundFlower() { // studio stand-in for the flower she sniffs (in the game the meadow has real ones): grows in at her feet
  const e = flowerGeo('#ffffff', '#f2c14e', 1.25, false).map(([g, c, o]) => [g.clone().rotateX(-Math.PI / 2 + .5).translate(0, .014, 0), c, o])
  e.push([BALL.clone().scale(.0012, .008, .0012).translate(0, .007, 0), '#6ea04a'], [oval(-.005, .003, 0, .006, .0015, .0035, .5), '#7fb35a'], [oval(.005, .003, .002, .006, .0015, .0035, -.5), '#7fb35a'])
  const g = batch(e); g.name = 'hanaGroundFlower'; g.position.set(0, 0, .062); g.visible = false; return g
}
function butterfly() { // the one she tries to catch: two round wings hinged on a little body (children[0] / [1] flap)
  const wingM = cel('#9fd3f0').clone(); wingM.side = THREE.DoubleSide
  const spot = cel('#f7f2e4').clone(); spot.side = THREE.DoubleSide
  const g = new THREE.Group(); g.name = 'hanaButterfly'; g.visible = false; g.scale.setScalar(BUTTERFLY_SPAN / .062)
  for (const sd of [1, -1]) { const hinge = new THREE.Group()
    const w = new THREE.Mesh(new THREE.CircleGeometry(.016, 10), wingM); w.position.set(sd * .015, 0, 0); w.rotation.x = -Math.PI / 2; w.scale.set(1, 1.25, 1)
    const d = new THREE.Mesh(new THREE.CircleGeometry(.0055, 8), spot); d.position.set(sd * .017, .0005, -.003); d.rotation.x = -Math.PI / 2
    hinge.add(w, d); g.add(hinge) }
  g.add(new THREE.Mesh(BALL, cel('#4a3a32')).translateY(0)); g.children[2].scale.set(.0028, .0028, .013)
  return g
}
function attachLook(root,refine) {
  const made=[]
  const add=(bone,group,shift=0)=>{if(!bone){group.traverse(o=>{if(o.isMesh)o.geometry.dispose()});return} group.position.y+=shift;bone.add(group);made.push(group)}
  const hips=root.getObjectByName('hips'),chest=root.getObjectByName('chest')
  const dr=dress(); dr.name='hanaDress'; add(hips,dr, S.hipY-(hips?.userData.rest.y??S.hipY))
  add(chest,collar(), -(chest?.userData.rest.y??0))
  const head=root.getObjectByName('head')
  if(head) add(head,hatFlower(head,refine))
  add(root.getObjectByName('foR'),handFlower()); add(root.getObjectByName('foL'),basket())
  const rb=root.getObjectByName('root'); if(rb?.parent) { add(rb.parent,groundFlower()); add(rb.parent,butterfly()) }
  for(const d of [-1,1]){
    const k=d<0?'L':'R'
    add(root.getObjectByName('sh'+k+'n'),sock(d))
    add(root.getObjectByName('ft'+k),maryJane(d))
  }
  return ()=>made.forEach(g=>{g.removeFromParent();g.traverse(o=>{if(o.isMesh)o.geometry.dispose()})})
}

const shape={cheek:[0,-.027,.014,.048,.0305,.035,.016],midface:MIDFACE}
const refined={...HANA,body:{...HANA.body,...shape,armA:.39,arm:1.32},
  outfit:{...HANA.outfit,separateSleeves:true},
  ext:{...HANA.ext,Hair:props=><HanaHair {...props} refine/>,Face:makeFace({
    kind:'hana',shape,fy0:-.062,eyeS:1.115,blush:.78,blushAt:{dx:.004,dy:-.003,dr:1.08},
    featOff:{...childEyes,eyeDx:.0027,eyeDy:.0013,browDy:.0011,arch:true,brow:{color:'#ae5b50',span:.89},
      nose:.0009,mouth:.0036,mouthW:1.30,mouthH:1.35,irisWidth:.76,linerWing:true,outerWhite:1.065,linerDown:.05}
  })}}
export function ChibiHana({st,scale=.8,res=52}) {
  const ref=useRef()
  useLayoutEffect(()=>attachLook(ref.current,st.batch?.refine),[st.batch?.refine])
  return <group ref={ref}><Character cfg={st.batch?.refine?refined:HANA} st={st} scale={scale} res={st.batch?.refine && res===44?54:res}/></group>
}
export default ChibiHana
