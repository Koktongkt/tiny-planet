import {shelter} from '../world/wildlifeWeather.js'
import {forestNight} from './forestNight.js'
import {moments} from './forestMoments.js'
import {registerForest} from './forestActions.js'
import {beds} from './forestStops.js'
import {G} from '../game/store.js'
import {ACT} from '../act.js'
import {TALK} from '../talk/state.js'
import {basin,planting} from './forestLayout.js'
import {R} from '../world.js'
import { floorPockets } from './forestPockets.js'
import { forestWildlife } from './forestWildlife.js'
import { forestAir } from './forestAir.js'
import { wind,forestWind } from './wind.js'
import React,{useMemo,useRef,useEffect} from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Surface, T, toon } from '../common.jsx'
import { zv, ZONES } from '../world.js'
import { OUTLINE } from '../props/kit.js'
import { KeeperMist, KeeperMotes } from '../KeeperCourt.jsx'
import { forestWood, forestLitter, groundPaint } from './forestFloor.js'

const groveCentre=zv(ZONES.giant)
const shelf=()=>.008
const painted=toon('#ffffff',{vertexColors:true,side:THREE.DoubleSide})
const decal={transparent:true,depthWrite:false,vertexColors:true,side:THREE.DoubleSide}

export default function ForestFloor({grove,spots,player}){
  const pockets=floorPockets(grove,spots)
  const sun=useRef(),soil=useRef()
  const wood=useMemo(()=>forestWood(grove,pockets),[grove,pockets])
  const leaves=useMemo(()=>forestLitter(grove),[grove])
  const earth=useMemo(()=>groundPaint(grove,false,pockets),[grove,pockets])
  const light=useMemo(()=>groundPaint(grove,true),[grove])
  const life=useMemo(()=>forestWildlife(grove),[grove])
  const air=useMemo(()=>forestAir(grove),[grove])
  const dusk=useMemo(forestNight,[])
  const choose=useMemo(moments,[])
  const still=useRef(0),options=useRef([])
  useEffect(registerForest,[])
  useEffect(()=>()=>{life.hide();air.dispose();dusk.dispose()},[life,air,dusk])
  useFrame((_,dt)=>{
    const near=player?.n&&player.n.distanceTo(groveCentre)<.9
    const t=wind.time.value,rain=T.rain||0,day=G.s.day
    air.group.visible=dusk.group.visible=!!near
    const awake=near&&T.night<.6&&!shelter(T)
    const choices=options.current
    choices.length=0
    let event
    if(near){
      const n=player.n,within=(q,d)=>n.distanceToSquared(q)<(d/R)**2
      const seated=player.marketSeat?.forest
      const free=!TALK.open&&!G.ui.panel&&!ACT.kind&&!player.target&&player.move<.035&&!player.rowing&&!player.sailing&&!player.moveTrolley&&player.h<.03&&!window.__bike?.shown?.()
      still.current=free?still.current+dt:0
      if(T.night>.62&&rain<.3){
        if(within(planting.n,2.2))choices.push('memory','wander')
        if(within(groveCentre,2.6))choices.push('roots','wander')
        if(day%3===1&&within(basin.n,2.1))choices.push('basin')
        if(within(beds[1].n,2.2))choices.push('flowers')
      }else if(awake){
        if(still.current>4&&!seated&&within(beds[1].n,1.7)&&T.night<.2&&rain<.1)choices.push('hand')
        life.choices(choices,n,seated)
      }
      event=choose(Math.min(.1,dt),choices,day)
      dusk.update(t,n,T.night,rain,event)
      air.update(t,n,T.night,rain,event,player)
      if(awake)life.update(Math.min(dt,.06),t,n,event,seated)
    }else {
      // Cancel the encounter on exit. Keep its quiet interval paused outside.
      choose(0,choices,day)
      forestWind.value[3]=0
      still.current=0
    }
    if(player)player.wingVisit=event?.name==='hand'?Math.min(1,event.u*5,(1-event.u)*5):0
    if(!awake&&life.group.visible)life.hide()
    if(player)player.forestChase=awake&&['escape','climb'].includes(life.visit?.state)?life.visit.site.tree.n:null
    const strength=T.day*(T.sunShadowScale??1)
    sun.current.opacity=.27*strength
    sun.current.visible=strength>.02
    soil.current.opacity=.46+.14*(T.wet||0)
    soil.current.color.set('#735535').multiplyScalar(.3+.7*T.day)
  })
  return <>
    <primitive object={dusk.group}/>
    <primitive object={life.group}/>
    <primitive object={air.group}/>
    <mesh geometry={earth} renderOrder={1}><meshBasicMaterial ref={soil} {...decal}/></mesh>
    <mesh geometry={light} renderOrder={2}>
      <meshBasicMaterial ref={sun} {...decal} color="#fff1a8" blending={THREE.AdditiveBlending}/>
    </mesh>
    <mesh geometry={wood} material={painted}/>
    <mesh geometry={wood} material={OUTLINE}/>
    <mesh geometry={leaves} material={painted}/>
    <Surface n={groveCentre}>
      <group scale={1.24}>
        <KeeperMist floorY={shelf}/>
        <KeeperMotes floorY={shelf}/>
      </group>
    </Surface>
  </>
}
