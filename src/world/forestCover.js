// Where the camphor forest's bushes stand, and open places among them. The vegetation layer reports its bushes here once
// it has placed them (VegLayer.jsx). They are not blockers: people brush through. Rabbits are small enough to vanish in
// one, so they pick stops in the open, in sight of a path, joined by straight legs that miss every bush.
import {Vector3} from 'three'
import {R,around} from '../world.js'
import {insideBlocker,legBlocked,blockersNear} from './blockers.js'
import {nearWalk,walks} from './forestLayout.js'
import {nearNorthWalk,northWalks} from './northWood.js'

/** bushes hide a rabbit, low plants (ferns, tall grass) hide its feet. version: goes up when the planting changes */
export const cover={bushes:[],low:[],version:0}
/** one plant: n on the planet, half its width and its height in world units */
export const thicket=(n,half,h)=>({n,r:half/R,h})
export function setCover(bushes,low){cover.bushes=bushes;cover.low=low;cover.version++}

const RINGS=8,STEP=.27 // how far from home it looks for open ground
const BODY=.077,EYES=.12 // a rabbit's half width, and how high its face is
const gap=(a,b)=>a.distanceTo(b)*R
const A=new Vector3(),B=new Vector3(),C=new Vector3(),eye=new Vector3(),spot=new Vector3(),back=new Vector3()
let lookouts=null
const flatten=(p,b,out)=>{out.copy(p).addScaledVector(b.n,-R);const y=out.dot(b.n);return out.addScaledVector(b.n,-y).divideScalar(b.r*R).addScaledVector(b.n,b.h?y/b.h:0)}
// does the line of sight pass through a dome (a bush) or an upright trunk standing at b.n?
function hides(b){
  flatten(eye,b,A);flatten(spot,b,B);C.copy(B).sub(A)
  const k=Math.max(0,Math.min(1,-A.dot(C)/C.lengthSq()))
  return A.addScaledVector(C,k).lengthSq()<.87
}
// how much of the time someone on the paths nearby, camera behind them, would see a rabbit at n
function inSight(n,views,bushes,trunks){
  let all=0,seen=0
  spot.copy(n).multiplyScalar(R+EYES)
  const close=bushes.filter(b=>gap(b.n,n)<1.4) // further off, the line of sight is already above them
  for(const p of views){
    const d=gap(p,n)
    if(d>2.8||d<.4)continue
    all++
    back.copy(p).addScaledVector(n,-p.dot(n)).normalize()
    eye.copy(p).addScaledVector(back,1.5/R).normalize().multiplyScalar(R+.75)
    if(!trunks.some(hides)&&!close.some(hides))seen++
  }
  return all?seen/all:0
}
/** up to six stops round a home, which can be reached from which, and a dry trunk foot for the rain, reached from stop
 *  `via`: { patch, links, refuge, via } */
export function openPatch(home,seed){
  lookouts??=[...walks,...northWalks].flatMap(c=>c.getSpacedPoints(Math.ceil(c.getLength()*R/.24)).map(p=>p.normalize()))
  const near=b=>gap(b.n,home)<4.4
  const bushes=cover.bushes.filter(near),low=cover.low.filter(b=>gap(b.n,home)<1.8),solid=blockersNear(home,3.6),trunks=solid.filter(b=>b.kind==='tree')
  const spots=[],views=lookouts.filter(p=>gap(p,home)<4.8)
  for(let ring=0;ring<RINGS;ring++)for(let j=0;j<(ring?5+3*ring:1);j++){
    const d=ring*STEP,n=around(home,d/R,seed*1.73+ring+j*2*Math.PI/(5+3*ring))
    if(nearWalk(n,.26)||nearNorthWalk(n,.26)||insideBlocker(n,{list:solid,who:'pet',grow:.11})||insideBlocker(n,{list:bushes,grow:.11}))continue
    spots.push({n,score:inSight(n,views,bushes,trunks)-.07*d-.1*Math.min(3,low.filter(b=>gap(b.n,n)<b.r*R+.05).length)})
  }
  spots.sort((a,b)=>b.score-a.score)
  const legs=new Map() // each leg is asked about many times
  const open=(a,b)=>{
    const i=spots.indexOf(a),j=spots.indexOf(b),key=i<j?i*999+j:j*999+i
    if(!legs.has(key))legs.set(key,gap(a.n,b.n)<1.9&&!legBlocked(a.n,b.n,{list:solid,who:'pet',grow:BODY})&&!legBlocked(a.n,b.n,{list:bushes,grow:.06}))
    return legs.get(key)
  }
  // start from each of the best few spots, add the best others it can walk to, and keep the group with the best view
  let best=[],top=-Infinity
  for(const first of spots.slice(0,6)){
    const patch=[first]
    for(let more=true;more&&patch.length<6;){
      more=false
      // four will do if the rest are poor
      for(const s of spots)if((patch.length<4||s.score>first.score*.6)&&patch.every(p=>gap(p.n,s.n)>.38)&&patch.some(p=>open(p,s))){patch.push(s);more=true;break}
    }
    const mark=patch.reduce((sum,p)=>sum+p.score,0)/patch.length-(patch.length<4?1:0)
    if(mark>top){top=mark;best=patch}
  }
  if(!best.length)best=[{n:home.clone(),score:0}],spots.push(best[0])
  const links=best.map((a,i)=>best.flatMap((b,j)=>i!==j&&open(a,b)?[j]:[])),patch=best.map(s=>s.n)
  let refuge=patch[0],via=0,near0=Infinity
  patch.forEach((p,i)=>{for(const t of trunks){
    const foot=t.n.clone().addScaledVector(back.copy(p).addScaledVector(t.n,-p.dot(t.n)).normalize(),t.r+.135/R).normalize(),d=gap(foot,home)
    if(d<near0&&!insideBlocker(foot,{list:solid,who:'pet',grow:BODY+.01})&&!legBlocked(p,foot,{list:solid,who:'pet',grow:BODY+.005})){refuge=foot;via=i;near0=d}
  }})
  return {refuge,via,patch,links}
}
