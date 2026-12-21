import {forestAwake} from '../animals/encounters.js'
import {memory} from '../memory/index.js'
import {indexPaintedBatch} from '../memory/paintedBatch.js'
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
import { northPockets, northTimber, nearNorthWood } from './northWood.js'

const groveCentre=zv(ZONES.giant)
const shelf=()=>.008
const painted=toon('#ffffff',{vertexColors:true,side:THREE.DoubleSide})
const shared=g=>memory.active?indexPaintedBatch(g):g
const decal={transparent:true,depthWrite:false,vertexColors:true,side:THREE.DoubleSide}

// north: the north wood ({ trees, ctx }, App.jsx). Its floor, stones and logs join the same batches after the forest's.
export default function ForestFloor({grove,spots,player,north:wood}){
  const pockets=floorPockets(grove,spots)
  const north=useMemo(()=>wood&&{trees:wood.trees,pockets:northPockets(wood.trees,wood.ctx),logs:northTimber},[wood])
  const sun=useRef(),soil=useRef()
  const timber=useMemo(()=>forestWood(grove,pockets,north),[grove,pockets,north])
  const leaves=useMemo(()=>forestLitter(grove,north),[grove,north])
  // The soil and sun decals are flat painted batches: share identical corners (memory-framework.md), same pixels.
  const earth=useMemo(()=>shared(groundPaint(grove,false,pockets,north)),[grove,pockets,north])
  const light=useMemo(()=>shared(groundPaint(grove,true,[],north)),[grove,north])
  const life=useMemo(()=>forestWildlife(grove,north?.trees),[grove,north])
  const air=useMemo(()=>forestAir(grove,north?.trees),[grove,north])
  const dusk=useMemo(forestNight,[])
  const choose=useMemo(moments,[])
  const still=useRef(0),options=useRef([])
  useEffect(registerForest,[])
  useEffect(()=>()=>{life.hide();air.dispose();dusk.dispose()},[life,air,dusk])
  useFrame((_,dt)=>{
    const near=player?.n&&(player.n.distanceTo(groveCentre)<.9||nearNorthWood(player.n))
    const t=wind.time.value,rain=T.rain||0,day=G.s.day
    air.group.visible=dusk.group.visible=!!near
    const awake=near&&forestAwake(T)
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
    <mesh geometry={timber} material={painted}/>
    <mesh geometry={timber} material={OUTLINE}/>
    <mesh geometry={leaves} material={painted}/>
    <Surface n={groveCentre}>
      <group scale={1.24}>
        <KeeperMist floorY={shelf}/>
        <KeeperMotes floorY={shelf}/>
      </group>
    </Surface>
  </>
}
