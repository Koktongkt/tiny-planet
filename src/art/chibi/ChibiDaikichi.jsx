// Daikichi, the noodle cook. Local +Z is the front of the character.
import React from 'react'
import * as THREE from 'three'
import { Character, M, Merge, cel, spec } from '../../GhibliPerson.jsx'
import { CHEEK, MIDFACE, makeFace, makeHeadSDF } from './castFace.jsx'

const skin = '#f3bf98', hair = '#39281f', cream = '#fff1dd', sash = '#b43a29'
const charcoal = '#473b35', sole = '#372b25', fold = '#e2d1b9'
const head = { headS: [1.02, .99, .98], cheek: [...CHEEK.slice(0, 3), .055, .033, .038, .015], midface: MIDFACE }
const headDistance = makeHeadSDF(head)
function faceZ(x, y) {
  let z = .085
  while (z > 0 && headDistance(x, y, z) > 0) z -= .0003
  return z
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
  return [.063 * r * Math.sin(a), .004 + .059 * Math.sin(elevation), -.004 + .059 * r * front]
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
  attr.setXYZ(i, attr.getX(i) * (1.28 - .83 * t) + 1.22 * t * t, y, attr.getZ(i) * (1 - .5 * t))
}
lock.computeVertexNormals()
const locks = [
  [-.030,.046,.013,.018,.025,.024,.02], [-.009,.047,.008,.023,.028,.028,-.68],
  [.026,.041,.001,.027,.028,.026,-.96], [-.044,.032,-.006,.017,.022,.022,.74],
  [-.020,.035,-.031,.022,.023,.020,.55], [.024,.034,-.033,.022,.023,.020,-.68],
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
      <Oval color={hair} position={[s*.054,-.012,.020]} rotation={[-.18,0,s*.09]} scale={[.0068,.015,.009]} outline={false} />
      <Oval color={skin} position={[s*.058,-.029,-.001]} rotation={[0,s*.3,0]} scale={[.012,.015,.010]} />
      <Oval color="#e6a177" outline={false} position={[s*.064,-.029,.005]} scale={[.0055,.009,.004]} />
      <Oval color={hair} position={[s*.012,-.034,faceZ(.009,-.034)+.001]} rotation={[0,s*.13,-s*.25]} scale={[.0145,.008,.0078]} outline={false} />
      <M geo={tie} mat={cel(cream)} position={[s*.003,-.015,-.067]} rotation={[.29,0,s*.56]} scale={[1.2,1,.9]} />
    </React.Fragment>)}
    <Oval color={cream} position={[0,-.014,-.064]} scale={[.011,.010,.009]} />
    <Oval color="#f2aa76" outline={false} position={[0,-.026,faceZ(0,-.026)+.003]} scale={[.010,.007,.0075]} />
  </Merge></group>
}

const coatProfile = [[.001,-.108],[.095,-.108],[.099,-.105],[.098,-.075],[.095,-.040],[.091,-.006],[.081,.027],[.078,.052],[.066,.064],[.050,.071],[.028,.077],[.001,.079]]
const coat = lathe(coatProfile)
function coatRadius(y) {
  const i = coatProfile.findIndex((p, i) => i >= 2 && p[1] >= y)
  const [r0,y0] = coatProfile[i-1], [r1,y1] = coatProfile[i]
  return r0 + (r1-r0)*(y-y0)/(y1-y0)
}
function coatPoint(x, y) { return [x, y, .005 + .81*Math.sqrt(coatRadius(y)**2 - x*x)] }
const placket = tube([[-.039,-.104],[-.038,-.042],[-.036,.011],[-.032,.047],[-.008,.054],[.017,.058]].map(([x,y])=>coatPoint(x,y)),.00095)
const belt = lathe([[.095,-.065],[.101,-.064],[.101,-.051],[.099,-.048],[.094,-.048]])
const collar = lathe([[.045,.064],[.047,.070],[.032,.084],[.023,.084]])
function Coat() {
  return <>
    <M geo={coat} mat={cel(cream)} scale={[1,1,.81]} position={[0,0,.004]} />
    <M geo={collar} mat={cel(cream)} scale={[1,1,.93]} />
    <M geo={placket} mat={cel(fold)} outline={false} />
    {[-1,1].map(s => <React.Fragment key={s}>
      {[.037,.005,-.029].map(y => <Oval key={y} color={charcoal} position={coatPoint(s*.025,y)} scale={[.006,.006,.0035]} outline={false} />)}
      <M geo={tie} mat={cel(sash)} position={[s*.003,-.061,.085]} rotation={[-.04,0,s*.31]} scale={[1.05,1.33,1]} />
    </React.Fragment>)}
    <M geo={belt} mat={cel(sash)} position={[0,0,.004]} scale={[1,1,.81]} />
    <Oval color={sash} position={[0,-.058,.087]} scale={[.009,.009,.006]} />
  </>
}
const sleeve = lathe([[.024,-.081],[.029,-.080],[.029,-.065],[.026,-.062],[.027,-.044],[.029,-.019],[.026,.001],[.018,.007],[.001,.010]])
const outsole = lathe([[.001,-.014],[.032,-.014],[.035,-.012],[.035,-.006],[.032,-.004],[.001,-.004]])
const strap = tube([[-.030,-.003,.015],[-.023,.005,.020],[-.009,.013,.023],[.004,.014,.025],[.020,.010,.020],[.031,-.003,.013]],.0048)
function Sandal() {
  return <group position={[0,-.019,.008]}>
    <M geo={outsole} mat={cel(sole)} scale={[1,1,1.35]} />
    <M geo={strap} mat={cel(sole)} outline={false}/>
    {[-2,-1,0,1,2].map(i => <Oval key={i} color={skin} outline={false} position={[i*.010,-.001,.032-.0012*i*i]} scale={[.0061,.007,.008]} />)}
  </group>
}
const body = { ...head, H:.92, head:1.39, torso:1.10, girth:1.27, leg:.94, legR:1.52, legRs:[1,1.08,1.3], legX:1.12,
  arm:1.36, shX:1.34, armA:.29, armR:[1.35,1.38,1.32], hand:1.15, foot:1.21, bootW:1.36, bootL:1.13, soleY:.006 }
const skeleton = spec(body)
const cfg = {
  name:'cook', age:'adult', body, hair:{ style:'chibi', c:hair }, face:{},
  outfit:{ type:'jacket', skin, top:cream, bottom:charcoal, acc:cream, shoe:skin, bare:true, legHem:.033, shoeY:.020,
    sleeve:'short', faceFlat:1, skinEll:[0,skeleton.headC.y,skeleton.headC.z,.108,.103,.110] },
  ext:{ Hair:Headwear, Coat, Boot:Sandal, sleeveGeo:sleeve,
    Face:makeFace({ kind:'daikichi', shape:head, fy0:-.058, eyeS:.76, blush:.70, featOff:{mouth:.008, mouthW:1.48, mouthH:1.18, brow:{width:.0075,color:hair}} }) },
  walk:{ rate:7.1, stride:.43, knee:.49, bounce:.006, smooth:true, arm:.23, sway:.055, idle:'look' },
}
export function ChibiDaikichi({st,scale=1,res=52}) {
  return <Character cfg={cfg} st={st} scale={scale} res={res} />
}
