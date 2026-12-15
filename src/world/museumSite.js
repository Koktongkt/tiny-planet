import {R,height,MUSEUM_DOOR as door,zv,ZONES} from '../world.js'

export const front=door && zv(ZONES.museum).projectOnPlane(door).normalize().negate()
const side=door && door.clone().cross(front)
export const museumPoint=(x,z)=>door.clone().addScaledVector(side,x/R).addScaledVector(front,z/R).normalize()
// Leave the rear trench accessible and preserve the existing Visit anchor.
export const wingBlocks=door ? [-.57,-.29].flatMap(x=>[-.685,-.975].map(z=>({n:museumPoint(x,z),r:.219/R}))) : []
export const fossilBed=door && museumPoint(.416,-1.13)
export const fossilLevel=R+.106
export const fossilBlocks=door ? [
  ...[.179,.416,.653].map(x=>({n:museumPoint(x,-1.13),r:.197/R})),
  {n:museumPoint(.906,-1.13),r:.11/R}
] : []
export const museumBlocks=door ? [
  ...wingBlocks,
  ...fossilBlocks,
  ...[-.6,-.4,-.2,0,.2,.4,.6].map(x=>({n:museumPoint(x,-.32),r:(Math.abs(x)>.55?.267:.329)/R})),
  ...[-1,1].flatMap(s=>[
    {n:museumPoint(s*.705,-.012),r:.133/R},
    {n:museumPoint(s*.232,.036),r:.101/R},
    {n:museumPoint(s*.45,-.06),r:.11/R}
  ]),
  {n:museumPoint(.89,-.07),r:.151/R},{n:museumPoint(-1.006,-.018),r:.17/R}
] : []

export const steps=[0,1,2].map(i=>({width:.71-i*.05,z:.248-.062*i,top:.0435+i*.029}))
const base=door && R+height(door)
export function museumLift(n){
  if(!door || n.dot(door)<.998)return 0
  const radius=base/n.dot(door),z=radius*n.dot(front),x=Math.abs(radius*n.dot(side))
  for(let i=steps.length-1;i>=0;i--){
    const step=steps[i]
    if(z>=step.z-.04 && z<=step.z+.04 && x<step.width/2)
      return Math.max(0,(base+step.top)/n.dot(door)-R-height(n))
  }
  return 0
}

// Filter after seeded placement so unrelated groves keep their positions.
export const outsideMuseum=n=>!door || n.dot(door)<.983 ||
  Math.abs(n.dot(side)*R)>1.13 || n.dot(front)*R<-1.47 || n.dot(front)*R>1.55
