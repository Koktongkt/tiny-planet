import {useEffect,useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {Quadruped,newPet,POSE0} from '../pets/Quadruped.jsx'
import { CALICO_CFG } from '../pets/calicoConfig.js'
import {HOME} from '../home/state.js'
import {startAct} from '../act.js'
import {toast} from '../game/store.js'
import {atObj} from '../game/prompt/anchors.js'
import {R} from '../world.js'
import {studioFacing,studioSpot,SLOTS} from './square.js'
import {actors,bodyRadius,insideBlocker,navRoute,usedBy,pushOut,nearCache,nearList,auditSpots} from './blockers.js'
import {pondBank} from './bakeryPondSite.js'
import {poseOnGround} from './gatePose.js'
import {CALICO} from '../pets/calicoState.js'

const perch=studioSpot(.89,2.798), alongRail=studioFacing(.89,2.798,-.385-Math.PI/2)
const landing=studioSpot(.89,2.35), railHeight=.235*.78*1.25+.022
const visits=[
  {n:studioSpot(-1.94,2.10),watch:pondBank},
  {n:studioSpot(.85,-.74),watch:SLOTS.oharu.n},
  {n:studioSpot(-.35,.73),watch:SLOTS.well.n}
]
export const CALICO_SPOTS=[landing,...visits.map(v=>v.n)]
auditSpots('pet','Kinako',CALICO_SPOTS) // (checked against the blockers by __planAudit)
const napTime=()=>150+Math.random()*120
// her walks go round every blocker (world/blockers.js, docs/blocking-framework.md), like the villagers'
const pathTo=(from,to)=>navRoute(from,to,{who:'pet',skip:usedBy(to,{who:'pet'})})
// Kinako, the village calico: naps on the stall rail, now and then hops down to sit by the pond, the well or Oharu's
// stall. If Pip spots her down there he may give chase (pets/Dog.jsx): she freezes, then bolts home and up onto the rail,
// and sits looking down at him until he gives up.
export function MarketCalico(){
  const root=useRef(), pet=useMemo(()=>({...newPet(),hideGroundShadow:true}),[])
  const cat=useMemo(()=>Object.assign(CALICO,{ready:true,mode:'nap',wait:napTime(),n:perch.clone(),f:alongRail.clone(),
    dir:alongRail.clone(),lift:railHeight,petTime:0,purr:0,path:[],hop:0,landing,fled:false,
    // Pip has seen her: freeze and stare back (she gives up waiting after a while if he doesn't come)
    notice(dogN){if(cat.mode==='out'||cat.mode==='watch'||cat.mode==='back'){cat.mode='alert';cat.alertN=dogN;cat.wait=3}},
    // he's coming: run home to the rail
    spook(){if(cat.mode==='out'||cat.mode==='watch'||cat.mode==='back'||cat.mode==='alert'){cat.mode='flee';cat.fled=true;cat.path=pathTo(cat.n,landing)}}}),[])
  useEffect(()=>()=>{actors.remove(cat);CALICO.ready=false;cat.purr=0},[])
  useEffect(()=>{
    function offer(consider,pp){
      if(HOME.inside||HOME.alt||HOME.busy||HOME.P?.moveTrolley||cat.mode.startsWith('hop')||cat.mode==='flee'||cat.mode==='alert'||cat.petTime>0||!root.current)return
      consider({kind:'ext',id:'market-calico',icon:'hand',verb:'Pet',name:CALICO.name,
        at:atObj(root.current,.18),act:()=>{
          cat.petTime=2
          const p=HOME.P
          p.target=null
          p.fwd.copy(cat.n).projectOnPlane(p.n).normalize()
          startAct('pet',{dur:1.4,item:cat.mode==='nap'?'perchedCat':'cat',sound:false})
          toast(`${CALICO.name} the calico leans into your hand and purrs.`,'hand')
        }},pp.distanceTo(root.current.position),.48)
    }
    HOME.near.push(offer)
    return ()=>{HOME.near=HOME.near.filter(f=>f!==offer)}
  },[cat])
  useFrame((_,delta)=>{
    const dt=Math.min(delta,.05), g=pet.goal
    Object.assign(g,POSE0)
    pet.speed=0;pet.run=0
    if(cat.petTime>0){
      // Answer once at contact, on the same simulation clock as the lean.
      const before=cat.petTime
      cat.petTime-=dt;g.lie=cat.mode==='nap'?1:0;g.purr=1;g.eyes=.12;g.headTilt=.3
      if(before>1.8 && cat.petTime<=1.8)window.__tpAudio?.kinako?.('mew')
      if(cat.petTime<=1.8 && cat.petTime>1.48)g.mouth=.5*Math.sin((1.8-cat.petTime)*Math.PI/.32)
    }else if(cat.mode==='nap'){
      g.lie=1;g.eyes=.02;g.tailWag=.035
      cat.f.lerp(alongRail,Math.min(1,dt*5))
      cat.wait-=dt
      if(cat.wait<=0){cat.mode='hopDown';cat.hop=0;cat.visit=visits[Math.floor(Math.random()*visits.length)]}
    }else if(cat.mode==='hopDown'||cat.mode==='hopUp'){
      const down=cat.mode==='hopDown'
      cat.hop=Math.min(1,cat.hop+dt/.55)
      const t=cat.hop, u=down?t:1-t
      cat.n.copy(perch).lerp(landing,u).normalize()
      cat.lift=railHeight*(1-u)+.16*Math.sin(Math.PI*t)
      cat.f.copy(down?landing:perch).sub(down?perch:landing).projectOnPlane(cat.n).normalize()
      g.stretch=.45*Math.sin(Math.PI*t)
      if(t===1){
        if(down||!cat.fled)window.__tpAudio?.fx?.('landing',{source:cat.n,range:1.25,vol:.5})
        cat.mode=down?'out':cat.fled?'perch':'nap'
        if(down)cat.path=pathTo(landing,cat.visit.n)
        else{
          if(cat.fled)window.__tpAudio?.kinako?.('meow')
          cat.wait=cat.fled?7:napTime();cat.fled=false
        }
      }
    }else if(cat.mode==='alert'){
      // frozen, low, tail up and bristling, eyes on the dog
      g.crouch=.55;g.earBack=.7;g.tailUp=1.3;g.eyes=1.1
      if(cat.alertN)cat.f.lerp(cat.dir.copy(cat.alertN).sub(cat.n).projectOnPlane(cat.n).normalize(),Math.min(1,dt*8)).normalize()
      cat.wait-=dt
      if(cat.wait<=0){cat.path=pathTo(cat.n,landing);cat.mode='back'}
    }else if(cat.mode==='perch'){
      // safe on the rail: sits up and looks down at him, tail flicking, then settles back to sleep
      g.sit=1;g.headPitch=.35;g.tailWag=.4;g.tailSpeed=6;g.eyes=.7
      if(cat.wait>6.4)g.mouth=.85*Math.sin((7-cat.wait)*Math.PI/.6)
      cat.f.lerp(alongRail,Math.min(1,dt*5))
      cat.wait-=dt
      if(cat.wait<=0){cat.mode='nap';cat.wait=napTime()}
    }else if(cat.mode==='watch'){
      g.sit=1;g.headPitch=.12;g.headYaw=.12*Math.sin(pet.t*1.5)
      cat.f.lerp(cat.dir.copy(cat.visit.watch).projectOnPlane(cat.n).normalize(),Math.min(1,dt*5))
      cat.wait-=dt
      if(cat.wait<=0){cat.path=pathTo(cat.n,landing);cat.mode='back'}
    }else{
      const goal=cat.path[0], dist=cat.n.angleTo(goal)*R
      cat.dir.copy(goal).projectOnPlane(cat.n).normalize()
      cat.f.lerp(cat.dir,Math.min(1,dt*8)).normalize()
      const flee=cat.mode==='flee'
      if(flee){g.earBack=.6;g.tailUp=1.1}
      if(cat.f.dot(cat.dir)>(flee?.3:.65)||dist<.015){
        const step=Math.min(dist,dt*(flee?1.45:.29))
        cat.n.lerp(goal,dist>0?step/dist:1).normalize()
        // and every step stays out of anything solid (the blocker she is heading into on purpose aside)
        const end=cat.path.at(-1); if(end!==cat.skipFor){cat.skipFor=end;cat.skip=usedBy(end,{who:'pet'})}
        pushOut(cat.n,{list:nearList(cat.near||=nearCache(),cat.n),who:'pet',skip:cat.skip})
        pet.speed=step/Math.max(dt,.001);pet.phase+=step*(flee?16:36);pet.run=flee?1:0
        if(step>=dist){
          cat.path.shift()
          if(!cat.path.length){
            cat.mode=cat.mode==='out'?'watch':'hopUp';cat.hop=0;cat.wait=5+Math.random()*7
          }
        }
      }
    }
    cat.purr=g.purr
    pet.hideGroundShadow=cat.lift>.001
    if(cat.lift>.17)actors.remove(cat)
    else actors.place(cat,cat.n,bodyRadius.cat,p=>!insideBlocker(p,{who:'pet',skip:cat.skip}))
    poseOnGround(root.current,cat.n,cat.f,.009+cat.lift)
  },-1)
  return <group ref={root} name="market-calico"><Quadruped cfg={CALICO_CFG} st={pet}/></group>
}
