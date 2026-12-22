import React from 'react'
import {MASARU_HEIGHT} from '../../world/storeFit.js'
import BatchMember from '../rig/BatchMember.jsx'
import {masaruLife,masaruContact} from '../../animation/masaru.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as THREE from 'three'
import {Character, Merge, spec} from '../../GhibliPerson.jsx'
import {makeFace, makeHeadSDF} from '../../art/chibi/castFace.jsx'
import {helmetGeo, sm} from '../../art/chibi/castHair.js'
import {TETSUO, Piece, Ears, sweptLock, clothPatch, sleeve, rolledSleeve, lathe} from './ChibiFarmers.jsx'

const skin='#ffc48d', hair='#643b27', shirt='#ffe3af', teal='#365c50', rust='#ca542d', gold='#ffbf3d'
const sides=[-1,1]
const body={...TETSUO.body,head:1.62,headS:[.976,1.045,1],headUp:.019,headInkScale:.91,
  // Front trace, normalised at the spectacle line. Keep the cheek width
  // down to mouth height before turning under into a broad, shallow chin.
  cheek:[0,-.034,.007,.057,.030,.038,.012,.005],
  chin:[-.044,.013,.037,.019,.032,.010],
  lumps:[[-.033,.019,.025,.022,.019,.012,.032]],
  shoulder:1.24,shX:1.24,girth:1.23,bellyZ:.99,leg:.96,torso:1.12,arm:1.16,armA:.44,
  armR:[1.22,1.29,1.26],hand:1.38,handL:1.06,thumbDetail:1,soleY:.006,legRs:[1.12,1.29,1.6]}
const Face=makeFace({kind:'masaru',shape:body,eyeS:.48,blush:.79,
  blushAt:{dx:.002,dy:-.003,dr:1.03},fy0:-.056,
  wire:{r:.0207,offsetX:.0036,wire:'#533022',ink:'#37221a',rim:[.00126,.0008],ear:[.062,-.016,.002]},
  featOff:{brow:{color:hair},browDy:.0028,eyeDx:.0005,eyeDy:.0006,
    mouth:.014,mouthW:1.16,nose:.0045,solidEye:true,eyeHeight:1.6}})
// Sweep the part into the temples and taper the hairline behind both ears.
const shell=helmetGeo({
  headSDF:makeHeadSDF(body),
  locks:[[-1.37,-.62,.008,.025,.008],[-.94,-.36,.033,.02,.01],
    [-.42,.67,.031,.018,.009,-.008],[.48,1.35,.012,.02,.01]],
  baseY:a=>.046-.056*sm(.68,1.46,a)-.038*sm(1.56,2.46,a)
    -.004*sm(2.36,3.14,a)+.0006*Math.cos(a*9)*sm(1.75,2.55,a),
  HC:[0,.005,-.004],RH:[.070,.069,.064],tipBand:5,level:.042,
  tuck:.95,fl:.009,flBack:.014,hang:.98,pole:1,front:.007,lip:.0012,grooves:false
})
// Low relief waves wrap around the back of the head, fading under the part.
const pos=shell.attributes.position
for(let i=0;i<pos.count;i++){
  const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i)+.004
  const az=Math.atan2(x,z)
  const weight=sm(1.15,1.95,Math.abs(az))*sm(.075,.044,y)*sm(-.05,-.025,y)
  const swell=weight*(.0015+.0016*Math.cos(8*az+28*y)+.0007*Math.sin(5*az-52*y))
  // Curl under at the nape so the hair meets the back of the neck.
  const tuck=sm(1.68,2.5,Math.abs(az))*sm(-.022,-.054,y)
  pos.setXYZ(i,x*(1-.19*tuck)+Math.sin(az)*swell,y,z-.004+Math.cos(az)*swell+.010*tuck)
}
shell.computeVertexNormals()
// The reference has an off-centre part, swept wing and a second,
// shorter layer above each ear. Spread those locks without scaling the skull.
const fringe=[
  sweptLock([[-.017,.038,.044],[.001,.046,.054],[.03,.032,.054],[.054,.022,.041],[.074,.023,.015]],.016,.012),
  sweptLock([[-.015,.038,.04],[-.036,.046,.051],[-.054,.029,.04],[-.051,.005,.031]],.012,.009),
  sweptLock([[-.012,.043,.034],[-.018,.065,.032],[-.04,.071,.024],[-.064,.057,.015]],.0085,.008,t=>Math.sin(Math.PI*t)**.86),
  sweptLock([[-.019,.044,.033],[.009,.065,.036],[.038,.056,.029],[.063,.041,.013],[.075,.024,.004]],.012,.01),
  sweptLock([[-.016,.038,.044],[.003,.04,.055],[.028,.024,.055],[.054,.019,.039],[.071,.022,.017]],.009,.006),
  sweptLock([[-.017,.043,.036],[-.043,.046,.031],[-.064,.028,.014],[-.081,.009,.002]],.011,.009),
  sweptLock([[.034,.043,.032],[.059,.03,.031],[.075,.015,.001],[.078,-.003,-.013]],.012,.009),
  sweptLock([[-.048,.035,.022],[-.063,.015,.024],[-.069,-.002,.008],[-.065,-.018,-.005]],.009,.008),
  sweptLock([[.049,.026,.033],[.062,.011,.025],[.067,-.004,.002],[.066,-.019,-.012]],.009,.008)
]
// Overlapping short layers follow the back of the crown.
const crown=[
  sweptLock([[-.033,.057,-.018],[-.026,.048,-.048],[.003,.029,-.064],[.034,.016,-.06],[.06,.003,-.034]],.011,.004),
  sweptLock([[-.056,.027,-.029],[-.044,.012,-.055],[-.018,-.005,-.067],[.019,-.016,-.062],[.045,-.024,-.041]],.009,.004)
]
// Keep both tips tapered and let the inner edges meet below the nose.
const whiskers=sides.map(d=>sweptLock([[-d*.002,-.036,.056],[d*.006,-.037,.056],
  [d*.013,-.0398,.053],[d*.021,-.040,.049]],.0048,.0048,t=>Math.sin(Math.PI*t)**.74))
const temples=sides.map(d=>sweptLock([[d*.054,.019,.036],[d*.06,.009,.029],
  [d*.062,-.003,.021],[d*.056,-.022,.019]],.0048,.005))
const pencil=new THREE.CylinderGeometry(.0035,.0035,.044,6)
const point=new THREE.ConeGeometry(.0035,.008,6)
function Hair({set,secondary}){
  const Grip=secondary?Merge:React.Fragment
  return <group ref={set('hair')}><Merge>
    <Ears skin={skin} spread={.0595}/>
    <group userData={{hair:true}}>
      {[shell,...fringe].map((geo,i)=><Piece key={i} geo={geo} color={i===1 || i===3 ? '#714129' : hair}/>)}
      {crown.map((geo,i)=><Piece key={'crown'+i} geo={geo} color="#693e29" outline={false}/>)}
    </group>
    {whiskers.map((geo,i)=><Piece key={'lip'+i} geo={geo} color="#70412b" outline={false}/>)}
    {temples.map((geo,i)=><Piece key={'side'+i} geo={geo} color="#a58c75" outline={false}/>)}
    <group ref={secondary ? set("pencil") : undefined} position={[.077,-.005,.009]} rotation={[-.87,0,-.44]}><Grip>
      <Piece geo={pencil} color={gold}/>
      <Piece geo={point} position-y={.026} color="#ffd9a2" outline={false}/>
      <Piece color="#382a22" position-y={.0295} scale={.0016} outline={false}/>
    </Grip></group>
  </Merge></group>
}
const S=spec(body), waist=S.bellyY+.01
const bib=clothPatch(S,[[-.059,waist-.004],[.059,waist-.004],[.039,S.shY-.015],[-.039,S.shY-.015]],0,1,.004)
const straps=sides.flatMap(s=>sides.map(d=>clothPatch(S,[[s*.032-.008,waist],[s*.032+.008,waist],
  [s*.039+.008,S.shY+.024],[s*.039-.008,S.shY+.024]],0,d,d<0 ? .0028 : .003)))
const collar=sides.map(s=>clothPatch(S,[[s*.013,S.shY-.012],[s*.014,S.shY-.012],[s*.027,S.shY+.015],[0,S.shY+.012]].map((p,i,a)=>s>0?p:a[i^1]),0,1,.005))
function Coat(){
  return <group position-y={-(S.bellyY+S.chestY)/2}>
    {[bib,...straps].map((geo,i)=><Piece key={i} geo={geo} color={teal} outline={false}/>)}
    {collar.map((geo,i)=><Piece key={i} geo={geo} color="#fff1cb" outline={false}/>)}
  </group>
}
// The sash dips towards the knot. Use the same curve for the apron top.
function drape(profile,span=2*Math.PI,flare=false){
  const geo=lathe(profile,span,-span/2)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const a=Math.atan2(x,z), t=THREE.MathUtils.clamp(-y/.091,0,1)
    const fold=flare ? .0016*t*Math.cos(a*8) : 0
    // The back is shallower than the stomach. Taper the band there,
    // leaving the front deep enough to cover both bib and apron.
    const depth=flare ? 1 : .93-.106*sm(0,.055,-z)
    p.setXYZ(i,x+fold*Math.sin(a),y-.005*Math.cos(a)*(1-t)+.0025*Math.sin(a*2)*(1-t)+.003*t*(1-Math.cos(a)),
      z*depth+fold*Math.cos(a))
  }
  geo.computeVertexNormals()
  return geo
}
const cloth=drape([[.088,-.089],[.091,-.09],[.092,-.087],[.091,-.075],
  [.088,-.05],[.085,-.026],[.082,-.012],[.079,0]],3.54,true)
const hem=drape([[.092,-.088],[.0926,-.086],[.0924,-.0845]],3.54,true)
const tie=drape([[.078,-.009],[.082,-.010],[.085,-.008],[.086,-.004],[.0855,.004],
  [.083,.009],[.079,.01],[.074,.008]])
const knot=new RoundedBoxGeometry(.024,.021,.011,3,.005)
const crease=new RoundedBoxGeometry(.004,.019,.002,2,.0009)
const tails=sides.map(d=>{
  const length=d<0 ? .049 : .039
  const geo=new RoundedBoxGeometry(.014,length,.004,3,.0019)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), t=.5-p.getY(i)/length
    p.setXYZ(i,x*(.73+.32*t)+d*(.005+.012*t+.003*Math.sin(t*5))+.002*t*t,
      -length*t-.006+d*x*t*.36,p.getZ(i)+.071-.002*Math.sin(t*2.2))
  }
  geo.computeVertexNormals()
  return geo
})
const book=new RoundedBoxGeometry(.028,.036,.005,2,.002)
const pocket=new RoundedBoxGeometry(.04,.034,.005,2,.0024)
const seam=new RoundedBoxGeometry(.04,.003,.004,2,.001)
function Apron({hipsY,secondarySet}){
  const Part=secondarySet?Merge:React.Fragment
  return <group position={[0,waist-hipsY,.006]}>
    <group ref={secondarySet?.("apron")}><Part>
    <Piece geo={cloth} color={teal} scale-z={.78}/>
    <Piece geo={hem} color="#29493f" scale-z={.78} outline={false}/>
    <group position={[-.044,-.051,.063]} rotation-y={-.43}>
      <group ref={secondarySet?.("notebook")} position-y={.011} rotation-z={.11}>
        <Part>
          <Piece geo={book} color="#c8432a" position-z={-.001}/>
          <Piece geo={book} color="#ffdda1" scale={[.94,.96,.77]} position-z={.001} outline={false}/>
        </Part>
        <group ref={secondarySet?.("cover")} position={[-.014,0,.003]}>
          <Piece geo={book} color="#c8432a" scale={[1,1,.24]} position-x={.014} outline={false}/>
        </group>
      </group>
      <Piece geo={pocket} color="#41685a" position-z={.004} outline={false}/>
      <Piece geo={seam} color="#527869" position={[0,.015,.006]} outline={false}/>
    </group>
    <group position={[.047,-.064,.061]} rotation-y={.43}>
      {[0,1,2,3].map(i=><group key={i} rotation-z={i*Math.PI/2}>
        <Piece position-y={.0063} scale={[.0046,.0055,.0018]} color={gold} outline={false}/>
      </group>)}
    </group>
    </Part></group>
    <Piece geo={tie} color={rust} scale={[.968,1,.87]}/>
    <group ref={secondarySet?.("sashEnds")}><Part>
    {tails.map((geo,i)=><Piece key={i} geo={geo} color={i?'#d15a31':'#b94727'}/>)}
    </Part></group>
    <Piece geo={knot} color="#dc6337" position={[0,-.005,.070]} rotation-z={-.2}/>
    <Piece geo={crease} color="#e87542" position={[-.005,-.004,.075]} rotation-z={-.25} outline={false}/>
  </group>
}
function Sleeve(){
  return <Merge><Piece geo={sleeve} color={shirt} scale={1.15}/><Piece geo={rolledSleeve} scale={1.15} color="#fff0cd" outline={false}/></Merge>
}
const sole=lathe([[0,-.006],[.91,-.006],[1,-.004],[1,.001],[.9,.004],[0,.004]])
const cuff=lathe([[.023,.011],[.032,.011],[.036,.015],[.036,.031],[.031,.033],[.023,.033]])
function Boot(){
  return <>
    <Piece geo={cuff} color="#605149" position-z={.003}/>
    <Piece color="#884827" scale={[.033,.024,.046]} position={[0,-.012,.011]}/>
    <Piece geo={sole} color="#492c23" scale={[.034,1,.046]} position={[0,-.034,.011]} outline={false}/>
  </>
}
const cfg={name:'Masaru',age:'adult',walk:{idle:'still'},body,hair:{style:'chibi',c:hair},
  outfit:{type:'shirt',skin,top:shirt,bottom:'#453932',shoe:'#884827',shoeY:.045,sleeve:'short',separateSleeves:true},
  ext:{Hair,Face,Coat,HipCloth:Apron,Sleeve,Boot}}
const member=['masaru','Masaru',MASARU_HEIGHT,'']
const moving={...cfg,ext:{...cfg.ext,life:masaruLife,post:(refs,st)=>masaruContact(refs,st,S)}}
export default function Masaru({st,touch}){
  if(st.contextual)return <BatchMember member={member} st={st} touch={touch}>
    <Character cfg={moving} st={st} res={touch?40:56}/>
  </BatchMember>
  return <Character cfg={cfg} st={st} res={touch?40:56}/>
}
