// Start Vite first. BASE_URL=http://localhost:4173/ node tools/player-walk-audit.mjs
// Sample the registered world from the running game. Replay the static collisions
// separately so a passing villager cannot change which directions are available.
import {chromium} from 'playwright'
import {Vector3} from 'three'
import {R,around} from '../src/world.js'
import {playerWalk} from '../src/world/playerWalk.js'
import {addBlockers,depth,BLOCKERS,nearList,nearCache} from '../src/world/blockers.js'
import {wet,entersWater} from '../src/world/playerWater.js'
import {crossesHut} from '../src/world/farmHut.js'
import {crossesMarketFence} from '../src/world/square.js'
import {crossesYardFence} from '../src/home/fenceWorld.js'
import * as floor from '../src/world/keeperFloor.js'

async function world(){
  const browser=await chromium.launch({executablePath:process.env.PW_CHROMIUM,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
    await page.goto(new URL('?enter&out&nosave&touch=1&fastboot&t=day&at=meadow',process.env.BASE_URL||'http://localhost:5190/').href)
    await page.waitForFunction(()=>window.__game?.G.making&&window.__blockers.BLOCKERS.some(b=>b.kind==='lookout')
      &&window.__game.L.spots.some(s=>s.extra&&s.approach)&&!document.getElementById('ld'),null,{timeout:480000,polling:500})
    return await page.evaluate(()=>({
      blocks:window.__blockers.BLOCKERS.map(({id,kind,n,r,what,who,hw,hd,fwd,side})=>
        ({id,kind,what,who,r,hw,hd,n:n.toArray(),fwd:fwd?.toArray(),side:side?.toArray()})),
      spots:window.__game.L.spots.map(({id,approach,stand})=>({id,approach:approach?.toArray(),stand:stand.toArray()}))
    }))
  }finally{await browser.close()}
}
const data=await world()
for(const b of data.blocks){
  if(b.who&&!b.who.includes('player'))continue
  for(const k of ['n','fwd','side'])if(b[k])b[k]=new Vector3(...b[k])
  addBlockers(b.kind,[b])
}
// The court normally registers when the player first approaches the mountain.
if(!BLOCKERS.some(b=>b.kind==='keeperCourt'))addBlockers('keeperCourt',floor.keeperColliders())

const cache=nearCache(),prev=new Vector3(),heading=new Vector3()
function inside(n){
  return nearList(cache,n).find(b=>depth(b,n,b.hw&&(b.kind==='coast'||b.kind==='lookout') ? .03 : 0)>1e-7)
}
const p={n:new Vector3(),h:0,target:null}
let walk,steps=0,tries=0,escapes=0
function advance(dir,distance=.014){
  prev.copy(p.n)
  p.h=floor.keeperLift(prev)
  p.n.addScaledVector(heading.copy(dir).projectOnPlane(prev).normalize(),distance/R).normalize()
  walk.move(prev,p,true,floor,true)
  walk.finished(p,.016)
  if(inside(p.n)||entersWater(prev,p.n)||floor.keeperBlocked(prev,p.n,p.h)||
     crossesHut(prev,p.n,.1)||crossesMarketFence(prev,p.n)||crossesYardFence(prev,p.n,.1,true)){
    throw Error('Invalid step from '+prev.toArray()+' to '+p.n.toArray())
  }
  steps++
}
function canLeave(aim){
  const blocked=p.n.clone()
  for(let k=0;k<12;k++){
    p.n.copy(blocked)
    const direction=aim.clone().projectOnPlane(blocked).normalize().applyAxisAngle(blocked,k*Math.PI/6)
    for(let j=0;j<18;j++)advance(direction)
    if(blocked.distanceTo(p.n)*R>.09)return true
  }
  return false
}
const noAccess=[],failed=[],distances=[.155,.1,.23,.31,.055,.4,.7,1.1]
for(const b of BLOCKERS){
  let count=0
  // Try eight approaches, widening the search if the adjoining land is occupied.
  for(let i=0;i<8||(!count&&i<distances.length*16);i++){
    const reach=distances[Math.floor(i/16)]
    let start,aim
    if(b.hw!==undefined){
      const axis=i%2?b.fwd:b.side,off=i%2?b.hd:b.hw
      start=b.n.clone().addScaledVector(axis,(i%4<2?1:-1)*(off+reach+.014)/R)
        .addScaledVector(i%2?b.side:b.fwd,(i%8<4?-.35:.35)*(i%2?b.hw:b.hd)/R).normalize()
      aim=axis.clone().multiplyScalar(i%4<2?-1:1)
    }else{
      start=around(b.n,b.r+reach/R,(i%8)*Math.PI/4+(i%16>=8?Math.PI/8:0))
      aim=b.n.clone().projectOnPlane(start).normalize()
    }
    if(wet(start)||inside(start))continue
    walk=playerWalk()
    count++;tries++
    p.n.copy(start)
    const lead=Math.round(reach/.014)
    for(let j=0;j<lead;j++)advance(aim)
    const contact=p.n.clone()
    for(let j=0;j<27;j++)advance(aim)
    if(p.n.distanceTo(contact)*R>.085)continue
    if(canLeave(aim))escapes++
    else failed.push([b.id,i,contact.toArray()])
  }
  if(!count)noAccess.push(b.id)
}
console.log({objects:BLOCKERS.length,tries,steps,escapes,failed,noAccess})
const misses=[],checks=data.spots.filter(s=>s.approach)
for(const sp of checks){
  walk=playerWalk()
  p.target=new Vector3(...sp.stand)
  p.n.fromArray(sp.approach)
  for(let j=0;j<90&&p.n.distanceTo(p.target)*R>.005;j++)advance(p.target,Math.min(.014,p.n.distanceTo(p.target)*R))
  if(p.n.distanceTo(p.target)*R>.008)misses.push(sp.id)
}
console.log({approaches:checks.length,misses})
if(failed.length||misses.length||!checks.length)process.exitCode=1
