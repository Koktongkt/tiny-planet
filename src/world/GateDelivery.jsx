import {useMemo} from 'react'
import {Basis} from '../common.jsx'
import {compose} from '../props/kit.js'
import {HOME_S} from '../home/yard.js'
import {studioSpot,studioFacing} from './square.js'

function sleepingCat(){
  return compose(k=>{
    const cream='#f5e0bc', ginger='#ca804e', charcoal='#51484a'
    k.ball([.118,.061,.059],[.025,.051,0],cream)
    k.ball([.063,.046,.047],[.085,.068,-.008],ginger,{out:false})
    k.ball([.035,.020,.031],[.035,.104,.007],charcoal,{out:false})
    for(const x of [-.103,-.055]) k.ball([.025,.014,.028],[x,.011,.029],cream)
    k.ball([.058,.053,.048],[-.077,.072,.022],cream)
    for(const [x,color,lean] of [[-.111,charcoal,.23],[-.052,ginger,-.16]]){
      k.cone([.030,.058],[x,.121,.014],color,{n:3,rot:[.10,0,lean]})
      k.cone([.015,.031],[x,.122,.029],'#d69c88',{n:3,rot:[.10,0,lean],out:false})
    }
    k.ball([.023,.026,.015],[-.107,.080,.054],ginger,{out:false})
    for(const x of [-.099,-.059]) k.stick([.0028,.020],[x,.073,.066],charcoal,{rot:[0,0,1.52],out:false})
    k.ball([.006,.004,.004],[-.079,.061,.071],'#945f57',{out:false})
    // Taper the curved tail over the rail toward the viewer.
    for(let i=0;i<11;i++){
      const t=i/10
      k.ball([.020-.005*t,.023-.006*t,.019-.004*t],
        [.113+.032*Math.sin(t*Math.PI)-.037*t*t,.057-.105*t,.018+.043*Math.sin(t*1.6)],
        i<4?ginger:i<7?cream:charcoal,{out:false})
    }
  })
}
function trolley(){
  return compose(k=>{
    const timber='#ad7048', honey='#dba265'
    for(const z of [-.079,.079]){
      k.box([.62,.024,.023],[.075,.119,z],timber)
      k.stick([.019,.09],[.35,.119,z],'#8a583e',{rot:[0,0,Math.PI/2]})
      k.box([.027,.11,.023],[.175,.057,z],timber)
    }
    for(let i=0;i<6;i++) k.box([.057,.021,.23],[-.18+i*.061,.150,0],i%2?honey:'#cc905b')
    for(const z of [-.132,.132]){
      k.ring(.094,.013,[-.055,.105,z],timber)
      k.ring(.102,.005,[-.055,.105,z],'#605555')
      for(let i=0;i<4;i++) k.box([.011,.166,.012],[-.055,.105,z],honey,{rot:[0,0,i*Math.PI/4]})
      k.ball(.019,[-.055,.105,z],'#75564a')
    }
    k.box([.222,.112,.157],[-.070,.216,0],'#c89a63')
    for(let i=0;i<4;i++)k.box([.229,.008,.165],[-.070,.174+i*.025,0],'#a97d51',{out:false})
    k.box([.238,.024,.174],[-.070,.28,0],honey)
    k.box([.103,.018,.165],[-.032,.302,.007],'#596f94')
    k.box([.104,.067,.012],[-.032,.278,.089],'#526a8f')
    k.box([.103,.006,.014],[-.032,.258,.094],'#acb9c6',{out:false})
    k.shadow(.53,.32)
  })
}
export function GateDelivery(){
  const cat=useMemo(sleepingCat,[]), cart=useMemo(trolley,[])
  return <group name="gate-delivery-draft">
    <Basis n={studioSpot(1.79,2.79)} fwd={studioFacing(1.79,2.79,.18)} lift={.009}>
      <group scale={HOME_S}><primitive object={cat} position={[.05,.235*.38+.014,.018]}/></group>
    </Basis>
    <Basis n={studioSpot(2.10,2.36)} fwd={studioFacing(2.10,2.36,.18)} lift={.008}>
      <primitive object={cart}/>
    </Basis>
  </group>
}
