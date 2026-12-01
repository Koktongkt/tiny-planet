// Daikichi, the noodle cook. Local +Z is the front of the character.
import React from 'react'
import * as THREE from 'three'
import { Character, M, Merge, cel, spec } from '../../GhibliPerson.jsx'
import { CHEEK, MIDFACE, makeFace, makeHeadSDF } from './castFace.jsx'

const skin = '#f3bf98', hair = '#39281f', cream = '#fff1dd', sash = '#b43a29'
const charcoal = '#473b35', sole = '#372b25', fold = '#e2d1b9'
const CHIN = [-.052, .008, .044, .014, .038, .012] // KT: step B (A: [-.050, .008, .042, .012, .036, .012], C: [-.054, .008, .046, .016, .040, .012])
// rounded meat on both jaws, below the ears (a mirrored pair, 7th value = x)
const JAW = [-.042, .000, .020, .016, .028, .012, .030] // KT: ladder step 1 (2: rx .023; 3: rx .026; 4: rx .030, ry .018, rz .030)
const JAW_ON = true // KT comparing chin B alone (false) against chin B + jaw step 1 (true)
const HEAD_UP = .0114 // lifts the head by the chin's extra drop (B .007 head frame x 1.17 x head 1.39), so the chin rests on the collar (C: .0179)
const head = { headS: [1.02, .99, .98], cheek: [...CHEEK.slice(0, 3), .055, .033, .038, .015],
  // fuller jaw to chin, added downwards and no wider than the jaw (KT)
  lumps: JAW_ON ? [CHIN, JAW] : [CHIN], midface: MIDFACE }
const headDistance = makeHeadSDF(head)
function faceZ(x, y) {
  let z = .085
  while (z > 0 && headDistance(x, y, z) > 0) z -= .0003
  return z
}
// The point on the head surface at height y, angle a from the front (towards +x).
function surface(a, y, lift = 0) {
  let r = .09
  while (r > 0 && headDistance(r * Math.sin(a), y, r * Math.cos(a)) > 0) r -= .0003
  r += lift
  return [r * Math.sin(a), y, r * Math.cos(a)]
}
const ball = new THREE.SphereGeometry(1, 24, 16)
function Oval({ color, ...props }) {
  return <M geo={ball} mat={cel(color)} {...props} />
}
const lathe = points => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 48)
const tube = (points, radius) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 28, radius, 6, false)

// Cross sections run from hem to crown. The cloth sits high above the brows
// and slopes down towards the knot at the back, as in the profile drawing.
function headSurface(rows, point) {
  const positions = [], indices = [], sides = 64
  for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) {
    positions.push(...point(i * 2 * Math.PI / sides, j / (rows - 1)))
    if (j === rows - 1) continue
    const a = j * sides + i, b = j * sides + (i + 1) % sides
    indices.push(a, b, a + sides, b, b + sides, a + sides)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices); geo.computeVertexNormals()
  return geo
}
const cap = headSurface(24, (a, t) => {
  const front = Math.cos(a), bottom = -.65 + .94 * front - .26 * Math.exp(-((Math.abs(front - .26) / .18) ** 2))
  const elevation = bottom + (Math.PI / 2 - bottom) * t, r = Math.cos(elevation)
  const puff = 1 + .085 * Math.max(0, Math.sin(elevation) - .25) / .75
  return [.063 * puff * r * Math.sin(a), .004 + .064 * Math.sin(elevation), -.004 + .059 * puff * r * front]
})
function bandPoint(a, t) {
  const f = Math.cos(a), radius = .0643 - .0034 * t + .0014 * Math.sin(t * Math.PI)
  return [radius * Math.sin(a), -.001 + .0175 * f + t * .021, -.004 + radius * .98 * f]
}
const band = headSurface(12, bandPoint)
const bandEdge = headSurface(4, (a,t) => {
  const p = bandPoint(a, 0)
  return [p[0] * (.93+.07*t), p[1]-.0008*Math.sin(t*Math.PI), -.004+(p[2]+.004)*(.93+.07*t)]
})
const starShape = new THREE.Shape()
for (let i = 0; i < 10; i++) {
  const a = Math.PI / 2 + Math.PI * i / 5, r = i % 2 ? .0038 : .0081
  starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
}
starShape.closePath()
const star = new THREE.ExtrudeGeometry(starShape, { depth: .0004, bevelEnabled: true, bevelSegments: 2, bevelSize: .0006, bevelThickness: .0004 })
// Swept teardrop locks and folded ties each have a broad base and a bent tip.
const lock = ball.clone()
const attr = lock.attributes.position
for (let i = 0; i < attr.count; i++) {
  const y = attr.getY(i), t = (y + 1) / 2
  attr.setXYZ(i, attr.getX(i) * (1.28 - .66 * t) + 1.05 * t * t, y, attr.getZ(i) * (1 - .36 * t))
}
lock.computeVertexNormals()
const locks = [
  // front row, seen over the band: tips flick up and to his left
  [-.036,.046,.022,.022,.0171,.022,.45], [-.008,.053,.023,.025,.0189,.023,-.15],
  [.022,.05,.02,.024,.018,.022,-.7], [.045,.039,.01,.017,.0153,.02,-1.05],
  // crown and back: a tousled mop
  [-.05,.034,-.004,.017,.0171,.02,.95], [-.024,.058,-.006,.024,.0207,.025,.3],
  [.006,.062,-.01,.025,.0207,.025,-.35], [.03,.054,-.016,.023,.0198,.023,-.85],
  [-.03,.042,-.036,.02,.0198,.02,.7], [.024,.042,-.038,.02,.0198,.02,-.7],
]
// Bevelled folded cloth, broad at the hem and gathered where it enters the knot.
const clothShape = new THREE.Shape()
clothShape.moveTo(-.003,0)
clothShape.quadraticCurveTo(-.007,-.012,-.008,-.024)
clothShape.quadraticCurveTo(-.004,-.027,.006,-.026)
clothShape.quadraticCurveTo(.008,-.024,.007,-.020)
clothShape.quadraticCurveTo(.006,-.007,.003,0)
clothShape.closePath()
const tie = new THREE.ExtrudeGeometry(clothShape, {depth:.003, bevelThickness:.0014, bevelSize:.0015, bevelSegments:3})
function Headwear({ set }) {
  return <group ref={set('hair')}><Merge>
    <M geo={cap} mat={cel(hair)} />
    {locks.map(([x,y,z,w,h,d,tilt], i) => <M key={i} geo={lock} mat={cel(hair)} outline={false} position={[x,y,z]} rotation={[0,0,tilt]} scale={[w,h,d]} />)}
    <M geo={band} mat={cel(cream)} />
    <M geo={bandEdge} mat={cel(cream)} outline={false} />
    {[-1,1].map(s => <React.Fragment key={s}>
      <M geo={star} mat={cel(charcoal)} outline={false} position={bandPoint(s*.41,.51)} rotation={[-.13,s*.41,0]} />
      <Oval color={hair} position={surface(s*1.40,-.0145,-.0035)} rotation={[0,s*1.40,s*.04]} scale={[.0120,.0215,.0045]} outline={false} />
      <Oval color={cream} position={[s*.021,-.004,-.076]} rotation={[.12,s*.55,s*.20]} scale={[.023,.0145,.009]} />
      <Oval color={skin} position={[s*.058,-.029,-.001]} rotation={[0,s*.3,0]} scale={[.012,.015,.010]} />
      <Oval color="#e6a177" outline={false} position={[s*.064,-.029,.005]} scale={[.0055,.009,.004]} />
      <Oval color={hair} position={[s*.012,-.034,faceZ(.009,-.034)+.001]} rotation={[0,s*.13,-s*.25]} scale={[.0145,.008,.0078]} outline={false} />
      <M geo={tie} mat={cel(cream)} position={[s*.004,-.013,-.068]} rotation={[.22,0,s*.34]} scale={[1.25,1.3,1.7]} />
    </React.Fragment>)}
    <Oval color={cream} position={[0,-.008,-.070]} scale={[.0085,.0095,.0075]} />
    <Oval color="#f2aa76" outline={false} position={[0,-.026,faceZ(0,-.026)+.003]} scale={[.010,.007,.0075]} />
  </Merge></group>
}

// A cone: the coat widens from the chest to the hem (KT), with a soft belly in front.
const CONE = .005 // extra hem width over the cone: KT comparing step 0 and step 1 (2 .010, 3 .015, 4 .020); the arms spread with it (armA)
const coatKeys = [[.001,-.108],[.101,-.108],[.105,-.105],[.104,-.075],[.099,-.040],[.092,-.006],[.081,.027],[.078,.052],[.066,.064],[.050,.071],[.028,.077],[.001,.079]]
  .map(([r, y]) => [r > .002 ? r + CONE * Math.max(0, Math.min(1, (.027 - y) / .132)) ** 1.3 : r, y])
// Resampled every few mm down the side so the belly curve stays smooth in profile.
const coatProfile = coatKeys.flatMap(([r0, y0], i) => {
  const next = coatKeys[i + 1]
  if (!next || i < 2 || i > 5) return [[r0, y0]]
  const [r1, y1] = next, n = Math.ceil((y1 - y0) / .004)
  return Array.from({ length: n }, (_, k) => { const t = k / n, e = t * t * (3 - 2 * t) * .35 + t * .65; return [r0 + (r1 - r0) * e, y0 + (y1 - y0) * t] })
})
const DEPTH = .81 // front-to-back depth of the coat against its width
const BELLY = [.011, -.054, .048] // [bulge, centre y, spread]: a soft curve in profile (KT)
const belly = y => BELLY[0] * Math.exp(-(((y - BELLY[1]) / BELLY[2]) ** 2))
// squash to the coat's depth and push the front out over the belly (strongest at the centre line)
function shapeCoat(geo) {
  const a = geo.attributes.position
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i), r = Math.hypot(x, z), f = z > 0 && r > 1e-4 ? (z / r) ** 1.2 : 0
    a.setZ(i, .004 + DEPTH * z + belly(y) * f)
  }
  geo.computeVertexNormals()
  return geo
}
const coat = shapeCoat(lathe(coatProfile))
function coatRadius(y) {
  const i = coatProfile.findIndex((p, i) => i >= 2 && p[1] >= y)
  const [r0,y0] = coatProfile[i-1], [r1,y1] = coatProfile[i]
  return r0 + (r1-r0)*(y-y0)/(y1-y0)
}
function coatPoint(x, y, lift = .001) {
  const r = coatRadius(y), z = Math.sqrt(r*r - x*x)
  return [x, y, .004 + lift + DEPTH*z + belly(y) * (z / r) ** 1.2]
}
const placket = tube([[-.039,-.104],[-.038,-.042],[-.036,.011],[-.032,.047],[-.008,.054],[.017,.058]].map(([x,y])=>coatPoint(x,y)),.00095)
const belt = shapeCoat(lathe([-.065,-.064,-.051,-.048,-.048].map((y, i) => [coatRadius(y) + [.0,.004,.004,.003,-.002][i], y])))
const collar = lathe([[.045,.064],[.047,.070],[.032,.084],[.023,.084]])
function Coat() {
  const knot = coatPoint(0, -.0575, .006)
  return <>
    <M geo={coat} mat={cel(cream)} />
    <M geo={collar} mat={cel(cream)} scale={[1,1,.93]} />
    <M geo={placket} mat={cel(fold)} outline={false} />
    {[-1,1].map(s => <React.Fragment key={s}>
      {[.037,.005,-.029].map(y => <Oval key={y} color={charcoal} position={coatPoint(s*.025,y)} scale={[.006,.006,.0035]} outline={false} />)}
      <M geo={tie} mat={cel(sash)} position={coatPoint(s*.003,-.061,.003)} rotation={[.16,0,s*.27]} scale={[1.15,1.55,1]} />
    </React.Fragment>)}
    <M geo={belt} mat={cel(sash)} />
    <Oval color={sash} position={knot} scale={[.0105,.0095,.0065]} />
  </>
}
const sleeve = lathe([[.024,-.083],[.0305,-.0825],[.0325,-.077],[.0322,-.067],[.0300,-.0645],[.0255,-.0625],[.0262,-.060],[.027,-.044],[.029,-.019],[.026,.001],[.018,.007],[.001,.010]])
const outsole = lathe([[.001,-.014],[.032,-.014],[.035,-.012],[.035,-.006],[.032,-.004],[.001,-.004]])
const strap = tube([[-.030,-.003,.015],[-.023,.005,.020],[-.009,.013,.023],[.004,.014,.025],[.020,.010,.020],[.031,-.003,.013]],.0048)
function Sandal() {
  return <group position={[0,-.019,.008]}>
    <M geo={outsole} mat={cel(sole)} scale={[1,1,1.35]} />
    <M geo={strap} mat={cel(sole)} outline={false}/>
    {[-2,-1,0,1,2].map(i => <Oval key={i} color={skin} outline={false} position={[i*.010,-.001,.032-.0012*i*i]} scale={[.0061,.007,.008]} />)}
  </group>
}
const body = { ...head, headUp:HEAD_UP, H:.92, head:1.39, torso:1.10, girth:1.27, leg:.94, legR:1.52, legRs:[1,1.08,1.3], legX:1.12,
  arm:1.36, shX:1.34, armA:.29 + CONE * 8, armR:[1.35,1.38,1.32], hand:1.15, foot:1.21, bootW:1.36, bootL:1.13, soleY:.006 }
const skeleton = spec(body)
const cfg = {
  name:'cook', age:'adult', body, hair:{ style:'chibi', c:hair }, face:{},
  outfit:{ type:'jacket', skin, top:cream, bottom:charcoal, acc:cream, shoe:skin, bare:true, legHem:.033, shoeY:.020,
    sleeve:'short', faceFlat:1, skinEll:[0,skeleton.headC.y,skeleton.headC.z,.108,.103,.110] },
  ext:{ Hair:Headwear, Coat, Boot:Sandal, sleeveGeo:sleeve,
    Face:makeFace({ kind:'daikichi', shape:head, fy0:-.058, eyeS:.76, blush:.70, featOff:{mouth:.008, mouthW:1.48, mouthH:1.18, brow:{width:.0075,color:hair}, linerDown:.2, glint:.45} }) },
  walk:{ rate:7.1, stride:.43, knee:.49, bounce:.006, smooth:true, arm:.23, sway:.055, idle:'look' },
}
export function ChibiDaikichi({st,scale=1,res=52}) {
  return <Character cfg={cfg} st={st} scale={scale} res={res} />
}
