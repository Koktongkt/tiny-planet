import {around,height,R} from '../world.js'
import {lake,waterRadius} from './lakeRide.js'

// Shoreline at the height of the drawn water. Bearings leave both stream
// openings, the pier and the museum frontage clear.
export function margin(b){
  let a=.25,z=.415
  for(let j=0;j<12;j++){
    const d=(a+z)*.5
    if(R+height(around(lake,d,b))<waterRadius)a=d
    else z=d
  }
  return (a+z)*.5
}
export const coves=[.09,.94,1.51,2.56,3.08,3.92,4.25,4.82,5.28]
export const bankPads=coves.flatMap((b,i)=>{
  const shore=margin(b)
  return [[0,.335,.116],[-.061,.32,.082],[.046,.47,.071],[-.036,.535,.073],[.052,.245,.067]].map(([a,d,s],j)=>({
    n:around(lake,shore-d/R,b+a),s:[12,14,21,24,27,29,36,39].includes(i*5+j)?.096:s,spin:i*4.19+j*1.7,flower:j===0||j===3&&i%2===1,white:(j+i)%2===0
  }))
})
