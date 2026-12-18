import {Vector3,MathUtils} from 'three'
import {R} from '../src/world.js'
import {insideBlocker,legBlocked,navRoute} from '../src/world/blockers.js'
export const gap=(a,b)=>a.distanceTo(b)*R
export const offset=(n,dir,d)=>n.clone().addScaledVector(dir.clone().projectOnPlane(n).normalize(),d/R).normalize()
export const sideOf=(n,f)=>new Vector3().crossVectors(n,f).normalize()
export const clear=(n,r=.12)=>!insideBlocker(n,{who:'pet',grow:r})
export const smooth=(x,a,b)=>MathUtils.smoothstep(x,a,b)
export const awake=s=>!['sleep','sit','rise','rest','hop'].includes(s.action)
export function turn(n,forward,dest,dt){
  const aim=dest.clone().projectOnPlane(n)
  if(aim.lengthSq()<1e-12)return 0
  aim.normalize()
  const angle=Math.atan2(sideOf(n,forward).dot(aim),forward.dot(aim))
  forward.applyAxisAngle(n,MathUtils.clamp(angle,-dt*4,dt*4))
  return Math.abs(angle)
}
// A visit owns one animal while it travels or poses. Cleanup is owner-specific.
export function reservations(flock,drive){
  function reserve(s,owner){
    if(s.visit||s.partner||s.held)return false
    s.visit=owner;s.follow=null;s.reply=0
    s.route.length=0;s.speed=0;s.after=null
    if(awake(s))drive.play(s,'idle')
    return true
  }
  function release(s,owner,action='idle'){
    if(s.visit!==owner)return
    s.visit=null;s.held=false;s.route.length=0;s.speed=0;s.after=null
    drive.play(s,action)
  }
  return {reserve,release}
}
// Leave enough room for Pip's body on all legs, including the last bend.
export function dogPath(start,end,flock,player){
  if(!clear(end,.08))return null
  const exclusions=flock.map(s=>s.n).concat(player.n).map(n=>{
    const fwd=new Vector3(0,1,0).projectOnPlane(n).normalize()
    return {n,fwd,side:sideOf(n,fwd),hw:n===player.n?.102:.163,hd:n===player.n?.102:.163}
  }).filter(b=>gap(start,b.n)>.31&&gap(end,b.n)>.31)
  const path=navRoute(start,end,{who:'pet',extra:exclusions})
  let p=start
  for(const n of path){
    if(legBlocked(p,n,{who:'pet',grow:.046}))return null
    p=n
  }
  return path
}
