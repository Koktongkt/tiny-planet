import {SUMMER_ONLY} from '../systems/seasonMode.js'
import {seasonOf} from '../systems/weather.js'
import {bagCue} from '../game/store.js'
import {attachFieldBook} from './fieldLessons.js'
import {registerWorkshop} from '../making/world.js'
import {extraSpots,harvestBonuses,inWindow,sources,spring} from './fieldPlus.js'
import {fields} from './fieldSet.js'
import {ITEMS,DRAWER_ITEMS} from '../game/items.js'
import {Vector3} from 'three'
import {R,place,wind} from '../world.js'
import {actors,bodyRadius} from '../world/blockers.js'
import {rot} from '../time/clock.js'
import {FORAGE_BY_ID} from '../game/forageTable.js'
import {artBank} from './fieldArt.js'
import {findBeds,freeStand} from './fieldLayout.js'
import {stage,forageSlot} from './fieldRules.js'
import {liveCatch} from './liveCatch.js'

const showAt=(4.6/R)**2,releaseAt=(5.1/R)**2
export function setup({review=false,L,G,GAME,refs,T,camera,planetRef,add,touch}){
 const extras=extraSpots(GAME.Zc), registered=[]
 const seasonOverride=review?new URLSearchParams(location.search).get('fieldSeason'):null
 for(const [id,entry] of Object.entries(fields)){
  if(ITEMS[id]||sources.fishing.includes(id))continue
  const zone=extras.find(s=>s.item===id)?.zone||(sources.birch.includes(id)?'grove':'meadow'),category=zone==='grove'?'forest':zone
  ITEMS[id]={name:entry.name,cat:['lake','harbour'].includes(category)?'water':category==='farm'?'meadow':category,desc:entry.note||entry.zone}
  DRAWER_ITEMS.add(id);registered.push(id)
 }
 attachFieldBook(G)
 const removeWorkshop=registerWorkshop(G,L),removeCatch=liveCatch(G,GAME,add)

 G.fieldHarvest=source=>{
  const extras=harvestBonuses(G.s,source)
  for(const item of extras)add(item,1,true)
  // A rare comb or wild honey takes precedence over the wax from the same jar.
  if(extras.length)bagCue(extras.at(-1))
 }
 L.spots.push(...extras)
 const bank=artBank(undefined,true),beds=findBeds(L.spots,GAME.blocked),records=new Map()
 const scratch=new Vector3(),aim=new Vector3(),ahead=new Vector3()
 for(const sp of L.spots){
  if(sp.water)continue
  const bed=beds.get(sp.id)
  const original={n:sp.n,pos:sp.pos,stand:sp.stand,standPos:sp.standPos}
  const q=bed&&place(bed.n,0,sp.spin).q
  records.set(sp,{original,bed,q,pulse:0,lean:0})
  if(bed)Object.assign(sp,bed)
 }
 const rows=[...records],forage=rows.filter(([sp])=>sp.forage!==undefined)
 let soakedDay=-1
 // The Guide reads the same usable beds and daily rain latch, even when the
 // player is too far away for their models to be visible.
 L.fieldConditions={spots:rows.filter(([,r])=>r.bed).map(([sp])=>sp),get soaked(){return soakedDay===G.s.day}}
 const pass={review,
  poseFor: id => fields[id]?.pose,
  records,get book(){return G.fieldBook},seasonOverride, before:false, view:null,
  compare(before){
   pass.before=before
   for(const [sp,r] of rows){
    Object.assign(sp,before?r.original:r.bed)
    const g=refs[sp.id]
    if(!g)continue
    g.quaternion.copy(before?place(sp.n,0,sp.spin).q:r.q||g.quaternion)
    for(const child of g.children)child.visible=child===r.find?!before:before
    if(r.base)r.base.visible=!before
   }
  },
  live(sp){
   if(pass.before&&sp.extra)return false
   if(pass.before||sp.water)return undefined
   return records.get(sp)?.state==='ripe'
  },
  destination(sp,P){
   if(pass.before||sp.water||P.n.distanceToSquared(sp.stand)>(.45/R)**2)return sp.stand
   return freeStand(sp,P,n=>actors.available(n,bodyRadius.player,P))
  },
  arrived(sp,P){
   const stand=G.autoAct===sp.id && P.fieldStand ? P.fieldStand : sp.stand
   return pass.before||sp.water||P.n.distanceToSquared(stand)<(.008/R)**2
  },
  deny(sp){
   if(pass.before||sp.water)return false
   if(!pass.live(sp)||!refs[sp.id]?.visible)return true
   if(!pass.arrived(sp,GAME.P)){
    GAME.actions.tapSpot(sp)
    return true
   }
   if(!actors.available(GAME.P.n,bodyRadius.player,GAME.P))return true
   GAME.P.fwd.copy(sp.n).projectOnPlane(GAME.P.n).normalize()
   return false
  },
  picked(sp){
   const r=records.get(sp)
   if(r)r.pulse=1
   if(!pass.before&&sp.item==='river_stone')G.fieldBook?.study(sp.item)
   if(!pass.before&&sp.zone==='meadow'&&r?.soft&&T.night<.5&&T.wet<.55)
    GAME.P.fieldRustle={n:sp.n,until:performance.now()+1000}
  },
  tick(P,dt,counts,focus){
   if(pass.before)return
   if(T.wet>.5)soakedDay=G.s.day
   let closest,second,next=null,nextRange=releaseAt
   // Predict only in the existing half-unit margin while walking. On a
   // busy browser or a sudden turn, normal borrowing remains immediate.
   const walking=P.move>.08&&P.face&&!review&&!GAME.H?.inside&&!GAME.H?.alt&&!GAME.H?.busy&&
    globalThis.__loadMarks?.villagers&&globalThis.__loadMarks.ready&&!document.hidden&&
    typeof globalThis.requestIdleCallback==='function'&&typeof globalThis.cancelIdleCallback==='function'
   if(walking)ahead.copy(P.n).addScaledVector(P.face,.65/R).normalize()
   // Keep the summer landscape and summer finds. Rotate a second crop with the calendar.
   const rotation=SUMMER_ONLY&&!seasonOverride?seasonOf(G.s.day,false):null
   const wet=soakedDay===G.s.day?1:0
   for(const [sp,r] of rows){
    if(!r.bed){r.state='hidden';continue}
    const distance=P.n.distanceToSquared(sp.n)
    const near=distance<showAt
    if(!near){
     if(r.find&&distance>releaseAt)bank.release(sp.item,r)
     if(r.base)r.base.visible=false
     r.state='hidden'
     if(!walking||distance>=nextRange||r.find||ahead.distanceToSquared(sp.n)>=showAt||!bank.needs(sp.item))continue
    }
    const g=refs[sp.id]
    const season=FORAGE_BY_ID[sp.item]
    const state=stage(sp,G.s.day,G.s.taken[sp.id],wet,rot.a)
    const current=seasonOverride||T.season
    const guest=rotation&&(season?.season.includes(rotation)||rotation==='spring'&&spring.has(sp.item))
    const allowed=inWindow(sp.item,G.s.day,wet,T.night>.5,guest?rotation:current,rot.a)
    const inQuota=sp.forage===undefined||forageSlot(sp.forage,season,G.s.day)<
     (seasonOverride||guest?season.n:counts?.[sp.item]??Infinity)
    const present=allowed&&inQuota&&(!season||guest||season.season.includes(current))&&(!sp.night||T.night>.5)&&state!=='covered'
    if(!near){
     if(g&&present){next=sp.item;nextRange=distance}
     continue
    }
    r.state=present?state:'hidden'
    if(!g||!present){
     if(r.base)r.base.visible=false
     continue
    }
    if(sp.forage!==undefined&&r.state==='ripe'){
     // Guide to a ripe bed even if another, nearer plant currently occupies
     // the phone's single draw slot. Never change which plant can be picked.
     if(focus?.item===sp.item)focus.offer(sp.pos)
     r.range=distance
     if(G.autoAct===sp.id)r.range=-1
     if(!closest||r.range<closest.range){second=closest;closest=r}
     else if(!second||r.range<second.range)second=r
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
    const brushed=occupied||distance<(.28/R)**2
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
   bank.approach(next)
   // Preserve the original device cap, prioritising reachable plants over array order.
   for(const [,r] of forage)if(r.state==='ripe'&&r!==closest&&(touch||r!==second)){
    r.state='hidden'
    if(r.base)r.base.visible=false
   }
  },
  pose(sp,g){
   if(pass.before||sp.water)return
   const r=records.get(sp)
   if(!r?.find)return
   g.quaternion.copy(r.q)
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
   window.__snap=1;window.__fieldRefresh=2
   const target=pos.clone().lerp(r.bed.standPos,.32).addScaledVector(n,.155)
   scratch.copy(stand).projectOnPlane(n).normalize().applyAxisAngle(n,yaw)
   const offset=target.clone().addScaledVector(scratch,distance*Math.cos(pitch)).addScaledVector(n,distance*Math.sin(pitch))
   pass.view={target,offset}
  },
  dispose(){
   pass.compare(true)
   removeWorkshop()
   removeCatch()
   delete G.fieldHarvest
   delete L.fieldConditions
   L.spots.splice(L.spots.length-extras.length,extras.length)
   for(const id of registered){delete ITEMS[id];DRAWER_ITEMS.delete(id)}
   for(const [sp,r] of records)bank.release(sp.item,r)
   bank.dispose()
   if(window.__fields===pass)delete window.__fields
  }
 }
 if(review)window.__fields=pass
 return pass
}
