// All dressing is built once, in the same frames used for navigation.
import {BoxGeometry, PlaneGeometry, Matrix4, TorusGeometry} from 'three'
import {height,R} from '../world.js'
import {COUNTRYSIDE} from './meadowLayout.js'

const oak='#98603d', honey='#c58a55', bark='#754831', sap='#ebbe83', straw='#f3c15e'
const cube=new BoxGeometry(), rim=new TorusGeometry(.147,.018,5,16)
const bar=(k,s,p,c,a=0)=>k.add(cube,p,c,{scale:s,rot:[0,0,a],out:false})
const plank=(k,s,p,c,a=0)=>k.box(s,p,c,{seg:1,rot:[0,0,a],r:.007})
function sign(k,kite){
  plank(k,[.067,.744,.063],[0,.318,0],oak,.035)
  plank(k,[.096,.034,.084],[-.012,.69,0],honey,.035)
  const side=-1
  // Cut arrowhead and a painted symbol on each face.
  plank(k,[.345,.128,.045],[.04*side,.546,0],honey)
  plank(k,[.096,.096,.043],[.205*side,.546,0],honey,Math.PI/4)
  for(const face of [-1,1]){
    const z=.025*face,x=.095*side
    bar(k,[.055,.055,.006],[x,.55,z],kite?'#aa5244':'#56887c',Math.PI/4)
    if(kite)bar(k,[.009,.032,.006],[x+.007,.502,z],'#fff0c1',.42)
    else for(const a of [-.78,.78])bar(k,[.123,.012,.006],[x,.55,z], '#fff1cb',a)
    for(const i of [-1,1])k.ball(.008,[-.024,.546+.039*i,z],bark,{lo:[6,4],out:false})
    for(let i=0;i<3;i++)bar(k,[.047+.012*i,.004,.003],[-.078*side,.508+.03*i,z],oak,.02*i)
  }
  k.leaves([.044,0,.02],6,.134,'#71943f',{out:false})
}
// Rolled bales with a cut spiral on each end, two continuous bindings
// and irregular wisps of straw sticking out beyond the twine.
const strand=new PlaneGeometry()
function coil(k,side,x,y,z,width,length,angle,colour){
  k.add(strand,[x,y,side*z],colour,{scale:[length,width,1],rot:[0,side>0?0:Math.PI,angle],order:'ZYX',out:false})
}
const binding=new TorusGeometry(.167,.0055,5,20)
const tones=['#ffda79','#daa047','#ffea9d','#e9b14c']
function bale(k,seed){
  k.pill([.166,.299],[0,0,0],seed===1?'#df9f3e':'#efb44f',{rot:[Math.PI/2,0,0],seg:20,bevel:.12})
  for(const side of [-1,1]){
    k.add(binding,[0,0,.085*side],'#95592e',{out:false})
    for(let i=0;i<46;i++){
      const a=seed+i*.32, r=.013+.00281*i+.002*Math.sin(3*a)
      coil(k,side,r*Math.cos(a),r*Math.sin(a),.151,.006,r*.33+.002,a+1.51,i%6===0?'#e6a144':'#cc903b')
    }
    for(let i=0;i<65;i++){
      const a=seed+i*2.4,r=.128*Math.sqrt((i+1)/65)
      coil(k,side,r*Math.cos(a),r*Math.sin(a),.153,.0035+.001*(i%3),.018+.004*(i%4),a+1.48+.46*Math.cos(i),tones[i%4])
    }
    for(let i=0;i<17;i++){
      const a=i*.37+seed,r=.126+.012*Math.sin(i*5)
      coil(k,side,r*Math.cos(a),r*Math.sin(a),.152,.007,.028,a+1.12,tones[i%4])
    }
  }
  for(let i=0;i<39;i++){
    const a=i*2.4+seed
    const frame=new Matrix4().makeRotationZ(a).setPosition(.165*Math.cos(a),.165*Math.sin(a),.067*Math.sin(i*13))
    k.within(frame,()=>k.add(cube,[0,0,0],tones[i%4],{scale:[.005,.007+(i%3)*.002,.073+.025*(i%5)],rot:[.089*Math.sin(i),0,0],out:false}))
  }
}
function hay(k,stack){
  for(let i=0;i<(stack?3:2);i++){
    const frame=new Matrix4().makeRotationY([.05,-.057,.092][i])
    frame.setPosition([-.174,.174,0][i],i===2?.435:.153,[.009,-.014,.003][i])
    k.within(frame,()=>bale(k,i))
  }
  for(let i=0;i<15;i++){
    bar(k,[.047+.008*(i%4),.006,.007],[.297*Math.sin(i*4),.013,(i%2?1:-1)*(.136+.028*Math.sin(i))],tones[i%4],.18*Math.sin(i))
  }
}
function cart(k){
  // Short shafts, one dropped wheel and a slumped bed of straw.
  k.within(new Matrix4().makeRotationZ(-.115).setPosition(-.099,.13,0),()=>{
    for(const side of [-1,1]){
      bar(k,[.83,.035,.035],[.119,.043,.092*side],oak)
      for(const x of [-.227,.205])bar(k,[.027,.228,.031],[x,.144,.145*side],bark)
      for(let j=0;j<2;j++)plank(k,[.512,.066,.026],[0,.112+j*.077,.132*side],j?honey:oak,j*.026*side)
      plank(k,[.023,.148,.253],[side*.242,.139,0],oak)
    }
    plank(k,[.502,.043,.288],[0,.062,0],bark)
    k.ball([.219,.083,.121],[0,.123,0],straw,{lo:[9,5],out:false})
    for(let i=0;i<12;i++)bar(k,[.123,.011,.013],[.126*Math.sin(i),.203,.093*Math.cos(i)],i%2?straw:sap,.55*Math.cos(i))
  })
  for(const side of [-1,1]){
    const frame=new Matrix4().makeRotationX(side>0?-.21:0).setPosition(-.129,side>0?.117:.15,side*.186)
    k.within(frame,()=>{
      k.add(rim,[0,0,0],bark)
      for(let i=0;i<4;i++)bar(k,[.282,.018,.021],[0,0,0],honey,i*Math.PI/4)
      k.ball([.038,.038,.032],[0,0,0],oak,{lo:[8,4]})
    })
  }
  for(let j=0;j<4;j++)k.leaves([-.31+j*.092,.044*j,.172],4,.097,'#6b903f',{out:false})
}
export function countryside(k,yardFrame){
  const previous=k.lo
  k.lo=[8,5] // Tiny leaves at the sign bases and cart wheel
  for(const site of COUNTRYSIDE){
    const {n,fwd,what,hw,hd}=site
    const {position,quaternion}=yardFrame(site,0)
    const m=new Matrix4().makeRotationFromQuaternion(quaternion).setPosition(position)
    if(hw){
      const slope=(axis,d)=>{
        const at=s=>height(n.clone().addScaledVector(axis,s*d/(R+height(n))).normalize())
        return (at(1)-at(-1))/(2*d)
      }
      m.multiply(new Matrix4().makeRotationZ(Math.atan(slope(n.clone().cross(fwd),hw))))
      m.multiply(new Matrix4().makeRotationX(-Math.atan(slope(fwd,hd))))
    }
    k.within(m,()=>{
      k.shadow(hw?hw*2.35:.23,hd?hd*2.6:.18)
      if(what==='oldCart')cart(k)
      else if(what.endsWith('Hay'))hay(k,what==='millHay')
      else k.within(new Matrix4().makeScale(.83,.83,.83),()=>sign(k,what==='kiteSign'))
    })
  }
  k.lo=previous
}
