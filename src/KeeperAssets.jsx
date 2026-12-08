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
