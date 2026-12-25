import {Vector3} from 'three'
import {height,R} from '../../world.js'
import {WATER_DROP} from '../../world/shoreSetting.js'
// How far back she wound decides how far the float flies. Stay over water deep enough to float in.
export function aimCast(spot,power){
  if(!spot?.stand||!spot.surface)return spot
  const angle=spot.stand.angleTo(spot.n),axis=new Vector3().crossVectors(spot.stand,spot.n).normalize()
  const level=spot.surface-R+WATER_DROP-.005
  const want=.78+.62*power,at=f=>spot.stand.clone().applyAxisAngle(axis,angle*f)
  for(let i=0;i<=12;i++){
    const f=want+(1-want)*i/12,n=at(f)
    if(f===1||height(n)<level-.03)return {...spot,n,pos:n.clone().multiplyScalar(spot.surface)}
  }
  return spot
}
