import {R} from '../world.js'
import {SHORE_RUNS,inCove} from './shore.js'
import {deckLevel,boats,skerries} from './harbourPlan.js'

// Two continuous cycles per saved day. Noon and midnight are high tide.
export const sprayStrength=phase=>2+Math.cos(phase)**2
export const duration=1.56
export const lanes=6

// Match the traced sea edge, skipping the sheltered channel, sandy entries
// and the separate rock impacts. Use the local tangent on curved stretches.
export function shoreBreaks(){
 const sites=[]
 for(const {kind,pts} of SHORE_RUNS){
  if(kind!=='sea')continue
  for(let i=6;i<pts.length-6;i++){
   const {n}=pts[i],lon=Math.atan2(n.x,n.z)
   if((lon>1.35&&lon<2.09)||inCove(n)||deckLevel(n,-.45)!==null)continue
   if(skerries.some(r=>r.n.angleTo(n)*R<r.s+.4)||boats.some(b=>b.n.angleTo(n)*R<.9))continue
   if(sites.some(p=>p.n.angleTo(n)*R<1.02+.23*Math.sin(sites.length*2.37)))continue
   const tangent=pts[i+5].n.clone().sub(pts[i-5].n)
   const south=tangent.cross(n).normalize()
   if(south.dot(pts[i].out)>0)south.negate()
   sites.push({n,south,s:0})
  }
 }
 // At most one active wash per lane. Neighbouring sites run out of phase.
 return sites.map((site,i)=>{
   const lane=i%lanes,slot=Math.floor(i/lanes)
   const step=duration+.16+.09*lane
   return {...site,period:step*Math.ceil((sites.length-lane)/lanes),
     offset:step*slot+.79*lane}
 })
}
