import {useEffect,useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {Quadruped,newPet,POSE0} from '../pets/Quadruped.jsx'
import {CAT_CFG} from '../pets/catConfig.js'
import {HOME} from '../home/state.js'
import {startAct} from '../act.js'
import {toast} from '../game/store.js'
import {atObj} from '../game/prompt/anchors.js'
import {R} from '../world.js'
import {studioFacing,studioSpot,SLOTS,marketObstacles} from './square.js'
import {BAKERY_TABLES} from '../npc/routines.js'
import {route} from '../npc/route.js'
import {pondBank} from './bakeryPondSite.js'
import {poseOnGround} from './gatePose.js'

const calico={...CAT_CFG,coat:'calico',body:[.058,.044,.09],head:.064,legH:.055,
  tail:{...CAT_CFG.tail,seg:.015,r:.019},
  col:{...CAT_CFG.col,main:'#f7ead5',belly:'#fff3df',stripe:'#c57a43',dark:'#494047',sock:'#fff3df'}}
const perch=studioSpot(.89,2.798), alongRail=studioFacing(.89,2.798,-.385-Math.PI/2)
const landing=studioSpot(.89,2.35), railHeight=.235*.78*1.25+.022
const visits=[
  {n:studioSpot(-1.94,2.10),watch:pondBank},
  {n:studioSpot(.85,-.74),watch:SLOTS.oharu.n},
  {n:studioSpot(-.35,.73),watch:SLOTS.well.n}
]
const napTime=()=>150+Math.random()*120
function pathTo(from,to) {
  const {scenery,fixtures}=marketObstacles()
  const span=from.angleTo(to)
  return route(from,to,[...scenery,...fixtures,...BAKERY_TABLES].filter(o=>
    o.n.angleTo(from)+o.n.angleTo(to)<span+1.6/R))
}
export function MarketCalico(){
  const root=useRef(), pet=useMemo(()=>({...newPet(),hideGroundShadow:true}),[])
  const cat=useMemo(()=>({mode:'nap',wait:napTime(),n:perch.clone(),f:alongRail.clone(),
    dir:alongRail.clone(),lift:railHeight,petTime:0,path:[],hop:0}),[])
  useEffect(()=>{
    function offer(consider,pp){
      if(HOME.inside||HOME.alt||HOME.busy||HOME.P?.moveTrolley||cat.mode.startsWith('hop')||cat.petTime>0||!root.current)return
      consider({kind:'ext',id:'market-calico',icon:'hand',verb:'Pet',name:'the calico',
        at:atObj(root.current,.18),act:()=>{
          cat.petTime=2
          const p=HOME.P
          p.target=null
          p.fwd.copy(cat.n).projectOnPlane(p.n).normalize()
          startAct('pet',{dur:1.4,item:cat.mode==='nap'?'perchedCat':'cat'})
          toast('The calico leans into your hand and purrs.','hand')
        }},pp.distanceTo(root.current.position),.48)
    }
    HOME.near.push(offer)
    return ()=>{HOME.near=HOME.near.filter(f=>f!==offer)}
  },[cat])
  useFrame((_,delta)=>{
    const dt=Math.min(delta,.05), g=pet.goal
    Object.assign(g,POSE0)
    pet.speed=0
    if(cat.petTime>0){
      cat.petTime-=dt;g.lie=cat.mode==='nap'?1:0;g.purr=1;g.eyes=.12;g.headTilt=.3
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
        cat.mode=down?'out':'nap'
        if(down)cat.path=pathTo(landing,cat.visit.n)
        else cat.wait=napTime()
      }
    }else if(cat.mode==='watch'){
      g.sit=1;g.headPitch=.12;g.headYaw=.12*Math.sin(pet.t*1.5)
      cat.f.lerp(cat.dir.copy(cat.visit.watch).projectOnPlane(cat.n).normalize(),Math.min(1,dt*5))
      cat.wait-=dt
      if(cat.wait<=0){cat.path=pathTo(cat.n,landing);cat.mode='back'}
    }else{
      const goal=cat.path[0], dist=cat.n.angleTo(goal)*R
      cat.dir.copy(goal).projectOnPlane(cat.n).normalize()
      cat.f.lerp(cat.dir,Math.min(1,dt*8)).normalize()
      if(cat.f.dot(cat.dir)>.65||dist<.015){
        const step=Math.min(dist,dt*.29)
        cat.n.lerp(goal,dist>0?step/dist:1).normalize()
        pet.speed=step/Math.max(dt,.001);pet.phase+=step*36
        if(step>=dist){
          cat.path.shift()
          if(!cat.path.length){
            cat.mode=cat.mode==='out'?'watch':'hopUp';cat.hop=0;cat.wait=5+Math.random()*7
          }
        }
      }
    }
    pet.hideGroundShadow=cat.lift>.001
    poseOnGround(root.current,cat.n,cat.f,.009+cat.lift)
  },-1)
  return <group ref={root} name="market-calico"><Quadruped cfg={calico} st={pet}/></group>
}
