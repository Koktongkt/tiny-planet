import {GuestCup,drinkTea} from './TeaGuest.jsx'
import React, {useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import * as THREE from 'three'
import { Character, cel, M, Merge, spec, coreSDF, mkOutline } from '../../GhibliPerson.jsx'
import { makeHeadSDF, makeFace } from './castFace.jsx'
import { helmetGeo, sm, tagAW, makeHairMat, makeHairInk } from './castHair.js'

const ball = new THREE.SphereGeometry(1, 28, 20)
const lathe = (points, angle = Math.PI * 2, start = 0) => new THREE.LatheGeometry(
  points.map(([radius, y]) => new THREE.Vector2(radius, y)), 60, start, angle)
function Piece({ geo = ball, color, ...props }) {
  return <M geo={geo} mat={cel(color)} {...props}/>
}
const hairColor = '#392a24', straw = '#daa657', mustard = '#e4aa42'
// Shared by the body bake, projected features, stubble and hairline.
const tetsuoShape = {
  headS:[.995,1.015,1.0],
  // The upper cheek carries the width. A shallow chin pad blends into its lower arc.
  cheek:[0,-.022,.006,.0525,.034,.035,.012],
  chin:[-.042,.010,.036,.015,.029,.012],
  // Carry the upper cheeks forward into the bridge and upper lip at oblique angles.
  midface:[
    [-.0215,.033,.038,.021,.023,.009],
    [-.020,.046,.012,.015,.012,.006],
    [-.026,.049,.009,.006,.012,.004],
    [-.037,.031,.031,.017,.024,.008],
  ],
}
const sachiShape = {
  headS:[.916,1.065,1.0],
  cheek:[0,-.028,.008,.0485,.026,.0345,.010,.029],
  chin:[-.040,.013,.029,.016,.026,.012],
  midface:[[-.025,.047,.0065,.0055,.011,.0025],[-.038,.023,.028,.018,.027,.008]],
}
const hairShell = (shape,locks) => tagAW(helmetGeo({
  headSDF:makeHeadSDF(shape), locks, baseY: a => .042 - .094 * sm(.85, 1.8, a),
  RH: [.067,.069,.065], HC: [0,.004,-.004], tuck:.95, fl:.02, flBack:.02,
  hang:.96, pole:1, front:.009, lip:.0013, tipPow:1.45, tipBand:8, grooves:true,
}), () => [0,0])
const crop = hairShell(tetsuoShape,[[-1.45,-.9,-.027,.016,.005],[-1.02,-.44,.009,.018,.008,.009],
  [-.57,-.18,.015,.017,.011,.006],[-.24,.12,.021,.012,.008,.005],[.02,.59,.010,.020,.012,.009],[.48,1.02,.012,.017,.009,.005],[.95,1.46,-.025,.023,.009],
  [-1.82,-1.46,-.041,.013,.009], [1.49,1.81,-.040,.009,.008]])
// A high off-centre part opens onto the forehead, then sweeps down to the temples.
const parted = tagAW(helmetGeo({
  headSDF:makeHeadSDF(sachiShape), locks:[],
  baseY: a => .051-.064*sm(.08,1.32,a)-.029*sm(1.36,2.22,a),
  HC:[0,.002,-.003], RH:[.064,.066,.062], tuck:.95, fl:.01, flBack:.02,
  hang:.95,pole:1,front:.004,lip:.0008,grooves:false,
}),()=>[0,0])
// A tapered lock follows a curved centre line with an oval section.
function sweptLock(points,width,depth,taper=t=>Math.pow(Math.sin(Math.PI*t),.7)) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)))
  const g=new THREE.TubeGeometry(curve,32,1,10,false), positions=g.attributes.position
  for(let i=0;i<=32;i++){
    const t=i/32, center=curve.getPointAt(t), tangent=curve.getTangentAt(t)
    const sideways=new THREE.Vector3(-tangent.y,tangent.x,0).normalize()
    const normal=new THREE.Vector3().crossVectors(tangent,sideways)
    for(let j=0;j<=10;j++){
      const a=j*Math.PI/5, r=Math.max(.012,taper(t))
      const p=center.clone().addScaledVector(sideways,-Math.cos(a)*width*r)
        .addScaledVector(normal,Math.sin(a)*depth*r)
      positions.setXYZ(i*11+j,p.x,p.y,p.z)
    }
  }
  g.computeVertexNormals()
  return g
}
// Shallow chestnut ridges follow the fringe from under the brim into the temples.
const cropLocks=[
  sweptLock([[.008,.045,.045],[-.002,.036,.054],[-.014,.026,.058],[-.023,.017,.055]],.0042,.0021),
  sweptLock([[-.020,.043,.044],[-.031,.032,.050],[-.041,.023,.049],[-.048,.012,.043]],.0045,.0022),
  sweptLock([[.037,.036,.044],[.032,.027,.053],[.024,.018,.058],[.016,.013,.057]],.0044,.0022),
  sweptLock([[.050,.028,.034],[.057,.017,.031],[.062,.001,.023],[.061,-.017,.018]],.0037,.0021),
]
// Swept overlapping panels carry the part over the crown and into the side locks.
const sweepLeft=sweptLock([[.006,.055,.033],[-.013,.047,.042],[-.031,.033,.046],[-.044,.016,.038],[-.052,.000,.031]],.009,.0038)
const sweepRight=sweptLock([[.008,.054,.033],[.023,.044,.041],[.035,.026,.048],[.047,.010,.039],[.053,-.003,.028]],.010,.0042)
const sweepLeftOuter=sweptLock([[-.014,.057,.027],[-.036,.044,.032],[-.052,.021,.028],[-.056,.002,.024],[-.056,-.009,.021]],.006,.0032)
const centralLock=sweptLock([[.008,.052,.034],[.004,.040,.048],[-.003,.028,.055],[-.005,.018,.057],[-.003,.013,.056]],.0035,.0024)
const curl=sweptLock([[-.047,.013,.035],[-.050,-.004,.032],[-.056,-.021,.030],[-.060,-.032,.032],[-.057,-.042,.035],[-.051,-.047,.034]],.0034,.0029)
const templeLock=sweptLock([[.045,.024,.032],[.053,.008,.028],[.057,-.007,.021],[.053,-.020,.025],[.051,-.026,.026]],.0038,.003)
const brim = lathe([[.056,.034],[.080,.024],[.102,.012],[.104,.013],[.101,.016],[.079,.028],[.057,.038]])
const dome = Array.from({length:25}, (_,i) => {
  const a=i*Math.PI/48
  return [.0628*Math.cos(a), .043+.056*Math.sin(a)]
})
const crown = lathe([[.061,.033], ...dome])
// Five lobes converge at the stem tucked into the hatband.
const mapleShape = new THREE.Shape()
const leafContour=[[0,0],[-.41,.07],[-.78,.43],[-.49,.39],[-.65,.87],[-.23,.57],
  [-.26,.86],[0,1.32],[.23,.84],[.20,.59],[.65,.91],[.49,.41],[.80,.47],[.46,.10]]
leafContour.forEach(([x,y],i)=>mapleShape[i?'lineTo':'moveTo'](x*.019,y*.023))
mapleShape.closePath()
const mapleLeaf=new THREE.ExtrudeGeometry(mapleShape,{depth:.0013,bevelEnabled:true,
  bevelSize:.00035,bevelThickness:.0004,bevelSegments:1})
const leafStem=sweptLock([[0,-.005,.0016],[0,.002,.0016],[0,.013,.0018],[0,.025,.0017]],
  .00065,.00045,t=>1-.78*t)
const strawRing = (r,y) => lathe([[r-.0006,y],[r,y+.0006],[r+.0006,y]])
const stitches=[strawRing(.084,.0258),strawRing(.093,.0204),strawRing(.044,.0831)]
const ribbon = lathe([[.063,.036],[.064,.039],[.063,.050],[.062,.052]])
const noSway = new Float32Array(12)
const hairFinish = makeHairMat('#dfa675', hairColor, '#624738', noSway)
const hairEdge = makeHairInk(noSway)
hairEdge.uniforms.uT.value = .0013
function HairShell({geometry}) {
  return <><mesh geometry={geometry} material={hairFinish}/><mesh geometry={geometry} material={hairEdge}/></>
}
function Ears({ skin, spread=.061 }) {
  return [-1,1].map(side => <group key={side} position={[side*spread,-.018,.002]} rotation={[0,side*.32,side*.10]}>
    <Piece color={skin} scale={[.010,.014,.009]}/>
    <Piece color={skin==='#dfa675'?'#c48a65':'#dca788'} outline={false}
      position={[side*.0062,.0008,.0042]} scale={[.0036,.0072,.0031]}/>
  </group>)
}
function TetsuoHair({ set }) {
  return <group ref={set('hair')}><Merge>
    <HairShell geometry={crop}/>
    {cropLocks.map((geo,i)=><Piece key={i} geo={geo} color="#48352b" outline={false}/>)}
    <Ears skin="#dfa675"/>
    <group rotation={[-.23,0,-.035]} position={[0,.004,-.006]}>
      <Piece geo={brim} color={straw}/><Piece geo={crown} color={straw}/>
      {stitches.map((geo,i)=><Piece key={i} geo={geo} color="#bb8e51" outline={false}/>)}
      <Piece geo={ribbon} color="#53673e" outline={false}/>
      <group position={[.054,.050,.036]} rotation={[0,.55,-.60]}>
        <Piece geo={mapleLeaf} color="#728449" outline={false}/>
        <Piece geo={leafStem} color="#b1a067" outline={false}/>
      </group>
    </group>
    <Piece color="#dfa377" position={[0,-.026,.0573]} scale={[.0052,.004,.0057]} outline={false}/>
  </Merge></group>
}
// The front edge sits back on the crown. Behind the ears, gathered fabric
// widens into two soft corners before drawing inward to the knot.
function scarfPoint(az,v) {
  const back=(1-Math.cos(az))/2, side=Math.sin(az)
  const t=.006+v*(.67+1.86*back)
  const corner=sm(.26,.67,back)*(1-sm(.76,1,back))
  const gather=sm(.57,1,v)*sm(.45,.95,back)
  const fold=.0028*Math.cos(az*10+v*1.3)*gather
  const x=(.069+fold+.013*corner*v**3)*side*Math.sin(t)*(1-.18*gather)
  const y=.004+.072*Math.cos(t)-.005*corner*v**2
  const z=-.007+(.068+fold)*Math.cos(az)*Math.sin(t)-.013*back*v*v
  return new THREE.Vector3(x,y,z)
}
function kerchiefPanel(start,end,turnUnder=false) {
  const coords=[],indices=[],around=96,rows=28
  for(let j=0;j<=rows;j++) for(let i=0;i<=around;i++){
    const az=2*Math.PI*i/around,v=start+(end-start)*j/rows
    const p=scarfPoint(az,turnUnder ? 1 : v)
    if(turnUnder) {
      const u=j/rows, side=(1-Math.cos(az))*.5
      p.x*=1-u*(.10+.13*side); p.z=(p.z+.004)*(1-u*.15)-.004
      p.y-=u*(.001+.008*Math.sin(az)**2)
    }
    if(start>0 && !turnUnder){p.x*=1.008; p.y+=.00055; p.z+=(p.z+.007)*.009}
    coords.push(p.x,p.y,p.z)
    if(i<around && j<rows){const a=j*(around+1)+i,b=a+around+1; indices.push(a,b,b+1,a,b+1,a+1)}
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}
const kerchief=kerchiefPanel(0,1), foldedEdge=kerchiefPanel(.92,1), innerFold=kerchiefPanel(0,1,true)
const scarfInk=mkOutline(false)
scarfInk.uniforms.uT.value=.0014
scarfInk.uniforms.uCol.value.set('#67432e')
const hemPath=Array.from({length:96},(_,i)=>scarfPoint(i*Math.PI/48,1))
const hemInk=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hemPath,true),96,.00055,6,true)
// Two shallow cloth ridges on each side converge behind the ear.
const scarfPleats=[-1,1].flatMap(side=>[0,1].map(lane=>{
  const track=[[.74+lane*.33,.36],[1.04+lane*.29,.53],[1.38+lane*.21,.70],
    [1.70+lane*.13,.86],[2.01+lane*.03,.98]]
  const points=track.map(([az,v])=>{
    const p=scarfPoint(az*side,v)
    p.x*=1.018;p.y+=.0005;p.z+=(p.z+.007)*.014
    return p.toArray()
  })
  return sweptLock(points,.0014,.0010)
}))
const knotTail=sweptLock([[0,0,0],[.008,.003,0],[.017,0,-.004],[.023,-.006,-.006]],.006,.0035)
function SachiHair({ set }) {
  return <group ref={set('hair')} scale={[.958,1,1]}><Merge><Ears skin="#f2c6a1" spread={.0565}/></Merge>
    <group name="sachi-hair-and-kerchief"><mesh geometry={kerchief} material={scarfInk}/><Merge><HairShell geometry={parted}/>
    <Piece geo={sweepLeft} color="#49352a" outline={false}/>
    <Piece geo={sweepRight} color="#483429" outline={false}/>
    <Piece geo={sweepLeftOuter} color="#453126" outline={false}/>
    <Piece geo={centralLock} color="#403025" outline={false}/>
    <Piece geo={curl} color="#403025" outline={false}/>
    <Piece geo={templeLock} color="#403025" outline={false}/>
    <Piece color={hairColor} position={[.033,-.038,-.048]} scale={[.027,.023,.024]}/>
    <Piece geo={kerchief} color="#edb44e" outline={false}/>
    {scarfPleats.map((geo,i)=><Piece key={i} geo={geo} color="#dfa643" outline={false}/>)}
    <Piece geo={innerFold} color="#cd933c" outline={false}/>
    <Piece geo={foldedEdge} color="#f4c164" outline={false}/>
    <Piece geo={hemInk} color="#795133" outline={false}/>
    <group position={[.045,-.023,-.064]} rotation={[0,.34,0]} scale={[1.13,1.25,1.2]}>
      <Piece color={mustard} scale={[.009,.007,.007]} outline={false}/>
      <Piece geo={knotTail} color="#e7a842" outline={false}/>
      <Piece geo={knotTail} rotation={[.6,-1.3,-.6]} color="#eeb14a" outline={false}/>
    </group>
  </Merge></group></group>
}
const SachiFace = makeFace({kind:'sachi',shape:sachiShape,eyeS:1.12,blush:.53,
  blushAt:{dx:0,dy:-.001,dr:.87},featOff:{eyeDx:.0003,eyeDy:.0011,browDy:.0025,
    brow:{color:'#5f4335',width:.0028},mouthW:1.42,mouth:.0069,nose:.0031,glint:.82,linerDown:.16}})
const TetsuoFeatures = makeFace({kind:'tetsuo',shape:tetsuoShape,eyeS:1.15,blush:.43,
  featOff:{eyeDx:.0020,eyeDy:.0012,browDy:.0002,mouth:.0047,mouthW:1.701,glint:.82},
  stubble:{top:[-.046,-.049,-.034],color:'#c29370',dark:'#825a3e'}})
const body = { head:1.42, torso:1.07, leg:1.09, arm:1.11, armA:.35, shX:1.17, armR:[1,1.08,1.06],
  girth:1.04, bellyZ:.84, hand:.98, foot:1.08, headStrict:.025, headInkScale:.74 }
const sleeve = lathe([[0,-.043],[.020,-.043],[.023,-.040],[.024,-.033],[.022,-.031],[.024,-.022],[.025,-.009],[.021,.002],[.011,.010],[0,.012]])
const rolledSleeve=lathe([[.0195,-.045],[.022,-.046],[.0244,-.043],[.0248,-.038],[.024,-.035],[.022,-.034]])
function TetsuoSleeve() {
  return <Merge><Piece geo={sleeve} color="#ad5038"/><Piece geo={rolledSleeve} color="#b96549" outline={false}/></Merge>
}
function SachiSleeve() {
  return <Merge><Piece geo={sleeve} color="#738350"/><Piece geo={rolledSleeve} color="#82935b" outline={false}/></Merge>
}
const tBody = {...body, ...tetsuoShape, H:1.04, head:1.34, torso:1.17, leg:1.27,
  shoulder:1.17, shX:1.17, shDrop:.003, chestW:1.12, girth:1.10, bellyZ:.85,
  arm:1.34, armA:.32, armR:[1.12,1.16,1.09], handL:1.35, handMask:1.37,
  legX:1.10, legR:1.12, legRs:[1.05,1.12,1.36], bootW:1.16}
const sBody = {...body, ...sachiShape, headUp:.009, neckY:.002, neckRadiusScale:.95, headInkScale:.52, H:1.0, leg:1.04, arm:1.18, armA:.34, skirt:'long', skirtFlare:1.32, shX:1.06,
  shDrop:-.003, shoulder:.96, girth:.95, chestW:.96}
const skirt = spec(sBody)
const [skirtTop,waistR,hem,hemR] = skirt.skirt
const waist = skirtTop+.016
// Both cloth layers follow the same folds. The apron hangs slightly proud
// of the dress and its bottom corners lift as the fabric wraps around the hips.
function drapedCloth(isApron, pleatAngle=null) {
  const coords=[], indices=[], cols=pleatAngle!==null?4:(isApron?44:84), rows=24
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
    const u=i/cols, v=j/rows
    const a=pleatAngle!==null ? pleatAngle+.015*v+(u-.5)*(.03+.08*(1-v))
      : isApron ? (2*u-1)*(1.06+.10*v) : 2*Math.PI*u
    const fold=Math.cos(a*10+.24*Math.sin(a*3))
    const low=hem-.004+.0018*fold+(isApron ? .026+.008*Math.pow(Math.abs(2*u-1),5) : 0)
    const y=THREE.MathUtils.lerp(low,waist+.007,v)
    const drop=THREE.MathUtils.clamp((waist+.007-y)/(waist-hem+.011),0,1)
    const radius=THREE.MathUtils.lerp(waistR+.007,hemR+.009,drop)
      +.005*(.5+.5*fold)*drop**1.25+(isApron ? .0028 : 0)+(pleatAngle!==null ? .0006 : 0)
    coords.push(radius*Math.sin(a),y,radius*.94*Math.cos(a))
    if(i<cols && j<rows) {const k=j*(cols+1)+i;indices.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)}
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}
const skirtShell=drapedCloth(false), apron=drapedCloth(true)
const pleatShadows=Array.from({length:10},(_,i)=>drapedCloth(false,(i+.32)*Math.PI/5))
const belt=lathe([[waistR+.011,waist-.001],[waistR+.012,waist+.001],[waistR+.0115,waist+.010],[waistR+.009,waist+.011]])
const apronTies=[-1,1].map(side=>sweptLock([[0,.001,0],[side*.008,-.012,-.004],
  [side*.014,-.028,-.010],[side*.018,-.049,-.018]],.0058,.0018,t=>.78+.20*Math.sin(Math.PI*t)))
// Fit flat textile pieces to the same torso surface as the painted outfit.
function clothPatch(bodySpec, corners, curvedHem=0) {
  const points=[],indices=[], n=10
  for(let j=0;j<=n;j++) for(let i=0;i<=n;i++) {
    const u=i/n,v=j/n
    const at=axis=>(1-v)*((1-u)*corners[0][axis]+u*corners[1][axis])+v*((1-u)*corners[3][axis]+u*corners[2][axis])
    const x=at(0),y=at(1)-curvedHem*(1-v)*(1-(2*u-1)**4)
    let z=.105
    while (z>0 && coreSDF(bodySpec,x,y,z)>0) z-=.0005
    points.push(x,y,z+.002)
    if(i<n && j<n) {const a=j*(n+1)+i;indices.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals()
  return g
}
const suspenders = [-1,1].map(side=>clothPatch(skirt,[
  [side*.035-.004,waist+.004],[side*.035+.004,waist+.004],
  [side*.034+.004,skirt.shY+.008],[side*.034-.004,skirt.shY+.008]]))
const farmer = spec(tBody)
const bibY = farmer.chestY-.006
const bibPocket=clothPatch(farmer,[[-.024,bibY-.030],[.024,bibY-.030],[.024,bibY-.006],[-.024,bibY-.006]],.004)
const bucklePath=new THREE.CatmullRomCurve3([
  [-.006,.003],[-.005,.005],[.005,.005],[.006,.003],[.006,-.003],
  [.005,-.005],[-.005,-.005],[-.006,-.003],
].map(([x,y])=>new THREE.Vector3(x,y,0)),true)
const buckle=new THREE.TubeGeometry(bucklePath,32,.0015,6,true)
const collars = [-1,1].map(side=>clothPatch(farmer,[
  [side*.023-.001,farmer.shY-.015],[side*.023+.001,farmer.shY-.015],
  [side*.016+.014,farmer.shY+.005],[side*.016-.014,farmer.shY+.005]]))
function ShirtCollar() {
  return <group position={[0,-(farmer.bellyY+farmer.chestY)/2,0]}>
    <Piece geo={bibPocket} color="#4e6583" outline={false} position={[0,0,.0009]}/>
    {[-1,1].map(side=><group key={side} position={[side*.042,bibY+.010,farmer.chest[1].z*.99+farmer.chest[0].z]}>
      <Piece geo={buckle} color="#c39c60" outline={false}/>
    </group>)}
    {collars.map((geo,i)=><Piece key={i} geo={geo} color="#b86447" outline={false}/>)}
  </group>
}
function WorkBoot() {
  return <group>
    <Piece color="#7e5033" scale={[.023,.017,.035]} position={[0,-.018,.012]}/>
    <Piece color="#543d2e" scale={[.0235,.005,.035]} position={[0,-.029,.012]} outline={false}/>
    {[0,1,2].map(i=><Piece key={i} color="#c39a67" position={[0,-.0004-i*.002,.017+i*.006]}
      scale={[.011,.0015,.0015]} rotation={[0,0,(i%2-.5)*.24]} outline={false}/>)}
  </group>
}
function BlouseStraps() {
  return <group position={[0,-(skirt.bellyY+skirt.chestY)/2,0]} scale={[1,1,.98]}>
    {suspenders.map((geo,i)=><Piece key={i} geo={geo} color="#815536" position={[0,0,.002]} outline={false}/>)}
  </group>
}
function Apron({hipsY}) {
  return <group position={[0,-hipsY,0]}>
    <Piece geo={skirtShell} color="#714d36"/>
    {pleatShadows.map((geo,i)=><Piece key={i} geo={geo} color="#674831" outline={false}/>)}
    <Piece geo={apron} color="#ab724b"/>
    <Piece geo={belt} color="#915e3d" scale={[1,1,.96]}/>
    <group position={[0,waist+.004,-(waistR+.015)]}>
      {[-1,1].map(side=><Piece key={side} color="#a66d46" position={[side*.010,0,0]}
        scale={[.012,.007,.004]} rotation={[0,0,side*.44]} outline={false}/>)}
      <Piece color="#89593a" scale={[.005,.006,.005]} outline={false}/>
      {apronTies.map((geo,i)=><Piece key={i} geo={geo} color="#9d6742" outline={false}/>)}
    </group>
  </group>
}
const handle = new THREE.CylinderGeometry(.004,.005,.16,12)
const blade = new THREE.BoxGeometry(.046,.045,.005)
export function FieldHoe() {
  return <Merge><Piece geo={handle} color="#96643e"/><Piece geo={blade} position={[0,-.089,.01]} rotation={[-.6,0,0]} color="#766f67"/></Merge>
}
const basket = lathe([[0,-.023],[.026,-.023],[.034,-.013],[.04,.009],[.038,.013],[.034,.009],[.030,-.010],[0,-.015]])
export function HarvestBasket() {
  return <Merge><Piece geo={basket} color="#b47b44"/>
    {[-.013,-.004,.006,.012].map((y,i)=><Piece key={y} geo={lathe([[.034+i*.0023,y],[.035+i*.0023,y+.002]])} color="#d49c5b" outline={false}/>)}
    {[-1,0,1].map((d,i)=><group key={d} position={[d*.017,.012,(i%2)*.009]} rotation={[.18,0,-d*.32]}>
      <Piece color={i===1?'#f0ddaf':'#dc802e'} outline={false} scale={[.008,.018,.008]}/>
      {[-1,1].map(k=><Piece key={k} color="#678441" outline={false} position={[k*.004,.023,0]} scale={[.005,.014,.003]} rotation={[0,0,-k*.42]}/>)}
    </group>)}</Merge>
}
const riceStem=new THREE.CylinderGeometry(.0011,.0013,.054,5)
function RiceSheaf(){
  return <>{[-1,0,1].map((d)=><group key={d} rotation={[.08*d,0,d*.16]} position={[d*.003,0,0]}>
    <Piece geo={riceStem} color="#aa9548" outline={false}/>
    <Piece color="#dfba60" position={[.003,.029,0]} rotation={[0,0,-.66]} scale={[.003,.010,.003]} outline={false}/>
  </group>)}</>
}
function FarmHand({st}){
  const hoe=useRef(),sheaf=useRef(),chest=useRef(),target=useRef(new THREE.Vector3())
  useFrame(()=>{
    hoe.current.visible=st.act==='hoe' && st.actW>.15
    sheaf.current.visible=st.act==='harvest' && st.farmTime>1.55 && st.farmTime<4.65
    if(!sheaf.current.visible)return
    if(!chest.current){
      let joint=sheaf.current.parent
      while(joint && joint.name!=='chest')joint=joint.parent
      chest.current=joint
    }
    if(chest.current){
      const release=THREE.MathUtils.smoothstep(st.farmTime,3.70,4.65)
      const p=target.current.set(.003,.017,-.066)
      chest.current.localToWorld(p)
      sheaf.current.parent.worldToLocal(p)
      sheaf.current.position.copy(p).multiplyScalar(release)
      sheaf.current.position.y+=.013*Math.sin(Math.PI*release)
    }
  })
  return <><group ref={hoe} visible={false} rotation={[.55,0,0]} position={[0,-.048,.012]} scale={1.45}><FieldHoe/></group>
    <group ref={sheaf} visible={false}><Merge><RiceSheaf/></Merge></group></>
}
function BackBasket(){
  return <><group position={[0,-.010,-.067]} rotation={[-.12,0,0]} scale={[1.18,1.55,.94]}>
    <Piece geo={basket} color="#a97240"/>
    {basketRings.map((geo,i)=><Piece key={i} geo={geo} color="#ce9b60" outline={false}/>)}
    <group position={[0,.019,0]} rotation={[0,0,-.29]}><RiceSheaf/></group>
  </group>{[-1,1].map(side=><mesh key={side} geometry={strapLoop} material={cel('#91603c')}
    position={[side*.031,.001,-.006]} rotation={[0,Math.PI/2,0]} scale={[.92,1.15,1]}/>)}</>
}
const basketRings=[-.015,-.008,0,.009].map((y,i)=>lathe([[.033+i*.0024,y],[.034+i*.0024,y+.0018]]))
const strapLoop=new THREE.TorusGeometry(.045,.0023,6,32)
function FarmerShirt(){return <><ShirtCollar/><BackBasket/></>}
function FarmerBlouse(){return <><BlouseStraps/><BackBasket/></>}
function farmerPose(sachi){
  return (act,B,mix,st)=>{
    const t=st.farmTime||0
    if(act==='inspectBund' || act==='checkWater'){
      const water=act==='checkWater', ease=THREE.MathUtils.smoothstep
      const crouch=ease(t,.35,1.8)*(1-ease(t,4.45,5.8))
      const test=ease(t,1.8,2.5)*(1-ease(t,3.6,4.35))
      const scan=Math.sin(t*1.45)*crouch
      const lead=sachi?'L':'R', brace=sachi?'R':'L'
      mix(B.root,'x',.19*crouch);mix(B.chest,'x',(water?.48:.69)*crouch)
      mix(B.head,'x',.37*crouch+(water?.11*Math.cos(t*2)*test:0))
      mix(B.head,'y',(water?.09:.42)*scan)
      for(const side of ['L','R']){
        mix(B['th'+side],'x',-.90*crouch);mix(B['sh'+side+'n'],'x',1.18*crouch)
      }
      B.root.position.y-=.053*crouch*(st.actW??1)
      mix(B['up'+brace],'x',-.40*crouch);mix(B['fo'+brace],'x',-.57*crouch)
      // Sight along the gauge, or press and release the earthen crest twice.
      mix(B['up'+lead],'x',-(water?.97:.57)*crouch)
      mix(B['fo'+lead],'x',water?-.74*crouch+.24*test:-.32*crouch+.23*Math.sin(t*6)*test)
      return true
    }
    if(act==='repairScarecrow'){
      const ease=THREE.MathUtils.smoothstep
      const brace=ease(t,.9,1.9)*(1-ease(t,4.9,5.8))
      const pull=ease(t,2.2,3)*(1-ease(t,3.4,4.0))
      const inspect=1-ease(t,.65,1.5)
      mix(B.head,'z',.22*inspect);mix(B.head,'x',.16*brace+.12*Math.sin(t*6)*ease(t,5.8,6.2))
      mix(B.chest,'x',.27*brace);mix(B.chest,'y',.13*pull)
      mix(B.upL,'x',-1.13*brace);mix(B.foL,'x',-.52*brace)
      mix(B.upR,'x',-1.32*brace+.35*pull);mix(B.foR,'x',-.60*brace-.44*pull)
      mix(B.foR,'z',.14*brace*Math.sin(t*9));return true
    }
    if(act==='hoe'){
      // A slower lift, a short downstroke, then pull the blade back through the soil.
      const phase=(t%2.7)/2.7
      const lift=THREE.MathUtils.smoothstep(phase,0,.42)*(1-THREE.MathUtils.smoothstep(phase,.42,.60))
      const push=1-lift
      mix(B.root,'x',.18*push);mix(B.chest,'x',.46*push);mix(B.head,'x',.16*push)
      for(const k of ['L','R']){
        mix(B['up'+k],'x',-.62-1.12*lift);mix(B['fo'+k],'x',-.34-.64*lift)
        mix(B['up'+k],'z',k==='L'?-.30:.12)
        mix(B['th'+k],'x',-.38*push);mix(B['sh'+k+'n'],'x',.50*push)
      }
      B.root.position.y-=.025*push*(st.actW??1)
      return true
    }
    if(act==='hatTip' || act==='farmWave'){
      const tip=act==='hatTip'
      mix(B.upR,'z',tip?1.02:1.32);mix(B.upR,'x',-.80)
      mix(B.foR,'x',tip?-1.82:-1.40);mix(B.foR,'z',tip?.30:.28*Math.sin(t*8))
      mix(B.head,'x',tip?.18:.04);mix(B.head,'z',tip?.05:-.10)
      return true
    }
    if(act!=='harvest' && act!=='inspectRice')return false
    const smooth=THREE.MathUtils.smoothstep
    const reach=smooth(t,0,.9)*(1-smooth(t,1.8,2.8))
    const deposit=act==='harvest'?smooth(t,2.6,3.7)*(1-smooth(t,4.3,5.2)):0
    const tap=sachi && act==='harvest'?Math.sin(t*15)*smooth(t,1.6,2)*(1-smooth(t,2.5,2.8)):0
    B.root.position.y-=.045*reach*(st.actW??1)
    mix(B.root,'x',.24*reach);mix(B.chest,'x',.64*reach);mix(B.chest,'y',.29*deposit)
    mix(B.head,'x',.25*reach);mix(B.head,'y',.34*deposit)
    for(const k of ['L','R']){
      const right=k==='R'
      mix(B['th'+k],'x',-.68*reach);mix(B['sh'+k+'n'],'x',.92*reach)
      mix(B['up'+k],'x',-.68*reach-(right?2.50:.25)*deposit)
      mix(B['up'+k],'z',(right?.24:-.24)*reach+(right?.75:0)*deposit)
      mix(B['fo'+k],'x',-.42*reach-(right?1.48:.3)*deposit+.17*tap)
    }
    return true
  }
}
function carryBasket(B,st){
  if(st.teaGuest){drinkTea(B,st);return}
  const lift=(st.move||0)*(1-(st.actW||0))
  // Occasionally hook a thumb under a strap while the other arm keeps swinging.
  const grip=lift*THREE.MathUtils.smoothstep(Math.sin((st.t||0)*.63),.3,.82)
  B.upL.rotation.x-=.46*grip
  B.foL.rotation.x-=1.52*grip
}
export const TETSUO = {name:'Tetsuo',age:'adult',body:tBody,hair:{style:'chibi',c:hairColor},
  outfit:{type:'overalls',skin:'#dfa675',top:'#ad5038',bottom:'#405674',shoe:'#785136',shoeY:.047,
    flatTurnup:true,acc2:'#798aa0',sleeve:'short',bibW:.042,bibDrop:-.016,waistUp:.011,seams:true,backPockets:true},
  ext:{life:carryBasket,act:farmerPose(false),HandR:FarmHand,Hair:TetsuoHair,Boot:WorkBoot,Coat:FarmerShirt,Sleeve:TetsuoSleeve,Face:TetsuoFeatures}}
function PlanterHand({st}){return <><FarmHand st={st}/><GuestCup st={st}/></>}
export const SACHI = {name:'Sachi',age:'adult',body:sBody,hair:{style:'chibi',c:hairColor},scarf:mustard,
  outfit:{type:'shirt',skin:'#f2c6a1',top:'#738350',bottom:'#704832',bare:true,legHem:hem,shoe:'#714b37',shoeY:.031,sleeve:'short'},
  ext:{life:carryBasket,act:farmerPose(true),HandR:PlanterHand,Hair:SachiHair,Face:SachiFace,Sleeve:SachiSleeve,Coat:FarmerBlouse,HipCloth:Apron,ring:.88,knot:[-.011,.003,.014,.80]}}
export function Tetsuo(props) { return <Character cfg={TETSUO} res={100} {...props}/> }
export function Sachi(props) { return <Character cfg={SACHI} res={100} {...props}/> }
