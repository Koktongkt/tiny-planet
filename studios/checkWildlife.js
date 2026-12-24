import {Vector3} from 'three'
import {millYard,COUNTRYSIDE,MILL_YARD_BLOCKERS,DESTINATION_BLOCKERS} from '../src/world/meadowLayout.js'
import {actors,addBlockers,insideBlocker} from '../src/world/blockers.js'
import {meadowVisits} from '../src/meadow/meadowVisits.js'
import {makeFlock} from '../src/meadow/cloudFlock.js'
import {gap} from '../src/meadow/animalVisits.js'
import {wildlife} from '../src/meadow/wildlife.js'
import {shift} from '../src/meadow/meadowMotion.js'
import {outings} from '../src/meadow/meadowCompany.js'
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
window.verifyWildlife=()=>{
 addBlockers('life',[...COUNTRYSIDE,...MILL_YARD_BLOCKERS,...DESTINATION_BLOCKERS])
 const flock=Array.from({length:4},(_,i)=>({n:new Vector3(),f:new Vector3(),id:'wool-sheep-'+i,pos:new Vector3()}))
 const tick=makeFlock(flock),P={...millYard(-1.9,-1.32),h:0,move:0,gs:0,face:new Vector3()}
 const visits=meadowVisits({P},flock,{tick}),cleanup=visits.init()
 const m=wildlife(visits,true)
 m.init()
 const stats={joins:0,meshes:0,triangles:0,steps:0,events:0,stops:0,closest:10}
 m.group.updateMatrixWorld()
 m.group.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh)return
   stats.meshes++
   stats.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3
 })
 function frame(){
   stats.steps++
   visits.update(.05,10,false);tick(.05,10,false,false,P.n)
   for(const s of flock)actors.place(s,s.n,.168)
   actors.place(P,P.n,.107)
   m.update(.05,10,false)
   for(const a of m.animals){
     check(Math.abs(a.n.length()-1)<1e-6,'unit normal')
     check(Number.isFinite(a.model.quaternion.x),'valid rotation')
     if(a.air>.012||a.lift>0||a.riding)continue
     check(!insideBlocker(a.n,{who:'pet'}),'inside blocker')
     for(const o of m.animals){
       if(o===a||o.air>.012||o.lift>0||o.riding)continue
       const clearance=gap(a.n,o.n)-a.r-o.r
       check(clearance>-.0001,'overlap '+a.i+' '+o.i+' '+clearance)
       stats.closest=Math.min(stats.closest,clearance)
     }
     for(const s of flock)check(gap(a.n,s.n)>=.168+a.r-.0001,'sheep overlap')
   }
 }
 frame()
 for(const key of ['passenger','zoom','gust','moon','pip']){
   m.show(key);check(m.event?.name===key,key)
   for(let i=0;i<(key==='passenger'?1100:425);i++){
     frame();if(key==='passenger'&&!m.event&&i>100)break
     if(i===100&&key==='passenger')check(m.event.rider.riding&&m.event.rider.lift>.15,'ride')
     if(i===50&&key==='gust')check(m.gust>.9&&m.animals.filter(a=>!a.rabbit).some(a=>a.flight&&a.air>.19),'lift')
   }
   check(!m.event&&!flock.some(s=>s.visit==='passenger'),'release')
   stats.events++
 }
 for(const key of Object.keys(outings)){
   for(const s of flock){s.held=false;s.partner=null;s.visit=null;tick.play(s,'idle')}
   m.show(key)
   const c=m.company.current
   check(c&&m.company.walks.size<=3,'party '+key)
   for(const [k,w] of m.company.walks){
     const npc={key:k,n:P.n,st:{},ready:true,w:{}}
     const result=m.company.move(npc,.05,()=>[],false)
     check(w.arrived&&result.n&& !insideBlocker(result.n,{who:'villager'}),'destination '+key)
   }
   frame();check(c.time>0,'clock '+key);stats.stops++
   if(['grain','momo','ridge','brush'].includes(key)){
     const center=c.s?.n||Object.values(c.stops)[0].n
     P.n.copy(center).addScaledVector(P.fwd,.036).normalize()
     let prompt
     m.company.offer({P,pp:P.n.clone(),consider:o=>{prompt=o}})
     check(prompt?.act,'prompt '+key)
     stats.joins++
     P.n.copy(millYard(-1.9,-1.32).n)
   }
 }
 // Reproduce the second sheep standing under Sachi's old mark, then
 // deliberately occupy her new first choice to exercise pair relocation.
 for(const [x,y] of [[-.58,.25],[-.28,.4]]){
   m.company.finish()
   actors.clear()
   for(const [i,s] of flock.entries()){
     s.held=false;s.partner=null;s.visit=null;tick.play(s,'idle')
     s.n.copy(millYard(-2.66-i*.58,.48+i*.25).n)
     if(i===1)s.n.copy(shift(flock[0].n,x,y))
     actors.place(s,s.n,.168)
   }
   m.show('family')
   const family=m.company.current
   check(family?.s===flock[0],'family visit missing')
   for(const [key,dest] of Object.entries(family.stops)){
     const npc={key,n:dest.n.clone(),ready:true,st:{},w:{}}
     for(let i=0;i<100;i++){
       const result=m.company.move(npc,.05,()=>[],false)
       check(!actors.place(npc,result.n,.113),'forced slide '+key)
       check(gap(result.n,dest.n)<1e-7,'unstable position '+key)
     }
   }
 }
 m.dispose();cleanup();actors.clear()
 return stats
}
