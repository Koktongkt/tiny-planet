// The side facing the lighthouse carries the same double wave as the summit.
import * as T from 'three'
import {compose,mkOutline} from '../props/kit.js'
import {east,beacon} from './harbourPlan.js'

const n=east.at(6.66,-4.65)
const fwd=beacon.n.clone().projectOnPlane(n).normalize()
export const sanctuary={n,fwd}
// The turret cap doubles as a landing pad. Keep its dimensions coupled to the stonework.
export const turret={x:-.592,top:.361}
const limestone=['#d4c6a8','#c0b79f','#d1c3a5','#dcd0b3']
const ink=mkOutline(.0024,'#4a3a35')
const tau=2*Math.PI
export function tideSanctuary(){
 const model=compose(k=>{
  function block(x,y,z,w,h,d,c,tilt=0){
    k.box([w,h,d],[x,y,z],c,{r:.006,seg:1,rot:[0,0,tilt]})
  }
  function arch(x,y,r,t,count,depth){
    for(let i=0;i<count;i++){
      const a=Math.PI*i/count+.002,b=Math.PI*(i+1)/count-.002
      const shape=new T.Shape()
      for(const [j,[radius,u]] of [[r,a],[r+t,a],[r+t,b],[r,b]].entries()){
        shape[j?'lineTo':'moveTo'](radius*Math.cos(u),radius*Math.sin(u))
      }
      // A few stones have lost a small flake along the inner rim.
      if(i===2 || (count===11 && i===7)){
        const mid=(a+b)/2
        for(const [angle,loss] of [[mid+.055,0],[mid+.02,.009],[mid-.026,.006],[mid-.053,0]]){
          shape.lineTo((r+loss)*Math.cos(angle),(r+loss)*Math.sin(angle))
        }
      }
      shape.closePath()
      const g=new T.ExtrudeGeometry(shape,{depth,bevelThickness:.002,bevelSize:.001,bevelSegments:1})
      k.add(g,[x,y,-depth/2],limestone[(i+2)%4])
    }
  }
  arch(0,.006,.195,.082,11,.18)
  for(const s of [-1,1]){
    arch(s*.387,-.018,.111,.055,7,.134)
    block(s*.228,-.119,0,.095,.255,.18,'#749a88')
    block(s*.23,.012,0,.097,.06,.19,'#91a596')
    block(s*.244,.089,0,.092,.115,.135,limestone[1])
    block(s*.526,-.067,0,.09,.219,.15,'#7a9987')
    block(s*.516,.098,0,.10,.12,.132,limestone[3])
    block(s*.39,.164,0,.26,.047,.144,limestone[2])
    block(s*.33,.209,0,.274,.052,.139,limestone[1],-s*.205)
    block(s*.204,.251,0,.16,.065,.146,limestone[2],-s*.19)
    block(s*.105,.281,0,.123,.052,.138,limestone[0])
    // Carve a curling wave on each shoulder. The right crest has lost its tip.
    const points=[[.451,.222],[.334,.245],[.269,.298],[.24,.374],[.203,.412],[.153,.416],[.128,.38],[.151,.355]]
    for(let j=0;j<(s>0?5:7);j++){
      const [x,y]=points[j],[u,v]=points[j+1]
      block(s*(x+u)/2,(y+v)/2,0,Math.hypot(x-u,y-v)+.012,.054-j*.002,.105,limestone[(j+1)%4],s*Math.atan2(v-y,u-x))
    }
  }
  k.pill([.103,.202],[0,.337,0],'#bd925a',{rot:[Math.PI/2,0,0]})
  for(const s of [-1,1]){
    k.ring(.086,.007,[0,.337,s*.105],'#f6d193')
    for(const y of [.32,.354]){
      const pts=Array.from({length:15},(_,i)=>new T.Vector3((i-7)*.009,y+.011*Math.sin((i-7)*.448),s*.106))
      k.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),16,.005,5),[0,0,0],'#785333',{out:false})
    }
  }
  // Fine fissures on separate stones, clear of the wave seal.
  for(const [z,path] of [
    [.092,[[.134,.148],[.148,.152],[.146,.163],[.163,.174]]],
    [.092,[[-.252,.091],[-.239,.087],[-.237,.077],[-.225,.07]]],
    [.078,[[.545,.202],[.557,.193],[.554,.18],[.569,.17]]],
    [.072,[[-.355,.182],[-.346,.17],[-.353,.159]]],
  ]){
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],[u,v]=path[i]
      k.box([Math.hypot(u-x,v-y)+.001,.0035-i*.0005,.002],[(x+u)/2,(y+v)/2,z],'#968361',{rot:[0,0,Math.atan2(v-y,u-x)],out:false})
    }
  }
  // Moss follows the stepped joints. Short ivy sprays trail down the sunlit face.
  for(const [x,y,z,count,lean] of [
    [-.344,.248,.069,8,-.004],[.213,.276,.074,5,.003],
    [.592,.22,.077,7,-.002],[-.256,.053,.095,3,.003],
    [.224,.405,.052,0,0],[-.409,.18,-.073,4,.002],
  ]){
    for(let i=-3;i<=3;i++){
      k.ball([.015,.01+.004*Math.cos(i*2),.013],[x+i*.011,y-.002*i*i,z-.006*Math.cos(i)],['#738543','#94a950','#627e40'][(i+3)%3],{lo:[7,5],out:false})
    }
    for(let i=0;i<count;i++){
      const d=i%2?1:-1
      const size=1-.36*i/count
      k.ball([.011*size,.018*size,.006],[x+lean*i+d*.008,y-.012-i*.012,z+.009],['#638340','#91ab50','#759540'][i%3],{rot:[0,0,d*.65],lo:[7,5],out:false})
    }
  }
  const x=turret.x
  k.pill([.127,.23],[x,-.065,0],'#789888',{seg:12})
  k.pill([.124,.113],[x,.082,0],limestone[1],{seg:12})
  k.pill([.133,.031],[x,.14,0],limestone[0],{seg:12})
  for(let i=0;i<7;i++)block(x+.098*Math.sin(tau*i/7),.205,.098*Math.cos(tau*i/7),.042,.114,.044,limestone[i%4])
  k.pill([.139,.036],[x,.273,0],limestone[0],{seg:12})
  k.add(new T.CylinderGeometry(.056,.129,.061,12),[x,.317,0],limestone[2])
  k.pill([.059,.018],[x,turret.top-.009,0],limestone[3])
  for(const a of [.56,2.48,4.1,5.37]){
    for(let j=0;j<6;j++){
      const t=a+.07*Math.sin(j*1.72)
      k.ball([.012,.019,.012],[x+.139*Math.sin(t),.291-j*.017,.139*Math.cos(t)],j%2?'#70884b':'#95ad56',{lo:[7,5],out:false})
    }
  }
  for(let i=0;i<5;i++)block(x,.085-i*.03,.114+i*.032,.106,.037,.06,limestone[i%4])
  block(.591,.081,0,.077,.24,.139,limestone[0],.31)
  block(.575,.19,0,.144,.052,.156,limestone[2],.4)
  block(.659,.017,.034,.124,.093,.141,limestone[1],-.53)
  for(const [x,y,z] of [[-.607,.294,.099],[-.67,.3,.072],[-.65,.15,.114],[-.563,.32,.079],[-.525,.287,.112],[-.473,.194,.064],[.419,.21,.07],[-.245,.36,.043],[.538,.074,.085],[-.559,.159,.106]]){
    for(let i=0;i<8;i++){
      const a=i*2.4
      k.ball([.022,.015,.017],[x+.021*Math.cos(a),y-(i>4?(i-4)*.012:0),z+.009*Math.sin(a)+(i>4?.014:0)],['#7d934e','#9fa950','#6c8e41'][i%3],{lo:[8,5],out:false})
    }
  }
 })
 for(const part of model.children)if(part.userData.outline)part.material=ink
 return model
}
