import {animalOutline} from '../animals/ink.js'
import {wildlifeTemplate} from '../memory/wildlife.js'
import * as T from 'three'
import {compose,mkOutline} from '../props/kit.js'

// Approved phase 10A proportions. Keep the artwork in model space and scale the entire rig.
const white='#fff9ef',ink='#44312c',orange='#ffa13a',h=.585
const outline=animalOutline('gull',mkOutline)
const headInk=animalOutline('gull',mkOutline,'head')
function part(build,stroke=outline){
 const group=compose(k=>{
 const b=(r,p,c,rot=[0,0,0],out=true)=>k.ball(r,p,c,{rot,out,lo:[12,9]})
 build(k,b)
 })
 for(const mesh of group.children)if(mesh.userData.outline)mesh.material=stroke
 return group
}
function model(keep){
 const body=part((k,b)=>{
b([.53,.445,.74],[0,h,-.07],white,[.08,0,0])
for(let s of [-1,1]){
 b([.156,.056,.355],[s*.104,h+.11,-.83],white,[.24,-s*.22,0])
 }
 })
 const feet=part((k,b)=>{
 for(const s of [-1,1]){
 let x=s*.2
 b([.042,.16,.043],[x,.167,0],orange,[0,0,0])
 b([.117,.045,.155],[x,.05,.056],orange)
 for(let i=-1;i<=1;i++)b([.054,.042,.099],[x+.075*i,.047,.132],orange,[0,i*.32,0],false)
 }
 })
 const folded=part((k,b)=>{
 for(const s of [-1,1]){

 b([.146,.29,.48],[s*.458,h+.046,-.14],'#acbcd1',[.23,0,0])
 for(let i=0;i<3;i++){
 let z=-.65+i*.096,y=h+.034-i*.092,x=s*(.444+i*.017)
 b([.089,.088,.24],[x,y,z],'#515771',[.12,-s*.32,0])
 b(.031,[x+s*.112,y+.016,z-.105],white,undefined,false)
 b([.092,.088,.291],[s*(.562+i*.007),y+.043,z+.31],["#9baec7","#a6bad4","#b4c5dc"][i],[.08,-s*.20,0],true)
 }
 for(let i=0;i<2;i++) b([.086,.096,.231],[s*(.568+i*.017),h+.183-i*.105,-.085+i*.115],i?"#c2d1e3":"#cfdaea",[-.28,-s*.13,0])
 }
 })
 const wings=[-1,1].map(s=>part((k,b)=>{

 b([.68,.126,.36],[s*.83,1,-.04],'#b9c9dc',[0,0,s*.41])
 for(let i=0;i<6;i++){
 let x=1.57-.145*i,y=1.29-.085*i,z=.094-.154*i
 b([.48,.073,.12],[s*x,y,z],i<4?'#515771':'#9daec7',[0,s*.25,s*.39])
 if(i<4)b(.041,[s*(x+.287),y+.153,z-.088],white,undefined,false)
 b([.404,.098,.14],[s*(x-.285),y-.054,z+.055],'#b6c6da',[0,s*.22,s*.34],false)
 }
 }))
 const head=part((k,b)=>{

 b([.524,.48,.487],[0,0,0],white)
 for(let s of [-1,1]){
 b([.065,.048,.174],[s*.049,s===1?.475:.438,s===1?-.159:-.218],white,[s===1?.56:.33,s*.36,0])
 b([.084,.038,.021],[s*.292,-.066,.392],'#ffad95',[0,s*.62,0],false)
 }
 b([.122,.045,.127],[0,-.083,.54],orange)
 b([.133,.075,.153],[0,-.043,.552],'#ffcc47')
 b([.069,.052,.064],[0,-.059,.658],'#ff8936',undefined,false)
 },headInk)
 const open=part((k,b)=>{
 for(const s of [-1,1]){

 b([.065,.084,.048],[s*.226,.048,.438],ink,[0,s*.47,0],false)
 b(.018,[s*.238-.015,.085,.478],white,undefined,false)
 }
 })
 const closed=part((k)=>{
 for(const s of [-1,1]){

 let path=new T.CatmullRomCurve3([new T.Vector3(.154*s,.02,.462),new T.Vector3(.225*s,-.012,.44),new T.Vector3(.302*s,.028,.396)])
 k.add(new T.TubeGeometry(path,14,.016,8),[0,0,0],ink,{out:false})
 }
 })
 head.add(open,closed)
 head.scale.setScalar(1.05)
 for(const part of [body,feet,folded,...wings,head])keep(part,outline,headInk)
 return {body,feet,folded,wings,head}
}
export function makeGull(){
 const template=wildlifeTemplate('gull',model)
 const root=new T.Group(),torso=new T.Group(),head=template.head.clone(),feet=template.feet.clone(),folded=template.folded.clone()
 const wings=template.wings.map((mesh,i)=>{
   const pivot=new T.Group(),side=2*i-1
   pivot.position.set(side*.32,.78,0)
   const wing=mesh.clone()
   wing.position.copy(pivot.position).negate()
   pivot.add(wing)
   torso.add(pivot)
   return pivot
 })
 torso.add(template.body.clone(),folded,head)
 root.add(torso,feet)
 root.scale.setScalar(.068)
 const [open,closed]=head.children.slice(-2)
 function pose(t,spread,flap,sleep,preen,duck){
   const idle=1-spread
   torso.position.y=-.15*sleep-.106*duck+.013*Math.sin(t*3)*idle
   torso.scale.y=1-.09*sleep
   head.position.set(0,1.107-.15*sleep-.11*preen,.241+.085*sleep)
   head.rotation.set(.18*sleep+.56*preen+.17*duck,idle*(.44*Math.sin(t*1.55)*(1-sleep)+1.82*preen),idle*(.14+.11*Math.sin(t*2.1)))
   closed.visible=sleep>.65||preen>.76||t%3.65<.115
   open.visible=!closed.visible
   feet.scale.y=Math.max(.01,1-Math.max(sleep,spread))
   feet.visible=feet.scale.y>.1
   folded.visible=spread<.96
   folded.scale.x=1-.47*spread
   for(let i=0;i<2;i++){
     const wing=wings[i],s=2*i-1
     wing.visible=spread>.04
     wing.rotation.set(0,s*idle*1.33,s*flap,'YXZ')
     wing.scale.set(.27+.73*spread,.45+.55*spread,.62+.38*spread)
   }
 }
 return {root,pose}
}
