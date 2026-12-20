import {R,around,pathDir,zv,ZONES} from '../world.js'
import {RUIN_WATCH} from '../world/zoneLayout.js'

// The large circular lake cannot be routed as a square when a stop lies
// inside a corner of that square. Follow the bank to the village bridge.
const lake=zv(ZONES.lake)
const road=[
  ...[[.433,3.20],[.45,3.02],[.47,2.83],[.51,2.65]].map(([d,b])=>around(lake,d,b)),
  ...Array.from({length:41},(_,i)=>pathDir(.20+i*.025))
]
function nearest(p){
  let i=0
  for(let j=1;j<road.length;j++)if(p.distanceToSquared(road[j])<p.distanceToSquared(road[i]))i=j
  return i
}
export function fieldRoute(from,to,nav){
  if(from.angleTo(lake)>.65 && to.angleTo(lake)>.65)return nav(from,to)
  const a=nearest(from),b=nearest(to)
  const west=p=>p.distanceToSquared(RUIN_WATCH.stand)<(1.65/R)**2
  if(Math.abs(a-b)<2 && west(from)===west(to))return nav(from,to)
  const route=[]
  let last=from
  function go(n){
    if(last.distanceToSquared(n)>1e-10)route.push(...nav(last,n))
    last=n
  }
  // The path itself is audited and follows the bridge centreline.
  const step=a<b?1:-1
  for(let i=a;i!==b+step;i+=step){
    if(i!==a && Math.min(i,i-step)>=4){route.push(road[i]);last=road[i]}
    else go(road[i])
  }
  go(to)
  return route.length?route:[to]
}
