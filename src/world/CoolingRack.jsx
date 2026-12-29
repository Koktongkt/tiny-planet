import React,{useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {Outlines} from '@react-three/drei'
import {blob, box, cyl, done, TABLE_TOP} from './bakeryTables.js'
import {OLD_WORLD} from './flag.js'
import {STALL} from '../npc/routines.js'
import {WarmSteam} from './WarmSteam.jsx'
import {NPCS} from '../talk/state.js'

// Drawn here, with the rest of this lazy chunk.
function coolingRackGeo(){
  const parts=[]
  for(const z of [-.034,.034]) parts.push(box(.164,.007,.009,0,.004,z,'#6e4a33'))
  for(let i=-4;i<=4;i++) parts.push(box(.013,.005,.083,i*.018,.010,0,'#c08a5c'))
  for(const x of [-.047,0,.047]) for(const z of [-.019,.019]){
    parts.push(blob(.020,.013,.016,x,.024,z,'#d89345',10))
    parts.push(box(.018,.002,.003,x,.036,z,'#f3ce89',.28))
  }
  return done(parts)
}

// The first village's bread table: a woven basket heaped with buns and two loaves, and a small price board
function breadBasketGeo(){
  const parts=[], y=0
  parts.push(box(0.15, 0.0014, 0.08, 0, y + 0.0007, 0.004, '#f2e6cf')) // cloth under the basket
  // basket: tapered woven wall (two tones in bands) and a rim
  for (let i = 0; i < 4; i++) parts.push(cyl(0.050 + i * 0.0025, 0.048 + i * 0.0025, 0.0072, 0, y + 0.004 + i * 0.0072, 0.004, i % 2 ? '#b98547' : '#c89a5a', 18))
  parts.push(cyl(0.0585, 0.0585, 0.0045, 0, y + 0.0325, 0.004, '#a87538', 18))
  // buns and loaves heaped in the basket (golden with lighter tops), two loaves leaning across
  for (const [x, z, s] of [[-0.022, -0.012, 1], [0.02, -0.014, 0.95], [-0.004, 0.018, 1.05], [0.028, 0.02, 0.9], [-0.03, 0.022, 0.92]]) {
    parts.push(blob(0.016 * s, 0.011 * s, 0.016 * s, x, y + 0.034 + 0.004 * s, z, '#d9984f', 10))
    parts.push(blob(0.010 * s, 0.004, 0.010 * s, x, y + 0.044 + 0.004 * s, z, '#eab673', 8))
  }
  for (const [x, ry] of [[-0.004, 0.5], [0.012, -0.35]]) { const l = blob(0.034, 0.012, 0.014, 0, 0, 0, '#c9843f', 12); l.rotateY(ry); l.rotateZ(0.12); l.translate(x, y + 0.05, -0.002); parts.push(l) }
  // price board: a little easel chalkboard at the square-side front corner, facing out
  parts.push(box(0.04, 0.032, 0.004, -0.075, y + 0.022, -0.04, '#3f4a3c', 0.2))
  parts.push(box(0.046, 0.004, 0.006, -0.075, y + 0.039, -0.04, '#6e4a33', 0.2))
  parts.push(box(0.046, 0.004, 0.006, -0.075, y + 0.005, -0.04, '#6e4a33', 0.2))
  parts.push(box(0.022, 0.003, 0.0045, -0.076, y + 0.026, -0.0425, '#f1ead8', 0.2)) // chalk line
  parts.push(box(0.014, 0.003, 0.0045, -0.078, y + 0.018, -0.0425, '#f1ead8', 0.2))
  return done(parts)
}
function BreadBasket({material}){
  const geometry=useMemo(breadBasketGeo,[])
  return <mesh geometry={geometry} material={material} position={[0,TABLE_TOP,0]}><Outlines thickness={.006} color="#4a3a35"/></mesh>
}

export default OLD_WORLD ? BreadBasket : CoolingRack
function CoolingRack({material}){
  const geometry=useMemo(coolingRackGeo,[]), tray=useRef(), warm=useRef(0), serving=useRef(false)
  useFrame((_,dt)=>{
    const baker=NPCS.find(c=>c.w.cfg.name==='baker')
    const atCounter=baker?.st.act==='sell' && baker.n?.angleTo(STALL)<.017
    if(atCounter && !serving.current) warm.current=4
    serving.current=atCounter
    warm.current=Math.max(0,warm.current-dt)
    const approach=Math.max(0,(warm.current-3.3)/.7)
    tray.current.position.set(0,TABLE_TOP+.034*approach,.052*approach)
    tray.current.visible=baker?.st.hobby?.pose!=='tray' // in her hands (characters/rig/villagePoses.js)
  })
  return <group ref={tray} position={[0,TABLE_TOP,0]}><mesh geometry={geometry} material={material}/>
    <group position={[0,.045,0]}><WarmSteam active={()=>warm.current>0}/></group></group>
}
