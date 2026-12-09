import * as THREE from 'three'
import { WATERFALL as falls } from './zoneLayout.js'
import { mulberry32 } from './scatter.js'
import { ledge } from './cliffLedge.js'

// Original PR #145 layout. Generate in its original order so both sites use
// the same silhouettes, strata and moss boundaries.
const shoulders=[
  [-.73,-1.34,-.18,.80,.70,1.39],[-1.29,-1.41,-.33,.79,.70,1.19],[-1.80,-1.40,-.48,.79,.76,.92],
  [-.92,-1.36,.28,.63,.58,.89],[-1.57,-1.40,.13,.70,.56,.65],[-.58,-1.40,.59,.43,.35,.34],
  [.72,-1.36,-.23,.94,.76,1.53],[1.30,-1.39,-.30,.77,.76,1.15],[1.72,-1.44,-.49,.63,.53,.68],
  [1.00,-1.38,.22,.80,.57,.96],[.65,-1.34,.44,.48,.43,.59],[.47,-1.37,.68,.34,.31,.27],
  [-.19,-1.31,-.10,.16,.42,1.30],[-1.35,-1.43,.57,.38,.26,.40],[-1.78,-1.49,.30,.43,.31,.48],
  [-.86,-1.41,.68,.23,.22,.26],[1.51,-1.42,.23,.39,.27,.43],[.93,-1.44,.64,.31,.23,.34],
]

let rocks
export function waterfallRocks(){
  if(rocks)return rocks
  const side=falls.lip.clone().cross(falls.fwd).normalize()
  const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side,falls.lip,falls.fwd))
  const origin=falls.lip.clone().multiplyScalar(falls.topR),rng=mulberry32(871)
  rocks=shoulders.map((p,i)=>({geometry:ledge(p,i,rng,origin,q),layout:p}))
  return rocks
}
