import { footprints } from '../animals/profiles.js'
import {Vector3} from 'three'

// The same footprint is used for walking and for choosing social destinations.
// Space is measured in world units, also when the stored positions are unit normals.
export const bodyRadius = Object.freeze({player:.107,villager:.113,child:.092,...footprints})
export function makeActorSpace(scale=1, sphere=false) {
  const bodies=new Map(), inv=1/scale
  const delta=new Vector3(), rel=new Vector3(), normal=new Vector3(), side=new Vector3(), candidate=new Vector3()
  const up=new Vector3(0,1,0), point=new Vector3()
  function intersects(a,b,other,limit){
    // Closest point on this entire step. Checking just the end lets runners
    // cross a small pet between frames, especially during catch-up steps.
    delta.subVectors(b,a)
    rel.subVectors(other,a)
    const len=delta.lengthSq()
    const u=len ? Math.max(0,Math.min(1,rel.dot(delta)/len)) : 0
    return rel.addScaledVector(delta,-u).lengthSq()<limit*limit-1e-13
  }
  function blocked(owner,a,b,r){
    // Reject distant bodies before the segment test, without allocating pairs.
    const travel=a.distanceTo(b)
    for(const body of bodies.values()){
      if(body.owner===owner)continue
      const limit=(r+body.r)*inv
      if(a.distanceToSquared(body.at)>(limit+travel)**2)continue
      if(intersects(a,b,body.at,limit))return body
    }
    return null
  }
  function place(owner,p,r,valid,auto=true){
    let body=bodies.get(owner)
    if(!body){body={owner,at:p.clone(),r};bodies.set(owner,body)}
    body.r=r
    const prev=body.at
    const length=prev.distanceTo(p)
    // Large discontinuities are warps (doors, stage changes, debug placement).
    const warp=length>1.5*inv
    const hit=blocked(owner,warp?p:prev,p,r)
    body.touch=hit&&!warp?hit.owner:null
    if(!hit){
      if(body.passing && (bodies.get(body.passing.owner)!==body.passing || prev.distanceToSquared(body.passing.at)>((r+body.passing.r+.10)*inv)**2))body.passing=null
      prev.copy(p);return false
    }
    const radius=(r+hit.r+.001)*inv
    const overlap=warp||prev.distanceTo(hit.at)<(r+hit.r)*inv-1e-9
    normal.subVectors(overlap?p:prev,hit.at)
    const axis=sphere?hit.at:up
    normal.projectOnPlane(axis)
    if(normal.lengthSq()<1e-15)normal.set(Math.abs(axis.x)<.9?1:0,0,Math.abs(axis.x)<.9?0:1).projectOnPlane(axis)
    normal.normalize()
    side.crossVectors(axis,normal).normalize()
    const along=delta.subVectors(p,prev).dot(side)
    // Keep sliding around the same side across frames. Following a moving
    // waypoint can otherwise reverse the tangent at each head-on contact.
    const sign=auto && body.passing===hit ? body.sign : along<0?-1:1
    const slide=auto?Math.max(Math.abs(along),Math.min(.035*inv,length*.82)):Math.abs(along)
    const choices=overlap?64:auto?3:2
    for(let i=0;i<choices;i++){
      if(overlap){
        // At a crowded spawn try the nearest free ring first.
        const ring=radius+Math.floor(i/16)*.075*inv
        candidate.copy(hit.at).addScaledVector(normal,ring*Math.cos(i*Math.PI/8)).addScaledVector(side,ring*Math.sin(i*Math.PI/8))
      }else{
        candidate.copy(prev)
        if(i===choices-1){
          // Approach contact without crossing it, even if a full stride is blocked.
          let lo=0,hi=1
          for(let j=0;j<10;j++){
            const k=(lo+hi)/2
            candidate.lerpVectors(prev,p,k)
            if(sphere)candidate.normalize()
            if(blocked(owner,prev,candidate,r))hi=k
            else lo=k
          }
          candidate.lerpVectors(prev,p,lo)
        }else{
          if(slide<1e-8)continue
          candidate.addScaledVector(side,(i?-1:1)*sign*slide)
        }
      }
      if(sphere)candidate.normalize()
      if(blocked(owner,overlap?candidate:prev,candidate,r)||valid&&!valid(candidate))continue
      if(auto && !overlap && i<2){body.passing=hit;body.sign=i?-sign:sign}
      p.copy(candidate);prev.copy(p);return true
    }
    if(warp)prev.copy(p)
    else p.copy(prev)
    return true
  }
  function floor(owner,r,valid,auto=true){
    point.set(owner.x,0,owner.z)
    const changed=place(owner,point,r,valid,auto)
    owner.x=point.x;owner.z=point.z
    return changed
  }
  return {place,floor,touched:owner=>bodies.get(owner)?.touch??null,remove:owner=>bodies.delete(owner),clear:()=>bodies.clear(),
    available:(p,r,owner)=>!blocked(owner,p,p,r)}
}
export const roomActors=makeActorSpace()
