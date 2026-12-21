// Rig coordinates are millimetres, with +Z forward. Travel is measured from
// the route, so stance duration follows displacement even at variable fps.
import {Vector3,MathUtils,Quaternion} from 'three'
const {sin,cos,PI}=Math
const up=new Vector3(0,1,0)
const cycle=x=>x-Math.floor(x)
const smooth=x=>MathUtils.smoothstep(x,0,1)
function bone(mesh,a,b,axis){
  mesh.position.lerpVectors(a,b,.5)
  axis.subVectors(b,a)
  mesh.scale.y=axis.length()*.5+5
  mesh.quaternion.setFromUnitVectors(up,axis.normalize())
}

export function monkeyMotion(get,silver){
  const travel=get('travel'),body=get('body'),head=get('head'),brush=get('brush')
  const seated=[get('seat'),get('tail'),get('arm1'),get('arm-1')]
  const eyes=[get('eye1'),get('eye-1')],ears=[get('ear1'),get('ear-1')]
  const limbs=[]
  for(const s of [-1,1])for(const id of ['hand','foot']){
    limbs.push({s,hand:id==='hand',paw:get(id+s),a:get(id+'upper'+s),b:get(id+'lower'+s)})
  }
  const inverse=new Quaternion(),start=new Vector3(),joint=new Vector3(),axis=new Vector3(),neck=new Vector3()
  function show(active){
    travel.visible=active
    for(const o of seated)o.visible=!active
  }
  function rest(){
    show(false)
    body.position.set(0,49,0)
    body.rotation.set(0,0,0)
    head.position.set(0,105,4)
    for(const ear of ears)ear.rotation.z=0
  }
  function move(t,{mode='walk',distance=0,phase=0,turn=0,radius=90,reach=90,load=0,extension=1,hop=0}={}){
    show(true)
    const climb=mode==='climb',hang=mode==='hang',air=mode==='jump',run=mode==='run',balance=mode==='balance'
    const stride=climb?110:run?218:balance?94:132
    const beat=distance/stride,w=2*PI*beat
    const blend=air?extension:1
    const bounce=air?sin(PI*phase):0
    const sway=hang?sin(t*(silver?3:4))*16:0
    const lift=climb||hang?0:(run?8:3)*sin(2*w)
    const lean=climb?-.12:hang?-.24:balance?.06:air?.06+.79*blend:run?.91:.75
    const y=climb?65:hang?49:balance?75:air?75-12*blend-16*load:63+lift
    body.position.set(climb?4*sin(w):0,y,hang?sway:climb?14:0)
    body.rotation.set(lean,turn*.12,-turn*.15+.055*sin(w))
    // Keep the face level as the shoulders pitch.
    neck.set(0,climb?101:hang?94:balance?104:air?104-25*blend:79,climb?-10:hang?sway-18:balance?3:air?3+60*blend:63)
    head.position.copy(neck).applyQuaternion(inverse.copy(body.quaternion).invert())
    head.rotation.set(-lean-.08+(air?.32*(phase-.5)*blend:climb?-.28:hang?-.18:0),turn*.28+(climb?-.29:0),.045*sin(w))
    for(let i=0;i<2;i++){
      eyes[i].scale.y=.07+.93*Math.min(1,Math.abs((t+(silver?.4:0))%3.3-1.7)/.09)
      ears[i].rotation.z=(i?1:-1)*(.05*sin(2*w-.6)+.14*load)
    }
    brush.position.set(0,y-(climb?29:12),body.position.z-30)
    brush.rotation.set(climb?-1.13:hang?-.54:air?-.24*bounce:.1*sin(w-.9),.21*sin(w*.5-.7)-.42*turn,.08*cos(w))
    for(const {s,hand,paw,a,b} of limbs){
      const u=cycle(beat+(s===1?.5:0)+(hand?0:balance?.5:run?.5:.58))
      const stance=balance?.5:run?.4:.58
      const swing=Math.max(0,(u-stance)/(1-stance))
      const step=stride*(stance/2-u+smooth(swing))
      const rise=(climb?20:run?29:17)*sin(PI*swing)**2
      const p=paw.position
      start.set(s*(hand?30:26),hand?24:-20,hand?11:-5).applyQuaternion(body.quaternion).add(body.position)
      paw.rotation.set(0,0,0)
      if(climb){
        const x=s*(hand?34:29)
        p.set(x,(hand?109:26)+step,reach+radius-Math.sqrt(radius*radius-x*x)-(hand?14:17)-rise)
      }else if(hang){
        if(hand)p.set(s*68,192,reach)
        else p.set(s*28,-6+4*s*sin(t*4),sway*1.7+14*s)
      }else if(air){
        if(hand)p.set(s*(85-57*blend),98-86*blend+bounce*34,9+s*12+(40-s*12)*blend+bounce*40)
        else p.set(s*(13+15*bounce),12+16*bounce,23.5*s*(1-blend)-34*blend-bounce*40)
      }else if(balance&&hand){
        p.set(s*85,98+s*10*sin(w),9+s*12*cos(w))
      }else{
        p.set(s*(balance?13:hand?29:25),(hand?12:13)+rise,(balance?0:hand?49:-34)+step)
      }
      if(hop>0){
        p.y+=hop*14
        p.z+=(hand?1:-1)*hop*18
      }
      joint.lerpVectors(start,p,.5)
      joint.x+=s*(hand?6:8)
      if(climb)joint.y+=hand?-13:12
      else joint.z+=hand?-11:13
      bone(a,start,joint,axis)
      bone(b,joint,p,axis)
    }
  }
  move.rest=rest
  rest()
  return move
}
