import {shoreStone} from "./shoreStone.js"
import {atWater,ledges} from "./shoreWildlife.js"
import * as T from 'three'
import {around,height,R,distToCurve,pathDir,waterAt} from '../world.js'
import {railOff} from './railway.js'
import {lake,waterRadius} from './lakeRide.js'
import {bankSeat,lawn,guestBank,fishWatch} from './lakeBank.js'
import {compose} from '../props/kit.js'
import '../art/vegetation/recipes.js'
import {mulberry32} from './scatter.js'

import {coves,margin} from './lakeMargin.js'
const clear=[bankSeat.n,lawn,fishWatch.n,guestBank.n]
const frame=(n,h,spin=0)=>{
  const f=lake.clone().projectOnPlane(n).normalize().applyAxisAngle(n,spin)
  return new T.Matrix4().makeBasis(n.clone().cross(f),n,f).setPosition(n.clone().multiplyScalar(h))
}
export const branches=[[4.15,.368,1],[4.98,.404,-1],[2.88,.395,1]]
export function garden(k){
  const rand=mulberry32(36491)
  const stone=new T.DodecahedronGeometry(1)
  for(const [i,[x,z,w]] of ledges.entries()){
    k.within(frame(atWater(x,z),waterRadius-.014,i*.68),()=>shoreStone(k,stone,w,i===2||i%2===1,i<3))
  }
  // Screen the railway on either side of the approach. Leave the centre
  // open for the reclining pose, and both ends of the bank accessible.
  for(const [b,d,size] of [[4.22,.399,1.45],[4.28,.412,1.18],[4.335,.409,1.37],[4.375,.417,.83],
      [4.65,.419,1.03],[4.692,.412,.9],[4.812,.417,1.35],[4.875,.402,1.48],[4.92,.418,.94]]){
    const n=around(lake,d,b)
    const m=frame(n,R+height(n)-.012,b*5)
    m.scale(new T.Vector3(size,1.08*size,size))
    k.use('vegFlowerBush',m,{tier:1,shadow:false,flowers:b<4.4?3:2,pal:{a:'#80ad50',b:'#98c25b',c:'#669644',f1:'#fff4de',f2:'#ffccdb'}})
  }
  for(const b of coves){
    const edge=margin(b)
    for(let j=0;j<3;j++){
      const n=around(lake,edge-.004,b-.048+j*.023)
      if(clear.some(m=>m.angleTo(n)*R<.31))continue
      const w=.075+rand()*.078
      k.within(frame(n,waterRadius-.014,rand()*5),()=>{
        shoreStone(k,stone,w,j===1)
      })
    }
    for(let i=0;i<18;i++){
      const n=around(lake,edge+.012+rand()*.044,b+(rand()-.5)*.226)
      if(railOff(n)*R<.32||waterAt(n)||clear.some(m=>m.angleTo(n)*R<.32)||distToCurve(n,pathDir,900)*R<.44)continue
      const size=.76+.52*rand(),m=frame(n,R+height(n)-.006,rand()*6)
      m.scale(new T.Vector3(size,size,size))
      k.use(i%3?'vegFlower':'vegGrass',m,{tier:1,shadow:false,pal:{petal:['#fff9dd','#ffcfdf','#ffdc79','#e0c5f7'][i%4]}})
    }
  }
  // The branches grow from shore tree trunks, above head height.
  for(const [b,d,sign] of branches){
    const n=around(lake,d,b)
    k.within(frame(n,R+height(n)),()=>{
      const v=(x,y,z)=>new T.Vector3(sign*x,y,z)
      const limb=(pts,r)=>k.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),9,r,7),[0,0,0],'#94613f')
      limb([v(0,.31,0),v(.13,.55,.15),v(.36,.69,.33),v(.65,.74,.53)],.042)
      limb([v(.3,.66,.29),v(.33,.8,.54),v(.29,.85,.72)],.023)
      for(const [x,y,z,r] of [[.25,.88,.42,.34],[.3,.87,.72,.25],[.54,.92,.46,.32],[.76,.82,.59,.24],[.62,.84,.72,.18]]){
        k.ball([r,r*.78,r],[x*sign,y,z],rand()>.48?'#91bc55':'#a9ca5c',{lo:[12,9]})
      }
      for(let i=0;i<5;i++){
        const x=(.31+i*.128)*sign,z=.824+rand()*.07
        for(let j=0;j<3+i%3;j++)k.ball([.031,.06,.022],[x+.022*Math.sin(j*3),.805-j*.062,z],
          j%2?'#88af47':'#acc85e',{rot:[.19,0,.55*Math.cos(j*3)],lo:[6,5],out:false})
      }
    })
  }
}
export function rushes(){
  const rand=mulberry32(9051)
  return compose(k=>{
    for(const b of coves){
      for(let i=0;i<7;i++){
        const a=b+.032+(rand()-.5)*.087,n=around(lake,margin(a)-.005-rand()*.007,a)
        if(clear.some(m=>m.angleTo(n)*R<.29))continue
        k.within(frame(n,waterRadius-.035,rand()*6),()=>{
          // Rounded, cupped leaves in small fans with a few short seed heads.
          const h=.082+rand()*.048
          // Two tapered tufts among five broad-leaf fans in each cove.
          if(i===0||i===4){
            const blade=h+.104
            for(let j=-1;j<=1;j++){
              const length=blade*(1-.18*Math.abs(j)+.05*j)
              k.cone([.014,length],[j*.026,length*.46,0],
                ['#729845','#acbe58','#679549'][j+1],{n:5,rot:[.15*j,0,-.34*j],out:false})
            }
            return
          }
          for(let j=-1;j<=1;j++){
            k.ball([.024,h*.56,.015],[j*.036,h*.59,0],
              ['#528957','#a9c958','#78ac57'][j+1],{lo:[7,5],rot:[.27*j,0,-j*.61]})
          }
          if(i===1||i===5){
            const stem=h+.074
            k.add(new T.CylinderGeometry(.005,.007,stem,5),[0,stem*.5,0],'#789548',{out:false})
            k.ball([.019,.039,.019],[0,stem,0],'#aa673c',{lo:[8,6]})
          }
        })
      }
    }
  })
}
