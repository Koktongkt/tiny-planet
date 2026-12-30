import {sellerLife} from '../../animation/sellerMotion.js'
// Harbour D character study. Reuse the fitted adult blocks and give each
// seller an independent face, cut, colours and work silhouette.
import React,{useLayoutEffect} from 'react'
import {installMoments} from '../rig/moment.js'
import {Character,Merge,spec,coreSDF} from '../../GhibliPerson.jsx'
import {makeFace,makeHeadSDF} from '../../art/chibi/castFace.jsx'
import {helmetGeo,sm} from '../../art/chibi/castHair.js'
import {SACHI,TETSUO,Piece,Ears,Apron,drapedCloth,sweptLock,sleeve,rolledSleeve,lathe,clothPatch,skirt,waist} from './ChibiFarmers.jsx'
import * as THREE from 'three'

const sea='#346660',rust='#c75426',honey='#ffb92e',navy='#344048',brass='#eda03b',cream='#ffe4ad'
const sides=[-1,1]
const bead=new THREE.SphereGeometry(1,10,7)
function Detail(props){return <Piece geo={bead} outline={false} {...props}/>}
const cap=lathe([[.068,.024],[.069,.034],[.067,.044],[.062,.053],[.055,.061],[.046,.068],[.036,.073],[.024,.077],[.012,.0795],[0,.0805]])
const rib=lathe([[.063,.018],[.068,.017],[.071,.018],[.072,.021],[.072,.026],[.071,.034],[.069,.038],[.066,.039],[.063,.038]])
const tail=sweptLock([[0,0,0],[0,-.017,.003],[0,-.036,.004],[0,-.042,.004]],.010,.005)
const mirroredLocks=(path,w,d)=>sides.map(sign=>sweptLock(path.map(([x,y,z])=>[sign*x,y,z]),w,d))
const temple=mirroredLocks([[.047,.024,.037],[.054,.002,.029],[.052,-.024,.031],[.051,-.042,.03],[.044,-.048,.03]],.006,.006)
const forelock=sweptLock([[-.023,.044,.039],[-.006,.040,.055],[.021,.029,.051],[.049,.013,.039],[.061,-.006,.016]],.010,.005)
const part=sweptLock([[-.018,.045,.043],[-.031,.031,.047],[-.053,.009,.033],[-.059,-.008,.021]],.010,.006)
// Hair is swept back from the part, then wrapped around the bun.
const sweep=sweptLock([[-.019,.043,.037],[.005,.048,.047],[.033,.033,.048],[.055,.014,.034],[.061,.003,.003],[.052,.008,-.032],[.025,.028,-.055],[-.022,.039,-.058]],.009,.005)
const nape=sweptLock([[-.061,-.008,-.01],[-.048,-.024,-.043],[-.018,-.025,-.062],[.023,-.013,-.063],[.052,.001,-.04],[.064,.006,-.012]],.008,.004)
const bunLock=new THREE.SphereGeometry(1,20,14)
function Updo({hair}){
 return <>
  <Piece geo={sweep} color="#95491d" outline={false}/>
  <Piece geo={nape} color="#813d19" outline={false}/>
  <Piece geo={nape} position={[0,.016,-.002]} color="#94471d" outline={false}/>
  <Piece geo={forelock} color="#803918" outline={false}/>
  <Piece geo={part} color={hair} outline={false}/>
  {temple.map((geo,i)=><Piece key={i} geo={geo} color={hair} outline={false}/>)}
  <group position={[-.032,.052,-.047]} rotation-y={.4}>
   <Piece color={hair} scale={[.038,.036,.033]}/>
   {[0,1,2,3,4].map(i=><group key={i} rotation-z={i*2*Math.PI/5}>
    <Detail geo={bunLock} color={i%2?'#92431a':'#7c3618'} scale={[.022,.013,.028]} position={[0,.021,0]} rotation-z={.48}/>
   </group>)}
   <Detail geo={bunLock} color="#985027" position={[0,.001,-.018]} scale={[.031,.029,.019]}/>
   <Detail geo={bunLock} color={hair} position={[.003,.003,-.025]} scale={[.023,.024,.014]}/>
  </group>
  <group position={[-.048,.020,.044]} rotation-y={-.8}>
   {[-1,0,1].map(i=><group key={i} rotation-z={i*.93}><Detail color={honey} position={[0,.009,.002]} scale={[.0055,.010,.004]}/></group>)}
   <Detail color="#fff0c6" position-z={.005} scale={.0065}/>
  </group>
 </>
}
// The turned brim tilts down behind the ears. Fringe roots sit under the roll.
const fringe=[
 [[-.022,.038,.05],[-.016,.030,.060],[-.006,.021,.064],[.006,.014,.063],[.016,.013,.057]],
 [[-.012,.037,.052],[.003,.031,.061],[.015,.023,.062],[.025,.020,.058],[.036,.022,.05]],
 [[-.011,.037,.053],[-.025,.030,.059],[-.037,.020,.056],[-.049,.011,.048],[-.059,.012,.033]]
].map(path=>sweptLock(path,.008,.0055))
const wave=mirroredLocks([[.023,.034,.054],[.039,.025,.058],[.056,.009,.049],[.069,.001,.033],[.079,.006,.018]],.010,.008)
const curl=mirroredLocks([[.048,.020,.040],[.058,.003,.036],[.064,-.007,.029],[.072,-.011,.023],[.077,-.007,.012]],.008,.007)
const sideburn=mirroredLocks([[.05,.019,.036],[.055,.004,.032],[.054,-.015,.032],[.049,-.026,.029]],.006,.006)
const flip=mirroredLocks([[.057,.009,-.02],[.065,-.003,-.028],[.066,-.013,-.041],[.058,-.020,-.060],[.049,-.014,-.079]],.009,.008)
const crownLock=sweptLock([[-.015,.017,.060],[-.008,.002,.067],[0,-.012,.070],[.011,-.023,.065],[.020,-.025,.056]],.014,.007)
const lowLock=sweptLock([[-.018,-.006,.055],[-.014,-.025,.064],[-.004,-.037,.059],[.006,-.046,.050],[.015,-.051,.039]],.013,.008)
const ribbing=lathe([[.0718,.020],[.0723,.025],[.0715,.033],[.070,.036]],.018,-.009)
const tilt=-.32, capCentre=[0,-.003,.003], capWidth=.967
// Tuck roots under the tilted roll while keeping the free ends full.
const capFrame=new THREE.Matrix4().makeRotationX(tilt).scale(new THREE.Vector3(capWidth,1,1)).setPosition(...capCentre)
const inverseCap=capFrame.clone().invert()
function tuckRoots(geo){
 const pos=geo.attributes.position, point=new THREE.Vector3()
 for(let i=0;i<pos.count;i++){
  point.fromBufferAttribute(pos,i).applyMatrix4(inverseCap)
  const r=Math.hypot(point.x,point.z)
  const k=THREE.MathUtils.lerp(1,Math.min(1,.064/r),sm(.006,.017,point.y))
  point.x*=k
  point.z*=k
  point.applyMatrix4(capFrame)
  pos.setXYZ(i,point.x,point.y,point.z)
 }
 geo.computeVertexNormals()
 return geo
}
const rearLocks=Array.from({length:9},(_,i)=>{
 const yaw=Math.PI+(i-4)*.32
 const low=lowLock.clone().rotateZ(.19*Math.cos(i*2)).rotateY(yaw+.12).translate(0,.002*Math.cos(i*2.5)+.003*Math.abs(i-4)/4,0)
 const high=crownLock.clone().rotateZ(.20*Math.sin(i*2)).rotateY(yaw).translate(0,.003*Math.sin(i*2.5),0)
 return [tuckRoots(low),tuckRoots(high)]
})
for(const geo of [...fringe,...sideburn,...wave,...curl,...flip]) tuckRoots(geo)
function WatchCap({hair}){
 return <>
  {fringe.map((geo,i)=><Piece key={i} geo={geo} color={i===1?'#70401a':'#583014'} outline={false}/>)}
  {sides.map((i,j)=><group key={i}>
   <Piece geo={sideburn[j]} color={hair} outline={false}/>
   <Piece geo={wave[j]} color="#6c3916" outline={false}/>
   <Piece geo={flip[j]} color="#643617" outline={false}/>
   <Piece geo={curl[j]} color="#542c12" outline={false}/>
  </group>)}
  {rearLocks.map(([low,high],i)=><group key={i}>
   <Piece geo={low} color={i%2?'#512912':'#593016'} outline={false}/>
   <Piece geo={high} color={i%2?'#653516':'#5c3012'} outline={false}/>
  </group>)}
  <group rotation-x={tilt} position={capCentre} scale={[capWidth,1,1]}>
   <Piece geo={cap} color="#dc5919"/><Piece geo={rib} color="#ff972a"/>
   {Array.from({length:32},(_,i)=><Piece key={i} geo={ribbing} rotation-y={i*Math.PI/16} color="#da7525" outline={false}/>)}
   <group rotation-y={.55}>
    <Detail color="#bb6121" position={[0,.027,.072]} scale={[.0088,.0078,.002]}/>
    <Detail color={cream} position={[0,.027,.073]} scale={[.008,.007,.002]}/>
   </group>
  </group>
 </>
}

const mioBody={...SACHI.body,headS:[.968,1.027,1],hand:1.23,handL:1.06,handMask:1.25,
 shX:1.17,armA:.482,thumbDetail:1,skirtFlare:1.20,skirtTop:.86,girth:.925,chestW:1.02}
const fitted=spec(mioBody)
const bib=clothPatch(fitted,[[-.054,waist-.005],[.054,waist-.005],[.035,skirt.shY-.014],[-.035,skirt.shY-.014]],0,1,.005)
function straps(s,back){
 return sides.map(i=>{
  const a=i*(back?.012:.029),b=i*.034,y=waist
  return clothPatch(s,[[a-.008,y],[a+.008,y],[b+.008,s.shY+.01],[b-.008,s.shY+.01]],0,back?-1:1,.004)
 })
}
const front=straps(fitted,false),rear=straps(fitted,true)
const nagiBody={...TETSUO.body,head:1.50,headS:[1,1.045,1],leg:.94,torso:1.12,
  headUp:.014,neckRadiusScale:.87,headBlend:.005,headInkScale:.92,jawAO:.78,
  cheek:[0,-.024,.007,.055,.034,.036,.013,.027],chin:[-.042,.012,.039,.015,.03,.013],
  shoulder:1.22,shX:1.17,arm:1.15,armA:.42,armR:[1.23,1.34,1.32],
  thumbDetail:1,soleY:.006,hand:1.46,handL:1.03,handMask:1.46,legRs:[1.1,1.3,1.65],legX:1.06,girth:1.18}
const work=spec(nagiBody)
const workPocket=clothPatch(work,[[-.027,work.chestY-.045],[.027,work.chestY-.045],[.027,work.chestY-.009],[-.027,work.chestY-.009]],.006,1,.003)
// Fit the embroidery to the curved bib at bake time, including the stitches at its outer edges.
function onPocket(geo,x=0,y=0){
 const pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){
  const u=pos.getX(i)+x,v=pos.getY(i)+work.chestY-.029+y
  let z=.08
  while(z>0 && coreSDF(work,u,v,z)>0) z-=.00025
  pos.setXYZ(i,u,v,z+.0037+pos.getZ(i))
 }
 geo.computeVertexNormals()
 return geo
}
const hook=onPocket(new THREE.TorusGeometry(.009,.0016,6,20,Math.PI).rotateZ(Math.PI))
const eyelet=onPocket(new THREE.TorusGeometry(.003,.001,5,12),0,.010)
const shank=onPocket(new THREE.CylinderGeometry(.0014,.0014,.017,8,4))
const tips=sides.map(i=>onPocket(bead.clone().scale(.0025,.003,.001),i*.009))
function Bib({fish}){
 const s=fish?skirt:work
 return <group position-y={-(s.bellyY+s.chestY)/2}>
  {(fish?[...front,...rear,bib]:[]).map((geo,i)=><Piece key={i} geo={geo} color={fish?sea:navy} outline={false}/>)}
  {sides.map(i=><Detail key={i} color={brass} position={fish?[i*.029,.25,.039]:[i*.042,work.chestY-.004,.041]} scale={fish?.006:.008}/>)}
  {!fish&&<Piece geo={workPocket} color="#29363f" outline={false}/>}
  {!fish&&<group>
   {bibStitches.map((geo,i)=><Detail key={i} color="#c19b68" geo={geo}/>)}
   {[hook,shank,eyelet,...tips].map((geo,i)=><Detail key={i} color={cream} geo={geo}/>)}
  </group>}
 </group>
}
const pocket=new THREE.PlaneGeometry(.061,.041,10,7)
const pos=pocket.attributes.position
for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),y=pos.getY(i)
 pos.setXYZ(i,x,y+.004*(x/.031)**4*(.5-y/.041),-.17*y-6*x*x)
}
pocket.computeVertexNormals()
// Follow the curved pocket face so the stitches sit flush around its rim.
const stitches=[]
for(const side of sides){
 for(let i=-4;i<=4;i++) stitches.push([i*.006,side*.017,.0018,.00052])
 for(let i=-2;i<=2;i++) stitches.push([side*.027,i*.006,.00052,.0018])
}
const bibStitches=stitches.map(([x,y,w,h])=>onPocket(bead.clone().scale(w,h,.0007),x*.86,y*.94))
// Ease the skirt, apron and pleat shadows together into a fitted waistband.
function gathered(apron,angle=null){
 const geo=drapedCloth(apron,angle)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const t=THREE.MathUtils.clamp((waist+.007-p.getY(i))/(waist-skirt.skirt[2]+.011),0,1)
  const gather=sm(0,.30,t), fullness=Math.sin(Math.PI*t)*(.086+.055*t)
  const width=.967+.033*gather+fullness-.042*t**6
  const depth=.948+.052*gather+.064*Math.sin(Math.PI*t)-.024*t**6
  p.setXYZ(i,p.getX(i)*width,p.getY(i),p.getZ(i)*depth)
 }
 geo.computeVertexNormals()
 return geo
}
// Round the belt edge inward to meet the bib and blouse above the gathered fabric.
const sash=lathe([[.063,waist-.002],[.068,waist-.001],[.069,waist+.001],[.067,waist+.007],[.064,waist+.010],[.060,waist+.011]])
const mioDress={sash,bowZ:-.065,shell:gathered(false),panel:gathered(true),
 folds:Array.from({length:10},(_,i)=>gathered(false,(i+.32)*Math.PI/5))}
function Dress(props){
 return <group scale-x={.927}><Apron {...props} {...mioDress} beltScale={[.988,1,.948]} bowScale={[1.65,1.42,.98]} colors={{dress:rust,pleat:'#a03b20',apron:sea,belt:'#264d46',loop:sea,knot:sea,tail:sea}}>
  <group position={[0,.131-waist,.0845]}>
   <Piece geo={pocket} color="#284f49" outline={false}/>
   {stitches.map(([x,y,w,h],i)=><Detail key={i} color="#c2b98e" position={[x,y+.004*(x/.031)**4*(.5-y/.041),.0006-.17*y-6*x*x]} scale={[w,h,.00042]} rotation-y={12*x}/>)}
   <group rotation-x={-.17} position-z={.002}>
    <Detail color={cream} scale={[.012,.007,.0015]} position-x={-.003}/>
    {sides.map(i=><Detail key={i} color={cream} position={[.01,i*.002,0]} scale={[.005,.0025,.001]} rotation-z={i*.55}/>)}
    <Detail color={sea} position={[-.009,.001,.0015]} scale={.0011}/>
   </group>
  </group>
 </Apron></group>
}
const sole=lathe([[0,-.034],[.023,-.034],[.026,-.032],[.026,-.027],[.024,-.025],[0,-.025]])
const cuff=lathe([[.024,.011],[.031,.011],[.033,.014],[.034,.030],[.032,.033],[.024,.033]])
function Boots({fish}){
 return <>
  {!fish&&<Piece geo={cuff} color="#71889f" outline={false} position-z={.003}/>}
  <Piece color="#693d21" scale={fish?[.026,.020,.037]:[.029,.022,.039]} position={[0,-.012,.011]}/>
  <Detail color="#452816" geo={sole} scale={[fish?1:1.14,1,1.48]} position-z={.011}/>
 </>}
function shopkeeper(fish){
 const base=fish?SACHI:TETSUO,top=fish?'#ffe4b9':'#407e70'
 const skin=fish?'#ffc691':'#f0aa67',hair=fish?'#8c461b':'#613811'
 const body=fish?mioBody:nagiBody
 const Face=makeFace({kind:fish?'sachi':'nagi',shape:body,eyeS:fish?1.14:1.17,restOpen:1,blush:fish?.72:1.06,
  featOff:{eyeDx:fish?.001:.002,eyeDy:fish?.003:.002,browDy:fish?.0005:-.0005,
    ...(!fish && {relaxedLid:true,irisWidth:.62,irisHeight:1.05,eyeHeight:1.01,glintY:.23,
      blushColor:'#ff7844',iris:{edge:'#402017',top:'#3d2016',mid:'#643421',glow:'#794531'}}),brow:{straight:!fish,color:hair,width:fish?.0038:.0075,extra:.001},
    mouth:fish?.005:.006,mouthW:fish?1.65:1.77,nose:fish?.002:.004,button:true,glint:fish?.72:.5,linerWing:fish}})
 const shell=helmetGeo({headSDF:makeHeadSDF(body),
   locks:fish?[[-1.25,-.23,.019,.021,.006,-.010],[-.45,1.34,.021,.019,.006,-.014]]:
    [[-1.4,-.57,-.009,.014,.008],[-.8,-.18,.018,.016,.009],[-.36,.32,.021,.016,.01,-.005],[.18,.9,.017,.015,.01],[.66,1.4,-.009,.014,.007]],
   baseY:a=>.042-.056*sm(.64,1.46,a)-(fish?.032:.045)*sm(1.44,2.27,a),HC:[0,.004,-.004],RH:fish?[.066,.068,.064]:[.065,.064,.064],
   tuck:.95,fl:.006,flBack:.012,hang:fish?.96:.74,pole:1,front:.007,lip:.001,grooves:false})
 function Hair({set}){
   return <group ref={set('hair')}><Merge>
    <Ears skin={skin} spread={fish?.056:.061}/>
     <Piece geo={shell} color={hair}/>
     {fish?<Updo hair={hair}/>:<WatchCap hair={hair}/>}
   </Merge></group>
 }
 function Sleeve(){return <Merge><Piece scale={fish?1:1.12} geo={sleeve} color={top}/><Piece scale={fish?1:1.12} geo={rolledSleeve} color={fish?'#f4c88f':'#94c3a0'} outline={false}/></Merge>}
 function Boot(){return <Boots fish={fish}/> }
 function Coat(){return <Bib fish={fish}/>}
 return {name:fish?'Mio':'Nagi',age:'adult',body,hair:{style:'chibi',c:hair},scarf:fish?rust:'#ffb315',
   outfit:{...base.outfit,skin,top,separateSleeves:true,bottom:fish?rust:navy,crossedStraps:!fish,acc2:'#788fa5',shoe:'#66381e',button:brass},
   ext:{life:sellerLife(fish),Hair,Face,Sleeve,Coat,Boot,tailGeo:tail,tails:[-.45,.45],scarfY:fish?0:-.001,ring:fish?1.14:1.21,knot:[0,-.005,fish?.016:.011,fish?.99:1.10],...(fish?{HipCloth:Dress}:{})}}
}
const tackle=shopkeeper(false),catchShop=shopkeeper(true)
export default function Seller({fish,st,touch}){
 useLayoutEffect(()=>installMoments(st,fish?'Mio':'Nagi',window.matchMedia('(prefers-reduced-motion: reduce)').matches),[st,fish])
 return <Character cfg={fish?catchShop:tackle} st={st} res={touch?40:56} scale={fish?1.045:.957}/>
}
