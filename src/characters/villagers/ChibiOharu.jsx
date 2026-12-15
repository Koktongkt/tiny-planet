import React from 'react'
import * as THREE from 'three'
import {Character, Merge, spec} from '../../GhibliPerson.jsx'
import {makeFace, makeHeadSDF} from '../../art/chibi/castFace.jsx'
import {helmetGeo, sm} from '../../art/chibi/castHair.js'
import {FishProp,catchHands} from '../../art/chibi/CatchBasket.jsx'
import {reachHand} from '../../art/chibi/cartGrip.js'
import {Piece, Ears, Apron, drapedCloth, kerchief, foldedEdge, innerFold, hemInk, scarfPleats,
  sweptLock, clothPatch, sBody, sachiShape, skirt, waist, hem, sleeve, rolledSleeve,
  } from './ChibiFarmers.jsx'

const hair='#593824', blue='#64748b', cream='#f0e3ce', skin='#f2c6a1'
const cloth={dress:blue,pleat:'#5e6d82',apron:cream,belt:'#e7d9be',loop:cream,knot:'#e4d3b6',tail:cream}
const Face=makeFace({kind:'sachi',shape:sachiShape,eyeS:1.06,restOpen:.79,blush:.43,featOff:{
  eyeDx:.0014,eyeDy:.0009,browDy:.002,brow:{color:hair,width:.0026},
  mouth:.006,mouthW:1.13,nose:.0028,glintY:.04,glint:.57,linerWing:true}})
const cap=helmetGeo({headSDF:makeHeadSDF(sachiShape),
  locks:[[-1.35,.46,.021,.022,.018,.017],[.35,1.38,.022,.019,.012,-.013]],
  baseY:a=>.051-.063*sm(.1,1.35,a)-.032*sm(1.3,2,a),
  HC:[0,.002,-.003],RH:[.064,.066,.062],tuck:.95,fl:.01,flBack:.02,
  hang:.95,pole:1,front:.004,lip:.0008,grooves:false})
// Follow the crown around the temple so the edge tapers into the side lock in profile.
const fringe=sweptLock([[.018,.054,.035],[.008,.050,.044],[-.009,.041,.048],
  [-.025,.029,.050],[-.039,.020,.044],[-.050,.016,.036],[-.056,.015,.024]],.0105,.0035)
const part=sweptLock([[.016,.056,.029],[.033,.045,.040],[.046,.027,.042],[.055,.002,.028]],.009,.004)
const curls=[-1,1].map(side=>sweptLock([[.049*side,.021,.037],[.055*side,-.002,.036],
  [.052*side,-.020,.035],[.054*side,-.036,.033],[.059*side,-.049,.031],
  [.053*side,-.058,.032]],.0047,.0038))
// A pointed back hem hangs over the upper bun while the side corners fold upward.
function pointedPanel(source){
  const g=source.clone(), p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
    const back=sm(.030,.066,-z)*sm(.003,.04,.031-y)
    const center=1-Math.min(1,Math.abs(x)/.053)
    p.setXYZ(i,x,y+back*(.012-.019*center),z-back*(.003+.008*center))
  }
  g.computeVertexNormals()
  return g
}
const scarfPieces=[kerchief,innerFold,foldedEdge,...scarfPleats,hemInk].map(pointedPanel)
function Hair({set}){
  return <group ref={set('hair')} scale={[.958,1,1]}><Merge>
    <Ears skin={skin} spread={.0565}/>
    <Piece geo={cap} color={hair}/><Piece geo={fringe} color="#62402b" outline={false}/>
    <Piece geo={part} color={hair} outline={false}/>
    {curls.map((geo,i)=><Piece key={i} geo={geo} color={hair}/>)}
    {[-1,0,1].map(i=><Piece key={i} color={i?'#573722':'#62402b'} position={[i*.014,-.044,-.070]}
      scale={[.022,.024,.025]} rotation={[0,0,i*-.22]} outline={false}/>)}
    {scarfPieces.map((geo,i)=><Piece key={i} geo={geo} color={
      i===1?'#516178':i===scarfPieces.length-1?'#435268':blue} outline={i===0}/>)}
  </Merge></group>
}
const bib=clothPatch(skirt,[[-.034,waist],[.034,waist],[.032,skirt.shY-.013],[-.032,skirt.shY-.013]],0,1,.0045)
const straps=[-1,1].flatMap(side=>[-1,1].map(surface=>clothPatch(skirt,[
  [side*.031-.0045,waist],[side*.031+.0045,waist],
  [side*.029+.0045,skirt.shY+.009],[side*.029-.0045,skirt.shY+.009]
],0,surface,.005)))
function Bodice(){
  return <group position={[0,-(skirt.bellyY+skirt.chestY)/2,0]}>
    <Piece geo={bib} color={cream} outline={false}/>
    {straps.map((geo,i)=><Piece key={i} geo={geo} color={cream} outline={false}/>)}
  </group>
}
function Sleeve(){return <Merge><group scale={[1,1.30,1]}><Piece geo={sleeve} color={blue}/><Piece geo={rolledSleeve} color="#76849a"/></group></Merge>}
const dressShell=drapedCloth(false,null,true), apronPanel=drapedCloth(true,null,true)
const dressFolds=Array.from({length:10},(_,i)=>drapedCloth(false,(i+.32)*Math.PI/5,true))
function Dress(props){return <group scale={[1.09,1,1]}><Apron {...props} colors={cloth} shell={dressShell} panel={apronPanel} folds={dressFolds}/></group>}
function Shoe(){return <>
  <Piece color="#805334" position={[0,-.018,.014]} scale={[.024,.015,.034]} outline={false}/>
  <Piece color="#50382c" position={[0,-.029,.014]} scale={[.024,.005,.034]} outline={false}/>
  <Piece color="#724b32" position={[0,-.008,.022]} scale={[.020,.006,.010]} outline={false}/>
</>}
const body={...sBody, arm:sBody.arm*1.07, headUp:sBody.headUp+.004}
const armSpec=spec(body)
const point=new THREE.Vector3(),hand=new THREE.Vector3()
const smooth=THREE.MathUtils.smoothstep
function pose(B,st){
  const t=st.fishTime||0
  if(st.fishAction==='fishWelcome'){
    const nod=Math.sin(Math.PI*smooth(t,0,.8)), palm=Math.sin(Math.PI*smooth(t,.55,2.5))
    B.head.rotation.x+=.17*nod; B.head.rotation.z-=.055*palm
    B.upR.rotation.x-=.55*palm; B.foR.rotation.x-=.96*palm
    B.upR.rotation.z+=.23*palm; B.foR.rotation.y-=.79*palm
  }else if(st.fishAction==='fishStraighten' && st.catchProp){
    const reach=smooth(t,.2,1.05)*(1-smooth(t,2.25,2.9))
    const wipe=Math.sin(Math.PI*smooth(t,2.7,4.35))
    B.head.rotation.x+=.24*(reach+.4*wipe); B.chest.rotation.x+=.12*reach
    B.foR.localToWorld(hand.copy(armSpec.hdR).sub(armSpec.elR))
    st.catchProp.localToWorld(point.set(-.013,.024,.01))
    reachHand(B,armSpec,'R',hand.lerp(point,reach))
    B.upR.rotation.x-=.23*wipe; B.foR.rotation.z-=.55*wipe
  }else{
    if(st.fishAction==='fishReceive')B.head.rotation.x+=.16*Math.sin(Math.PI*smooth(t,2.65,3.85))
    catchHands(B,armSpec,st)
  }
}
const base={name:'Oharu',body,age:'adult',hair:{style:'chibi',c:hair},scarf:blue,
  outfit:{type:'shirt',skin,top:blue,bottom:blue,bare:true,legHem:hem,shoe:'#79522f',shoeY:.034,sleeve:'short'},
  ext:{Face,Hair,Sleeve,Boot:Shoe,Coat:Bodice,HipCloth:Dress,ring:.84,scarfY:-.008,knot:[0,.002,.011,.74]}}
const working={...base,ext:{...base.ext,life:pose}}
export default function Oharu({basket=true,st,scale=1,...props}){
  return <group scale={scale}><Character cfg={basket?working:base} st={st} res={90} {...props}/>
    {basket && <FishProp st={st}/>}</group>
}
