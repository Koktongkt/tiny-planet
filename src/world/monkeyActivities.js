import {MathUtils} from 'three'

const {sin,cos,PI}=Math
const smooth=x=>MathUtils.smoothstep(x,0,1)
const pulse=(u,start,end,fade=.1)=>smooth((u-start)/fade)*smooth((end-u)/fade)
export const personalities=['explorer','trickster','companion','shy']
const days=[
  ['forage','look','leaf','eat','stretch','nap'],
  ['tail','leaf','scratch','eat','peek','nap'],
  ['groom','eat','stretch','look','yawn','nap'],
  ['peek','look','forage','groom','yawn','nap'],
  ['listen','leaf','groom','contemplate','stretch','nap'],
]
export function monkeyDay(index,slot){
  const list=days[index]
  return list[slot%list.length]
}

export function monkeyActivities(get,silver){
  const mouth=get('mouth'),smile=get('smile'),head=get('head'),body=get('body')
  const fruit=get('persimmon'),leaf=get('maple'),tail=get('tail')
  const arms=[get('arm-1'),get('arm1')],eyes=[get('eye-1'),get('eye1')]
  function open(amount){
    const size=Math.min(1,Math.max(0,amount))
    smile.visible=size<.37
    mouth.visible=!smile.visible
    mouth.scale.set(.83+.17*size,.48+.52*size,1)
    mouth.position.y=-27-2*size
    mouth.position.z=67-1.6*size
  }
  function expression(t,mode='idle'){
    const active=mode==='run'||mode==='jump'
    const period=silver?6.1:4.2
    const phase=t/period+(silver?.05:.36)
    open(pulse(phase%1,.22,active?.94:silver?.45:.76,.055)*(silver?.77:1))
  }
  function reset(){
    fruit.visible=leaf.visible=false
    for(const arm of arms){
      arm.rotation.set(0,0,0)
      arm.scale.setScalar(1)
      arm.position.x=arm===arms[0]?-32:32
    }
  }
  function perform(t,action,u,index){
    const strength=pulse(u,0,1,.16),tempo=silver?.76:1+index*.035
    const wave=sin(t*tempo*5),nod=sin(PI*u),blink=sin(t*tempo*2)
    const left=arms[0],right=arms[1]
    function close(amount){
      for(const eye of eyes)eye.scale.y=Math.min(eye.scale.y,1-.94*amount)
    }
    function reach(height,width=0){
      left.rotation.set(-height,0,-width)
      right.rotation.set(-height,0,width)
    }
    expression(t+index*.74)
    switch(action){
      case 'shake':
        head.rotation.y+=.54*strength*sin(u*PI*12)
        body.rotation.z=.18*strength*sin(u*PI*10)
        close(strength);break
      case 'catch':
      case 'copycat':
        head.rotation.z+=.32*strength*wave
        head.rotation.x-=.3*strength
        right.rotation.set(-1.52*strength,.28*strength,(-.48+.38*wave)*strength)
        if(action==='catch')left.rotation.x=-strength*(1+.45*blink)
        open(strength*(.6+.4*wave));break
      case 'eat': {
        const bite=pulse(u,.16,.48,.12)+pulse(u,.52,.84,.12)
        const chew=Math.max(0,wave)*bite
        fruit.visible=true
        fruit.position.set(0,54+47*bite,58+20*bite)
        fruit.scale.setScalar((1-.13*u)*strength)
        fruit.rotation.z=.14*wave
        reach((.27+1.04*bite)*strength,.05*strength)
        right.position.x-=4*strength
        left.position.x+=4*strength
        head.rotation.x+=(.3+.04*chew)*bite
        head.rotation.y*=1-strength
        open(bite*(1-.86*chew))
        close(.88*chew)
        break
      }
      case 'leaf':
        leaf.visible=true
        leaf.scale.setScalar(strength)
        leaf.position.set(-56+18*sin(u*PI*3),85+125*(1-smooth(u/.46))+80*smooth((u-.72)/.28),62)
        leaf.rotation.z=.68*wave
        left.rotation.set(-strength,.65*-strength,-.3*strength)
        head.rotation.set(-.32+.49*strength,-.38*strength,.15*wave)
        open(.8*pulse(u,.32,.58))
        break
      case 'forage':
        body.rotation.x=strength*(.27+.04*wave)
        head.rotation.x+=.2*strength
        head.rotation.y=.32*blink
        right.rotation.x=(.38+.16*wave)*strength
        right.scale.y=1+.68*strength
        right.position.x+=10*strength
        open(0)
        break
      case 'scratch':
      case 'groom':
        head.rotation.z+=.19*strength
        right.rotation.set(-(.92+.18*wave)*strength,.29*strength,.28*strength)
        if(action==='groom')left.rotation.x=-.48*strength
        close(.84*strength)
        open(0)
        break
      case 'tail':
        tail.rotation.y+=strength*.52
        head.rotation.y+=.58*strength
        right.rotation.y+=1.25*strength
        break
      case 'nap':
      case 'yawn':
      case 'stretch':
        close(strength)
        open(action==='yawn'?strength:0)
        head.rotation.x+=(action==='nap'?.42:-.31)*strength
        head.rotation.z+=.18*strength
        if(action!=='nap')reach(.6*strength,1.65*strength)
        else tail.rotation.y*=1-strength
        break
      case 'wave':
        right.rotation.set(-1.6*strength,.38*strength,(-.7+.43*wave)*strength)
        open(strength)
        break
      case 'peek':
        body.rotation.z=.28*strength
        head.rotation.y=-.43*strength
        break
      case 'listen':
      case 'contemplate':
      case 'look':
        head.rotation.z+=.24*blink*nod
        head.rotation.y+=.34*nod
        head.rotation.x-=.2*nod
        if(action==='contemplate'){close(strength);open(0)}
        break
    }
  }
  return {reset,expression,perform}
}
