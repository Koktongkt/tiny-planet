import {gap,clear,offset,sideOf} from '../meadow/animalVisits.js'
import {actors,legBlocked} from './blockers.js'

const visible=a=>a.active??a.model?.visible??a.group?.visible
const near=(a,b,r)=>gap(a,b)<r
const unobstructed=(a,b)=>!legBlocked(a,b,{who:'pet',grow:.08})
const resting=n=>n.ready&&n.n&&!n.st.forestHidden&&n.st.forestAct&&!n.w.talking&&n.st.move<.1
const times={duel:3.4,hand:6,chirp:8,friend:14}
const special=['memory','roots','basin','flowers','wander','sleep','golden','fireflies']
const shared=['friend','watch','hand']

// Resolve partners only at an opportunity. No off-screen invitations or
// reservations on another traveller's itinerary.
export function offers(kind,{family,life,player,day,taken,period,npcs,choices,pip,still,dry}){
  const list=[],p=player.n
  const local=kind==='local',cross=kind==='cross'
  const visitors=life.visitors.filter(v=>v.a.model.visible&&!v.flying&&near(v.a.n,p,2.6))
  const rabbits=visitors.filter(v=>v.a.rabbit).map(v=>v.a)
  const birds=visitors.filter(v=>!v.a.rabbit&&v.a.perched).map(v=>v.a)
  const squirrel=life.visit?.state==='eat'?life.visit:null
  for(const name of choices){
    const tier=special.includes(name)?'rare':shared.includes(name)?'cross':'local'
    if(kind!==tier)continue
    const paired=name==='chirp'||name==='friend'
    const partner=paired&&life.closest(p,name==='friend')?.a
    const cast=partner?[partner]:name==='duel'&&squirrel?[squirrel]:[]
    if(paired&&!partner)continue
    // A morning response uses the existing travelling songbird. Resident
    // birds keep their own trees even when those trees are far apart.
    const chorus=name==='chirp'&&period==='morning'
    list.push({name:chorus?'chorus':name,duration:times[name]||10,actors:cast,valid:()=>choices.includes(name)&&(!paired||life.closest(p,name==='friend')?.a===partner)})
  }
  if(!dry)return list
  const monkeys=family.monkeys.filter(a=>a.active&&!a.air&&a.rest>0&&!a.cd&&!a.bark&&!a.ascending&&
    !a.social&&a.action!=='nap'&&a.action!=='eat'&&near(p,a.n,2.45))
  function add(name,cast,actions={},props={}){
    const {duration=5,check,begin,done,npc,dog}=props
    const silver=cast.some(a=>a.i===4&&a.active)
    if(silver&&(kind!=='rare'||taken['silver-visit']===day))return
    const stage=npc?.st.forestAct
    const event={name,duration,...props,actors:[...cast,...(props.sister?[props.sister]:[]),...(npc?[npc]:[]),...(dog?[pip]:[])],
      valid:()=>cast.every(a=>visible(a)&&near(p,a.n,2.85))&&
        (!npc||resting(npc)&&npc.st.forestAct===stage&&near(p,npc.n,2.8))&&(!dog||family.pip===pip&&near(dog.n,pip,1.25))&&
        (!props.sister||resting(props.sister)&&near(props.sister.n,npc.n,1.2))&&
        (!check||check()),
      start(){
        if(silver)taken['silver-visit']=day
        if(npc)npc.st.woodCue=event
        if(props.sister)props.sister.st.woodCue=event
        for(const a of cast)if(actions[a.i]&&a.active)family.partnerCue(a,...actions[a.i],duration+.1)
        begin?.()
      },
      end(){
        if(npc)delete npc.st.woodCue
        if(props.sister)delete props.sister.st.woodCue
        for(const a of cast)if(a.social)family.release(a)
        done?.()
      }}
    list.push(event)
  }
  for(const a of monkeys){
    const silver=a.i===4
    if(silver!==(kind==='rare'))continue
    const solo=(name,action,target,props)=>add(name,[a],{[a.i]:[action,target]},{monkey:a,...props})
    if(local||silver){
      if(silver){
        solo('silverGroom','groom',null,{duration:6})
        solo('moonleaf','moonleaf',null,{duration:7,step(u){
          if(u>.97&&!this.placed){family.leaveLeaf(a);this.placed=true}
        }})
        if(a.guardian)solo('guardian','contemplate',null,{duration:9})
        else if(a.climb&&near(a.n,a.climb.base,.82)&&unobstructed(a.n,a.climb.base)&&actors.available(a.climb.base,a.r,a))
          solo('observer','listen',p,{duration:14,begin(){family.observe(a)},check:()=>!a.social||a.observing})
      }else{
        solo('mischief','mischief',null)
        solo('passenger','listen',null,{duration:6})
      }
      for(const b of monkeys){
        if(b.i>=a.i||!near(a.n,b.n,1.05)||!unobstructed(a.n,b.n))continue
        if(silver){
          if(b.i===3)add('friendship',[a,b],{4:['companion',b.n],3:['friendship',a.n]},
            {duration:9,begin(){family.approach(b,a.n,'friendship',.238)}})
          continue
        }
        add('groom',[a,b],{[a.i]:['groom',b.n],[b.i]:['scratch',a.n]})
        add('picnic',[a,b],{[a.i]:['eat',b.n],[b.i]:['eat',a.n]},{duration:6})
        const goal=a.points.find(q=>near(q,a.n,1.35)&&gap(q,a.n)>.65&&gap(q,b.n)>gap(a.n,b.n)+.45&&
          clear(q,.13)&&actors.available(q,a.r,a)&&unobstructed(a.n,q))
        if(goal){
          const origin=a.n.clone()
          add('chase',[a,b],{[a.i]:['look',goal],[b.i]:['look',a.n]},{duration:3,
            begin(){a.dash=true;a.rest=0;a.route=[goal]},
            step(u){if(u>.24&&!b.dash&&actors.available(origin,b.r,b)){b.dash=true;b.rest=0;b.route=[origin]}},
            done(){a.dash=b.dash=false}})
        }
      }
    }
    if(cross){
      solo('flutter','catch',null,{wing:a.n})
      if(a.action==='forage'||a.action==='scratch')
        solo('distraction','distracted',null,{wing:a.n,duration:3.5})
      if(squirrel&&near(a.n,squirrel.n,1.6))solo('acorn','acorn',squirrel.n,{check:()=>life.visit===squirrel,duration:3})
      for(const b of rabbits)if(near(a.n,b.n,1.2)&&unobstructed(a.n,b.n))
        add('curious',[a,b],{[a.i]:['peek',b.n]},{begin(){b.watch=a.n},done(){b.watch=null}})
      if(still&&near(a.n,p,1.25)){
        if(player.marketSeat?.forest)solo('company','companion',p,{duration:a.trust===3?11:7,
          begin(){if(a.trust>=2)family.approach(a,p,'companion',.43)},check:()=>!!player.marketSeat?.forest})
        else if(a.trust>=2)solo('hello','wave',p,{duration:a.trust===3?7:5,begin(){family.approach(a,p,'wave',a.trust===3?.32:.46)},check:()=>player.move<.1})
        else if(a.trust===1||a.i===0)solo('visitor','peek',p,{
          begin(){family.approach(a,p,'peek',.58)},check:()=>player.move<.1})
      }
    }
    if((cross||silver)&&pip&&near(pip,a.n,.92)&&unobstructed(a.n,pip)){
      const play=!silver&&a.i%2
      solo(silver?'quiet':play?'bow':'standoff',silver?'listen':play?'bow':'peek',pip,{dog:a})
    }
    for(const npc of npcs)if(resting(npc)){
      if(npc.key==='scholar'&&npc.st.forestAct==='fieldNotes'&&(cross||silver)&&near(npc.n,a.n,2.38))
        solo('sketch','listen',npc.n,{npc,target:a.n,duration:8})
      if(!near(npc.n,a.n,1.45))continue
      if(cross&&npc.key==='toddler'&&['acorn','bug'].includes(npc.st.forestAct)){
        const sister=npcs.find(s=>s.key==='big sister'&&resting(s)&&near(npc.n,s.n,1.2))
        solo('copycat','copycat',npc.n,{npc,sister,target:a.n})
      }
      if(silver&&npc.key==='grandpa')solo('meditate','companion',npc.n,{npc,target:a.n,duration:8})
    }
  }
  if(local){
    for(const a of rabbits)
      add('zoom',[a],{},{duration:4,begin(){a.zoom=true},done(){a.zoom=false}})
    const watcher=monkeys.find(a=>a.i!==4)
    add('wind',[watcher,rabbits[0],birds[0]].filter(Boolean),watcher?{[watcher.i]:['gust',null]}:{},{duration:7,anchor:p.clone(),monkey:watcher})
    const visit=life.visit
    if(visit&&['watch','sniff','bound'].includes(visit.state))
      add('fallingAcorn',[visit],{},{duration:2.6,check:()=>life.visit===visit,begin(){visit.dropping=true},done(){visit.dropping=false}})
  }
  if(cross){
    for(const npc of npcs)if(resting(npc)&&near(p,npc.n,2.4)){
      if(npc.key==='basket girl'&&npc.st.forestAct==='admire'&&npc.st.flowerBasket?.visible)
        add('basket',[],{},{npc,wing:npc.n,anchor:npc.st.flowerBasket})
      if(npc.key==='cap boy'&&['watchInsects','showInsect'].includes(npc.st.forestAct))
        add('insects',[],{},{npc,wing:npc.n})
      if(npc.key==='cap boy'||npc.key==='grandpa')for(const bunny of rabbits){
        if(!near(bunny.n,npc.n,1.55))continue
        add(npc.key==='grandpa'?'elderRabbit':'rabbitStudy',[bunny],{},
          {npc,target:bunny.n,duration:6,begin(){bunny.watch=npc.n},done(){bunny.watch=null}})
      }
      if(npc.key==='old lady'&&['gather','lens'].includes(npc.st.forestAct)&&squirrel&&near(npc.n,squirrel.n,2.25))
        add('notice',[squirrel],{},{npc,target:squirrel.n,check:()=>life.visit===squirrel,begin(){squirrel.noticed=true},done(){squirrel.noticed=false}})
    }
    if(squirrel)for(const bird of birds)if(near(bird.n,squirrel.n,1.8))
      add('call',[bird,squirrel],{},{target:squirrel.n,check:()=>life.visit===squirrel,begin(){squirrel.listening=true},done(){squirrel.listening=false}})
    if(pip){
      for(const a of rabbits)if(near(pip,a.n,.83)&&unobstructed(pip,a.n))
        add('sniff',[a],{},{dog:a,duration:3,begin(){a.watch=pip},done(){a.watch=null}})
      const nose={n:p}
      add('sneeze',[],{},{dog:nose,wing:pip,duration:3})
      if(life.visit&&near(pip,life.visit.site.base,1.1)){
        const tree=life.visit.site.tree
        const site=life.visit.site
        const trail=[site.end,site.base].map(n=>offset(n,sideOf(n,site.dir),.25))
        if(trail.every(q=>clear(q,.14)&&actors.available(q,.13))&&unobstructed(pip,trail[0])&&unobstructed(...trail))
          add('scent',[],{},{dog:{n:site.base},duration:5,target:tree.n,trail})
        if(['climb','escape','reverse','descend'].includes(life.visit.state))
          add('surprise',[],{},{dog:{n:tree.n},duration:2.4})
      }
    }
  }
  if(kind==='rare')add('trail',[],{},{duration:8,wing:p.clone()})
  return list
}
