import React from 'react'
import {familyAction, familyDress, familyLife} from '../../animation/beeMotion.js'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Character, Merge, spec } from '../../GhibliPerson.jsx'
import BatchMember from '../rig/BatchMember.jsx'
import { accessoryBall } from '../rig/costume.js'
import { makeFace, makeHeadSDF, MIDFACE } from '../../art/chibi/castFace.jsx'
import { helmetGeo, sm } from '../../art/chibi/castHair.js'
import { NATSU } from './ChibiNatsu.jsx'
import { SACHI, Piece, Ears, Apron, drapedCloth, waist, hem, sleeve, rolledSleeve, lathe, sweptLock, clothPatch } from './ChibiFarmers.jsx'

const honey='#efa638', sage='#788650', cream='#fff1d4', brown='#603c22', skin='#ffc999'
const sides=[-1,1]
const sphere=accessoryBall(14,10)
function Oval(props){return <Piece geo={sphere} {...props}/>}
// Keep the nose, lips and chin on the same shorter profile as the facial paint.
const compactProfile=MIDFACE.map(([y,z,...detail])=>[y+.003,z,...detail])
const adult={...SACHI.body,skirt:'short',head:1.52,hand:1.24,shX:1.21,armR:[1.15,1.21,1.22],thumbDetail:1,armA:.54,foot:1.19,
  headS:[.97,.94,.98], cheek:[0,-.022,.014,.049,.028,.036,.015,.008],
  chin:[-.036,.017,.033,.016,.03,.012],midface:compactProfile,headUp:.002}
// Put her stature in the child body like Natsu and Yui. The common surface
// finish compensates external rig scale, which would thicken her ink.
const child={...NATSU.body,H:.696,head:1.76,hunch:-.115,shDrop:-.005,leg:.94,torso:1,arm:1.13,hand:1.24,armA:.59,shX:1.28,armR:[1.14,1.26,1.31],girth:1.16,bellyZ:.93,
  thumbDetail:1,legX:1.07,legR:1.14,legRs:[1.35,1.17,1.04],foot:1.24,headUp:-.002,headS:[1,.915,1],
  // A single broad lower arc. Don't combine Natsu's separate cheek pads with this jaw.
  cheek:[0,-.021,.015,.051,.028,.035,.016,.008],lumps:[],midface:compactProfile,
  chin:[-.036,.017,.034,.015,.029,.012],headInkScale:.5}
function face(shape,kid){
  return makeFace({kind:kid?'suzu':'sachi',shape,eyeS:1.075,blush:.82,featDy:-.001,
    featOff:{eyeDx:.0013,eyeDy:.001,browDy:kid ? .002 : .004,brow:{color:brown,width:.0033},
      mouthW:1.2,mouthH:1.48,mouth:.0037,nose:.002,glint:.78,blushColor:'#fb9275'}})
}
function Daisy(){
  return <>
    {[0,1,2,3,4].map(i=><group key={i} rotation-z={i*Math.PI*.4}>
      <Oval color="#fff7df" scale={[.005,.0067,.0035]} position-y={.008} outline={false}/>
    </group>)}
    <Oval color="#ffba31" scale={[.0056,.0056,.004]} position-z={.003} outline={false}/>
  </>
}
// The crown and brim meet on one circular seat around the hair cap.
const brim=lathe([[.057,-.001],[.074,-.001],[.085,-.002],[.096,-.005],
  [.1,-.006],[.102,-.004],[.101,-.002],[.098,-.001],[.086,.003],[.074,.005],[.057,.005]])
// Sample a hemisphere: the ribbon follows the same radius just above the brim.
const crownR=.061
const crown=lathe(Array.from({length:21},(_,i)=>{
  const a=i*Math.PI/40
  return [crownR*Math.cos(a),crownR*Math.sin(a)]
}))
const ribbon=lathe([.002,.004,.016,.018].map(y=>[Math.sqrt(crownR**2-y**2)+.001,y]))
function Hat({set}){
  return <group position={[0,.035,-.009]} rotation={[-.285,0,.074]}>
    <group ref={set('farmHat')}><Merge>
    <Piece geo={brim} color="#f3b344"/>
    <Piece geo={crown} color="#f7b948"/>
    <Piece geo={ribbon} color={sage} outline={false}/>
    <group position={[-.041,.017,.047]} rotation-y={-.64} scale={1.22}><Daisy/></group>
    </Merge></group>
  </group>
}
// Interleaved lobes turn around the shoulder and taper towards the tie.
const braid=[
  [-.057,-.042,-.002],[-.051,-.05,.011],[-.056,-.057,.021],
  [-.046,-.061,.028],[-.05,-.069,.034],[-.04,-.077,.036],
  [-.042,-.084,.038]
]
function Braid(){
  return <>
    {braid.map((p,i)=>{
      const w=.0165-i*.001
      return <Oval key={i} position={p} rotation={[.22,0,i%2 ? -.72 : .94]}
        color={i%2?brown:'#69402a'} scale={[w,w*1.28,w*.93]} outline={i<3}/>
    })}
    <Oval position={[-.038,-.092,.038]} color={sage} scale={[.013,.007,.012]} rotation-z={.26}/>
    <Oval position={[-.035,-.103,.038]} color={brown} scale={[.011,.014,.01]} rotation-z={.24}/>
  </>
}
function hairFor(shape,kid){
  const shell=helmetGeo({headSDF:makeHeadSDF(shape),locks:[],RH:kid ? [.069,.062,.066] : [.069,.064,.065],HC:[0,.003,-.004],
    // Lower the cap at Mitsuki’s left temple so the part lies flat above the side lock.
    baseY:(a,az)=>.035-.044*sm(.59,1.27,a)-(kid ? 0 : .017*sm(.36,.91,az)*(1-sm(.91,1.32,az)))-(kid ? .035*sm(1.41,2.65,a) : .044*sm(1.46,2.09,a)),
    grooves:false,tuck:kid ? .65 : 0,fl:.008,flBack:.012,hang:kid ? .96 : .84,pole:1,lip:.001})
  const fringe=kid ? [-1,0,1].map(i=>sweptLock([[0,.049,.017],[i*.014,.043,.04],[i*.027,.034,.056-Math.abs(i)*.005],[i*.034,.019+Math.abs(i)*.001,.058-Math.abs(i)*.009]],.021,.011,t=>sm(0,.57,t)*Math.sin(Math.PI*t)**.44))
    // Two arcs meet at a shared part above the right brow.
    :[sweptLock([[.026,.043,.033],[.018,.035,.052],[-.004,.031,.059],[-.031,.027,.054],[-.051,.011,.039],[-.062,.001,.022]],.011,.008,t=>Math.sin(Math.PI*t)**.62),
      sweptLock([[.026,.043,.033],[.032,.03,.047],[.045,.017,.039],[.055,.005,.03],[.06,-.014,.013]],.009,.006)]
  // Leave the braid clear and extend the opposite lock along the jaw.
  const temples=sides.map(d=>sweptLock([kid ? [d*.044,.031,.034] : [d*.044,.026,.023],[d*.054,.014,.033],
    [d*.053,-.012,.031],[d*.051,-.026,.03],
    !kid && d===1 ? [.048,-.045,.025] : [d*.048,-.036,.028]],
    kid ? .008 : .009,.012,t=>Math.sin(Math.PI*t)**(kid ? .42 : .55)))
  return function Hair({set}){
    return <group ref={set('hair')}><Merge>
      <Ears skin={skin} spread={kid ? .063 : .061}/>
      <group userData={{hair:true}}>
        <Piece geo={shell} color={brown}/>
        {fringe.map((geo,i)=><Piece key={i} geo={geo} color={!kid && i===0 ? '#69402a' : brown} outline={false}/>)}
        {kid && <Oval position={[0,.031,.056]} scale={[.019,.015,.011]} color={brown} outline={false}/>}
        {sides.map((d,i)=><group key={d}>
          {kid && <Oval color={brown} position={[d*.03,.031,.051]} scale={[.018,.015,.012]} rotation-y={d*.54} outline={false}/>}
          <Piece geo={temples[i]} color={brown}/>
          {kid && <group position={[d*.064,-.021,-.026]} rotation-z={-d*.42}>
            <Oval color={sage} scale={[.012,.018,.02]}/>
            <group ref={set(d<0?'tuftL':'tuftR')}><Merge><group userData={{hair:true}}>
            <Oval color={brown} position-x={d*.022} scale={[.025,.024,.024]}/>
            <Oval color={brown} position={[d*.032,-.006,.002]} scale={[.016,.017,.017]}/>
            </group></Merge></group>
          </group>}
        </group>)}
        {!kid && <Oval position={[0,-.021,-.033]} scale={[.052,.033,.033]} color={brown}/>}
        {!kid && <group ref={set('braid')} position={[-.057,-.039,-.002]}>
          <Merge><group position={[.057,.042,.002]} userData={{hair:true}}><Braid/></group></Merge>
        </group>}
      </group>
      {!kid&&<Hat set={set}/>}
    </Merge>
    {kid&&<>
      <group ref={set('daisy')} position={[.045,.031,.053]} rotation-y={.55} scale={1.23}><Merge><Daisy/></Merge></group>
      <group ref={set('pollen')} visible={false} position={[.035,-.021,.058]} rotation-y={.54}>
        <Merge>{[[0,0],[.007,.004],[-.006,.003],[.004,-.005]].map(([x,y],i)=>
          <Oval key={i} position={[x,y,.002]} scale={.0032} color="#ffbf27" outline={false}/>)}</Merge>
      </group>
    </>}
    </group>
  }
}
const collar=sides.map(d=>clothPatch(spec(adult),[[d*.018-.001,.254],[d*.018+.001,.254],[d*.015+.013,.274],[d*.015-.013,.274]],0,1,.004))
function Buttons({body}){
  const s=spec(body)
  return sides.map(d=><Oval key={d} color="#ffce52" position={[d*.037,s.chestY+.012,s.chest[0].z+s.chest[1].z*.88]}
    scale={[.008,.008,.005]} outline={false}/>)
}
function Collar(){
  const s=spec(adult)
  return <group position-y={-(s.bellyY+s.chestY)/2}>
    <Buttons body={adult}/>
    {collar.map((geo,i)=><Piece key={i} geo={geo} color="#ffe6b6" outline={false}/>)}
  </group>
}
// Widen below the waistband only. Both layers follow the same flare.
function flare(panel){
  const geo=drapedCloth(panel), pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i)
    const angle=Math.atan2(x,z/.94)*(panel ? .72 : 1)
    const raise=sm(waist,hem,y)
    const height=y+(panel ? .022 : .016)*raise+.006*raise*Math.sin(angle)**2
    const drop=THREE.MathUtils.clamp((waist+.007-height)/(waist-hem-.009),0,1)
    // Use the final height to fit both surfaces, including the shorter apron sides.
    const fullness=Math.sin(Math.PI*drop)
    const radius=.065+.023*drop+.006*fullness-.002*sm(.94,1,drop)+.001*drop*Math.cos(angle*10)+(panel ? .003 : 0)
    pos.setXYZ(i,radius*(1+.245*drop+.077*fullness)*Math.sin(angle),height,radius*.95*Math.cos(angle))
  }
  geo.computeVertexNormals()
  return geo
}
const dress=flare(false), panel=flare(true)
const pocket=new RoundedBoxGeometry(.077,.045,.012,3,.006)
const cell=new THREE.CylinderGeometry(.008,.008,.003,6)
function Pinafore({secondarySet,hipsY}){
  return <group ref={secondarySet?.('farmDress')} position-y={waist-hipsY}><Merge>
    <Apron hipsY={waist} secondarySet={secondarySet} shell={dress} panel={panel} folds={[]} bowScale={[1.94,1.63,.78]} bowZ={-.066} colors={{dress:sage,apron:honey,belt:honey,loop:honey,knot:'#d89028',tail:honey}}>
    <group position={[0,-.061,.082]} rotation-x={-.115}>
      <Piece geo={pocket} color="#cf862c" outline={false}/>
      {[[0,.008],[-.0075,-.005],[.0075,-.005]].map(([x,y],i)=><Piece key={i} geo={cell} position={[x,y,.007]} rotation-x={Math.PI/2} color="#ffcd55" outline={false}/>)}
    </group>
    </Apron>
  </Merge></group>
}
const strap=side=>{
  const x=side===1 ? .04 : .055
  return clothPatch(spec(child),[[x-.009,.15],[x+.009,.15],[-.021,.265],[-.039,.265]],0,side,.006)
}
// The strap bends around the hip. Start inside the two cloth panels so the
// narrow ends overlap even at the lower mobile rig resolution.
const straps=[strap(1),strap(-1),
  sweptLock([[.043,.167,-.042],[.052,.154,-.039],[.067,.15,-.026],
    [.075,.15,0],[.069,.15,.036],[.048,.15,.062]],.009,.004,()=>1)]
const kidSpec=spec(child)
function BeeBag({set}){
  return <group position-y={-(kidSpec.bellyY+kidSpec.chestY)/2}>
    <Buttons body={child}/>
    <group ref={set('bagStrap')} position={[-.03,.265,0]}><Merge>
      <group position={[.03,-.265,0]}>
        {straps.map((geo,i)=><Piece key={i} geo={geo} color={brown} outline={false}/>)}
      </group>
    </Merge></group>
    <group ref={set('farmBag')} position={[.048,.164,.066]}><Merge>
    <group position-y={-.015} rotation={[0,.45,.19]} scale={1.28}>
      {sides.map(d=><group key={d}>
        <Oval position={[-.033,d*.01,.003]} scale={[.015,.01,.006]} color={cream} rotation-z={-d*.4}/>
        <Oval position={[d*.01,.012,.017]} scale={.003} color="#442721" outline={false}/>
        <Oval position={[d*.009,.029,0]} scale={[.002,.01,.002]} color={brown} rotation-z={-d*.36}/>
        <Oval position={[d*.012,.037,0]} scale={.004} color={brown}/>
      </group>)}
      <Oval color="#ffbe31" scale={[.032,.029,.018]}/>
      <Oval position-y={-.002} color={brown} scale={[.032,.007,.021]} outline={false}/>
      <Oval position-y={-.021} color={brown} scale={[.024,.008,.013]} outline={false}/>
    </group>
    </Merge></group>
  </group>
}
function Sleeve(){
  return <Merge>
    <group scale={[1.17,1.03,1.17]}>
      <Piece geo={sleeve} color={cream}/>
      <Piece geo={rolledSleeve} color="#fff4da" outline={false}/>
    </group>
  </Merge>
}
// The rolled hems follow the legs through the shared shin portals.
const shorts=lathe([[.019,.037],[.026,.037],[.029,.04],[.029,.052],[.027,.055],[.019,.055]])
const shaft=lathe([[.019,.003],[.028,.004],[.028,.034],[.031,.037],[.031,.045],[.029,.047],[.018,.047]])
function boots(color){
  return function Boot(){
    return <group position={[0,-.021,.008]}>
      <Piece geo={shaft} color={color} position-z={-.007}/>
      <Oval color={color} scale={[.034,.021,.045]} position={[0,.004,.003]}/>
      <Oval color="#563726" scale={[.034,.006,.045]} position={[0,-.013,.003]} outline={false}/>
    </group>
  }
}
function makeMember(name,body,kid){
  const member=[name.toLowerCase(),name,kid ? .371 : .575,'']
  const cfg={name,age:kid?'kid':'adult',walk:{idle:'still'},body,hair:{style:'chibi',c:brown},
    outfit:{type:'overalls',top:cream,bottom:honey,skin,shoe:kid?sage:brown,shoeY:.049,
      sleeve:'short',separateSleeves:true,bare:true,legHem:kid ? .083 : .065,bibW:.038,backPockets:true,crossedStraps:true,button:'#ffcf59',cuffs:kid?'#ffbf53':null},
    ext:{act:familyAction(kid),life:familyLife(kid),post:familyDress,Face:face(body,kid),Hair:hairFor(body,kid),Sleeve,Boot:boots(kid?sage:brown),...(kid?{Coat:BeeBag,cuffGeo:shorts}:{HipCloth:Pinafore,Coat:Collar})}}
  return function Member({st,touch}){
    return <BatchMember member={member} st={st} touch={touch}>
      <Character cfg={cfg} st={st} res={touch?40:60} scale={kid ? 1 : .995}/>
    </BatchMember>
  }
}
export const Mitsuki=makeMember('Mitsuki',adult,false)
export const Koharu=makeMember('Koharu',child,true)
