// Browser test with a throwaway save (?nosave). Test inputs are independent of the live traveller.
import {Vector3} from 'three'
import {G,available,count} from '../src/game/store.js'
import {NEAR} from '../src/game/near.js'
import {actors,bodyRadius} from '../src/world/blockers.js'
import {ACT} from '../src/act.js'
import {millYard} from '../src/world/meadowLayout.js'
import {makeFlock} from '../src/meadow/cloudFlock.js'
import {meadowVisits} from '../src/meadow/meadowVisits.js'
import {gap,offset,sideOf} from '../src/meadow/animalVisits.js'
import {leaveMarketSeat} from '../src/world/marketSeat.js'
function check(ok,key){if(!ok)throw Error(key)}
export function verify(){
  check(new URLSearchParams(location.search).has('nosave'),'Use a throwaway session')
  const flock=Array.from({length:4},(_,i)=>({n:new Vector3(),f:new Vector3(),id:'test-wool-'+i,pos:new Vector3()}))
  const tick=makeFlock(flock),s=flock[0],P={...millYard(-2.35,-.59),h:0,move:0,gs:0,face:new Vector3()}
  const api=meadowVisits({P},flock,{tick}),dispose=api.init()
  const D={n:P.n.clone(),f:P.fwd.clone(),state:'follow'}
  const step=(n=1,dog=false,h=10)=>{
    for(let i=0;i<n;i++){
      api.update(.05,h,false);tick(.05,h,false,false,P.n)
      actors.place(P,P.n,bodyRadius.player)
      actors.place(s,s.n,bodyRadius.sheep)
      check(gap(P.n,s.n)>=bodyRadius.player+bodyRadius.sheep-.00001,'traveller clearance')
      if(dog){
        const cue=api.pip.update(D,{},.05,true)
        if(cue?.target)D.n.lerp(cue.target,Math.min(1,cue.speed*.05/gap(D.n,cue.target))).normalize()
        actors.place(D,D.n,bodyRadius.dog)
        check(gap(D.n,s.n)>=bodyRadius.dog+bodyRadius.sheep-.00001,'Pip clearance')
        check(gap(D.n,P.n)>=bodyRadius.dog+bodyRadius.player-.00001,'player and Pip clearance')
      }
    }
  }
  step()
  function reset(){
    actors.clear()
    api.cancel();api.pip.stop()
    for(const o of flock){
      o.visit=null;o.partner=null;o.held=o!==s;o.route=[];o.nextCare=0;o.follow=null;o.reply=0
      tick.play(o,'idle',300)
    }
    s.n.copy(offset(P.n,P.fwd,.32));s.f.copy(P.n).projectOnPlane(s.n).normalize()
    P.face.copy(P.fwd)
    D.n.copy(offset(s.n,sideOf(s.n,s.f),.49))
  }
  function prompt(){
    let pick
    for(const f of NEAR)f({P,pp:P.n,consider:o=>{if(o.id.startsWith(s.id))pick=o}})
    return pick
  }
  reset();P.runK=1;step();check(s.action==='trot','sprint response');P.runK=0
  const start=count('wool')
  reset()
  prompt().act();step(25)
  check(api.job?.kind==='pet','pet')
  P.cancelCloud();check(!s.visit&&!ACT.kind,'cancel')
  reset();prompt().act();step(2,true)
  check(api.pip.current?.kind==='nudge','free hand')
  P.cancelCloud();step(1,true)
  reset();prompt().alt.act();step(2,true)
  check(api.pip.current?.kind==='watch','watch grass')
  step(98,true)
  check(!api.job&&count('wool')===start,'feed')
  reset();prompt().extra.act();step(32);P.cancelCloud()
  check(available(s.id)&&count('wool')===start,'cancel brush')
  reset();prompt().extra.act();step(105)
  check(!available(s.id)&&count('wool')===start+1,'wool')
  reset();api.begin(s,'brush')
  check(!api.job&&prompt().alt.verb==='Feed grass'&&prompt().extra?.verb!=='Brush wool','no repeat')
  G.s.day++;check(available(s.id),'regrowth')
  reset();api.sit();check(P.marketSeat?.meadow,'sit')
  step(230,false,18)
  check(s.visit==='company','company')
  api.pip.update(D,{},.05,true);check(api.pip.current?.kind==='nest'||api.pip.start(D,s,'nest'),'join seated player')
  step(40,true,18)
  check(api.pip.current?.kind==='nest','stay with seated player')
  leaveMarketSeat(P);step(1,true);check(!s.visit,'stand')
  const result=[]
  for(const kind of ['hello','sniff','hop','bow','peek','bleat','nap','chase','herd']){
    reset();s.home=offset(s.n,sideOf(s.n,s.f),-.86)
    check(api.pip.start(D,s,kind),kind+' begin')
    const seen=new Set()
    for(let i=0;i<500&&api.pip.current;i++){step(1,true);seen.add(s.action)
      if(kind==='nap' && ['sit','rest','sleep'].includes(s.action)){
        check(gap(D.n,s.n)>.342,'snout outside sleeping fleece')
      }}
    check(!api.pip.current&&!s.visit,kind+' release')
    if(['hop','bleat'].includes(kind))check(seen.has(kind),kind+' response')
    if(['herd','chase','bow'].includes(kind))check(seen.has('trot'),kind+' movement')
    if(kind==='nap')check(seen.has('sleep'),'nap sleep')
    result.push([kind,[...seen]])
  }
  reset();api.pip.start(D,s,'hello');step(1,true)
  api.pip.update(D,{},.05,false);check(!s.visit,'return control')
  actors.clear();dispose()
  return result
}
window.verifySheep=verify
