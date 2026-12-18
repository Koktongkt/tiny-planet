import {coastalWind,wind} from './wind.js'
import * as T from 'three'
import {compose} from '../props/kit.js'
import {block,rod,cylinder,frame,shape,tub} from '../props/items/market.js'
import {lifebuoy} from '../props/houses/harbour.js'
import {skiffHull} from './lakeProps.js'

const ivory='#ffedc5',navy='#244257',teal='#208784',rust='#ce4833',oak='#99562c'
const brass='#f5b446',rubber='#354052',glass='#346277',rope='#e4bd80'
const flat={out:false,r:0}, half=Math.PI/2
const scaled=(x,y,z,r,s)=>frame(x,y,z,r).scale(new T.Vector3(s,s,s))
// Keep all eight panes in one mesh so dusk can warm them without a point light.
export function cabinPanes(){
  return compose(k=>{
    for(const s of [-1,1]){
      for(const x of [-.062,.062])block(k,[.096,.078,.012],[x,.335,.061+s*.145],glass,flat)
      k.within(frame(.15*s,0,.061,s*half),()=>{
        block(k,[.081,.076,.011],[.053,.335,.016],glass,flat)
        block(k,[.091,.089,.014],[-.065,.335,.002],glass,flat)
      })
    }
  })
}
function cabin(k){
  block(k,[.297,.232,.272],[0,.295,.061],ivory,{r:.024})
  block(k,[.317,.046,.29],[0,.191,.061],teal)
  for(const s of [-1,1]){
    for(const x of [-.062,.062]){
      block(k,[.112,.096,.015],[x,.335,.061+s*.136],navy)
      rod(k,[x-.031,.343,.061+s*.152],[x-.008,.367,.061+s*.152],.006,'#94c4c6')
    }
    k.within(frame(.15*s,0,.061,s*half),()=>{
      block(k,[.116,.201,.013],[.053,.286,0],oak)
      block(k,[.099,.182,.012],[.053,.286,.008],'#cc8343')
      k.ball(.009,[.085,.264,.024],brass,{out:false})
      k.within(scaled(-.067,.246,.006,0,.64),()=>lifebuoy(k))
    })
    block(k,[.034,.035,.06],[s*.149,.44,.07],navy)
    k.ball(.015,[s*.15,.461,.07],s>0?'#74e4b5':'#ff6143',{glow:true})
  }
  block(k,[.359,.028,.332],[0,.417,.061],navy,{r:.013})
  block(k,[.334,.024,.312],[0,.439,.061],teal)
  cylinder(k,[.025,.112],[-.092,.502,-.022],navy)
  cylinder(k,[.028,.019],[-.092,.541,-.022],rust)
  cylinder(k,[.034,.026],[0,.46,.145],navy)
  cylinder(k,[.026,.039],[0,.49,.145],'#ffce73',{glow:true})
  cylinder(k,[.032,.012],[0,.515,.145],brass)
  // Aft net drum with a brass crank.
  for(const s of [-1,1]){
    block(k,[.021,.096,.071],[s*.106,.211,-.223],teal)
    cylinder(k,[.059,.014],[s*.085,.249,-.223],navy,{rot:[0,0,half]})
  }
  for(let i=-4;i<=4;i++)cylinder(k,[.045,.016],[i*.017,.249,-.223],i%2?rope:'#c99053',{rot:[0,0,half]})
  rod(k,[-.13,.249,-.223],[-.13,.277,-.263],.013,brass)
  cylinder(k,[.013,.041],[-.145,.277,-.263],oak,{rot:[0,0,half]})
}
function canopy(k){
  for(const s of [-1,1]){
    for(const z of [-.14,.091])rod(k,[s*.132,.116,z],[s*.14,.355,z],.013,oak)
    rod(k,[s*.14,.354,-.16],[s*.14,.354,.124],.017,oak)
    block(k,[.153,.02,.324],[s*.07,.375,-.019],'#cd913c',{rot:[0,0,-s*.215]})
    for(let j=-3;j<=3;j++){
      const z=-.019+j*.046,c=j%2?ivory:'#f5b542'
      block(k,[.17,.016,.046],[s*.079,.39,z],c,{...flat,rot:[0,0,-s*.215]})
      block(k,[.013,.041,.046],[s*.158,.352,z],c,flat)
    }
  }
  block(k,[.317,.019,.066],[0,.14,.061],oak)
  k.use('market-net',scaled(0,.055,-.103,0,.68),{shadow:false,counter:true})
  tub(k,0,.128,.192,.188,.113,.056)
  for(let i=-2;i<=2;i++)k.ball(.024,[.031*i,.19,.191+.015*Math.sin(i*3.4)],i%2?ivory:rust)
  for(const s of [-1,1]){
    rod(k,[s*.179,.165,-.26],[s*.185,.183,.25],.015,oak)
    block(k,[.032,.016,.124],[s*.18,.164,-.249],'#df9e52')
  }
}
export function fishingBoat(large){
  return compose(k=>{
    const paint=large?teal:rust
    const [w,h,l]=large?[1.23,1.23,1.29]:[1,1,1.075]
    k.within(new T.Matrix4().makeScale(w,h,l),()=>skiffHull(k,[navy,paint,ivory],false))
    if(large){
      for(let i=-3;i<=3;i++)block(k,[.053,.019,.713-.017*i*i],[.054*i,.154,0],i%2?'#c18848':'#d99e5b',flat)
      cabin(k)
    }else canopy(k)
    const height=large?.703:.539,z=large?-.134:.154
    cylinder(k,[.012,height-.14],[0,(height+.14)/2,z],oak)
    rod(k,[-.126,height-.129,z],[.126,height-.129,z],.014,ivory)
    for(const s of [-1,1]){
      rod(k,[0,height-.095,z],[s*.178*w,.143*h,z-.065],.005,rope)
      for(const end of [-1,1]){
        const x=s*.208*w,at=end*.173*l
        rod(k,[x-s*.033,.144*h,at],[x,.086,at],.009,rope)
        k.ring(.041,.014,[x,.085,at],rubber,{rot:[0,half,0],out:false})
        k.ring(.042,.003,[x+s*.013,.085,at],'#64717a',{rot:[0,half,0],out:false})
      }
    }
    k.ball(.017,[0,height+.004,z],brass)
    const flag=shape([[0,0],[0,-.082],[.171,-.045]],.006)
    k.add(flag,[0,height-.007,z],large?rust:teal,{rot:[0,half,0]})
    for(const side of [-1,1])k.ball([.002,.015,.015],[side*.007,height-.049,z-.048],ivory)
    k.use('market-mooring',scaled(0,.157*h,-.335*l,0,.36),{shadow:false,counter:true})
  })
}

// Local-space mooring lines bend between the moving cleats and fixed piles.
// Six short sections per line share a single instance buffer on each boat.
export function ties(at,piles,waterRadius,dockRadius,large){
  const fwd=at.fwd.clone().projectOnPlane(at.n).normalize()
  const side=at.n.clone().cross(fwd)
  const fixed=piles.map(p=>{
    const v=p.clone().multiplyScalar(dockRadius)
    return new T.Vector3(v.dot(side),v.dot(at.n)-waterRadius,v.dot(fwd))
  })
  const ends=[-1,1].map(s=>new T.Vector3(0,large?.199:.162,s*.335*(large?1.29:1.075)))
  const a=new T.Vector3(),b=new T.Vector3(),start=new T.Vector3(),up=new T.Vector3(0,1,0)
  const delta=new T.Vector3(),part=new T.Object3D()
  return (mesh,boat)=>{
    for(let j=0;j<2;j++){
      start.copy(ends[j]).applyQuaternion(boat.quaternion).add(boat.position)
      a.copy(start)
      for(let l=1;l<=6;l++){
        const t=l/6
        b.lerpVectors(start,fixed[j],t)
        b.y-=.048*4*t*(1-t)
        b.x+=.014*coastalWind.value*Math.sin(2.1*wind.time.value-j-t)*4*t*(1-t)
        delta.subVectors(b,a)
        part.scale.set(1,delta.length()+.002,1)
        part.quaternion.setFromUnitVectors(up,delta.normalize())
        part.position.lerpVectors(a,b,.5)
        part.updateMatrix()
        mesh.setMatrixAt(j*6+l-1,part.matrix)
        a.copy(b)
      }
    }
    mesh.instanceMatrix.needsUpdate=true
  }
}

export function channelMarker(colour){
  return compose(k=>{
    k.ball([.083,.103,.083],[0,.04,0],colour)
    cylinder(k,[.087,.048],[0,.046,0],ivory)
    cylinder(k,[.024,.065],[0,.146,0],navy)
    k.ring(.023,.006,[0,.198,0],brass)
    k.ring(.086,.006,[0,.013,0],rope,{rot:[half,0,0],out:false})
  })
}
