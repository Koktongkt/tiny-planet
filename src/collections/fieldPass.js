import {Vector3} from 'three'
import {R,place,wind} from '../world.js'
import {actors,bodyRadius} from '../world/blockers.js'
import {rot} from '../time/clock.js'
import {FORAGE_BY_ID} from '../game/forageTable.js'
import {artBank} from './fieldArt.js'
import {findBeds} from './fieldLayout.js'
import {stage} from './fieldRules.js'

export function setup({L,G,GAME,refs,T,camera,planetRef}){
 const bank=artBank(),beds=findBeds(L.spots,GAME.blocked),records=new Map()
 const scratch=new Vector3(),aim=new Vector3()
 for(const sp of L.spots){
  if(sp.water)continue
  const bed=beds.get(sp.id)
  const original={n:sp.n,pos:sp.pos,stand:sp.stand,standPos:sp.standPos}
  const q=bed&&place(bed.n,0,sp.spin).q
  records.set(sp,{original,bed,q,pulse:0,lean:0})
  if(bed)Object.assign(sp,bed)
 }
 let soakedDay=-1
 const pass={
  records, before:false, view:null,
  compare(before){
   pass.before=before
   for(const [sp,r] of records){
    Object.assign(sp,before?r.original:r.bed)
    const g=refs[sp.id]
    if(!g)continue
    g.quaternion.copy(before?place(sp.n,0,sp.spin).q:r.q||g.quaternion)
    for(const child of g.children)child.visible=child===r.find?!before:before
    if(r.base)r.base.visible=!before
   }
  },
  live(sp){
   if(pass.before||sp.water)return undefined
   return records.get(sp)?.state==='ripe'
  },
  arrived(sp,P){
   return pass.before||sp.water||P.n.distanceToSquared(sp.stand)<(.17/R)**2
  },
  deny(sp){
   if(pass.before||sp.water)return false
   if(!pass.live(sp)||!refs[sp.id]?.visible)return true
   if(!pass.arrived(sp,GAME.P)){
    GAME.actions.tapSpot(sp)
    return true
   }
   if(!actors.available(sp.stand,bodyRadius.player,GAME.P))return true
   GAME.P.fwd.copy(sp.n).projectOnPlane(GAME.P.n).normalize()
   return false
  },
  picked(sp){
   const r=records.get(sp)
   if(r)r.pulse=1
   if(!pass.before&&sp.zone==='meadow'&&r?.soft&&T.night<.5&&T.wet<.55)
    GAME.P.fieldRustle={n:sp.n,until:performance.now()+1000}
  },
  tick(P,dt,counts){
   if(pass.before)return
   if(T.wet>.5)soakedDay=G.s.day
   const wet=soakedDay===G.s.day?1:0
   for(const [sp,r] of records){
    if(!r.bed)continue
    const g=refs[sp.id]
    const season=FORAGE_BY_ID[sp.item]
    r.state=stage(sp,G.s.day,G.s.taken[sp.id],wet,rot.a)
    const near=P.n.distanceToSquared(sp.n)<(4.6/R)**2
    const present=(sp.forage===undefined||sp.forage<(counts?.[sp.item]??Infinity))&&(!season||season.season.includes(T.season))&&(!sp.night||T.night>.5)&&r.state!=='covered'
    if(!g||!present||!near){
     if(r.base)r.base.visible=false
     if(!near||!present)r.state='hidden'
     continue
    }
    if(!r.find){
     Object.assign(r,bank.borrow(sp.item))
     g.add(r.find)
     g.parent.add(r.base)
     r.base.position.copy(sp.pos)
     r.base.quaternion.copy(r.q)
    }
    for(const child of g.children)child.visible=child===r.find
    r.base.visible=true
    const occupied=!actors.available(sp.n,.13,P)
    const brushed=occupied||P.n.distanceToSquared(sp.n)<(.28/R)**2
    r.lean+=(Number(brushed)-r.lean)*Math.min(1,dt*6)
    r.pulse=Math.max(0,r.pulse-dt*1.45)
    const rustle=r.lean*.12+Math.sin(r.pulse*10)*r.pulse*.21
    const growth=r.state==='growing'?.82:r.state==='cut'?.61:1
    r.base.scale.y=growth
    if(r.soft){
     r.base.quaternion.copy(r.q)
     r.base.rotateZ(rustle*.4)
     r.find.rotation.z=rustle+.055*Math.sin(wind.time.value*2.2+sp.spin)
    }
   }
  },
  pose(sp,g){
   if(pass.before||sp.water)return
   const r=records.get(sp)
   if(!r?.find)return
   g.quaternion.copy(r.q)
   if(sp.item==='firefly')g.position.addScaledVector(sp.n,.08*r.lean)
  },
  reviewCamera(){
   if(!pass.view)return
   const {target,offset}=pass.view
   const m=planetRef.current.matrixWorld
   camera.position.copy(offset).applyMatrix4(m)
   camera.up.copy(target).transformDirection(m)
   camera.lookAt(aim.copy(target).applyMatrix4(m))
   camera.updateMatrixWorld()
  },
  frame(id,distance=2.2,yaw=1.05,pitch=.42){
   const sp=L.spots.find(s=>s.id===id),r=records.get(sp)
   const {n,stand,pos}=r.bed
   const P=GAME.P
   P.h=0;P.vy=0;P.v=0;P.gs=0;P.target=null;P.n.copy(stand);P.fwd.copy(n).projectOnPlane(stand).normalize()
   window.__snap=1
   const target=pos.clone().lerp(r.bed.standPos,.32).addScaledVector(n,.155)
   scratch.copy(stand).projectOnPlane(n).normalize().applyAxisAngle(n,yaw)
   const offset=target.clone().addScaledVector(scratch,distance*Math.cos(pitch)).addScaledVector(n,distance*Math.sin(pitch))
   pass.view={target,offset}
  },
  dispose(){
   pass.compare(true)
   for(const r of records.values()){r.find?.removeFromParent();r.base?.removeFromParent()}
   bank.dispose()
   if(window.__fields===pass)delete window.__fields
  }
 }
 window.__fields=pass
 return pass
}
