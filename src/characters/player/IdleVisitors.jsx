import {extend} from '@react-three/fiber'
import {OctahedronGeometry,CylinderGeometry,DodecahedronGeometry,MeshBasicMaterial,MeshLambertMaterial} from 'three'
import React,{useRef,useMemo} from 'react'
import {useFrame} from '@react-three/fiber'
import {Vector3} from 'three'
import {ButterflyWings,flap} from '../../ButterflyWings.jsx'
import {BUTTERFLY_SPAN} from '../../butterflies.js'
import {ease} from '../../animation/playerIdle.js'
// Register the JSX constructors in the game as well as the standalone studio.
extend({OctahedronGeometry,CylinderGeometry,DodecahedronGeometry,MeshBasicMaterial,MeshLambertMaterial})


export function IdleVisitors({st}){
 const root=useRef(),bug=useRef(),leaf=useRef(),rock=useRef()
 const hand=useMemo(()=>new Vector3(),[])
 useFrame(()=>{
   const L=st.life,id=L?.fid,B=L?.B,g=root.current
   bug.current.visible=id==='butterfly'
   leaf.current.visible=id==='leaf'
   rock.current.visible=id==='pebble'&&!st.originalIdle
   if(!B||!(bug.current.visible||leaf.current.visible||rock.current.visible))return
   const k=L.fu/L.P.fidgets[id],size=ease(k/.12)*ease((1-k)/.12)
   if(id==='pebble'){
     const d=ease((k-.39)/.22),f=ease((k-.72)/.18)
     rock.current.position.set(.04+.015*d,.006+.014*Math.sin(d*Math.PI)+.006*Math.sin(f*Math.PI),.09+.04*d+.05*f)
     rock.current.scale.setScalar(size);return
   }
   hand.copy(B.foL.position).normalize().multiplyScalar(.055);hand.z+=.004
   g.worldToLocal(B.foL.localToWorld(hand));hand.y+=.023
   const insect=id==='butterfly',obj=insect?bug.current:leaf.current
   const enter=1-ease((k-.05)/.48),exit=ease((k-.69)/.31)
   obj.scale.setScalar(size*(insect?BUTTERFLY_SPAN/.092:1))
   obj.position.copy(hand)
   obj.position.x+=(-.085+.068*Math.sin(k*16))*enter-.12*exit
   obj.position.y+=enter*(.19+.033*Math.cos(k*23))+(insect?.25:-.21)*exit
   obj.position.z+=.075*enter+.06*exit
   if(insect){
     obj.rotation.set(.48+.15*enter,.3*Math.cos(12*k),.18*Math.sin(13*k))
     flap(obj,L.fu)
   }else obj.rotation.set(.28,k*14*(enter+exit),.65+.65*Math.sin(k*14))
 })
 return <group ref={root}>
  <group ref={bug} visible={false}>
   <ButterflyWings/>
  </group>
  <group ref={leaf} visible={false}>
   <mesh scale={[.014,.027,.004]}><octahedronGeometry args={[1,1]}/><meshLambertMaterial color="#ed7326"/></mesh>
   <mesh position={[0,-.007,.004]}><cylinderGeometry args={[.0007,.0016,.055,6]}/><meshBasicMaterial color="#91512e"/></mesh>
  </group>
  <group ref={rock} visible={false}><mesh scale={[.011,.007,.009]}><dodecahedronGeometry/><meshLambertMaterial color="#94705c"/></mesh></group>
 </group>
}
