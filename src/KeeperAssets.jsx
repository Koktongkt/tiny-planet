import React from 'react'
import * as THREE from 'three'
import { toon } from './common.jsx'
import { mkOutline } from './props/kit.js'
import { column, plinth } from './world/keeperStone.js'

const ink=mkOutline(), cut=toon('#ffffff',{vertexColors:true,side:THREE.DoubleSide}), finishes=new Map()
const box=new THREE.BoxGeometry(), drum=new THREE.CylinderGeometry(1,1,1,16)
const base=plinth(), lower=column(false), upper=column(true)
function Solid({geo=box,at,scale,rot,color}) {
  if(color && !finishes.has(color)) finishes.set(color,toon(color))
  return <group position={at} rotation={rot}><mesh geometry={geo} scale={scale} material={color?finishes.get(color):cut}/><mesh geometry={geo} scale={scale} material={ink}/></group>
}
function block(x,y,z,w,h,d,color,rot){return <Solid at={[x,y,z]} scale={[w,h,d]} color={color} rot={rot}/>}
function beam(w,d,h,lift) {
  const shape=new THREE.Shape()
  for(let k=0;k<=16;k++){const t=k/8-1;k?shape.lineTo(t*w/2,t*t*lift):shape.moveTo(t*w/2,t*t*lift)}
  for(let k=16;k>=0;k--){const t=k/8-1;shape.lineTo(t*w/2,t*t*lift+h)}
  return new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}).translate(0,0,-d/2)
}
const crown=beam(.63,.063,.029,.035), cap=beam(.66,.075,.012,.037)
const pediment=new THREE.Shape()
pediment.moveTo(-.127,.263);pediment.lineTo(.127,.263);pediment.lineTo(0,.322);pediment.closePath()
const gable=new THREE.ExtrudeGeometry(pediment,{depth:.214,bevelEnabled:false}).translate(0,0,-.105)
function engravedDisc() {
  const g=new THREE.PlaneGeometry(.13,.13,48,48),p=g.attributes.position,colors=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),r=Math.hypot(x,y)
    const d=Math.min(Math.abs(r-.054),Math.abs(y-.011*Math.sin(76*x)-.008),Math.abs(y-.011*Math.sin(76*x)+.008))
    const groove= r<.056?Math.max(0,1-d/.0036):0
    p.setZ(i,-groove*.004)
    const c=new THREE.Color('#c5b68f').lerp(new THREE.Color('#736b55'),groove)
    colors.push(c.r,c.g,c.b)
  }
  // Trim the square profile to the disc edge.
  const ids=Array.from(g.index.array).filter((_,i,arr)=>{
    const j=i-i%3;return arr.slice(j,j+3).every(k=>Math.hypot(p.getX(k),p.getY(k))<.065)
  })
  g.setIndex(ids);g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g
}
const emblem=engravedDisc()
const rope=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
  new THREE.Vector3(-.119,.264,.118),new THREE.Vector3(0,.246,.121),new THREE.Vector3(.119,.264,.118)
]),18,.006,6,false)
const paper=new THREE.Shape()
paper.moveTo(-.008,0);paper.lineTo(.006,0);paper.lineTo(.003,-.014);paper.lineTo(.009,-.017);paper.lineTo(.001,-.032);paper.lineTo(-.008,-.028);paper.lineTo(-.003,-.017);paper.lineTo(-.009,-.012);paper.closePath()
const streamer=new THREE.ExtrudeGeometry(paper,{depth:.0015,bevelEnabled:false})

export function KeeperShrine(){return <group scale={1.58}>
  <Solid geo={base}/>{block(0,.083,0,.25,.032,.22,'#69513e')}
  {block(0,.17,-.083,.218,.182,.016,'#42372e')}
  <Solid geo={gable} color="#81583e"/>
  {[-1,1].map(s=><group key={s}>
    {block(s*.108,.177,0,.018,.176,.19,'#77573e')}
    {[-.064,-.021,.022,.065].map(z=><Solid key={z} at={[s*.118,.172,z]} scale={[.006,.156,.006]} color="#614633"/>)}
    {[-.114,-.054,.006,.066,.118].map(z=><Solid key={z} at={[s*.072,.308,z]} scale={[.165,.006,.005]} rot={[0,0,-s*.43]} color="#86452f"/>)}
    <Solid geo={streamer} at={[s*.055,.251,.119]} rot={[0,0,s*.18]} color="#ece1ce"/>
    {block(s*.094,.178,.096,.027,.174,.035,'#76523b')}
    {block(s*.072,.298,0,.165,.018,.259,'#a0523a',[0,0,-s*.43])}
    {block(s*.144,.266,0,.019,.018,.26,'#714736')}
  </group>)}
  <Solid geo={rope} color="#bea579"/>
  {block(0,.255,.092,.195,.02,.034,'#ad865d')}
  <Solid geo={drum} at={[0,.167,-.051]} scale={[.071,.014,.071]} rot={[Math.PI/2,0,0]} color="#9a8b6c"/>
  <mesh geometry={emblem} position={[0,.167,-.043]} material={cut}/>
</group>}
export function KeeperGate(){return <group>
  {[-1,1].map(s=><group key={s}>
    <Solid geo={drum} at={[s*.178,.184,0]} scale={[.034,.36,.034]} color="#a45240"/>
    {block(s*.178,.025,0,.069,.05,.068,'#8b8778')}
    <Solid geo={drum} at={[s*.178,.061,0]} scale={[.035,.03,.035]} color="#795741"/>
    {block(s*.262,.32,0,.027,.024,.039,'#805545')}
  </group>)}
  {block(0,.31,0,.52,.022,.037,'#a35442')}
  {block(0,.343,0,.045,.056,.032,'#856344')}
  <Solid geo={crown} at={[0,.369,0]} color="#ae5846"/><Solid geo={cap} at={[0,.398,0]} color="#64483c"/>
</group>}
export function KeeperRuin(){return <group>
  {block(0,.032,0,.235,.064,.207,'#c4b99f')}
  {block(0,.075,0,.21,.026,.187,'#dfd5bb')}
  <Solid geo={lower}/>
  <group position={[-.15,.115,.25]} rotation={[.12,-.3,1.47]}><group position={[0,-.404,0]}>
    <Solid geo={upper}/>{block(0,.521,0,.213,.026,.195,'#cdc2a8')}{block(0,.541,0,.183,.014,.164,'#e9dfc8')}
  </group></group>
</group>}

// --- The court's dressing (draft): stone lanterns, guardian foxes, the offering step, path stones and drifting motes ---
// Carved in the ruins' pale limestone, weathered, with moss where rain sits.
const hex=new THREE.CylinderGeometry(1,1,1,6).rotateY(Math.PI/6) // a face toward +z
const flare=new THREE.CylinderGeometry(1,.78,1,6).rotateY(Math.PI/6), taper=new THREE.CylinderGeometry(.78,1,1,6).rotateY(Math.PI/6)
const roof6=new THREE.ConeGeometry(1,1,6).rotateY(Math.PI/6), ball=new THREE.IcosahedronGeometry(1,1)
const cone=new THREE.ConeGeometry(1,1,6), tri3=new THREE.ConeGeometry(1,1,3), ring=new THREE.TorusGeometry(1,.18,5,14)
const LIME='#d8cdb3', LIME_DARK='#c4b99f', LIME_LIGHT='#e9dfc8', LIME_SHADE='#b8ad93', MOSS='#93a86a', MOSS_DEEP='#7f9658'
// the lanterns' paper windows: dark by day, a warm glow from dusk (KeeperCourt sets the amount each frame)
export const lanternGlow=new THREE.MeshBasicMaterial({color:'#5a4a38',side:THREE.DoubleSide})
const GLOW_DAY=new THREE.Color('#6b5a44'),GLOW_NIGHT=new THREE.Color('#ffd98a')
export function setLanternGlow(amount){lanternGlow.color.lerpColors(GLOW_DAY,GLOW_NIGHT,amount)}
const disc=new THREE.CircleGeometry(1,18), pane=new THREE.PlaneGeometry(1,1)
function moss(x,y,z,sx,sy,sz,deep){return <Solid geo={ball} at={[x,y,z]} scale={[sx,sy,sz]} color={deep?MOSS_DEEP:MOSS}/>}
// A kasuga stone lantern: stepped footing, banded shaft, flared platform, a six-sided firebox with a round window
// front and back and square ones at the sides, a broad roof with upturned corners and an onion finial.
export function KeeperLantern(){
  const apothem=.044*Math.cos(Math.PI/6)+.0012
  return <group>
    <Solid geo={hex} at={[0,.012,0]} scale={[.082,.024,.082]} color={LIME_DARK}/>
    <Solid geo={taper} at={[0,.034,0]} scale={[.062,.02,.062]} color={LIME}/>
    <Solid geo={drum} at={[0,.12,0]} scale={[.024,.152,.024]} color={LIME}/>
    {[.085,.155].map(y=><Solid key={y} geo={drum} at={[0,y,0]} scale={[.029,.008,.029]} color={LIME_LIGHT}/>)}
    <Solid geo={flare} at={[0,.21,0]} scale={[.064,.03,.064]} color={LIME}/>
    <Solid geo={hex} at={[0,.262,0]} scale={[.044,.072,.044]} color={LIME_LIGHT}/>
    {[0,Math.PI].map(a=><mesh key={a} geometry={disc} material={lanternGlow} position={[Math.sin(a)*apothem,.264,Math.cos(a)*apothem]} rotation={[0,a,0]} scale={.017}/>)}
    {[Math.PI/3,-Math.PI/3,2*Math.PI/3,-2*Math.PI/3].map(a=><mesh key={a} geometry={pane} material={lanternGlow} position={[Math.sin(a)*apothem,.262,Math.cos(a)*apothem]} rotation={[0,a,0]} scale={[.024,.032,1]}/>)}
    <Solid geo={hex} at={[0,.302,0]} scale={[.106,.01,.106]} color={LIME_DARK}/>
    <Solid geo={roof6} at={[0,.335,0]} scale={[.104,.058,.104]} color={LIME}/>
    {[0,1,2,3,4,5].map(k=>{const a=k*Math.PI/3+Math.PI/6,r=.1;return <Solid key={k} geo={ball} at={[Math.sin(a)*r,.309,Math.cos(a)*r]} scale={[.011,.009,.011]} rot={[Math.cos(a)*.5,0,-Math.sin(a)*.5]} color={LIME}/>})}
    <Solid geo={drum} at={[0,.366,0]} scale={[.016,.008,.016]} color={LIME_DARK}/>
    <Solid geo={ball} at={[0,.382,0]} scale={[.015,.016,.015]} color={LIME_LIGHT}/>
    <Solid geo={cone} at={[0,.402,0]} scale={[.006,.014,.006]} color={LIME_LIGHT}/>
    {moss(.035,.33,.03,.04,.012,.032)}{moss(-.042,.322,-.02,.032,.01,.036,true)}{moss(.0,.012,.07,.03,.008,.016)}
  </group>
}
// A guardian fox of Inari, sitting up on a two-step plinth: brush tail curled up behind, a red bib tied at the neck.
// One holds the sacred jewel under its paw; the other (chipped) carries the granary key in its mouth and has lost an ear.
export function KeeperGuardian({chipped=false}){
  const st=LIME, light=LIME_LIGHT
  return <group>
    {block(0,.026,0,.15,.052,.13,LIME_DARK)}
    {block(0,.062,0,.13,.02,.112,LIME_SHADE)}
    {block(0,.077,0,.122,.01,.104,LIME)}
    {/* haunches and body */}
    <Solid geo={ball} at={[0,.112,-.012]} scale={[.044,.034,.046]} color={st}/>
    <Solid geo={ball} at={[0,.15,.008]} scale={[.03,.05,.028]} rot={[-.25,0,0]} color={st}/>
    {[-1,1].map(s=><group key={s}>
      <Solid geo={ball} at={[s*.03,.106,-.012]} scale={[.016,.026,.032]} color={st}/>
      <Solid geo={drum} at={[s*.014,.112,.03]} scale={[.0085,.058,.0085]} color={st}/>
      <Solid geo={ball} at={[s*.014,.085,.036]} scale={[.011,.007,.013]} color={light}/>
    </group>)}
    {/* tail: a brush curling up behind */}
    <Solid geo={ball} at={[.022,.115,-.058]} scale={[.022,.02,.026]} rot={[.5,0,0]} color={st}/>
    <Solid geo={ball} at={[.03,.155,-.064]} scale={[.02,.032,.02]} rot={[-.3,0,-.25]} color={st}/>
    <Solid geo={ball} at={[.028,.195,-.05]} scale={[.014,.02,.014]} rot={[-.6,0,-.3]} color={light}/>
    {/* head */}
    <Solid geo={ball} at={[0,.212,.014]} scale={[.03,.028,.028]} color={st}/>
    <Solid geo={cone} at={[0,.204,.05]} scale={[.014,.034,.013]} rot={[Math.PI/2,0,0]} color={st}/>
    <Solid geo={ball} at={[0,.204,.066]} scale={[.004,.004,.004]} color="#6d6252"/>
    {[-1,1].map(s=><Solid key={'e'+s} geo={box} at={[s*.012,.217,.039]} scale={[.009,.0025,.002]} rot={[0,0,s*.35]} color="#6d6252"/>)}
    {[-1,1].map(s=>chipped&&s>0
      ?<Solid key={'r'+s} geo={cone} at={[s*.016,.24,.01]} scale={[.011,.01,.008]} rot={[0,0,-s*.22]} color={LIME_SHADE}/>
      :<Solid key={'r'+s} geo={cone} at={[s*.017,.252,.01]} scale={[.011,.036,.008]} rot={[0,0,-s*.22]} color={st}/>)}
    {/* the red bib, tied round the neck */}
    <Solid geo={ring} at={[0,.183,.016]} scale={[.024,.024,.024]} rot={[Math.PI/2-.3,0,0]} color="#a83a30"/>
    <Solid geo={tri3} at={[0,.163,.036]} scale={[.03,.036,.006]} rot={[Math.PI-.25,Math.PI/6,0]} color="#c0463a"/>
    {/* what it guards */}
    {chipped
      ?<group><Solid geo={drum} at={[0,.2,.058]} scale={[.004,.05,.004]} rot={[0,0,Math.PI/2]} color={light}/>{block(.026,.2,.058,.01,.014,.004,light)}</group>
      :<group><Solid geo={ball} at={[.016,.094,.05]} scale={[.014,.014,.014]} color={light}/><Solid geo={cone} at={[.016,.112,.05]} scale={[.005,.01,.005]} color={light}/></group>}
    {/* weathering */}
    {moss(-.02,.228,.006,.016,.006,.014)}{moss(0,.128,-.05,.022,.008,.02,true)}{moss(-.05,.052,.04,.02,.007,.014)}
  </group>
}
// The offering step: a slatted offering box, and on it a dish with a rice ball and a persimmon, and a vase of fresh wildflowers
export function KeeperOffering(){return <group>
  {block(0,.03,0,.15,.06,.08,'#7a5a3e')}
  {[-.05,-.025,0,.025,.05].map(x=><React.Fragment key={x}>{block(x,.062,0,.016,.006,.07,'#5f4431',[.35,0,0])}</React.Fragment>)}
  <Solid geo={drum} at={[-.04,.068,.008]} scale={[.024,.006,.024]} color="#efe9dc"/>
  <Solid geo={ball} at={[-.046,.08,.008]} scale={[.012,.011,.012]} color="#fbf8f0"/>
  {block(-.046,.078,.008,.026,.008,.006,'#2f3b2c')}
  <Solid geo={ball} at={[-.03,.078,.012]} scale={[.009,.008,.009]} color="#e98a3a"/>
  <Solid geo={drum} at={[.045,.08,0]} scale={[.011,.03,.011]} color="#d9d2c0"/>
  {[[-.012,'#fff6e0'],[0,'#f7b5c8'],[.012,'#ffe07a']].map(([x,c],k)=><group key={k}>
    <Solid geo={drum} at={[.045+x*.6,.11,k*.003]} scale={[.0018,.04,.0018]} rot={[0,0,-x*6]} color="#5f8b3a"/>
    <Solid geo={ball} at={[.045+x*1.4,.132,k*.003]} scale={[.0075,.006,.0075]} color={c}/>
  </group>)}
</group>}
