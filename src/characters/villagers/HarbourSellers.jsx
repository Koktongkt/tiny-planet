// Harbour D character study. Reuse the fitted adult blocks and give each
// seller an independent face, cut, colours and work silhouette.
import React from 'react'
import {Character,Merge} from '../../GhibliPerson.jsx'
import {makeFace,makeHeadSDF} from '../../art/chibi/castFace.jsx'
import {helmetGeo,sm} from '../../art/chibi/castHair.js'
import {SACHI,TETSUO,Piece,Ears,Apron,sweptLock,sleeve,rolledSleeve,lathe,clothPatch,skirt,waist} from './ChibiFarmers.jsx'

const sea='#226664',rust='#b75736',honey='#f6bd52',dark='#32262a'
const cap=lathe([[.067,.023],[.068,.039],[.062,.055],[.046,.070],[.022,.079],[0,.08]])
const rib=lathe([[.066,.019],[.070,.022],[.070,.035],[.067,.038],[.063,.036]])
const bib=clothPatch(skirt,[[-.034,waist],[.034,waist],[.031,skirt.shY-.012],[-.031,skirt.shY-.012]],0,1,.005)
const braid=sweptLock([[-.043,.03,.043],[-.012,.044,.052],[.016,.029,.055],[.046,.012,.044],[.055,-.008,.027]],.012,.005)
const fringe=sweptLock([[.034,.042,.042],[.012,.035,.051],[-.018,.021,.054],[-.047,.014,.036]],.012,.005)
function shopkeeper(fish){
 const base=fish?SACHI:TETSUO,top=fish?'#ebe1bf':sea
 const skin=fish?'#f3bf91':'#dca074',hair=fish?'#803e2e':dark
 const body={...base.body,headS:fish?[.968,1.027,1]:[.973,1.056,1]}
 const Face=makeFace({kind:fish?'sachi':'tetsuo',shape:body,eyeS:fish?1.14:1.03,restOpen:fish?.95:.77,blush:fish?.5:.23,
  featOff:{eyeDx:fish?.002:.001,eyeDy:fish?.001:.002,browDy:.002,brow:{color:hair,width:fish?.0024:.0034},
    mouth:fish?.007:.005,mouthW:fish?1.6:1.32,nose:.003,glint:.72,linerWing:fish}})
 const shell=helmetGeo({headSDF:makeHeadSDF(body),locks:[[-1.35,-.46,.005,.019,.008],[-.61,.12,.017,.018,.01],[.07,.87,.006,.018,.007],[.8,1.56,-.03,.014,.006]],
   baseY:a=>.042-.066*sm(.42,1.44,a)-.027*sm(1.44,2.27,a),HC:[0,.004,-.004],RH:[.066,.068,.064],
   tuck:.95,fl:.012,flBack:.02,hang:.96,pole:1,front:.007,lip:.001,grooves:false})
 function Hair({set}){
   return <group ref={set('hair')}><Merge>
    <Ears skin={skin} spread={fish?.056:.061}/>
    <Piece geo={shell} color={hair}/><Piece geo={fish?braid:fringe} color={hair} outline={false}/>
    {fish?<><Piece color={hair} position={[-.036,.053,-.044]} scale={[.035,.033,.036]}/>
      <Piece color={honey} position={[-.056,.044,.018]} scale={[.016,.01,.009]} rotation-z={.56}/>
      <Piece color={honey} position={[-.057,.029,.019]} scale={[.013,.008,.008]} rotation-z={-.55}/>
      <Piece color="#fff0bf" position={[-.059,.036,.024]} scale={[.006,.006,.006]}/>
      {[-1,1].map(i=><Piece key={i} color={hair} position={[.054*i,-.006,.021]} scale={[.009,.034,.012]} rotation-z={i*.07}/>)}
    </>:<><Piece geo={cap} color="#be663a"/><Piece geo={rib} color="#dc8443"/>
      <Piece color="#ffe4aa" position={[.034,.03,.061]} scale={[.008,.006,.002]} rotation-y={.5}/></>}
   </Merge></group>
 }
 function Sleeve(){return <Merge><Piece geo={sleeve} color={top}/><Piece geo={rolledSleeve} color={fish?'#d2bea0':'#679584'} outline={false}/></Merge>}
 function Dress(props){return <Apron {...props} colors={{dress:rust,pleat:'#914631',apron:sea,belt:'#175552',loop:sea,knot:sea,tail:sea}}/>}
 function Bib(){return <group position-y={-(skirt.bellyY+skirt.chestY)/2}><Piece geo={bib} color={sea} outline={false}/></group>}
 return {name:fish?'Mio':'Nagi',age:'adult',body,hair:{style:'chibi',c:hair},scarf:fish?rust:honey,
   outfit:{...base.outfit,skin,top,bottom:fish?rust:'#394858',acc2:'#526779',shoe:'#583f33'},
   ext:{Hair,Face,Sleeve,...(fish?{HipCloth:Dress,Coat:Bib,ring:.89,knot:[-.009,.003,.013,.74]}:{Boot:base.ext.Boot})}}
}
const tackle=shopkeeper(false),catchShop=shopkeeper(true)
export default function Seller({fish,st,touch}){
 return <Character cfg={fish?catchShop:tackle} st={st} res={touch?40:56} scale={fish?1.045:.965}/>
}
