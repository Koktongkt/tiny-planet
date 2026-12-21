import {Group,MathUtils} from 'three'
import {actors,auditSpots,navRoute,pushOut,legBlocked} from './blockers.js'
import {offset,sideOf} from '../meadow/animalVisits.js'
import {northWalks} from './northWood.js'
import {gap,turn,clear} from '../meadow/animalVisits.js'
import {frame,walk} from '../meadow/meadowMotion.js'
import {forestMonkey,monkeyRoster} from './forestMonkey.js'
import {monkeyDay} from './monkeyActivities.js'
import {monkeyFork} from './monkeyFork.js'
import {forestWeather,remember,familiarity} from './forestRhythm.js'
import {forestSeats} from './forestStops.js'
import {woodAt} from './forestLayout.js'

const pet={who:'pet',pad:.108},stops=[]
auditSpots('pet','Northern monkey walks',stops)
const duration={eat:4,nap:11,look:4,listen:5,groom:5,contemplate:8,wave:2.4}
export const gatheringDay=day=>day%35===18
export function monkeyFamily(trees=[],life=null,director=null){
  const occupied=new Set(life?.sites.map(s=>s.tree))
  if(life)for(const v of life.visitors)for(const h of v.homes)occupied.add(h.tree)
  const group=new Group(),silver=monkeyRoster()
  const monkeys=[]
  stops.length=0
  // Each loop has two independent foraging grounds. A short shared section
  // permits meetings without a permanent crowd at either entrance.
  if(northWalks.length)for(const [i,[lane,lo,hi]] of [
    [1,.13,.45],[2,.14,.46],[1,.41,.71],[2,.42,.72],[0,.65,.96],
  ].entries()){
    const points=[]
    for(let j=0;j<11;j++){
      const curve=northWalks[lane],at=lo+(hi-lo)*j/10
      const p=curve.getPointAt(at).normalize()
      const side=sideOf(p,curve.getTangentAt(at))
      const bank=offset(p,side,(i%2?1:-1)*.27)
      if(clear(bank,.135))points.push(bank)
      else if(clear(p,.13))points.push(p)
    }
    if(points.length<2)continue
    stops.push(...points)
    // Approach the bark from a clear path. Reserve a separate trunk per resident.
    let climb=null
    for(const tree of trees){
      if(tree.role==='sapling'||occupied.has(tree)||monkeys.some(a=>a.climb?.tree===tree))continue
      const radius=.16*tree.s
      for(const point of points){
        const d=gap(tree.n,point)
        if(d>1.3||d<radius+.3||d>=(climb?.d??Infinity))continue
        const base=tree.n.clone().lerp(point,(radius+.138)/d).normalize()
        if(!clear(base,.11)||legBlocked(point,base,{who:'pet',grow:.108}))continue
        climb={tree,base,radius,d,point}
      }
    }
    if(climb){
      stops.push(climb.base)
      climb.fork=monkeyFork(group,climb,i===4)
    }
    const n=points[0].clone()
    monkeys.push({i,climb,points,n,f:points[1].clone().projectOnPlane(n).normalize(),
      r:.108,travel:0,route:[],clock:0,slot:i,active:false,rest:0,cd:0})
  }
  // A loose horseshoe around the clearing, open towards the uphill walker.
  const meeting=[]
  if(northWalks.length){
    const lane=northWalks[0]
    for(const [at,width] of [[.844,-.47],[.87,.51],[.903,-.36],[.927,.32],[.971,-.07]]){
      const center=lane.getPointAt(at).normalize(),side=sideOf(center,lane.getTangentAt(at))
      const p=[width,.8*width,.65*width,0].map(w=>offset(center,side,w))
        .find(n=>clear(n,.135)&&meeting.every(m=>gap(n,m)>.29))
      if(!p){meeting.length=0;break}
      meeting.push(p)
    }
    stops.push(...meeting)
  }
  const roots=[[-1.4,.49],[-1.08,.74],[-1.32,.67],[-.94,.78]].map(v=>woodAt(...v)).filter(p=>clear(p,.14))
  // One of Silver's occasional walks passes the shy resident's eastern
  // route. Start only offscreen, with a separate clear bank for each.
  const east=[]
  const shy=monkeys.find(m=>m.i===3)
  if(shy)for(const n of shy.points){
    for(const sign of [-1,1]){
      const q=offset(n,sideOf(n,shy.points[n===shy.points[0]?1:0]),.29*sign)
      if(clear(q,.13)&&!legBlocked(n,q,{who:'pet',grow:.11})){east.push(q);break}
    }
  }
  const clearings=[]
  for(const seat of forestSeats.slice(0,4)){
    const candidates=[]
    for(let j=0;j<16;j++){
      const q=offset(seat.n,seat.fwd.clone().applyAxisAngle(seat.n,j*2.4),.74+.08*(j%4))
      if(clear(q,.145))candidates.push(q)
    }
    let bank=[]
    for(const q of candidates){
      const cluster=[q]
      for(const s of candidates)if(cluster.length<4&&cluster.every(n=>gap(n,s)>.32&&!legBlocked(n,s,{who:'pet',grow:.11})))cluster.push(s)
      if(cluster.length>bank.length)bank=cluster
    }
    if(bank.length>=2)clearings.push(bank)
  }
  stops.push(...east,...roots,...clearings.flat())
  let dropped=null,departed=-1
  function leaveLeaf(a){
    if(!a.active)return
    const leaf=a.model.root.getObjectByName('moonleaf')
    if(!dropped){dropped=leaf.clone();group.add(dropped)}
    dropped.visible=true
    frame(dropped,a.n,a.f,.007)
    dropped.position.addScaledVector(a.f,.106)
    dropped.rotateX(Math.PI/2);dropped.scale.setScalar(.001)
  }
  function observe(a){
    a.rest=0;a.ascending=true;a.observing=true
    a.route=navRoute(a.n,a.climb.base,pet)
    if(gap(a.n,a.climb.base)<.035){a.route=[];a.ascending=false;a.bark=8}
    else if(!a.route.length){a.observing=false;a.ascending=false}
  }
  let ledger,sessionDay=-1,reunion=0,sheltered=false
  let lastPip=null,pip=null,friend=null,quiet=0,seenDay=-1,elapsed=0
  function stop(a){
    if(!a.active)return
    a.climb?.fork?.cancel()
    actors.remove(a)
    a.observing=false;a.ascending=false;a.bark=0;a.active=false;a.social=false;a.dash=false;a.model.root.visible=false;a.route.length=0;a.partner=null;a.focus=null;a.rest=0;a.cd=0;a.arrival=null
  }
  function hide(){
    if(dropped)dropped.visible=false
    monkeys.forEach(stop)
    friend=lastPip=pip=null;quiet=0;reunion=0
  }
  function perform(a,name,focus=null,seconds=duration[name]||3.2){
    a.reply=0;a.arrival=null;a.route.length=0;a.rest=a.total=seconds;a.action=name;a.focus=focus
  }
  function greet(a,feed){
    if(!a.active||sheltered||a.ascending||a.bark>0||a.cd>0||a.partner||a.social)return false
    director?.interrupt()
    remember(ledger,a.i,seenDay)
    a.trust=familiarity(ledger,a.i)
    perform(a,feed?'eat':a.i===4?'listen':a.trust>=2?'copycat':'wave',a.player)
    // Answer an actual gesture after a short reaction delay.
    a.reply=!feed&&a.i!==4?.3:0
    a.cd=9
    return true
  }
  function dog(n,nose){
    pip=n
    if(director){
      const e=director.live
      if(e?.dog){
        if(nose)e.anchor=nose
        const up=e.name==='scent'&&e.u>.81
        return {n:up?e.target:e.dog.n,i:e.dog.i,trail:e.trail,action:up?'tree':e.name,clock:e.u*e.duration,u:e.u}
      }
      return null
    }
    return friend?.active&&friend.focus===n&&friend.rest>0?friend:null
  }
  // Leave room for both silhouettes. Approach only along a clear line.
  function approach(a,goal,action,space=.36){
    const d=gap(a.n,goal)
    if(d<space+.035||d>1.8)return false
    const spot=a.n.clone().lerp(goal,1-space/d).normalize()
    if(!actors.available(spot,a.r,a)||!clear(spot,.13)||legBlocked(a.n,spot,{who:'pet',grow:.11}))return false
    a.route=navRoute(a.n,spot,pet)
    if(!a.route.length)return false
    a.rest=0;a.arrival={action,goal};a.cd=12
    return true
  }
  function partnerCue(a,action,focus,seconds){
    perform(a,action,focus,seconds)
    a.social=true
  }
  function release(a){
    if(!a.social)return
    if(a.active&&a.rest>0)perform(a,'look',null,1.1)
    if(a.arrival||a.dash)a.route.length=0
    if(a.observing&&!a.bark){a.ascending=false;a.observing=false;a.route.length=0}
    a.arrival=null;a.social=false
  }
  function update(dt,player,day,sky,period,free=true,taken=null){
    ledger=taken
    const weather=forestWeather(sky)
    if(weather==='quiet'){hide();return}
    const sleep=weather==='sleep'||period==='night'
    const cover=sleep||weather==='shelter'
    dt=Math.min(dt,.06)
    if(seenDay!==day){hide();seenDay=day;elapsed=0}
    if(sheltered!==cover){hide();sheltered=cover}
    elapsed+=dt;quiet-=dt
    if(!sheltered&&meeting.length===5&&gatheringDay(day)&&period==='evening'&&
      (!ledger||sessionDay!==day)&&ledger?.['silver-visit']!==day&&gap(player.n,meeting[2])<2.55){
      sessionDay=day;reunion=21
      if(ledger)ledger['silver-visit']=day
      director?.interrupt()
    }
    const gather=reunion>0
    reunion=Math.max(0,reunion-dt)
    for(const a of monkeys){
      const rare=a.i===4
      if((sheltered&&(rare||(!sleep&&a.i!==day%4)||!a.climb))||(rare&&(day%7!==4||departed===day))){stop(a);continue}
      // Passive walkers resume at different points on their loops. Day and
      // time choose a starting place only when the model is out of sight.
      const phase=period==='morning'?-1:period==='evening'?1:0
      const guardian=rare&&!gatheringDay(day)&&day%21===11&&period==='evening'&&roots.length>1
      const visitingEast=rare&&!gatheringDay(day)&&day%42===25&&east.length>1
      const outing=director&&!rare&&!gather&&!sheltered&&day%3===2&&a.i===Math.floor(day/3)%4&&clearings.length
        ?clearings[Math.floor(day/3)%clearings.length]:null
      const territory=guardian?roots:visitingEast?east:outing||a.points
      let home=territory[(day+3*a.i+phase*(a.i+2)+territory.length*4)%territory.length]
      if(visitingEast&&!a.active&&shy?.active){
        const nearby=east.find(n=>gap(n,shy.n)>.26&&gap(n,shy.n)<.65&&!legBlocked(n,shy.n,{who:'pet',grow:.11}))
        if(nearby)home=nearby
      }
      const dusk=!rare&&!outing&&period==='evening'&&a.climb&&!gather
      const target=sheltered||dusk?a.climb.base:gather?meeting[a.i]:home
      if(a.active&&a.guardian!==guardian){
        if(gap(a.n,player.n)>3.2)stop(a)
        else a.guardian=guardian
      }
      if(a.active&&a.gather&&!gather){
        a.gather=false
        if(gap(a.n,target)>4.1&&gap(a.n,player.n)>3.25)stop(a)
      }
      if(a.active&&gather&&!a.gather){
        if(gap(a.n,target)>4.1&&gap(a.n,player.n)>3.25)stop(a)
        else a.gather=true
      }
      if(!a.active){
        if(gap(player.n,target)>3.25||!clear(target,.13)||!actors.available(target,a.r,a))continue
        a.model??=rare?silver(day,sky):forestMonkey('capuchin')
        if(!a.model)continue
        a.shadow??=a.model.root.getObjectByName('ground')
        if(!a.model.root.parent)group.add(a.model.root)
        a.n.copy(target);a.active=a.model.root.visible=true
        a.guardian=guardian;a.reply=0;a.trust=familiarity(ledger,a.i)
        a.f.copy(territory[(territory.indexOf(home)+1)%territory.length]).projectOnPlane(a.n).normalize()
        a.gather=gather;a.slot=day+a.i;a.clock=a.i*1.73
        perform(a,gather?(rare?'contemplate':'look'):period==='morning'?'stretch':rare?'listen':'look',null,2+a.i*.37)
      }
      const range=gap(player.n,a.n)
      if(range>4.1){stop(a);continue}
      a.player=player.n
      a.clock+=dt;a.cd=Math.max(0,a.cd-dt)
      if(sheltered){
        a.rest=0;a.model.activity(a.clock,'nap',.45+.075*Math.sin(a.clock*.46),a.i)
        a.shadow.visible=true;actors.place(a,a.n,a.r,clear);frame(a.model.root,a.n,a.f,.002)
        continue
      }
      if(a.observing&&a.bark>0){
        const u=1-a.bark/8
        a.climb.fork.watch(a,player.n,u,dt)
        a.shadow.visible=false
        a.bark=Math.max(0,a.bark-dt)
        if(!a.bark){departed=day;stop(a)}
        continue
      }
      if(a.bark>0){
        const fork=a.useFork&&a.climb.fork
        if(fork&&a.bark>2&&a.bark<=7.33){
          fork.pose(a.model,a.clock,7.33-a.bark)
          a.bark-=dt
          continue
        }
        const phase=fork?Math.min(9.33-a.bark,a.bark)/5:(5-a.bark)/5
        const height=.72*a.climb.tree.s*MathUtils.smoothstep(Math.min(phase,1-phase),0,.4)
        a.f.copy(a.climb.tree.n).projectOnPlane(a.n).normalize()
        frame(a.model.root,a.n,a.f,height)
        a.model.move(a.clock,{mode:'climb',distance:height*1000,radius:a.climb.radius*1000,
          reach:1000*(gap(a.n,a.climb.tree.n)-a.climb.radius)})
        a.shadow.visible=false
        a.bark=Math.max(0,a.bark-dt)
        if(!a.bark){a.climb.fork?.cancel();perform(a,'peek')}
        continue
      }
      a.shadow.visible=true
      if(a.partner&&(!a.partner.active||a.partner.rest<=0)){a.partner=null;a.focus=null}
      if(a.arrival&&gap(a.n,a.arrival.goal)>1.55)perform(a,'look')
      if(a.focus&&!a.social&&gap(a.n,a.focus)>1.25){a.rest=0;a.focus=null}
      if(!rare&&!gather&&!outing&&range<.66-.065*a.trust&&player.move>.45&&a.climb&&!a.social&&!a.partner&&!a.cd&&!a.ascending&&actors.available(a.climb.base,a.r,a)){
        a.arrival=a.focus=null;a.cd=14;a.rest=0;a.ascending=true
        a.route=navRoute(a.n,a.climb.base,pet)
      }
      if(outing&&range<.66-.065*a.trust&&player.move>.45&&!a.social&&!a.cd){
        const refuge=outing.find(q=>gap(q,player.n)>.94&&actors.available(q,a.r,a))
        if(refuge){a.cd=14;a.rest=0;a.route=navRoute(a.n,refuge,pet);a.dash=true}
      }
      if(!a.social&&!a.route.length)a.dash=false
      if(a.rest<=0&&!a.route.length){
        a.partner=null;a.focus=null
        a.slot++
        a.ascending=!outing&&!guardian&&!visitingEast&&!gather&&a.climb&&(dusk||a.slot%4===2)&&actors.available(a.climb.base,a.r,a)
        const stride=sky.kind==='cloudy'?3:5
        const next=gather||dusk?target:a.ascending?a.climb.base:territory[(day+a.i*3+stride*a.slot)%territory.length]
        if(gap(a.n,next)>.14&&clear(next,.12)&&actors.available(next,a.r,a)){
          a.route=navRoute(a.n,next,pet)
        }else {a.ascending=false;perform(a,dusk?'nap':gather?'contemplate':monkeyDay(a.i,a.slot))}
      }
      let moving=false
      if(a.route.length){
        const next=a.route[0],before=a.travel
        const running=!rare&&(a.dash||(a.i===1&&a.slot%3===1)||(a.ascending&&a.cd>0))
        const ok=walk(a,next,dt,rare?.21:running?.52:.3+a.i*.015)
        // A tree correction can move the final step back into a resting neighbour.
        if(pushOut(a.n,pet))actors.place(a,a.n,a.r,clear)
        moving=a.travel>before
        if(!ok){
          if(gap(a.n,next)<.034)a.route.shift()
          else a.route.length=0
          if(!a.route.length){
            if(a.arrival&&gap(a.n,a.arrival.goal)<.68)perform(a,a.arrival.action,a.arrival.goal,a.social?6:undefined)
            else if(a.ascending&&gap(a.n,a.climb.base)<.03){
              a.useFork=!rare&&!!a.climb.fork&&a.cd<=0
              a.climb.hang=(a.slot+a.i+day)%3===0
              a.bark=a.observing?8:a.useFork?9.33:5
            }
            else {
              a.observing=false
              perform(a,dusk?'nap':sky.kind==='cloudy'&&a.slot%4===1?'listen':guardian?'contemplate':period==='evening'&&a.slot%3===0?'yawn':
              period==='morning'&&a.slot%3===0?'forage':period==='day'&&a.slot%7===0?'nap':monkeyDay(a.i,a.slot))
            }
            a.ascending=false
          }
        }
        if(moving)a.model.move(a.clock,{mode:running?'run':'walk',distance:a.travel*1000})
      }
      if(!moving){
        if(a.rest>0){
          if(a.focus)turn(a.n,a.f,a.focus,dt)
          else if(range<.77&&free&&a.action!=='nap')turn(a.n,a.f,player.n,dt)
          if(a.reply>0){a.reply-=dt;a.model.activity(a.clock,'listen',.14,a.i)}
          else a.model.activity(a.clock,a.action,1-a.rest/a.total,a.i)
          a.rest=Math.max(0,a.rest-dt)
        }else a.model.pose(a.clock)
        actors.place(a,a.n,a.r,clear)
      }
      frame(a.model.root,a.n,a.f,.002)
    }
    if(!director&&free&&quiet<=0)for(const a of monkeys){
      if(!a.active||a.cd||a.bark||!a.rest||a.partner||a.action==='eat'||a.action==='nap')continue
      const b=monkeys.find(o=>o!==a&&o.active&&o.rest>0&&!o.cd&&!o.partner&&
        gap(o.n,a.n)<.62&&!legBlocked(o.n,a.n,pet))
      if(b){
        a.partner=b;b.partner=a
        const picnic=day%2===0
        perform(a,picnic?'eat':a.i===4?'groom':'scratch',b.n,4)
        perform(b,picnic?'eat':'groom',a.n,4)
        quiet=32;break
      }
      if(pip&&gap(pip,a.n)<.8&&!legBlocked(a.n,pip,pet)){
        friend=a
        perform(a,a.i===4?'listen':elapsed%2<1?'look':'forage',pip,3)
        a.cd=8;quiet=19;break
      }
      if(player.marketSeat?.forest&&approach(a,player.n,'contemplate')){
        quiet=25;break
      }
      if(!player.marketSeat&&a.i===0&&elapsed>10&&gap(a.n,player.n)<.85&&a.slot%3===1&&approach(a,player.n,'look')){
        quiet=24;break
      }
      if(player.marketSeat?.forest&&gap(player.n,a.n)<.96){
        perform(a,'contemplate',player.n,6)
        quiet=25;break
      }
    }
    if(!director)pip=null
  }
  function takePip(){lastPip=pip;pip=null;return lastPip}
  return {group,monkeys,hide,update,greet,dog,takePip,observe,leaveLeaf,partnerCue,release,approach,
    get pip(){return lastPip},get gathering(){return reunion>0}}

}
