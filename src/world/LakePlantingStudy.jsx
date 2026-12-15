// Camera-only planting study. Never register these trial trees as obstacles.
import React,{useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import * as T from 'three'
import {R,around,place,height,waterAt,pathDir,distToCurve} from '../world.js'
import {lake} from './lakeRide.js'
import {museumPoint} from './museumSite.js'
import {TreeSet} from './TreeSet.jsx'
import {mulberry32} from './scatter.js'
import {compose} from '../props/kit.js'

function study(){
  const trees={},r=mulberry32(1306)
  const tree=(n,s,id='treePuffy')=>{
    if(!waterAt(n))(trees[id]??=[]).push({...place(n,-.018,r()*6),s})
  }
  tree(museumPoint(1.44,-.26),.67,'treeSakura')
  tree(museumPoint(1.99,-.74),.6)
  tree(museumPoint(-2.64,-.33),.51)
  for(const [b,d,s] of [[1.34,.398,.66],[1.49,.379,.51],[1.65,.44,.83],[2.3,.39,.69],[2.48,.414,.8],[2.68,.366,.67],[2.88,.395,.89],[3.12,.38,.81],[3.28,.39,.55],[3.98,.349,.57],[4.15,.368,.7],[5.09,.375,.49],[5.25,.35,.68]]){
    tree(around(lake,d,b),s)
  }
  const plants=compose(k=>{
    for(const bearing of [.93,1.13,1.37,1.68,2.28,2.6,2.89,3.22,3.79,4.04,4.42,4.95,5.19,5.39,6.15]){
      const count=10+Math.floor(r()*17),hue=r()>.55?'#ffdda2':'#fff3dc'
      for(let i=0;i<count;i++){
        const n=around(lake,.311+r()*.037,bearing+(r()-.5)*.149)
        if(waterAt(n)||height(n)<-.14||distToCurve(n,pathDir,300)*R<.21)continue
        const {pos,q}=place(n,0,0)
        k.within(new T.Matrix4().makeRotationFromQuaternion(q).setPosition(pos),()=>{
          for(let j=0;j<5;j++){
            const a=j*2.4,l=.056+r()*.102
            k.add(new T.ConeGeometry(.013,l,4),[.031*Math.sin(a),l*.34,.031*Math.cos(a)],j%2?'#88ae46':'#6b9940',{rot:[.62,a,0],order:'YXZ',out:false})
          }
          if(r()<.31){
            k.add(new T.CylinderGeometry(.004,.004,.105,4),[0,.05,0],'#64883e',{out:false})
            for(let j=0;j<5;j++)k.add(new T.IcosahedronGeometry(.014,0),[.014*Math.sin(j*1.257),.102,.014*Math.cos(j*1.257)],hue,{out:false})
            k.add(new T.IcosahedronGeometry(.012,0),[0,.112,0],'#d68b30',{out:false})
          }
        })
      }
    }
  })
  return {trees,plants}
}
export default function LakePlantingStudy(){
  const {trees,plants}=useMemo(study,[]),group=useRef()
  useFrame(()=>{group.current.visible=new URLSearchParams(location.search).get('planting')==='draft'})
  return <group ref={group}><primitive object={plants}/>{Object.entries(trees).map(([id,items])=><TreeSet key={id} id={id} items={items}/>)}</group>
}
