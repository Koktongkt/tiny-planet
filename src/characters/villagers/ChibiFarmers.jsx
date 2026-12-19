import {FamilyProps} from './YuiActions.jsx'
import {GuestCup,drinkTea} from '../../art/chibi/TeaGuest.jsx'
import React, {useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import * as THREE from 'three'
import { Character, cel, M, Merge, spec, coreSDF, mkOutline } from '../../GhibliPerson.jsx'
import { makeHeadSDF, makeFace } from '../../art/chibi/castFace.jsx'
import { reachHand } from '../../art/chibi/cartGrip.js'
import { helmetGeo, sm, tagAW, makeHairMat, makeHairInk } from '../../art/chibi/castHair.js'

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
const fieldShape = {...tetsuoShape,
  cheek:[0,-.029,.007,.049,.030,.036,.011,.021],
  chin:[-.046,.010,.035,.014,.029,.013],
}
const fieldCrop = hairShell(fieldShape,[
  [-1.49,-.93,-.021,.016,.005],[-1.06,-.47,.015,.018,.008,.009],
  [-.67,-.12,.021,.018,.009,.007],[-.28,.31,.018,.021,.009,.009],
  [.12,.66,.020,.018,.012,.009],[.53,1.01,.016,.017,.009,.005],
  [.95,1.48,-.020,.023,.009],[-1.82,-1.46,-.041,.013,.009],[1.49,1.81,-.040,.009,.008]])
function FieldHair(props){return <TetsuoHair {...props} field/>}
function TetsuoHair({ set, secondary, field=false }) {
  const Hat=secondary?Merge:React.Fragment
  return <group ref={set('hair')}><Merge>
    <HairShell geometry={field?fieldCrop:crop}/>
    <group position-y={field?.005:0}>{cropLocks.map((geo,i)=><Piece key={i} geo={geo} color="#48352b" outline={false}/>)}
    </group><Ears skin="#dfa675"/>
    <group ref={secondary?set('hat'):undefined} rotation={[-.23,0,-.035]} position={[0,.004,-.006]}><Hat>
      <Piece geo={brim} color={straw}/><Piece geo={crown} color={straw}/>
      {stitches.map((geo,i)=><Piece key={i} geo={geo} color="#bb8e51" outline={false}/>)}
      <Piece geo={ribbon} color="#53673e" outline={false}/>
      <group position={[.054,.050,.036]} rotation={[0,.55,-.60]}>
        {field?<>{[-.72,.25,1.08].map((a,i)=><group key={i} rotation-z={a}>
          <Piece position={[0,.010,.002]} scale={[.0055,.013,.003]} color={i===1?'#798b37':'#64752e'}/>
        </group>)}</>:<>
        <Piece geo={mapleLeaf} color="#728449" outline={false}/>
        <Piece geo={leafStem} color="#b1a067" outline={false}/></>}
      </group>
    </Hat></group>
    <Piece color="#dfa377" position={[0,field?-.029:-.026,.0573]} scale={[.0052,.004,.0057]} outline={false}/>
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
function SachiHair({ set,secondary }) {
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
    <group ref={secondary?set('knot'):undefined} position={[.045,-.023,-.064]} rotation={[0,.34,0]} scale={[1.13,1.25,1.2]}>
      <Piece color={mustard} scale={[.009,.007,.007]} outline={false}/>
      <Piece geo={knotTail} color="#e7a842" outline={false}/>
      <Piece geo={knotTail} rotation={[.6,-1.3,-.6]} color="#eeb14a" outline={false}/>
    </group>
  </Merge></group></group>
}
const SachiFace = makeFace({kind:'sachi',shape:sachiShape,eyeS:1.12,blush:.53,
  blushAt:{dx:0,dy:-.001,dr:.87},featOff:{eyeDx:.0003,eyeDy:.0011,browDy:.0025,
    brow:{color:'#5f4335',width:.0028},mouthW:1.42,mouth:.0069,nose:.0031,glint:.82,linerDown:.16}})
const FieldFeatures = makeFace({kind:'tetsuo',shape:fieldShape,eyeS:1.10,blush:.19,
  featOff:{eyeDx:.001,eyeDy:.001,browDy:.001,mouth:.009,mouthW:2.15,glint:.82,field:true,nose:.003},
  stubble:{top:[-.051,-.051,-.032],color:'#b67e51',dark:'#693e25'}})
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
  legX:1.10, legR:1.12, legRs:[1.05,1.12,1.36], bootW:1.16,
  // A lifted forearm takes its hand along (the hips' wide falloff otherwise holds the hand back at the side).
  armStrict:true, handStrict:1.4, armK:[.014,.002]}
const sBody = {...body, ...sachiShape, headUp:.009, neckY:.002, neckRadiusScale:.95, headInkScale:.52, H:1.0, leg:1.04, arm:1.18, armA:.34, skirt:'long', skirtFlare:1.32, shX:1.06,
  shDrop:-.003, shoulder:.96, girth:.95, chestW:.96,
  // Without it the long skirt's hip weighting kept her hands at her sides whenever an arm lifted: a second hand.
  armStrict:true, handStrict:1.4, armK:[.014,.002]}
const skirt = spec(sBody)
const [skirtTop,waistR,hem,hemR] = skirt.skirt
const waist = skirtTop+.016
// Both cloth layers follow the same folds. The apron hangs slightly proud
// of the dress and its bottom corners lift as the fabric wraps around the hips.
function drapedCloth(isApron, pleatAngle=null, rounded=false) {
  const coords=[], indices=[], cols=pleatAngle!==null?4:(isApron?44:84), rows=24
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
    const u=i/cols, v=j/rows
    const a=pleatAngle!==null ? pleatAngle+.015*v+(u-.5)*(.03+.08*(1-v))
      : isApron ? (2*u-1)*(rounded ? .89+.11*v : 1.06+.10*v) : 2*Math.PI*u
    const fold=Math.cos(a*10+.24*Math.sin(a*3))
    const baseHem=hem-.004+.0018*fold+(isApron ? .026+.008*Math.pow(Math.abs(2*u-1),5) : 0)
    const low=rounded ? baseHem-.009*Math.cos(a)**2 : baseHem
    const y=THREE.MathUtils.lerp(low,waist+.007,v)
    const drop=THREE.MathUtils.clamp((waist+.007-y)/(waist-hem+.011),0,1)
    const radius=THREE.MathUtils.lerp(waistR+.007,hemR+.009,drop)
      +.005*(.5+.5*fold)*drop**1.25+(isApron ? .0028 : 0)+(pleatAngle!==null ? .0006 : 0)
    const fullness=rounded ? .008*Math.sin(Math.PI*drop*.85)-.001*drop**6 : 0
    const width=rounded ? 1-.07*drop : 1
    coords.push(width*(radius+fullness)*Math.sin(a),y,(radius+fullness)*.94*Math.cos(a))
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
function clothPatch(bodySpec, corners, curvedHem=0, side=1, clearance=.002) {
  const points=[],indices=[], n=10
  for(let j=0;j<=n;j++) for(let i=0;i<=n;i++) {
    const u=i/n,v=j/n
    const at=axis=>(1-v)*((1-u)*corners[0][axis]+u*corners[1][axis])+v*((1-u)*corners[3][axis]+u*corners[2][axis])
    const x=at(0),y=at(1)-curvedHem*(1-v)*(1-(2*u-1)**4)
    let z=.105
    while (z>0 && coreSDF(bodySpec,x,y,side*z)>0) z-=.0005
    points.push(x,y,side*(z+clearance))
    if(i<n && j<n) {const a=j*(n+1)+i;if(side>0) indices.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1); else indices.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)}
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
function Apron({hipsY, secondarySet, children, bowScale=1, beltScale=[1,1,.96], sash=belt, bowZ=-(waistR+.015), colors={}, shell=skirtShell, panel=apron, folds=pleatShadows}) {
  return <group position={[0,-hipsY,0]}>
    <Piece geo={shell} color={colors.dress ?? '#714d36'}/>
    {folds.map((geo,i)=><Piece key={i} geo={geo} color={colors.pleat ?? '#674831'} outline={false}/>)}
    <group ref={secondarySet?.('apron')} position-y={waist}><Piece position-y={-waist} geo={panel} color={colors.apron ?? '#ab724b'}/>{children}</group>
    <Piece geo={sash} color={colors.belt ?? '#915e3d'} scale={beltScale}/>
    <group scale={bowScale} position={[0,waist+.004,bowZ]}>
      {[-1,1].map(side=><Piece key={side} color={colors.loop ?? '#a66d46'} position={[side*.010,0,0]}
        scale={[.012,.007,.004]} rotation={[0,0,side*.44]} outline={false}/>)}
      <Piece color={colors.knot ?? '#89593a'} scale={[.005,.006,.005]} outline={false}/>
      {apronTies.map((geo,i)=><Piece key={i} geo={geo} color={colors.tail ?? '#9d6742'} outline={false}/>)}
    </group>
  </group>
}
const ease = THREE.MathUtils.smoothstep
const pulse = (t,a,b,c,d) => ease(t,a,b)*(1-ease(t,c,d))
const lerp = THREE.MathUtils.lerp

// ---- Tools in the hands. They are oriented each frame in the root frame (farmerLife), not by the wrist,
// so the blade always meets the ground the way the swing needs.
// A kuwa: the right fist grips the handle at the origin, the left near the butt; a broad iron blade is set almost
// square to the handle and raked back toward the farmer.
const HOE_HEAD = .172, HOE_BUTT = -.078
const hoeHandle = new THREE.CylinderGeometry(.0042,.0050,HOE_HEAD-HOE_BUTT+.006,10).translate(0,(HOE_HEAD+HOE_BUTT)/2,0)
const hoeCollar = new THREE.CylinderGeometry(.0064,.0064,.016,10).translate(0,HOE_HEAD-.004,0)
const hoeBlade = new THREE.BoxGeometry(.052,.0045,.074).translate(0,0,.040).rotateX(.30).translate(0,HOE_HEAD,0)
const hoeEdge = new THREE.BoxGeometry(.053,.0048,.010).translate(0,0,.075).rotateX(.30).translate(0,HOE_HEAD,0)
export function FieldHoe() {
  return <Merge><Piece geo={hoeHandle} color="#9a6a40"/><Piece geo={hoeCollar} color="#5d5650" outline={false}/>
    <Piece geo={hoeBlade} color="#6f6a64"/><Piece geo={hoeEdge} color="#bdb8ae" outline={false}/></Merge>
}
// A kama (rice sickle): a short handle and a thin hooked blade curling to the left.
const kamaHandle = new THREE.CylinderGeometry(.0036,.0042,.054,8).translate(0,.010,0)
const kamaBlade = sweptLock([[0,.036,.0006],[-.013,.040,-.003],[-.026,.040,-.009],[-.038,.035,-.018]],.0046,.0011,t=>1-.6*t)
function Kama() {
  return <Merge><Piece geo={kamaHandle} color="#a57446"/><Piece geo={kamaBlade} color="#9ca2a5"/></Merge>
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
// A fistful of cut stalks, the heads bowing over the top.
const sheafBand = new THREE.TorusGeometry(.0050,.0013,5,12).rotateX(Math.PI/2)
function CutSheaf(){
  return <>{[-2,-1,0,1,2].map(d=><group key={d} rotation={[.06*(d%2),0,d*.085]} position={[d*.0014,0,(d%2)*.0016]}>
    <Piece geo={riceStem} color="#a79246" outline={false}/>
    <Piece color="#dcb85d" position={[.004,.030,0]} rotation={[0,0,-.78]} scale={[.0032,.011,.0032]} outline={false}/>
  </group>)}<Piece geo={sheafBand} color="#c9a865" position={[0,-.004,0]} outline={false}/></>
}
// A bundle of rice seedlings from the nursery: green blades over a clump of muddy roots, tied with straw.
const seedBlade=new THREE.CylinderGeometry(.0008,.0014,.040,4).translate(0,.020,0)
function SeedlingBundle(){
  return <>{[-2,-1,0,1,2,3].map(d=><Piece key={d} geo={seedBlade} color={d%2?'#79b14c':'#9ccc5e'} outline={false}
    position={[d*.0016,.004,(d%2)*.0018]} rotation={[.10*(d%3-1),0,d*.13]}/>)}
    <Piece color="#6e563a" position={[0,-.002,0]} scale={[.0075,.0060,.0065]} outline={false}/>
    <Piece geo={sheafBand} color="#d0b06a" position={[0,.009,0]} outline={false}/></>
}
// A straw rice bale (tawara) carried in both arms.
const baleBody=new THREE.CylinderGeometry(1,1,1,10).rotateZ(Math.PI/2)
function HeldBale(){
  return <>
    <Piece geo={baleBody} color="#dcc07c" scale={[.098,.036,.036]}/>
    {[-.03,0,.03].map(x=><Piece key={x} geo={baleBody} color="#8a6a3c" outline={false} position={[x,0,0]} scale={[.007,.038,.038]}/>)}
    {[-1,1].map(k=><Piece key={k} geo={baleBody} color="#b9974f" outline={false} position={[k*.050,0,0]} scale={[.006,.039,.039]}/>)}
  </>
}
function FarmHand(){
  return <><group name="farm-hoe" visible={false}><FieldHoe/></group>
    <group name="farm-kama" visible={false}><Kama/></group>
    <group name="farm-bale" visible={false}><Merge><HeldBale/></Merge></group></>
}
function FarmHandL(){
  return <><FamilyProps/><group name="farm-sheaf" visible={false}><group scale={1.6}><Merge><CutSheaf/></Merge></group></group>
    <group name="farm-seedlings" visible={false}><group scale={1.5}><Merge><SeedlingBundle/></Merge></group></group></>
}

// ---- The back basket (seoi-kago): woven bamboo, as tall as the back from the shoulders to below the seat, carried
// on two straw-rope straps over the shoulders and back under the arms. Its group is live (kept out of the coat's
// merge) so it can be set down beside them when they sit.
const KAGO = [[-.080,.045],[-.045,.050],[-.005,.056],[.040,.061],[.074,.064]]
const kagoR = y => {
  for(let i=1;i<KAGO.length;i++)if(y<=KAGO[i][0]){const [y0,r0]=KAGO[i-1],[y1,r1]=KAGO[i];return r0+(r1-r0)*(y-y0)/(y1-y0)}
  return KAGO.at(-1)[1]
}
const kagoWall = lathe([[0,-.085],[.039,-.085],[.045,-.080],[.050,-.045],[.056,-.005],[.061,.040],[.064,.074],
  [.067,.077],[.0685,.083],[.065,.088],[.060,.084],[.058,.075],[.053,.035],[.047,-.030],[.041,-.074],[0,-.076]])
const kagoBands = [-.064,-.042,-.020,.002,.024,.046,.066].map(y=>{const r=kagoR(y);return lathe([[r+.0004,y-.0036],[r+.0021,y],[r+.0004,y+.0036]])})
const kagoStaves = Array.from({length:18},(_,i)=>{
  const a=(i+.5)*Math.PI/9
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(KAGO.map(([y])=>{const r=kagoR(y)+.0009;return new THREE.Vector3(r*Math.sin(a),y,r*Math.cos(a))})),12,.0012,4,false)
})
const kagoFeet = [-1,1].map(s=>new THREE.BoxGeometry(.010,.012,.070).translate(s*.024,-.088,0))
const live = el => { if (el) el.userData.live = true }
function makeBackBasket(S,{z,width,straps:strapColor}) {
  const restY=(S.bellyY+S.chestY)/2, top=S.shY+.012, bottom=S.hipY-.022
  const y=(top+bottom)/2-restY, tall=(top-bottom)/.173
  const front=S.chest[0].z+S.chest[1].z+.006, shoulder=S.shY+.006-restY, chest=S.chestY-restY
  const half=S.chest[1].x
  // Rope from the basket's rim over each shoulder, down the chest, under the arm and back to the basket's foot.
  const ropes=[-1,1].map(side=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    [side*.030,top-restY-.010,z+.050],[side*.034,shoulder+.010,-.018],[side*.036,shoulder,front*.75],
    [side*.040,chest-.004,front+.002],[side*(half+.004),chest-.030,-.004],[side*.040,bottom-restY+.035,z+.060],
  ].map(p=>new THREE.Vector3(...p))),40,.0028,6,false))
  return function BackBasket() {
    return <>
      <group name="back-basket" ref={live} position={[0,y,z]} rotation={[-.05,0,0]} scale={[width,tall,.82*width]}><Merge>
        <Piece geo={kagoWall} color="#ad7640"/>
        {kagoBands.map((geo,i)=><Piece key={i} geo={geo} color="#c9955a" outline={false}/>)}
        {kagoStaves.map((geo,i)=><Piece key={i} geo={geo} color="#8f5f33" outline={false}/>)}
        {kagoFeet.map((geo,i)=><Piece key={i} geo={geo} color="#7c5230" outline={false}/>)}
        {[[-.022,.012,-.30],[.006,-.010,.12],[.026,.016,.42]].map(([x,dz,r],i)=><group key={i} position={[x,.068,dz]} rotation={[.12,0,r]} scale={[1.7,1.5,1.7]}><RiceSheaf/></group>)}
      </Merge></group>
      <group name="basket-straps" ref={live}><Merge>{ropes.map((geo,i)=><Piece key={i} geo={geo} color={strapColor} outline={false}/>)}</Merge></group>
    </>
  }
}
const TetsuoBasket = makeBackBasket(farmer,{z:-.108,width:1.04,straps:'#8a5d36'})
const SachiBasket = makeBackBasket(skirt,{z:-.118,width:.93,straps:'#8a5d36'})
function FarmerShirt(){return <><ShirtCollar/><TetsuoBasket/></>}
function FarmerBlouse(){return <><BlouseStraps/><SachiBasket/></>}

// ---- Legs that stay planted. Bend the legs (x rotations: root pitch, then thigh and knee per side), keep the soles
// flat, and move the root so the ankles stay where they stood (farmerLife applies the forward shift, st.rootZ).
function turn(z,y,a){return [y*Math.sin(a)+z*Math.cos(a),y*Math.cos(a)-z*Math.sin(a)]}
function ankleShift(S,k,rho,th,kn){
  const hp=S['hp'+k],knee=S['kn'+k],an=S['an'+k]
  const [hz,hy]=turn(hp.z,hp.y,rho), [az,ay]=turn(knee.z-hp.z,knee.y-hp.y,rho+th), [bz,by]=turn(an.z-knee.z,an.y-knee.y,rho+th+kn)
  return [hz+az+bz-an.z,hy+ay+by-an.y]
}
function plant(B,S,st,mix,rho,[thL,knL,spL=0],[thR,knR,spR=0]){
  const W=st.actW??1
  mix(B.root,'x',rho)
  for(const [k,th,kn,sp] of [['L',thL,knL,-spL],['R',thR,knR,spR]]){
    mix(B['th'+k],'x',th);mix(B['th'+k],'z',sp);mix(B['sh'+k+'n'],'x',kn);mix(B['ft'+k],'x',-(rho+th+kn))
  }
  let dz=0,dy=0
  for(const k of ['L','R']){
    const [z,y]=ankleShift(S,k,B.root.rotation.x,B['th'+k].rotation.x,B['sh'+k+'n'].rotation.x)
    dz+=z/2;dy+=y/2
  }
  B.root.position.y-=dy*W
  st.rootZ=(st.rootZ||0)-dz*W
}
// A low squat, heels down, knees a little apart: how the farmers get close to the bank or the water.
const squatLegs=(sachi,k)=>[sachi?-1.30*k:-1.45*k,sachi?1.90*k:2.05*k,.20*k]

function farmerPose(sachi){
  const S=sachi?skirt:farmer
  const lead=sachi?'L':'R', other=sachi?'R':'L', out=k=>k==='R'?1:-1
  const face=(st,gx,gy,squint=0,mood='happy')=>{st.farmFace={gx,gy,squint,mood}}
  return (act,B,mix,st)=>{
    const t=st.sampleWork?.(act,st.farmTime||0)??(st.farmTime||0)
    if(act==='offerSeedling' || act==='takeStraw'){
      const time=st.familyTime||0
      const reach=ease(time,0,.9)*(1-ease(time,2.7,4))
      const crouch=act==='takeStraw'?.78:.44
      for(const k of ['L','R']){
        mix(B['th'+k],'x',-crouch);mix(B['sh'+k+'n'],'x',1.65*crouch);mix(B['ft'+k],'x',-.65*crouch)
      }
      B.root.position.y-=.048*crouch*(st.actW||0)
      mix(B.chest,'x',.24);mix(B.head,'x',.23+.12*Math.sin(time*4)*ease(time,3.3,4))
      mix(B.upL,'x',-.40-.68*reach);mix(B.foL,'x',-.42-.12*reach)
      return true
    }
    if(act==='inspectBund'){
      // Scan the bund, squat, press its crest twice, rub a pinch of soil between the fingers, smooth the top over a
      // crack, push up off the knee and look along the bank to the next stretch.
      const T=t%8.5
      const down=pulse(T,.9,1.9,6.0,7.0), rise=pulse(T,5.8,6.3,6.8,7.1)
      const press=pulse(T,1.9,2.3,3.2,3.5), beat=Math.max(0,Math.sin((T-2.05)*Math.PI*2/.6))*press
      const pinch=pulse(T,3.4,3.9,4.5,4.9), smooth=pulse(T,4.6,5.0,5.6,6.0)
      const stroke=Math.sin((T-4.6)*Math.PI*2/1.0)*smooth
      const scanA=pulse(T,0,.3,.8,1.2), scanB=pulse(T,7.0,7.4,8.1,8.5)
      const [th,kn,sp]=squatLegs(sachi,down)
      plant(B,S,st,mix,.12*down,[th,kn,sp],[th,kn,sp])
      mix(B.chest,'x',.34*down+.14*beat+.10*smooth-.12*pinch+.22*rise)
      mix(B.chest,'y',.10*out(lead)*stroke)
      mix(B.head,'x',.16*down+.20*(press+smooth)+.10*pinch+.06*Math.sin(Math.PI*2*(T-7.6)/.5)*pulse(T,7.6,7.7,8.0,8.1))
      mix(B.head,'y',.45*Math.sin(T*2.6)*scanA+.48*out(other)*scanB+.18*out(lead)*stroke)
      mix(B['up'+lead],'x',-1.00*press-.62*pinch-1.08*smooth+.14*beat)
      mix(B['fo'+lead],'x',-.22*press-1.58*pinch-.24*smooth-.25*(1-down))
      mix(B['up'+lead],'z',out(lead)*(.10*press+.30*stroke))
      mix(B['fo'+lead],'z',.22*Math.sin(T*19)*pulse(T,4.0,4.1,4.4,4.5))
      mix(B['up'+other],'x',-.55*down-.20*rise);mix(B['fo'+other],'x',-.80*down-.25*rise);mix(B['up'+other],'z',out(other)*.06*down)
      face(st,0,-.75*down*(1-pinch)-.35*pinch+.1*scanB,.35*pinch)
      return true
    }
    if(act==='checkWater'){
      // Squat at the water's edge, dip the fingers and feel it, flick them dry, read the gauge (or the flow at the
      // spill gap) mark by mark, rise and wipe the hand on the clothes.
      const T=t%8.5
      const down=pulse(T,.8,1.8,6.2,7.1), rise=pulse(T,6.0,6.5,6.9,7.2)
      const dip=pulse(T,2.0,2.7,3.9,4.4), swish=Math.sin(T*3.6)*dip
      const flick=pulse(T,4.3,4.5,4.9,5.1), shake=Math.sin(T*32)*flick
      const read=pulse(T,5.0,5.4,6.0,6.3), tap=Math.max(0,Math.sin((T-5.4)*Math.PI*2/.32))*read
      const wipe=pulse(T,7.2,7.5,8.0,8.4), rub=Math.sin(T*15)*wipe
      const [th,kn,sp]=squatLegs(sachi,down)
      plant(B,S,st,mix,.14*down,[th,kn,sp],[th,kn,sp])
      mix(B.chest,'x',.42*down+.18*dip-.08*read+.20*rise)
      mix(B.head,'x',.20*down+.18*dip-.24*read+.18*wipe)
      mix(B.head,'z',.08*read*out(lead))
      mix(B['up'+lead],'x',-1.30*dip-.72*flick-1.12*read+.10*tap+.05*wipe)
      mix(B['fo'+lead],'x',-.06*dip-1.15*flick-.28*read-.30*wipe+.15*rub-.25*(1-down)*(1-wipe))
      mix(B['up'+lead],'z',out(lead)*(.14*swish+.16*wipe))
      mix(B['fo'+lead],'z',.45*shake)
      mix(B['up'+other],'x',-.55*down-.20*rise);mix(B['fo'+other],'x',-.82*down-.25*rise)
      face(st,0,-.8*dip-.45*down*(1-dip)+.25*read,.40*read,'happy')
      return true
    }
    if(act==='inspectRice'){
      // Bend from the waist over a plant, cup a head of grain in one hand and lift it closer, roll the grains under
      // the other thumb, nod, let it go; straighten with a hand pressed into the small of the back, look across the field.
      const T=t%8.5
      const bend=pulse(T,.4,1.3,5.0,5.9), cup=pulse(T,1.0,1.7,4.6,5.1), lift=pulse(T,1.9,2.5,4.3,4.8)
      const rub=pulse(T,2.4,2.8,4.0,4.4), nod=pulse(T,4.0,4.15,4.6,4.75)*Math.sin((T-4)*Math.PI*2/.38)
      const back=pulse(T,5.5,6.0,7.0,7.5), look=pulse(T,7.2,7.6,8.1,8.5)
      plant(B,S,st,mix,.10*bend-.04*back,[-.30*bend,.42*bend],[-.18*bend,.30*bend])
      mix(B.chest,'x',.58*bend+.06*lift-.22*back)
      mix(B.head,'x',.22*bend+.14*lift+.10*nod-.12*back)
      mix(B.head,'y',.42*out(other)*look);mix(B.head,'z',.10*out(lead)*rub)
      mix(B['up'+lead],'x',-1.02*cup-.22*lift);mix(B['fo'+lead],'x',-.42*cup-.30*lift)
      mix(B['up'+lead],'z',-out(lead)*.08*cup)
      mix(B['up'+other],'x',-1.06*rub+.55*back);mix(B['fo'+other],'x',-1.05*rub-1.35*back)
      mix(B['up'+other],'z',out(other)*.22*back-out(other)*.12*rub);mix(B['fo'+other],'z',.30*Math.sin(T*14)*rub)
      face(st,0,-.70*(cup+rub>0?Math.max(cup,rub):0)+.15*look,.30*rub,nod>.05||back>.5?'excited':'happy')
      return true
    }
    if(act==='harvest'){
      // One sheaf: bend to the row, the left hand gathers a fistful of stalks, two pulls of the sickle cut it, lift it,
      // toss it over the left shoulder into the back basket (farmerLife flies it in), look along the row for the next.
      const T=t%7
      const bend=pulse(T,.2,1.0,2.6,3.3), grab=pulse(T,.7,1.1,3.0,3.4)
      const cut=pulse(T,1.2,1.5,2.5,2.8), stroke=Math.max(0,Math.sin((T-1.25)*Math.PI*2/.6))*cut
      const lift=pulse(T,2.7,3.2,3.6,3.9), toss=pulse(T,3.5,4.0,4.4,4.9), after=pulse(T,5.0,5.5,6.4,6.9)
      plant(B,S,st,mix,.14*bend,[-.62*bend,.92*bend,.10*bend],[-.30*bend,.55*bend,.08*bend])
      mix(B.chest,'x',.66*bend+.10*lift-.12*toss);mix(B.chest,'y',-.26*toss+.08*stroke)
      mix(B.head,'x',.26*bend+.06*lift-.08*toss);mix(B.head,'y',-.50*toss+.35*after)
      mix(B.upL,'x',-1.18*grab-.70*lift-2.70*toss);mix(B.foL,'x',-.24*grab-1.30*lift-1.25*toss)
      mix(B.upL,'z',.10*grab-.28*toss)
      mix(B.upR,'x',-.92*cut+.30*stroke-.40*bend*(1-cut));mix(B.foR,'x',-.45*cut-.35*stroke-.30*(1-cut))
      mix(B.upR,'z',.10*cut+.12*stroke)
      face(st,-.6*toss,-.65*bend+.25*toss,.20*cut,after>.4?'excited':'happy')
      return true
    }
    if(act==='hoe'){
      // Two hands on a long kuwa: lift it high over the right shoulder, drive the blade down into the mud in front,
      // pull the clod back toward the feet, settle and go again. The blade angle is set in farmerLife (st.hoeE).
      const p=(t%2.6)/2.6
      const raise=ease(p,.02,.36), hit=ease(p,.44,.54), pull=ease(p,.60,.86), back=ease(p,.88,1)
      const seq=(a,b,c,d)=>lerp(lerp(lerp(lerp(a,b,raise),c,hit),d,pull),a,back)
      const knee=seq(0,-.03,1,.7)
      plant(B,S,st,mix,seq(.06,-.02,.12,.09),[-.30-.12*knee,.38+.17*knee],[.12+.06*knee,.20+.12*knee])
      mix(B.chest,'x',seq(.22,-.10,.48,.34));mix(B.chest,'y',seq(-.19,-.10,-.22,-.21))
      mix(B.head,'x',seq(.24,-.04,.30,.28))
      mix(B.upR,'x',seq(-.62,-2.50,-.80,-.42));mix(B.foR,'x',seq(-.55,-.40,-.18,-.95));mix(B.upR,'z',seq(.10,.02,.12,.14))
      st.hoeE=seq(-.38,1.95,-.22,-.55)
      face(st,0,seq(-.45,.1,-.6,-.55),.25*hit*(1-pull))
      return true
    }
    // ---- The rice year (world/riceCycle.js). These poses set the trunk and legs and ask for the hands at points in the
    // body's ground frame (x right, y up, z forward, S units); farmerLife reaches the arms there (st.farmIK) and poses
    // what is held (st.farmProp: which prop, where, which way).
    const hs=S.shY/.267, at=(x,y,z)=>[x,y*hs,z*hs]
    const ik=(L,R,prop)=>{st.farmIK={L,R};st.farmProp=prop||null}
    const mixPt=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)]
    if(act==='plant'){
      // Taue: bent deep from the hips, legs apart in the mud, a bundle of seedlings in the left hand; the right
      // splits off three or four and thumbs them into the mud, one spot to the right, one to the left, then a
      // half-straighten to ease the back before the next pair.
      const T=t%5.6
      const bend=ease(t,0,.7)*(1-.35*pulse(T,4.6,5.0,5.3,5.6))
      const take1=pulse(T,.5,.8,1.1,1.3), push1=pulse(T,1.2,1.6,1.9,2.3), take2=pulse(T,2.3,2.6,2.9,3.1), push2=pulse(T,3.0,3.4,3.7,4.1)
      const thumb=Math.max(0,Math.sin((T-1.55)*Math.PI*2/.35))*push1+Math.max(0,Math.sin((T-3.35)*Math.PI*2/.35))*push2
      plant(B,S,st,mix,.30*bend,[-.32*bend,.62*bend,.16*bend],[-.22*bend,.52*bend,.14*bend])
      mix(B.chest,'x',.78*bend);mix(B.head,'x',-.10*bend+.18*(push1+push2));mix(B.head,'y',.16*push1-.16*push2)
      const bundle=at(-.035,.115,.115), rest=at(.025,.115,.12)
      let r=mixPt(rest,mixPt(bundle,[.002,0,0].map((v,i)=>bundle[i]+v),1),Math.max(take1,take2))
      r=mixPt(r,at(.055,.040-.010*thumb,.175),push1); r=mixPt(r,at(-.050,.040-.010*thumb,.175),push2)
      ik([...bundle,1],[...r,1],{name:'seedlings'})
      face(st,0,-.85,.15*(push1+push2))
      return true
    }
    if(act==='pullSeedlings'){
      // Squatting at the nursery bed: both hands grip a clump low down, pull it free, knock the mud off the roots
      // against the edge twice, then tuck it into the bundle in the left hand.
      const T=t%5
      const down=ease(t,0,.8), grab=pulse(T,.4,.9,1.3,1.6), pull=pulse(T,1.2,1.7,2.0,2.3)
      const knock=pulse(T,2.0,2.2,2.9,3.1), tap=Math.abs(Math.sin((T-2.1)*Math.PI*2/.42))*knock
      const tuck=pulse(T,3.1,3.5,3.9,4.3)
      const [th,kn,sp]=squatLegs(sachi,down)
      plant(B,S,st,mix,.16*down,[th,kn,sp],[th,kn,sp])
      mix(B.chest,'x',.40*down+.14*grab-.10*pull);mix(B.head,'x',.25*down+.10*grab)
      const low=at(.010,.030,.150), up=at(.005,.125,.125), side=at(-.040,.105,.105)
      let r=mixPt(at(.04,.11,.12),low,grab); r=mixPt(r,up,pull); r=mixPt(r,at(.005,.070+.030*(1-tap),.155),knock); r=mixPt(r,side,tuck)
      const l=mixPt(at(-.045,.100,.100),[low[0]-.025,low[1],low[2]],grab*(1-pull))
      ik([...l,1],[...r,1],{name:'seedlings'})
      face(st,0,-.85*down+.3*pull,.2*knock)
      return true
    }
    if(act==='weed'){
      // Bent over a growing row: the lead hand gropes in the water at the base of the plants, works a weed loose,
      // pulls it and flings it onto the bank behind; then the other hand takes one on its side. Ease the back.
      const T=t%6.4
      const bend=ease(t,0,.8)*(1-.5*pulse(T,5.4,5.8,6.1,6.4))
      const g1=pulse(T,.6,1.0,1.7,2.0), f1=pulse(T,1.9,2.2,2.4,2.7), g2=pulse(T,2.9,3.3,4.0,4.3), f2=pulse(T,4.2,4.5,4.7,5.0)
      const work=Math.sin(T*16)*.006
      plant(B,S,st,mix,.24*bend,[-.30*bend,.55*bend,.12*bend],[-.24*bend,.50*bend,.12*bend])
      mix(B.chest,'x',.72*bend);mix(B.chest,'y',.12*(f1-f2));mix(B.head,'x',.05*bend);mix(B.head,'y',.35*f1-.35*f2)
      const knee=k=>at(.05*out(k),.115,.105)
      let r=mixPt(knee('R'),at(.045+work,.040,.170),g1); r=mixPt(r,at(.150,.160,.020),f1)
      let l=mixPt(knee('L'),at(-.045-work,.040,.170),g2); l=mixPt(l,at(-.150,.160,.020),f2)
      ik([...l,1],[...r,1])
      face(st,.4*(f1-f2),-.75*bend*(1-f1-f2)+.1,.15)
      return true
    }
    if(act==='hangSheaves'){
      // At the drying rack: reach back over the shoulder to the basket for a sheaf, split its butt into two legs,
      // lift it high and straddle it over the bar, pat it down, then step back and look along the row of them.
      const T=t%5.5
      const reach=pulse(T,0,.4,.8,1.1), hold=pulse(T,.8,1.1,3.0,3.3), lift=pulse(T,1.4,2.0,2.9,3.2)
      const drape=pulse(T,2.2,2.5,3.0,3.3), pat=pulse(T,3.1,3.3,3.8,4.0), dab=Math.max(0,Math.sin((T-3.2)*Math.PI*2/.3))*pat
      const look=pulse(T,4.2,4.6,5.1,5.5)
      plant(B,S,st,mix,-.04*lift,[-.10,.08],[.10,.06])
      mix(B.chest,'x',-.16*lift+.08*pat);mix(B.chest,'y',-.28*reach);mix(B.head,'x',-.22*lift+.10*reach);mix(B.head,'y',-.45*reach+.40*look)
      const bar=at(0,.275,.160), chest=at(0,.180,.090)
      let c=mixPt(chest,bar,lift)
      const spread=.035*drape
      let r=mixPt(at(.05,.13,.05),[c[0]+.012+spread,c[1]-.01,c[2]],hold), l=mixPt(at(-.05,.13,.05),[c[0]-.012-spread,c[1]-.01,c[2]],hold)
      l=mixPt(l,at(-.07,.32,-.07),reach)
      r=mixPt(r,[bar[0]+.025,bar[1]+.010-.012*dab,bar[2]],pat); l=mixPt(l,[bar[0]-.025,bar[1]+.010-.012*(1-dab),bar[2]],pat)
      ik([...l,1],[...r,1],T>.7&&T<3.1?{name:'sheaf',p:[c[0],c[1]+.012,c[2]],e:[.05,0,0],s:1.8}:null)
      face(st,0,.45*lift-.2*pat+.1*look,.1,look>.4?'excited':'happy')
      return true
    }
    if(act==='thresh'){
      // Senba-koki: both fists round the butt of a sheaf, swing the heads onto the iron comb and draw them back
      // through the teeth (twice, leaning back into it), shake the stripped straw, drop it aside, take the next.
      const T=t%4.6
      const take=pulse(T,0,.3,.5,.7), strokeA=pulse(T,.6,.9,1.6,1.9), strokeB=pulse(T,1.9,2.2,2.9,3.2)
      const drawA=ease(T,1.0,1.6)*(1-ease(T,1.7,2.0)), drawB=ease(T,2.3,2.9)*(1-ease(T,3.0,3.3))
      const toss=pulse(T,3.3,3.6,3.9,4.2), on=strokeA+strokeB, draw=drawA+drawB
      plant(B,S,st,mix,.06*on-.10*draw,[-.36,.20+.10*on],[.18,.10+.06*draw])
      mix(B.chest,'x',.30*on-.22*draw);mix(B.chest,'y',.30*toss);mix(B.head,'x',.22*on-.06*draw);mix(B.head,'y',.30*toss)
      const comb=at(0,.155,.170), back=at(0,.150,.065), ready=at(.02,.200,.090)
      let h=mixPt(ready,comb,on*(1-draw)); h=mixPt(h,back,draw); h=mixPt(h,at(.13,.17,.04),toss); h=mixPt(h,at(.07,.12,.08),take)
      ik([h[0]-.016,h[1],h[2]-.004,1],[h[0]+.016,h[1]+.004,h[2],1],T<4.2?{name:'sheaf',p:[h[0],h[1]+.006,h[2]],e:[1.75-.55*draw-1.0*toss,0,-.5*toss],s:1.8}:null)
      face(st,0,-.55*on+.1*draw,.35*draw,draw>.5?'excited':'happy')
      return true
    }
    if(act==='takeBasket' || act==='dropBasket'){
      // The back basket at the hut wall (world/farmYard.js). On: bend and take it by the rim, swing it up to the
      // shoulders (it goes on at 1.5 s, App.jsx), settle the straps with a shrug. Off: thumbs under the straps, shrug
      // it up off the shoulders (it comes off at 1.5 s), bend and stand it against the wall.
      const on=act==='takeBasket'
      const reach=on?pulse(t,.1,.8,1.0,1.4):pulse(t,1.5,2.0,2.4,2.9)
      const lift=on?pulse(t,.9,1.3,1.5,1.9):pulse(t,.5,.9,1.3,1.7)
      const straps=on?pulse(t,1.5,1.9,2.5,3.1):pulse(t,0,.3,.6,1.0)
      const shrug=on?pulse(t,1.5,1.75,1.95,2.3):pulse(t,.6,.9,1.1,1.4)
      plant(B,S,st,mix,.06*reach,[-.24*reach,.36*reach],[.10*reach,.20*reach])
      mix(B.chest,'x',.42*reach-.14*shrug+.06*straps);mix(B.head,'x',.22*reach-.08*lift);mix(B.chest,'y',(on?.16:-.16)*lift)
      let h=at(0,.140,.120); h=mixPt(h,at(0,.265,.035),lift); h=mixPt(h,at(0,.218,.048),straps*(1-lift))
      const w=Math.max(reach,lift,straps), wide=lerp(.050,.036,straps)
      ik([h[0]-wide,h[1]+.02*shrug,h[2],w],[h[0]+wide,h[1]+.02*shrug,h[2],w])
      face(st,0,-.5*reach+.1*lift,.25*lift)
      return true
    }
    if(act==='liftBale' || act==='loadCart' || act==='deliverRice'){
      // Bales: squat and hug one up off the stack (or off the cart), heave one up onto the cart's deck, or hold one
      // out to a stall keeper with both hands, let it be taken, and bow.
      const lift=act==='liftBale', load=act==='loadCart'
      const down=lift?pulse(t,.2,1.0,1.5,2.4):0
      const hold=lift?ease(t,1.0,1.3):load?1-ease(t,1.9,2.1):1-ease(t,1.6,1.8)
      const heave=load?pulse(t,.3,1.2,1.9,2.4):0, offer=act==='deliverRice'?pulse(t,.2,.9,1.6,2.0):0
      const bow=act==='deliverRice'?pulse(t,2.0,2.5,3.4,4.0):0, wave=act==='deliverRice'?pulse(t,4.0,4.4,5.2,5.6):0
      const [th,kn,sp]=squatLegs(sachi,.8*down)
      plant(B,S,st,mix,.12*down+.06*heave,[th,kn,sp],[th,kn,sp])
      mix(B.chest,'x',.32*down+.20*heave+.10*offer+.55*bow);mix(B.head,'x',.20*down+.10*heave+.25*bow)
      let c=mixPt(at(0,.150,.085),at(0,.060,.130),down*(1-ease(t,1.2,2.2)))
      c=mixPt(c,at(0,.195,.150),heave); c=mixPt(c,at(0,.185,.135),offer)
      const r=[c[0]+.046,c[1],c[2]], l=[c[0]-.046,c[1],c[2]]
      if(wave>0){ik([...at(-.05,.11,.09),1],[...mixPt(at(.05,.11,.09),at(.09,.27,.07),wave),1]);mix(B.foR,'z',.3*Math.sin(t*9)*wave)}
      else ik([...l,hold>0||down>0?1:0],[...r,hold>0||down>0?1:0],hold>0?{name:'bale',p:c,e:[0,0,0]}:null)
      face(st,0,-.6*down+.2*offer-.3*bow,.2*heave,offer>.4||wave>.2?'excited':'happy')
      return true
    }
    if(act==='pushCart' || act==='takeCart' || act==='parkCart'){
      // The cart grips steer the hands (GhibliPerson holdCartGrips); lean into it, or let go and ease the back.
      const lean=act==='parkCart'?1-ease(t,.6,1.4):ease(t,0,.6), stretch=act==='parkCart'?pulse(t,1.2,1.8,2.6,3.2):0
      mix(B.chest,'x',.20*lean-.18*stretch);mix(B.head,'x',-.06*lean-.10*stretch)
      if(stretch>0)ik([...at(-.05,.15,-.04),stretch],[...at(.05,.15,-.04),stretch])
      face(st,0,-.1*lean+.3*stretch,0)
      return true
    }
    if(act==='repairScarecrow'){
      const brace=ease(t,.9,1.9)*(1-ease(t,4.9,5.8))
      const pull=ease(t,2.2,3)*(1-ease(t,3.4,4.0))
      const inspect=1-ease(t,.65,1.5)
      mix(B.head,'z',.22*inspect);mix(B.head,'x',.16*brace+.12*Math.sin(t*6)*ease(t,5.8,6.2))
      mix(B.chest,'x',.27*brace);mix(B.chest,'y',.13*pull)
      mix(B.upL,'x',-1.13*brace);mix(B.foL,'x',-.52*brace)
      mix(B.upR,'x',-1.32*brace+.35*pull);mix(B.foR,'x',-.60*brace-.44*pull)
      mix(B.foR,'z',.14*brace*Math.sin(t*9));return true
    }
    if(act==='hatTip' || act==='farmWave'){
      const tip=act==='hatTip'
      mix(B.upR,'z',tip?1.02:1.32);mix(B.upR,'x',-.80)
      mix(B.foR,'x',tip?-1.82:-1.40);mix(B.foR,'z',tip?.30:.28*Math.sin(t*8))
      mix(B.head,'x',tip?.18:.04);mix(B.head,'z',tip?.05:-.10)
      return true
    }
    return false
  }
}

// ---- Life layer: planted feet, tools and sheaf in the hands, the basket set down to sit, and a face that follows
// the work (looking down at the hands, a squint while reading the gauge or the grain).
const _v=new THREE.Vector3(), _w=new THREE.Vector3(), _q=new THREE.Quaternion(), _q2=new THREE.Quaternion(), _e=new THREE.Euler()
function orientInRoot(obj,root,x,y=0,z=0){
  obj.parent.getWorldQuaternion(_q2).invert()
  root.getWorldQuaternion(_q)
  obj.quaternion.copy(_q2.multiply(_q).multiply(_q.setFromEuler(_e.set(x,y,z,'YXZ'))))
}
function orientInFrame(obj,frame,x,y=0,z=0){
  obj.parent.getWorldQuaternion(_q2).invert()
  frame.getWorldQuaternion(_q)
  obj.quaternion.copy(_q2.multiply(_q).multiply(_q.setFromEuler(_e.set(x,y,z,'YXZ'))))
}
function farmerLife(sachi){
  const S=sachi?skirt:farmer
  return (B,st,dt,t,R_,mem)=>{
    const W=st.actW??0
    B.root.position.z=st.rootZ||0; st.rootZ=0
    // Face: blink, and ease the gaze and squint the pose asked for.
    const F=mem.face||(mem.face={mood:'happy',open:1,gx:0,gy:0,squint:0,blush:0,idle:0,lie:0,arc:0,blinkT:2})
    st.life=F
    F.blinkT-=dt; if(F.blinkT<0)F.blinkT=2.4+Math.random()*2.6
    const ask=W>.3 && st.farmFace || {gx:0,gy:0,squint:0,mood:'happy'}; st.farmFace=null
    F.open=F.blinkT<.12?0:1; F.mood=ask.mood
    const k=Math.min(1,dt*6); F.gx+=(ask.gx-F.gx)*k; F.gy+=(ask.gy-F.gy)*k; F.squint+=(ask.squint-F.squint)*k
    const single=mem.lessonSeed??=B.foL.getObjectByName('lesson-seedling')
    const tie=mem.familyTie??=B.foL.getObjectByName('scarecrow-tie')
    st.familyPalm=single
    if(single)single.visible=st.act==='offerSeedling' && st.familyTime<1.8
    if(tie)tie.visible=st.act==='takeStraw' && st.familyTime>=2.3
    const hoe=mem.hoe||(mem.hoe=B.foR.getObjectByName('farm-hoe'))
    const kama=mem.kama||(mem.kama=B.foR.getObjectByName('farm-kama'))
    const sheaf=mem.sheaf||(mem.sheaf=B.foL.getObjectByName('farm-sheaf'))
    const T=(st.farmTime||0)%7
    if(hoe){
      hoe.visible=st.act==='hoe' && W>.15
      if(hoe.visible){
        orientInRoot(hoe,B.root,Math.PI/2-(st.hoeE??-.38),-.30)
        // The left hand takes the handle near its butt.
        hoe.updateWorldMatrix(true,false); hoe.localToWorld(_v.set(0,HOE_BUTT+.014,0))
        B.foL.updateWorldMatrix(true,false); B.foL.localToWorld(_w.copy(S.hdL).sub(S.elL))
        reachHand(B,S,'L',_w.lerp(_v,ease(W,.15,.8)))
      }
    }
    if(kama){
      kama.visible=st.act==='harvest' && W>.3 && T<5.3
      if(kama.visible)orientInRoot(kama,B.root,2.15,.25)
    }
    if(sheaf){
      sheaf.visible=st.act==='harvest' && W>.3 && T>1.0 && T<4.6
      if(sheaf.visible){
        orientInRoot(sheaf,B.root,.10,0,.12)
        const fly=ease(T,3.85,4.45), bk=mem.basket||(mem.basket=B.chest.getObjectByName('back-basket'))
        sheaf.position.set(0,0,0)
        if(fly>0 && bk){
          bk.updateWorldMatrix(true,false); bk.localToWorld(_v.set(0,.060,0))
          sheaf.parent.updateWorldMatrix(true,false); sheaf.parent.worldToLocal(_v)
          sheaf.position.copy(_v).multiplyScalar(fly)
        }
      }
    }
    // The rice-year chores: reach the hands to the points the pose asked for, and hold what they hold there.
    const props=mem.props||(mem.props={seedlings:B.foL.getObjectByName('farm-seedlings'),bale:B.foR.getObjectByName('farm-bale'),sheaf})
    const want=W>.15 && st.farmProp, frame=B.root.parent
    for(const [name,obj] of Object.entries(props)) if(obj && name!=='sheaf') obj.visible=!!(want && want.name===name) || (name==='bale' && !!st.holdBale)
    if(props.sheaf && want && want.name==='sheaf') props.sheaf.visible=true
    const carrying=!want && st.holdBale && (st.move||0)>.05
    const asks=W>.15 && st.farmIK ? st.farmIK : carrying ? {L:[-.046,.15*S.shY/.267,.085,1],R:[.046,.15*S.shY/.267,.085,1]} : null
    if(asks){
      const k=carrying?1:ease(W,.15,.8)
      for(const side of ['L','R']){
        const a=asks[side]; if(!a || a[3]<=0) continue
        B['fo'+side].updateWorldMatrix(true,false); B['fo'+side].localToWorld(_w.copy(S['hd'+side]).sub(S['el'+side]))
        frame.updateWorldMatrix(true,false); frame.localToWorld(_v.set(a[0],a[1],a[2]))
        reachHand(B,S,side,_w.lerp(_v,k*a[3]))
      }
      if(carrying){B.chest.rotation.x-=.08}
    }
    const hold=want || (carrying && {name:'bale',p:[0,.15*S.shY/.267,.085],e:[0,0,0]})
    if(hold && props[hold.name] && !hold.p){props[hold.name].visible=true}
    else if(hold && props[hold.name]){
      const obj=props[hold.name]
      obj.visible=true
      obj.updateWorldMatrix(true,false)
      frame.localToWorld(_v.set(...hold.p)); obj.parent.updateWorldMatrix(true,false); obj.parent.worldToLocal(_v); obj.position.copy(_v)
      orientInFrame(obj,frame,...(hold.e||[0,0,0]))
      obj.scale.setScalar(hold.s||1)
    }else{
      for(const obj of Object.values(props)) if(obj && obj!==sheaf){obj.position.set(0,0,0);obj.scale.setScalar(1)}
    }
    st.farmIK=null; st.farmProp=null
    // Sitting (the hut bench, a tea break): the basket comes off and stands on the ground beside them.
    const bk=mem.basket||(mem.basket=B.chest.getObjectByName('back-basket'))
    const ropes=mem.ropes||(mem.ropes=B.chest.getObjectByName('basket-straps'))
    if(bk){
      if(!mem.home)mem.home={p:bk.position.clone(),q:bk.quaternion.clone()}
      // worn only for the cut and the hanging in the game (st.basket, App.jsx); the studio leaves it on
      const worn=st.basket!==false
      bk.visible=worn
      const down=worn && (st.teaGuest || ((st.act==='sit' || st.act==='eat') && W>.5))
      if(ropes)ropes.visible=worn && !down
      if(down){
        const frame=B.root.parent
        frame.updateWorldMatrix(true,false); frame.localToWorld(_v.set(sachi?.145:-.155,.086*bk.scale.y+.011,.085))
        bk.parent.updateWorldMatrix(true,false); bk.parent.worldToLocal(_v); bk.position.copy(_v)
        bk.parent.getWorldQuaternion(_q2).invert(); frame.getWorldQuaternion(_q)
        bk.quaternion.copy(_q2.multiply(_q).multiply(_q.setFromEuler(_e.set(0,sachi?.5:-.4,0))))
      }else if(mem.wasDown){bk.position.copy(mem.home.p);bk.quaternion.copy(mem.home.q)}
      mem.wasDown=down
    }
    if(st.teaGuest){drinkTea(B,st);return}
    if(st.cartGrips || st.holdBale) return // the cart's grips (or the bale) have the hands
    const lift=(st.move||0)*(1-W)
    // Walking, a thumb now and then hooks under a strap while the other arm keeps swinging.
    const grip=lift*ease(Math.sin((st.t||0)*.63),.3,.82)
    B.upL.rotation.x-=.46*grip
    B.foL.rotation.x-=1.52*grip
  }
}
export const TETSUO = {name:'Tetsuo',age:'adult',body:tBody,hair:{style:'chibi',c:hairColor},
  outfit:{type:'overalls',skin:'#dfa675',top:'#ad5038',bottom:'#405674',shoe:'#785136',shoeY:.047,
    flatTurnup:true,acc2:'#798aa0',sleeve:'short',bibW:.042,bibDrop:-.016,waistUp:.011,seams:true,backPockets:true},
  ext:{life:farmerLife(false),act:farmerPose(false),HandR:FarmHand,HandL:FarmHandL,Hair:TetsuoHair,Boot:WorkBoot,Coat:FarmerShirt,Sleeve:TetsuoSleeve,Face:TetsuoFeatures}}
function PlanterHand({st}){return <><FarmHand/><GuestCup st={st}/></>}
export const SACHI = {name:'Sachi',age:'adult',body:sBody,hair:{style:'chibi',c:hairColor},scarf:mustard,
  outfit:{type:'shirt',skin:'#f2c6a1',top:'#738350',bottom:'#704832',bare:true,legHem:hem,shoe:'#714b37',shoeY:.031,sleeve:'short'},
  ext:{life:farmerLife(true),act:farmerPose(true),HandR:PlanterHand,HandL:FarmHandL,Hair:SachiHair,Face:SachiFace,Sleeve:SachiSleeve,Coat:FarmerBlouse,HipCloth:Apron,ring:.88,knot:[-.011,.003,.014,.80]}}
const FIELD = {...TETSUO,body:{...tBody,...fieldShape},ext:{...TETSUO.ext,Hair:FieldHair,Face:FieldFeatures}}
export function Tetsuo(props) { return <Character cfg={props.st?.batch?.second ? FIELD : TETSUO} res={100} {...props}/> }
export function Sachi(props) { return <Character cfg={SACHI} res={100} {...props}/> }

// The two villagers share the same dress block, kerchief pattern and sleeve cut.
export { Piece, Ears, Apron, drapedCloth, kerchief, foldedEdge, innerFold, hemInk, scarfPleats,
  sweptLock, clothPatch, sBody, sachiShape, skirt, waist, hem, sleeve, rolledSleeve,
  basket as wickerBowl, lathe, suspenders }
