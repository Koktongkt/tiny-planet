import {R, BRIDGES, FARM_TRAIL, pathDir} from '../world.js'
import {entranceRoad,SLOTS} from '../world/square.js'
import {FARM_TURN_OFF} from '../world/millLayout.js'
import {farmPoint,hutSeats,hutNormal} from '../world/farmHut.js'

// Follow the ridge trail to the main road, then enter the market through its gate.
const roadStart=BRIDGES[0].t+FARM_TURN_OFF.hut
let roadEnd=roadStart, best=Infinity
for(let i=-180;i<=180;i++){
  const t=roadStart+i*Math.PI/180, d=pathDir(t).distanceToSquared(entranceRoad)
  if(d<best){best=d;roadEnd=t}
}
const count=Math.max(1,Math.ceil(Math.abs(roadEnd-roadStart)/.045))
const corridor=[
  ...FARM_TRAIL.filter((_,i)=>i>=15 && i%4===0).reverse().map(p=>farmPoint(p.x,p.y))
    // The trail ends inside the deck. Let local navigation handle the last stretch.
    .filter(n=>n.distanceToSquared(hutNormal)>(.45/R)**2),
  farmPoint(.10,-1.22),
  ...Array.from({length:count},(_,i)=>pathDir(roadStart+(roadEnd-roadStart)*i/count)),
  entranceRoad,SLOTS.gate.n,
]
function nearest(p){
  let index=0
  for(let i=1;i<corridor.length;i++)if(p.distanceToSquared(corridor[i])<p.distanceToSquared(corridor[index]))index=i
  return index
}
export function farmRoute(from,to,localRoute){
  const leaving=hutSeats.find(s=>s.n.distanceToSquared(from)<.00001)
  const arriving=hutSeats.find(s=>s.n===to)
  const start=leaving?.approach ?? from, end=arriving?.approach ?? to
  const points=leaving?[start]:[]
  const a=nearest(start), b=nearest(end)
  if(Math.abs(a-b)>1){
    const step=Math.sign(b-a)
    for(let i=a;i!==b+step;i+=step){
      if(i===corridor.length-1 && step<0)points.push(...localRoute(start,corridor[i]))
      else points.push(corridor[i])
    }
  }
  points.push(...localRoute(points.at(-1)??start,end))
  if(arriving)points.push(to)
  return points
}
