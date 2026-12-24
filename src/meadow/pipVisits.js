import {actors,bodyRadius} from '../world/blockers.js'
import {clear,gap,offset,sideOf,awake,dogPath,smooth} from './animalVisits.js'

const eligible=new Set(['follow','sit','lie','potter','pant','catchup'])
const idleCue=(face)=>({target:null,face,speed:0})
const playOrder=['hello','bow','sniff','peek','hop','bleat','chase','nap']
export function pipVisits(api){
  const {drive,slots,flock}=api
  let visit=null,next=2,choice=0,last=0,observed=null
  function stop(){
    if(!visit)return
    const {s}=visit
    if(s.visit==='pip')slots.release(s,'pip',s.action==='rest'||s.action==='sleep'?'rise':'idle')
    if(visit.job)visit.job.nudge=null
    visit=null;next=api.clock+16+Math.random()*20
  }
  function route(D,to,speed=.5){
    const path=dogPath(D.n,to,flock,api.player)
    if(!path){stop();return false}
    visit.path=path;visit.speed=speed;visit.t=0
    return true
  }
  function start(D,s,kind,job=null){
    const P=api.player
    if(visit)return false
    const shared=!!job||s.visit==='company'
    if(!shared&&!slots.reserve(s,'pip'))return false
    const side=sideOf(s.n,s.f)
    let dest=offset(s.n,D.n,.34)
    if(kind==='herd')dest=offset(s.n,s.n.clone().sub(s.home),.41)
    if(kind==='sniff'||kind==='peek')dest=offset(s.n,side,.32)
    if(kind==='nap'||kind==='nest'){
      // Give the full snout and resting fleece room, including approach tolerance.
      const sign=side.dot(P.n)>0?-1:1
      const spots=[sign,-sign].flatMap(k=>[0,.5,-.5,1,-1].map(angle=>
        offset(s.n,side.clone().applyAxisAngle(s.n,angle),k*.37)))
      const neighbor=flock.find(o=>o!==s&&['sleep','rest'].includes(o.action)&&gap(o.n,s.n)>.74&&gap(o.n,s.n)<.86)
      if(neighbor)spots.unshift(s.n.clone().lerp(neighbor.n,.5).normalize())
      dest=spots.find(p=>gap(p,P.n)>.32&&flock.every(o=>gap(o.n,p)>.355)&&
        clear(p,.14)&&actors.available(p,bodyRadius.dog+.02,D))
      if(!dest){if(!shared)slots.release(s,'pip');return false}
    }
    if(kind==='watch'||kind==='nudge'){
      const left=sideOf(P.n,P.fwd)
      dest=offset(offset(P.n,left,kind==='watch'?-.39:-.218),P.fwd,.08)
    }
    visit={s,kind,job,t:0,age:0,phase:0,shared,path:[]}
    if(!route(D,dest,shared?.69:.52))return false
    return true
  }
  function choose(D){
    const P=api.player,job=api.job
    if(job){
      if(job!==observed){
        observed=job
        if(job.kind==='feed'||job.kind==='pet')start(D,job.s,job.kind==='feed'?'watch':'nudge',job)
      }
      return
    }
    observed=null
    if(P.marketSeat?.meadow){
      const companion=flock.find(s=>s.visit==='company'&&!s.grazing&&!s.route.length&&['rest','sleep'].includes(s.action))
      if(companion&&api.clock>=next-20)start(D,companion,'nest')
      return
    }
    if(api.clock<next||P.move>.18)return
    next=api.clock+3
    const near=flock.filter(s=>!s.visit&&!s.partner&&gap(P.n,s.n)<2.25&&gap(D.n,s.n)<2.4)
    const stray=near.find(s=>awake(s)&&gap(s.n,s.home)>1.46&&flock.some(o=>o!==s&&gap(o.n,o.home)<.9))
    const s=stray||near.find(s=>s.action==='sleep'||s.action==='rest')||near.find(o=>awake(o)&&!o.route.length)
    if(!s)return
    const kind=stray?'herd':awake(s)?playOrder[choice++%playOrder.length]:'nap'
    start(D,s,kind)
  }
  function update(D,g,dt,free){
    const P=api.player
    last=api.clock
    if(!free||!eligible.has(D.state)||D.forced||D.route||D.onBike||gap(D.n,P.n)>3||P.move>.58){
      stop();return null
    }
    if(visit&&((visit.job&&visit.job!==api.job)||(api.job&&!visit.job)||(visit.kind==='nest'&&!P.marketSeat?.meadow)))stop()
    if(!visit)choose(D)
    if(!visit)return null
    const v=visit,{s,kind}=v
    const resting=kind==='nap'||kind==='nest'
    v.age+=dt
    if(v.age>24||gap(P.n,s.n)>3.1){stop();return null}
    if(!v.shared&&!['nap','sniff','peek','herd','chase'].includes(kind)&&!s.route.length)drive.face(s,D.n,dt)
    g.tailWag=.66;g.tailSpeed=10
    if(v.path.length){
      while(v.path.length&&gap(v.path[0],D.n)<(resting&&v.path.length===1?.022:.055))v.path.shift()
      if(v.path.length){
        const d=gap(D.n,v.path[0])
        return {target:v.path[0],speed:Math.min(v.speed,.15+1.4*d),face:null}
      }
    }
    if(resting&&flock.some(o=>gap(o.n,D.n)<.342)){
      stop();return null
    }
    v.t+=dt
    const t=v.t, cue=idleCue(s.n)
    if(kind==='watch'||kind==='nudge'){
      cue.face=kind==='watch'?s.n:P.n
      g.sit=1;g.headTilt=.31*Math.sin(t*3);g.headPitch=-.35
      if(kind==='nudge'){g.pawL=.56*Math.max(0,Math.sin(t*4));v.job.nudge=D.obj}
    }else if(kind==='nap'||kind==='nest'){
      const sleep=s.action==='sleep'
      if(!v.shared&&awake(s)&&t<.15)drive.play(s,'sit')
      if(!v.shared){
        if(s.action!=='sleep'||s.elapsed<2.5)s.elapsed+=dt
        if(s.action==='sit'&&s.elapsed>1.3)drive.play(s,'rest')
        if(s.action==='rest'&&s.elapsed>3)drive.play(s,'sleep')
      }
      g.sniff=t<1?1:0;g.lie=smooth(t,.8,2);g.headPitch=.09;g.tailWag=.16
      g.eyes=1-.96*smooth(t,sleep?1.2:2.6,4)
      if(t>13)stop()
    }else if(kind==='peek'&&v.phase<2){
      if(t>.68){
        const dir=v.phase===0?s.f.clone().negate():sideOf(s.n,s.f).negate()
        v.phase++;route(D,offset(s.n,dir,.36),.5)
      }
    }else if(kind==='herd'||kind==='chase'||kind==='bow'){
      const herd=kind==='herd'
      if(v.phase===0){
        if(!herd){g.stretch=Math.sin(Math.min(1,t/1.25)*Math.PI);g.tailUp=1.25;g.tailWag=1.24}
        if(t>(herd?.46:1.3)){
          const p=herd?s.home:offset(s.n,sideOf(s.n,s.f),.91)
          v.phase=1
          if(herd){
            if(!drive.go(s,p,'idle',true)){stop();return null}
            v.t=0
          }else if(route(D,p,.86))v.lead=p
        }
      }else if(herd){
        if(!s.route.length||t>9)stop()
        else if(gap(D.n,s.n)>.49){
          const behind=offset(s.n,s.f,-.37)
          if(!route(D,behind,.41))return null
        }
      }else if(v.phase===1){
        v.phase=2;v.t=0
        if(!drive.go(s,offset(v.lead,s.n,.36),'look',true))stop()
        else if(kind==='chase')route(D,offset(v.lead,s.n.clone().negate(),.54),.35)
      }else if(t>3.6)stop()
    }else{
      g.sniff=t<1.36?1:0;g.headTilt=.34*Math.sin(t*2.5)
      if(kind==='hop'||kind==='bleat'){
        if(!v.phase){drive.play(s,kind);v.phase=1}
        if(s.action!=='sleep'||s.elapsed<2.5)s.elapsed+=dt
        if(s.elapsed>s.span)drive.play(s,'idle')
        if(kind==='hop')g.hop=.046*Math.sin(Math.PI*smooth(t,.62,1.23))
        if(kind==='bleat'&&t>.61&&v.phase===1){
          v.phase=2;route(D,offset(D.n,s.n,-.105),.34)
        }
      }
      if(t>2.65)stop()
    }
    return cue
  }
  function animate(s,model){
    if(visit?.s!==s||visit.path.length)return
    const {kind,t}=visit,h=model.getObjectByName('head')
    const w=smooth(t,0,.48)*(1-smooth(t,2.15,2.65))
    if(kind==='hello'||kind==='sniff'||kind==='peek'){
      h.rotation.z-=.29*w*Math.sin(t*2.5);h.rotation.x+=.13*w
      h.position.z+=.012*w
    }
    if(kind==='nap'||kind==='nest')h.rotation.x+=.12*w
  }
  return {update,start,stop,animate,get current(){return visit},yieldToPlayer(s){if(visit?.s===s)stop()},
    check(){if(visit&&api.clock-last>.4)stop()}}
}
