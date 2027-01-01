import {Group,Vector3} from 'three'
import {actors,auditSpots,navRoute,pushOut,legBlocked,nearCache,nearList} from './blockers.js'
import {offset,sideOf} from '../meadow/animalVisits.js'
import {northWalks,nearNorthWalk} from './northWood.js'
import {gap,turn,clear} from '../meadow/animalVisits.js'
import {frame,walk} from '../meadow/meadowMotion.js'
import {R,height} from '../world.js'
import {forestMonkey,monkeyRoster} from './forestMonkey.js'
import {makePose} from './monkeyRig.js'
import {makeGait,gait,leap,crouch,roll,scramble,snapshot,pass,ease,WALK,DASH,MOUNT,ROLL} from './monkeyMoves.js'
import {act,monkeyDay,tempo,pace} from './monkeyActs.js'
import {chooseClimbTrees,canopy,trunkFrame} from './climbTrees.js'
import {canopyLife,groundSpell} from './monkeyCanopy.js'
import {forestWeather,remember,familiarity} from './forestRhythm.js'
import {forestSeats} from './forestStops.js'
import {woodAt,nearWalk} from './forestLayout.js'

const pet={who:'pet',pad:.108},stops=[]
auditSpots('pet','Northern monkey walks',stops)
const duration={eat:5.5,nap:11,look:4,listen:5,groom:5.5,contemplate:9,wave:2.6,stretch:4,yawn:3.4,scratch:4,forage:5.5,tail:4,leaf:5.4,peek:3.6,copycat:3.6,lookout:3.6,roll:1.1}
export const gatheringDay=day=>day%35===18
/** trees: where refuge trunks and climbing trees may be. camphors: every trunk nearby, for clearances. aloft: false keeps
 *  everyone on the ground (the staged ground scenes in the tests). places: how many may sit at the gathering */
export function monkeyFamily(trees=[],life=null,director=null,{camphors=trees,aloft=true,places=7}={}){
  const occupied=new Set(life?.sites.map(s=>s.tree))
  if(life)for(const v of life.visitors)for(const h of v.homes)occupied.add(h.tree)
  const group=new Group(),silver=monkeyRoster()
  let groups=aloft?chooseClimbTrees(camphors,{avoid:occupied}):[]
  // a tree on its own gives way if a monkey needs it for its refuge trunk
  const single=new Set(groups.filter(g=>g.trees.length===1).map(g=>g.trees[0]))
  for(const g of groups)if(g.trees.length>1)for(const t of g.trees)occupied.add(t)
  const monkeys=[]
  stops.length=0
  // Each loop has two independent foraging grounds. A short shared section
  // permits meetings without a permanent crowd at either entrance.
  const north=[[1,.13,.45],[2,.14,.46],[1,.41,.71],[2,.42,.72],[0,.65,.96],[2,.27,.6],[1,.27,.58]]
  if(northWalks.length)for(const [i,[lane,lo,hi]] of north.entries()){
    const curve=northWalks[lane]
    const points=[]
    for(let j=0;j<11;j++){
      const at=lo+(hi-lo)*j/10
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
        const near=gap(tree.n,point),d=near+(single.has(tree)?.6:0)
        if(near>1.3||near<radius+.3||d>=(climb?.d??Infinity))continue
        const base=tree.n.clone().lerp(point,(radius+.138)/near).normalize()
        if(!clear(base,.11)||legBlocked(point,base,{who:'pet',grow:.108}))continue
        climb={tree,base,radius,d,point}
      }
    }
    if(climb){
      stops.push(climb.base);
      climb.frame=trunkFrame(climb.tree,climb.base)
    }
    const own={points,climb,home:[]},n=points[0].clone()
    monkeys.push({i,...own,own,n,f:points[1].clone().projectOnPlane(n).normalize(),
      r:.108,travel:0,route:[],clock:0,slot:i,active:false,rest:0,cd:0,
      air:null,pos:new Vector3(),gait:makeGait(),player:n,range:9,ground:groundSpell(i,.3*(i%4)),near:nearCache(),reserve:null,canLand:null,mayLand:true,aim:null,last:-1})
  }
  const refuges=new Set(monkeys.map(a=>a.climb?.tree))
  groups=groups.filter(g=>!refuges.has(g.trees[0]))
  const can=canopy(groups),P=makePose(),flyers=canopyLife(can,P)
  group.add(can.group)
  for(const a of monkeys)a.home=a.own.home=homeTrees(a.points)
  // The rest of the wood: clear ground round every group of climbing trees, for whoever comes down there
  const grounds=[],_e=new Vector3()
  for(const tree of can.trees){
    const list=grounds[tree.group]??=[]
    for(let k=0;k<14&&list.length<7;k++){
      const q=offset(tree.n,_e.copy(tree.x).applyAxisAngle(tree.n,k*2.4),.42+.09*(k%5))
      if(clear(q,.135)&&!nearNorthWalk(q,.1)&&!nearWalk(q,.1)&&list.every(p=>gap(p,q)>.4))list.push(q)
    }
  }
  stops.push(...grounds.flat())
  // One or two of the troop are at home in any group on any day, and others the next. Silver keeps to the old ones
  const lives=(a,g,day,phase)=>a.i!==4&&grounds[g]?.length>1&&(day*3+phase+1+a.i*5+g*4)%7<2
  function settle(a,tree=null){
    const own=a.own;if(!tree||own.points.some(p=>gap(p,tree.n)<1.6)){a.points=own.points;a.climb=own.climb;a.home=own.home;return}
    a.points=grounds[tree.group];a.climb=null
    a.home=can.trees.filter(t=>gap(t.n,tree.n)<3.4).sort((p,q)=>gap(p.n,tree.n)-gap(q.n,tree.n))
  }
  // the climbing trees each monkey thinks of as its own: those near its paths, nearest first
  function homeTrees(points){
    return can.trees.map(t=>({t,d:Math.min(...points.map(p=>gap(p,t.n)))})).filter(x=>x.d<5).sort((x,y)=>x.d-y.d).slice(0,12).map(x=>x.t)
  }
  for(const a of monkeys){a.canLand=n=>clear(n,.11)&&actors.available(n,a.r,a);a.reserve=n=>actors.place(a,n,a.r,clear)}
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
    // two more at the ends of the horseshoe, when there is room
    if(meeting.length===5)for(const [at,width] of [[.862,.05],[.945,-.62],[.9,.66],[.95,.6]]){
      if(meeting.length>=places)break
      const center=lane.getPointAt(at).normalize(),q=offset(center,sideOf(center,lane.getTangentAt(at)),width)
      if(clear(q,.135)&&meeting.every(m=>gap(q,m)>.29))meeting.push(q)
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
    if(a.air)flyers.leave(a)
    actors.remove(a)
    a.observing=false;a.ascending=false;a.bark=0;a.active=false;a.social=false;a.dash=false;a.model.root.visible=false;a.route.length=0;a.partner=null;a.focus=null;a.rest=0;a.cd=0;a.arrival=null;a.aim=null;a.called=false
  }
  function hide(){
    if(dropped)dropped.visible=false
    monkeys.forEach(stop)
    friend=lastPip=pip=null;quiet=0;reunion=0
  }
  function perform(a,name,focus=null,seconds=duration[name]||3.2){
    a.reply=0;a.arrival=a.over=a.aim=null;a.ascending=false;a.route.length=0;a.rest=a.total=seconds;a.action=name;a.focus=focus
    if(['groom','roll','scratch'].includes(name)&&a.active)globalThis.__tpAudio?.fx?.('fur',{source:a.n,range:1.2,vol:.45})
  }
  function greet(a,feed){
    if(!a.active||sheltered||a.ascending||a.bark>0||a.cd>0||a.partner||a.social)return false
    // up on a bough: it waves back, or comes down for the fruit
    if(a.air&&!(feed?flyers.call(a):flyers.wave(a)))return false
    director?.interrupt()
    remember(ledger,a.i,seenDay)
    a.trust=familiarity(ledger,a.i)
    a.cd=9
    if(a.air)return true
    perform(a,feed?'eat':a.i===4?'listen':a.trust>=2?'copycat':'wave',a.player)
    // Answer an actual gesture after a short reaction delay.
    a.reply=!feed&&a.i!==4?.3:0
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
  // ---- one body, wherever it stands ----
  const spot={o:new Vector3(),f:new Vector3(),n:null,gaze:null},_n=new Vector3(),_s=new Vector3(),_a=new Vector3(),_b=new Vector3(),_out=new Vector3()
  const ground=(n,out,lift=.0125)=>{_s.copy(n).normalize();return out.copy(_s).multiplyScalar(R+height(_s)+lift)}
  flyers.ground(ground,(n,tree)=>overRoots(n,tree.n,.16*tree.s))
  let on=null // whose feet the surface below is for
  const surface=(ahead,side,out)=>ground(_n.copy(on.n).addScaledVector(on.f,ahead/R).addScaledVector(_a.crossVectors(on.n,on.f),side/R),out)
  // on a slope a tree's roots stand proud of the ground below it: step up and over them, paws and all
  function overRoots(n,tree,r){
    const by=gap(n,tree)-r;if(by>.24)return
    const up=Math.max(0,Math.min(.09,height(tree)-height(n)+.03))*(1-ease((by-.13)/.11));if(!up)return
    _n.copy(n).normalize().multiplyScalar(up);P.p.add(_n);for(const x of P.hand)x.add(_n);for(const x of P.foot)x.add(_n)
  }
  // the footprint keeps a body off a trunk; this keeps a leaning head off it too
  function offTrunks(a){
    _s.set(0,.094,.012).applyQuaternion(P.q).add(P.p);const h=_s.length()
    for(const b of nearList(a.near,a.n)){
      if(b.kind!=='tree')continue
      _n.copy(_s).addScaledVector(b.n,-_s.dot(b.n));const d=_n.length(),room=b.r*R*1.5+.072 // the roots flare
      if(d<room&&_s.dot(b.n)>0&&h<R+3)P.p.addScaledVector(_n.divideScalar(d||1),Math.min(.12,room-d))
      overRoots(a.n,b.n,b.r*R)
    }
  }
  const show=(a,dt)=>{offTrunks(a);a.pos.copy(P.p);a.model.set(P,dt,a.clock)}
  const shown=(a,dt)=>{a.pos.copy(P.p);a.model.set(P,dt,a.clock)} // on the bark itself
  function pose(a,dt,name,s,len){
    a.gait.mode=null;ground(a.n,spot.o,.002);spot.f.copy(a.f);spot.n=a.n
    const v=tempo(name,a.i);act(P,name,spot,s*v,len*v,a.i,a.i===4);show(a,dt)
  }
  function step(a,dt,moved,mode){on=a;gait(P,a.gait,surface,a.f,a.n,moved,mode);show(a,dt)}
  // A tumble forward, if there is room for it
  function tumble(a,dt){
    const T=.72/pace(a.i),t=a.total-a.rest
    if(!a.over){const to=offset(a.n,a.f,ROLL);if(!a.canLand(to)||legBlocked(a.n,to,{who:'pet',grow:.108})){perform(a,'lookout');return}a.over=to}
    ground(a.n,_b,.002);roll(P,_b,a.f,a.n,t/T);show(a,dt)
    if(t>=T){a.n.copy(a.over);a.f.projectOnPlane(a.n).normalize();a.over=null;a.rest=0;a.model.reset()}
  }
  // The refuge trunk each monkey keeps for itself: up in a hurry, a look round, and down again. Silver looks back at
  // her for a while, then is gone among the leaves.
  const TOP=.5,RATE=.22,CLIMB=(TOP-MOUNT)/RATE,BARK=5.6
  const keeps=new Map() // the pose each refuge climb is passing from
  function clingTo(a,dt,player,watching){
    const tree=a.climb.frame,T=watching?8:BARK,t=T-a.bark,down=T-.45-CLIMB,n=a.n,kept=keeps.get(a)||keeps.set(a,snapshot(P)).get(a)
    // beside the trunk, never head-on to it
    a.f.crossVectors(n,_s.copy(n).sub(tree.n)).projectOnPlane(n).normalize();on=a;const out=_out.copy(n).sub(tree.n).projectOnPlane(tree.n).normalize()
    if(t<.16){crouch(P,surface,a.f,n,t/.16);snapshot(P,kept)}
    else if(t<.6){scramble(P,can,tree,MOUNT,0,0);pass(P,kept,(t-.16)/.44,tree.n,.04,out,.05)}
    else if(watching&&t>T-.7){
      // out from the bark and up into the crown, between the forks
      if(!a.gone){a.gone=a.pos.clone();const free=[.78,2.36,4.71].map(m=>m-tree.turn).sort((x,y)=>Math.cos(y)-Math.cos(x))[0];a.leaves=tree.at(Math.cos(free)*.4,1.3,Math.sin(free)*.4,new Vector3())}
      leap(P,a.gone,a.leaves,.05,(t-T+.7)/.7,_n.subVectors(a.leaves,a.gone).projectOnPlane(tree.n).normalize(),tree.n)
    }else if(!watching&&t>T-.45){crouch(P,surface,a.f,n,.6);pass(P,kept,(t-T+.45)/.45,tree.n,.03,out,.06)}
    else{
      const back=!watching&&t>down,y=back?Math.max(MOUNT,TOP-(t-down)*RATE):Math.min(TOP,MOUNT+(t-.6)*RATE)
      scramble(P,can,tree,y,0,back?2*TOP-MOUNT-y:y-MOUNT,back?-1:1)
      if(!back&&y>=TOP){_n.copy(player.n).multiplyScalar(P.p.length()).sub(P.p).normalize();P.look.lerp(_n,ease((t-.6-CLIMB)/.5)*.8);P.up.copy(tree.n)}
      snapshot(P,kept)
    }
    shown(a,dt)
  }
  /** pick a climbing tree and a clear place at its foot, and set off for it */
  function headUp(a,reach){
    let best=null
    for(const tree of a.home){
      if(gap(tree.n,a.n)>reach+.4)continue
      const again=tree.group===a.last?1.1:0 // rather somewhere new
      for(const s of flyers.spots(tree)){const d=gap(s.n,a.n);if(d<reach&&(!best||d+again<best.d)&&a.canLand(s.n))best={tree,foot:s,d:d+again,far:d}}
    }
    if(!best)return false
    const route=best.far<.03?[]:navRoute(a.n,best.foot.n,pet);if(best.far>=.03&&!route.length)return false
    a.route=route;a.aim=best;a.ascending=true;a.rest=0;a.partner=a.focus=null;return true
  }
  function update(dt,player,day,sky,period,free=true,taken=null){
    ledger=taken
    can.update(dt)
    const weather=forestWeather(sky)
    if(weather==='quiet'){hide();return}
    const sleep=weather==='sleep'||period==='night'
    const cover=sleep||weather==='shelter'
    dt=Math.min(dt,.06)
    if(seenDay!==day){hide();seenDay=day;elapsed=0}
    if(sheltered!==cover){hide();sheltered=cover}
    elapsed+=dt;quiet-=dt
    if(!sheltered&&meeting.length>=5&&gatheringDay(day)&&period==='evening'&&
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
      if(!a.active)settle(a)
      const outing=director&&!rare&&!gather&&!sheltered&&day%3===2&&a.i===Math.floor(day/3)%4&&clearings.length
        ?clearings[Math.floor(day/3)%clearings.length]:null
      const territory=guardian?roots:visitingEast?east:outing||a.points
      let home=territory[(day+3*a.i+phase*(a.i+2)+territory.length*4)%territory.length]
      if(visitingEast&&!a.active&&shy?.active){
        const nearby=east.find(n=>gap(n,shy.n)>.26&&gap(n,shy.n)<.65&&!legBlocked(n,shy.n,{who:'pet',grow:.11}))
        if(nearby)home=nearby
      }
      const dusk=!rare&&!outing&&period==='evening'&&a.climb&&!gather
      const target=sheltered||dusk?a.climb.base:gather&&meeting[a.i]||home // no room for the newest two: they carry on nearby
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
        // Seven in ten are first seen up in their trees, and in the rest of the wood all of them are. They turn up at
        // the edge of her view when they can
        const away=!target||gap(player.n,target)>3.25
        const high=can.trees.length&&!sheltered&&!gather&&!outing&&!guardian&&!visitingEast&&(rare?day%14===11:away||(day*7+a.i*3+(phase+1)*4)%10<7)
          ?can.trees.filter(t=>gap(player.n,t.n)<3.25&&(rare||!lives(a,t.group,day,phase)?a.own.home.includes(t):true)):null
        if(high)high.sort((p,q)=>(gap(player.n,q.n)>1.9)-(gap(player.n,p.n)>1.9)||(p.i*5+a.i*3+a.slot)%11-(q.i*5+a.i*3+a.slot)%11)
        if(!high?.length&&(!target||gap(player.n,target)>3.25||!clear(target,.13)||!actors.available(target,a.r,a)))continue
        a.model??=rare?silver(day,sky):forestMonkey('capuchin')
        if(!a.model)continue
        if(!a.model.root.parent)group.add(a.model.root)
        a.player=player.n;a.range=gap(player.n,high?.length?high[0].n:target);a.gather=gather;a.slot=day+a.i;a.clock=a.i*1.73
        a.guardian=guardian;a.reply=0;a.trust=familiarity(ledger,a.i);a.over=a.gone=null;a.gait.mode=null;a.model.reset()
        a.ground=groundSpell(a.i,((day*5+a.i*3)%8)/8)
        const perch=high?.find(t=>flyers.spawn(a,t));if(perch){settle(a,perch);a.n.copy(perch.n).normalize()}else{
          if(!target||!clear(target,.13)||!actors.available(target,a.r,a))continue
          a.n.copy(target)
          a.f.copy(territory[(territory.indexOf(home)+1)%territory.length]).projectOnPlane(a.n).normalize()
          perform(a,gather?(rare?'contemplate':'look'):period==='morning'?'stretch':rare?'listen':'look',null,2+a.i*.37)
        }
        a.active=a.model.root.visible=true
      }
      const range=gap(player.n,a.n)
      if(range>4.1){stop(a);continue}
      a.player=player.n;a.range=range;a.model.far(range>1.5)
      a.clock+=dt;a.cd=Math.max(0,a.cd-dt)
      if(sheltered){
        a.rest=0;actors.place(a,a.n,a.r,clear);pose(a,dt,'nap',9+a.clock,1e4)
        continue
      }
      if(a.air){
        a.dusk=period==='evening';a.mayLand=!a.dusk||gather
        if(gather&&!rare)a.air.left=Math.min(a.air.left,0)
        if(flyers.update(a,dt))continue
        // down again, and looking about before anything else. Home is now wherever this is
        settle(a,can.trees.filter(t=>t.group===a.last).sort((p,q)=>gap(p.n,a.n)-gap(q.n,a.n))[0])
        a.ground=groundSpell(a.i,((a.slot*3+a.i)%8)/8);actors.place(a,a.n,a.r,clear)
        if(a.called&&approach(a,player.n,'eat',.34))a.arrival.called=true
        else perform(a,a.called?'eat':'look',player.n,a.called?undefined:1.6)
        a.called=false
      }
      if(a.bark>0){
        clingTo(a,dt,player,a.observing)
        a.bark=Math.max(0,a.bark-dt)
        if(!a.bark){a.gone=null;if(a.observing){departed=day;stop(a)}else perform(a,'peek')}
        continue
      }
      if(!a.social&&!a.partner)a.ground-=dt
      if(a.partner&&(!a.partner.active||a.partner.rest<=0)){a.partner=null;a.focus=null}
      if(a.arrival&&gap(a.n,a.arrival.goal)>1.55)perform(a,'look')
      if(a.focus&&!a.social&&gap(a.n,a.focus)>1.25){a.rest=0;a.focus=null}
      if(!rare&&!gather&&!outing&&range<.66-.065*a.trust&&player.move>.45&&(a.climb||a.home.length)&&!a.social&&!a.partner&&!a.cd&&!a.ascending&&(!a.climb||actors.available(a.climb.base,a.r,a))){
        // startled: up the nearest climbing tree if one is close, or its own refuge trunk
        a.arrival=a.focus=null;a.cd=14;a.rest=0
        globalThis.__tpAudio?.foley?.('monkey',a.n,a,()=>a.active&&a.cd>0)
        if(!headUp(a,1.5)&&a.climb){a.ascending=true;a.route=navRoute(a.n,a.climb.base,pet)}
      }
      if(outing&&range<.66-.065*a.trust&&player.move>.45&&!a.social&&!a.cd){
        const refuge=outing.find(q=>gap(q,player.n)>.94&&actors.available(q,a.r,a))
        if(refuge){a.cd=14;a.rest=0;a.route=navRoute(a.n,refuge,pet);a.dash=true}
      }
      if(!a.social&&!a.route.length)a.dash=false
      if(a.rest<=0&&!a.route.length){
        a.partner=null;a.focus=null
        a.slot++
        a.aim=null
        const settled=!outing&&!guardian&&!visitingEast&&!gather
        a.ascending=settled&&a.climb&&(dusk||(!a.home.length||rare)&&a.slot%4===2)&&actors.available(a.climb.base,a.r,a)
        if(settled&&!dusk&&a.ground<=0&&headUp(a,3.2)){}else{
        const stride=sky.kind==='cloudy'?3:5
        const next=gather||dusk?target:a.ascending?a.climb.base:territory[(day+a.i*3+stride*a.slot)%territory.length]
        if(gap(a.n,next)>.14&&clear(next,.12)&&actors.available(next,a.r,a)){
          a.route=navRoute(a.n,next,pet)
        }else {a.ascending=false;perform(a,dusk?'nap':gather?'contemplate':monkeyDay(a.i,a.slot))}
        }
      }
      let moving=false
      if(a.route.length){
        const next=a.route[0],before=a.travel
        const running=!rare&&(a.dash||(a.i===1&&a.slot%3===1)||(a.ascending&&(a.cd>0||a.aim&&a.i!==6)))
        const ok=walk(a,next,dt,(running?.6:.25)*pace(a.i))
        // A tree correction can move the final step back into a resting neighbour.
        if(pushOut(a.n,pet))actors.place(a,a.n,a.r,clear)
        moving=a.travel>before
        if(!ok){
          if(gap(a.n,next)<.034)a.route.shift()
          else a.route.length=0
          if(!a.route.length){
            if(a.aim){if(gap(a.n,a.aim.foot.n)<.045&&flyers.enter(a,a.aim.tree,a.aim.foot)){actors.remove(a);a.ascending=false;a.aim=null;continue}a.aim=null;a.ground=9;perform(a,'look')}
            else if(a.arrival&&gap(a.n,a.arrival.goal)<.68)perform(a,a.arrival.action,a.arrival.goal,a.social?6:undefined)
            else if(a.ascending&&gap(a.n,a.climb.base)<.03){
              a.gone=null
              a.bark=a.observing?8:BARK
            }
            else {
              a.observing=false
              perform(a,dusk?'nap':sky.kind==='cloudy'&&a.slot%4===1?'listen':guardian?'contemplate':period==='evening'&&a.slot%3===0?'yawn':
              period==='morning'&&a.slot%3===0?'forage':period==='day'&&a.slot%7===0?'nap':monkeyDay(a.i,a.slot))
            }
            a.ascending=false
          }
        }
        // on all fours for the whole way, also while it turns to face the next leg
        if(a.route.length){step(a,dt,a.travel-before,running?DASH:WALK);if(!moving)actors.place(a,a.n,a.r,clear);continue}
      }
      {
        if(a.rest>0){
          if(a.focus)turn(a.n,a.f,a.focus,dt)
          else if(range<.77&&free&&a.action!=='nap')turn(a.n,a.f,player.n,dt)
          if(a.reply>0){a.reply-=dt;pose(a,dt,'listen',.5,9)}
          else if(a.action==='roll')tumble(a,dt)
          else pose(a,dt,a.action,a.total-a.rest,a.total)
          a.rest=Math.max(0,a.rest-dt)
        }else pose(a,dt,'idle',1+a.clock%8,9)
        actors.place(a,a.n,a.r,clear)
      }
    }
    if(!director&&free&&quiet<=0)for(const a of monkeys){
      if(!a.active||a.air||a.cd||a.bark||!a.rest||a.partner||a.action==='eat'||a.action==='nap')continue
      const b=monkeys.find(o=>o!==a&&o.active&&!o.air&&o.rest>0&&!o.cd&&!o.partner&&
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
  return {group,monkeys,canopy:can,flyers,grounds,hide,dispose(){hide();can.dispose()},update,greet,dog,takePip,observe,leaveLeaf,partnerCue,release,approach,
    get pip(){return lastPip},get gathering(){return reunion>0}}

}
