import {Vector3} from 'three'
import {ACT,POSES,startAct} from '../act.js'
import {G,available,add,markTaken,toast} from '../game/store.js'
import {NEAR} from '../game/near.js'
import {atPlanet} from '../game/prompt/anchors.js'
import {TALK} from '../talk/state.js'
import {inField,pathGrass,RIDGE_TREE} from '../world/meadowLayout.js'
import {takeMarketSeat,leaveMarketSeat} from '../world/marketSeat.js'
import {legBlocked} from '../world/blockers.js'
import {gap,offset,sideOf,clear,turn,reservations,awake,smooth} from './animalVisits.js'
import {sitInGrass,playerPose,reachCare,careAnimation,hideProps,careProps} from './cloudCare.js'
import {pipVisits} from './pipVisits.js'

const durations={pet:3.15,feed:3.6,brush:3.8}
function rustle(){
  const bus=window.__tpAudio,a=bus?.ctx
  if(!bus?.sfx||a?.state!=='running')return
  const noise=a.createBuffer(1,Math.floor(a.sampleRate*.29),a.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.sin(i*Math.PI/samples.length)**2
  const node=a.createBufferSource(),filter=a.createBiquadFilter(),gain=a.createGain()
  node.buffer=noise;filter.type='bandpass';filter.frequency.value=1450;gain.gain.value=.057
  node.connect(filter).connect(gain).connect(bus.sfx);node.start()
}
export function meadowVisits(game,flock,sim){
  const drive=sim.tick,slots=reservations(flock,drive),props=careProps()
  let player,job=null,clock=0,familiarity=0,nextVisit=0,lastSit=0
  const api={flock,slots,drive,get job(){return job},get player(){return player},get clock(){return clock}}
  const pip=pipVisits(api)
  const busy=()=>game.H?.inside||game.H?.alt||G.ui.panel||G.ui.fish||G.ui.place||G.ui.lock||TALK.open||window.__herRest||window.__kiteMove||player?.rowing||player?.moveTrolley||window.__bike?.shown?.()||window.__scRide?.riding
  const canSit=P=>!P.marketSeat&&P.h<.025&&inField(P.n,-.015)&&pathGrass(P.n)>.62&&clear(P.n,.16)&&flock.every(s=>gap(P.n,s.n)>.27)
  function sit(){
    if(busy()||!canSit(player)||job||ACT.kind)return
    const n=player.n.clone()
    takeMarketSeat(player,{n,fwd:player.fwd.clone(),bench:n,top:.03})
    if(!player.marketSeat)return
    player.marketSeat.meadow=true;player.marketSeat.pose=sitInGrass
    lastSit=clock;nextVisit=clock+2.4
  }
  function cancel(success=false){
    if(!job)return
    const {s,kind}=job
    if(ACT.kind==='cloudCare'){ACT.kind=null;ACT.lock=0}
    hideProps(props)
    slots.release(s,'player',success&&kind==='brush'?'shake':success&&kind==='pet'&&Math.random()<.24?'hop':'idle')
    if(success){
      familiarity=Math.min(1,familiarity+.16)
      if(kind==='brush'&&job.stored&&available(s.id)){
        markTaken(s.id);add('wool',1,true);G.fieldHarvest?.('flock');G.onGather?.('wool');G.onActivity?.('gather')
      }
    }
    s.nextCare=clock+(success?1.3:.18)
    job=null
  }
  function begin(s,kind){
    const P=player
    if(!P||busy()||job||ACT.kind||P.marketSeat||P.h>.04||!awake(s)||clock<s.nextCare||gap(P.n,s.n)>.64)return
    if(kind==='brush'&&!available(s.id))return
    if(legBlocked(P.n,s.n,{who:'pet',grow:.05}))return
    pip.yieldToPlayer(s)
    if(!slots.reserve(s,'player'))return
    const target=offset(P.n,s.n,kind==='brush'?.297:kind==='feed'?.33:.308)
    if(gap(s.n,target)>.022&&!drive.go(s,target,'idle',false,.386)){
      slots.release(s,'player');toast('Give the sheep a little room.','leaf');return
    }
    P.target=null;P.gs=0;P.move=0;G.autoAct=null
    job={s,kind,t:0,wait:0,contact:new Vector3(),dur:durations[kind],start:P.n.clone(),day:G.s.day,nextSound:.63}
  }
  function offer({consider,P,pp}){
    if(!player||busy()||P.h>.04||ACT.kind&&ACT.kind!=='cloudCare')return
    if(P.marketSeat?.meadow){
      consider({kind:'ext',id:'meadow-up',verb:'Stand up',icon:'leaf',at:atPlanet(pp.clone(),.35),act:()=>leaveMarketSeat(P)},0,1)
      return
    }
    if(P.marketSeat||!inField(P.n))return
    if(job){
      consider({kind:'ext',id:'care-stop',verb:'Stop',icon:'hand',at:atPlanet(job.s.pos,.37),act:()=>cancel()},0,1)
      return
    }
    if(api.join?.({consider,P,pp}))return
    const ground=canSit(P)
    let found=false
    for(const s of flock){
      const d=gap(s.n,P.n)
      if(d>.61||s.partner||!awake(s)||s.visit&&s.visit!=='pip'||clock<s.nextCare)continue
      const wool=available(s.id)
      const rest={key:'T',verb:'Sit down',icon:'leaf',act:sit}
      const extra=wool?{key:'G',verb:'Brush wool',icon:'wool',act:()=>begin(s,'brush')}:ground?{...rest,key:'G'}:null
      consider({kind:'ext',id:s.id+'-'+wool+'-'+ground,verb:'Pet',name:'sheep',icon:'hand',at:atPlanet(s.pos,.34),
        act:()=>begin(s,'pet'),alt:{verb:'Feed grass',icon:'leaf',act:()=>begin(s,'feed')},extra,tidy:wool&&ground?rest:null},d*(s.n.clone().projectOnPlane(P.n).normalize().dot(P.face)>.65?.23:1),.62)
      found=true
    }
    if(!found&&ground&&P.move<.06&&!P.target){
      consider({kind:'ext',id:'sit-meadow',verb:'Sit',name:'in grass',icon:'leaf',act:sit,at:atPlanet(pp.clone(),.46)},.95,1)
    }
  }
  function updateCare(dt){
    const P=player,{s,kind}=job
    if(busy()||P.target||P.marketSeat||P.h>.04||gap(P.n,job.start)>.04||gap(P.n,s.n)>.68||G.s.day!==job.day||ACT.kind&&ACT.kind!=='cloudCare')return cancel()
    turn(P.n,P.fwd,s.n,dt)
    if(!job.started){
      job.wait+=dt
      if(job.wait>5)return cancel()
      if(s.route.length)return
      const dest=kind==='brush'?offset(s.n,sideOf(s.n,P.n.clone().projectOnPlane(s.n).normalize()),-.3):P.n
      if(turn(s.n,s.f,dest,dt)>.09||job.wait<.42)return
      if(gap(P.n,s.n)>.38)return cancel()
      job.started=true
      startAct('cloudCare',{dur:job.dur,lock:0,item:kind,sound:false})
    }
    P.face.copy(P.fwd)
    job.t+=dt
    ACT.careTime=job.t
    if(job.t>job.nextSound&&job.t<job.dur-.4){rustle();job.nextSound+=.91}
    if(job.t>=job.dur)cancel(true)
  }
  function companions(dt,hour,rain){
    const P=player,seated=P.marketSeat?.meadow
    const golden=hour>=17&&hour<19.5,nap=hour>=11&&hour<16&&gap(P.n,RIDGE_TREE.n)<1.8
    const move=P.runK>.38||P.v>1.18
    let count=0
    for(const s of flock){
      if(s.visit!=='company')continue
      count++
      if(!seated||rain||gap(P.n,s.n)>3.3){
        slots.release(s,'company',s.action==='sleep'||s.action==='rest'?'rise':'idle')
        continue
      }
      if(s.route.length)continue
      if(s.action!=='sleep'||s.elapsed<2.5)s.elapsed+=dt
      turn(s.n,s.f,P.n,dt)
      if(s.action==='idle'&&s.elapsed>.65)drive.play(s,s.grazing?'eat':'sit')
      if(s.action==='eat'&&s.elapsed>5.6)drive.play(s,'idle')
      if(s.action==='sit'&&s.elapsed>1.3)drive.play(s,nap?'sleep':'rest')
      if(s.action==='rest'&&clock-lastSit>14)drive.play(s,'sleep')
    }
    if(job||!inField(P.n)||rain||busy())return
    if(move&&!seated){
      for(const s of flock){
        if(s.visit||s.partner||!awake(s)||gap(P.n,s.n)>=.86||clock<s.alertUntil)continue
        s.watch=0
        s.alertUntil=clock+3
        drive.go(s,offset(s.n,s.n.clone().sub(P.n),.49),'look',true)
      }
      return
    }
    if(clock<nextVisit)return
    nextVisit=clock+(seated?4.3:2.8)
    const candidates=flock.filter(s=>!s.visit&&!s.partner&&awake(s)&&gap(P.n,s.n)<(seated?3.2:1.22)).sort((a,b)=>gap(P.n,a.n)-gap(P.n,b.n))
    const s=candidates[0]
    if(!s)return
    if(seated){
      if(count>=(golden?4:2))return
      const delta=[1.48,-1.25,.45,-.45][count]
      const dest=offset(P.n,P.fwd.clone().applyAxisAngle(P.n,delta),[.365,.66,.88,1.16][count])
      if(slots.reserve(s,'company')){
        s.grazing=count>0
        if(!drive.go(s,dest,'idle'))slots.release(s,'company')
      }
    }else if(P.move<.3&&!s.route.length){
      if(P.move<.08&&gap(P.n,s.n)>.49&&Math.random()<.27+.44*familiarity){
        drive.go(s,offset(P.n,s.n,.37),'greet')
      }else{
        drive.play(s,'look');s.watch=clock+1.6
      }
    }
  }
  function init(){
    NEAR.add(offer)
    POSES.meadowWatch=(B,mix,st,t)=>{
      mix(B.head,'x',.23+.044*Math.sin(3*t))
      mix(B.head,'z',.12*Math.sin(1.7*t))
      mix(B.chest,'x',.14)
      mix(B.foR,'x',-.55)
    }
    POSES.cloudCare=(B,mix,st,t,w)=>{
      playerPose(B,mix,st,t,w)
      if(job)job.bag=st.life?.R?.bag
      st.cloudReach=reach
    }
    function reach(B,S,w){reachCare(job,B,S,w)}
    return ()=>{
      NEAR.delete(offer);delete POSES.cloudCare;delete POSES.meadowWatch
      cancel();pip.stop()
      if(player){delete player.cancelCloud;delete player.cloudDog}
    }
  }
  function update(dt,hour,rain){
    if(!game.P)return
    if(player!==game.P){
      player=game.P;player.cancelCloud=()=>cancel();player.cloudDog=(...args)=>api.curious?.(...args)||pip.update(...args)
    }
    clock+=dt
    if(job)updateCare(dt)
    companions(dt,hour,rain)
    for(const s of flock)if(s.watch>clock&&!s.visit&&!s.route.length)turn(s.n,s.f,player.n,dt)
    pip.check()
    if(job?.started&&job.kind==='feed'&&job.t>.65&&!job.invited){
      job.invited=true
      const curious=flock.find(o=>!o.held&&!o.visit&&!o.partner&&awake(o)&&gap(o.n,player.n)<1.6)
      if(curious&&Math.random()<.48)drive.go(curious,offset(player.n,sideOf(player.n,player.fwd),.54),'look')
    }
  }
  function animate(s,model){
    if(job?.s===s&&job.started)careAnimation(job,model,props)
    if(s.visit==='company'&&!s.grazing&&!s.route.length){
      const h=model.getObjectByName('head')
      h.rotation.z+=.15*smooth(s.elapsed,0,1)
      h.position.z+=.008
    }
    pip.animate(s,model)
  }
  return Object.assign(api,{init,update,animate,begin,cancel,pip,sit})
}
