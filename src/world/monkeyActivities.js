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
  const pale=silver?get('moonleaf'):null,ears=[get('ear-1'),get('ear1')]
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
    if(pale)pale.visible=false
    for(const arm of arms){
      arm.rotation.set(0,0,0)
      arm.scale.setScalar(1)
      arm.position.x=arm===arms[0]?-32:32
    }
  }
  function perform(t,action,u,index){
    const strength=pulse(u,0,1,.16),tempo=silver?.76:1+index*.035
    const wave=sin(t*tempo*5)
    const side=index===3?-1:1,still=silver?.65:1
    const notice=pulse(u,.05,.8,.09),follow=pulse(u,.12,.88,.19)
    const pick=pulse(u,.18,.47,.1)+pulse(u,.57,.83,.08)
    const flick=pulse(u,.1,.22,.045)+.6*pulse(u,.63,.74,.04)
    ears[index%2].rotation.z+=side*.21*flick
    tail.rotation.z+=.09*follow*side
    body.position.y-=1.7*follow
    head.rotation.y*=1-.93*strength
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
      case 'inspect':
      case 'acorn': {
        const tap=pulse(u,.29,.48,.065),lift=pulse(u,.5,.86,.12)
        if(action==='inspect'){
          leaf.visible=true;leaf.scale.setScalar(.89*strength)
          leaf.position.set(34,11+81*lift,69+21*lift)
          leaf.rotation.set(1.3-lift,.13*wave,.4*lift)
        }
        body.rotation.x=.29*follow-.19*lift
        body.rotation.z=-.11*follow
        head.rotation.x+=.27*notice-.25*lift
        right.rotation.x=.73*tap-.94*lift
        right.position.x+=11*follow
        left.rotation.x=-.57*lift
        head.position.z+=5*lift
        open(.56*pulse(u,.56,.68,.04));break
      }
      case 'catch':
      case 'distracted':
      case 'gust': {
        const reachFor=pulse(u,.27,.61,.105),miss=pulse(u,.57,.79,.07)
        const gaze=action==='gust'?-.32:.29*sin(8*u)
        head.rotation.set(-.09-.25*notice+.22*miss,gaze*notice,-.09*reachFor)
        body.rotation.y=.18*follow*sin(8*u-.48)
        body.rotation.z=-.14*reachFor+.055*miss
        body.position.x+=5*reachFor
        right.rotation.set(-1.73*reachFor,-.23*reachFor,-.38*reachFor)
        left.rotation.x=-.66*miss
        tail.rotation.y-=.31*pulse(u,.36,.77,.18)
        close(action==='gust'?reachFor:miss*.6)
        open(.83*reachFor);break
      }
      case 'mischief':
      case 'moonleaf': {
        const prop=action==='moonleaf'?pale:leaf
        if(!prop)break
        const grab=smooth((u-.12)/.2),examine=pulse(u,.29,.8,.16),drop=smooth((u-.73)/.24)
        prop.visible=true;prop.scale.setScalar(smooth(u/.12))
        prop.position.set(-38-35*(1-grab)+12*examine,63+144*(1-grab)+35*examine-59*drop,54+31*examine+51*drop)
        prop.rotation.set(drop*1.52,.46*pick,(1-grab)*1.8+.32*pick)
        left.rotation.set(-1.12*examine-1.45*pulse(u,.11,.4,.1),-.28*notice,-.15*pick)
        head.rotation.set(-.28*(1-grab)+.31*examine+.42*drop,-.25*strength,.1*pick)
        body.rotation.x=.12*examine+.2*pulse(u,.75,.99)
        open(action==='mischief'?pick:0);break
      }
      case 'companion':
      case 'friendship':
        body.rotation.z=side*.115*follow
        head.rotation.x+=.19*follow
        head.rotation.z-=side*.13*follow
        if(action==='friendship'){
          right.rotation.x=-1.15*follow-.32*pick
          right.rotation.y=.47*follow;left.rotation.x=-.75*follow
          body.rotation.x=.16*follow
        }
        close(.8*follow);open(0);break
      case 'bow':
        body.rotation.x=.35*pick;body.position.y-=5*pick
        head.rotation.x-=.22*pick;tail.rotation.y+=.42*pick
        reach(.32*pick,.14*pick);open(.74*pick);break
      case 'copycat':
        head.rotation.z-=.12*notice
        body.rotation.z+=.085*follow
        right.rotation.set(-1.59*follow,.28*follow,(-.48+.34*pick)*follow)
        open(.82*pick);break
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
        head.rotation.set(-.32+.49*strength,-.29*strength,.12*pick)
        open(.8*pulse(u,.32,.58))
        break
      case 'forage':
        body.rotation.x=strength*(.27+.04*wave)
        head.rotation.x+=.2*strength
        head.rotation.y=.16*pick
        right.rotation.x=(.38+.16*wave)*strength
        right.scale.y=1+.68*strength
        right.position.x+=10*strength
        open(0)
        break
      case 'scratch':
      case 'groom':
        head.rotation.z+=.13*follow
        body.rotation.x+=.14*pick
        right.rotation.set(-(.89+.19*pick+.1*wave*pick)*strength,.29*strength,.28*strength)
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
        body.rotation.z=.18*follow
        body.position.x-=6*follow
        head.rotation.y=-.28*notice
        head.position.z+=7*notice
        break
      case 'listen':
      case 'contemplate':
      case 'look':
        if(action==='contemplate'){
          head.rotation.x+=.17*follow;close(.92*follow);open(0)
          body.rotation.x=.066*follow
        }else{
          const listen=action==='listen'
          head.rotation.y+=side*(listen?.14:.29)*notice*still
          head.rotation.x-=(listen?.23:.075)*notice
          head.rotation.z-=side*(listen?.14:.048)*follow
          head.position.z+=5*notice
          body.rotation.y+=side*.1*follow*still
          body.rotation.x+=.085*follow
          tail.rotation.y-=side*.16*pulse(u,.23,.95,.22)
          open(.52*pulse(u,.12,.25,.05))
        }
        break
    }
  }
  return {reset,expression,perform}
}
