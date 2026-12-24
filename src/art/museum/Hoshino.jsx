// Retain the legacy studio exports. The live hall shares the outdoor rig.
import BatchMember from '../../characters/rig/BatchMember.jsx'
import ChibiHoshino from '../../characters/villagers/ChibiHoshino.jsx'
import { migrationRoster } from '../chibi/batches.js'
import { CAST_SCALE } from '../chibi/castScale.js'
import { TOUCH } from '../../touch.jsx'
import { MUSEUM } from './layout.js'
import React, { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { spec } from '../../GhibliPerson.jsx'
import { VILLAGERS } from '../../villagers.js'
import { kit, combine } from '../train/kit.js'
import { toon } from '../../common.jsx'
const BASE = VILLAGERS.find(v => v.name === 'scholar')
/** Codor: drop-in cfg for the overworld too (same rig; `hold` cleared — the notebook is attachNotebook()) */
export const HOSHINO_LOOK = { ...BASE, scarf: '#b5524a', outfit: { ...BASE.outfit, top: '#a89a78', acc: '#5a6f58', acc2: '#d9b06a', bottom: '#4f4a46' }, hold: {}, walk: { ...BASE.walk, idle: 'look' } }
let NB = null
function notebookGeo() {
  if (NB) return NB
  const K = kit({ ink: 0.0015 })
  K.box(0.05, 0.008, 0.068, [0, 0, 0], '#8a3a32'); K.box(0.046, 0.004, 0.064, [0, 0.006, 0.001], '#fbf3e2', { hull: false }) // open notebook: red cover + pages
  K.box(0.002, 0.002, 0.05, [-0.008, 0.0085, 0], '#7a6a5a', { hull: false }); K.box(0.002, 0.002, 0.04, [0.01, 0.0085, -0.004], '#7a6a5a', { hull: false }) // scribbles
  K.box(0.004, 0.004, 0.068, [0.024, 0.006, 0], '#d9a54a', { hull: false }) // ribbon
  const P = kit({ ink: 0.001 }); P.cyl(0.0025, 0.055, [0, 0, 0], '#e8b84a', { seg: 6 }); P.cyl(0.0025, 0.008, [0, 0.031, 0], '#3b2f22', { seg: 6, r2: 0.0003, hull: false })
  const m = toon('#ffffff', { vertexColors: true })
  NB = { book: combine(K.build()), pencil: combine(P.build()), m }; return NB
}
/** parents the notebook (left hand) + pencil (right hand) to a Character's forearm bones; -> detach() */
export function attachNotebook(root, cfg = HOSHINO_LOOK) {
  const S = spec(cfg.body), g = notebookGeo(), out = []
  for (const k of ['L', 'R']) { const fo = root.getObjectByName('fo' + k); if (!fo) continue
    const hand = new THREE.Group(); hand.position.copy(S['hd' + k].clone().sub(S['el' + k])); fo.add(hand); out.push(hand)
    const m = new THREE.Mesh(k === 'L' ? g.book : g.pencil, g.m); if (k === 'L') { m.rotation.set(0.35, 0.9, 0.1); m.position.set(0.012, 0.0, 0.03) } else { m.rotation.set(1.1, 0, 0.5); m.position.set(0, 0.004, 0.008) }
    m.traverse(o => { o.layers.mask = root.layers.mask }); hand.add(m) }
  return () => out.forEach(h => h.removeFromParent())
}

const member=migrationRoster().get('scholar')
export function Hoshino({scale=CAST_SCALE.hoshino/MUSEUM.S,res=TOUCH?40:52,modelRef,...props}){
 const st=useMemo(()=>({force:true,phase:0,t:0,move:0,act:'look',actW:1,study:'inscription',talkSeed:3}),[])
 useFrame((_,dt)=>{st.t+=Math.min(dt,.05);st.pilot?.advance(st,0,Math.min(dt,.05))})
 return <group ref={modelRef} {...props}><BatchMember member={member} st={st} touch={TOUCH}>
  <ChibiHoshino st={st} scale={scale} res={res}/>
 </BatchMember></group>
}
