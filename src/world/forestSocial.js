import {gap,clear} from '../meadow/animalVisits.js'
import {actors,legBlocked} from './blockers.js'

const visible=a=>a.active??a.model?.visible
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
    const cast=name==='chirp'?birds:name==='friend'?rabbits:name==='duel'&&squirrel?[squirrel]:[]
    if(['chirp','friend'].includes(name)&&!cast.length)continue
    // A morning response uses the existing travelling songbird. Resident
    // birds keep their own trees even when those trees are far apart.
    const chorus=name==='chirp'&&period==='morning'
    list.push({name:chorus?'chorus':name,duration:times[name]||10,actors:cast,valid:()=>choices.includes(name)})
  }
  if(!dry)return list
  const monkeys=family.monkeys.filter(a=>a.active&&a.rest>0&&!a.cd&&!a.bark&&!a.ascending&&
    !a.social&&a.action!=='nap'&&a.action!=='eat'&&near(p,a.n,2.45))
  function add(name,cast,actions={},props={}){
    const {duration=5,check,begin,done,npc,dog}=props
    const silver=cast.some(a=>a.i===4&&a.active)
    if(silver&&(kind!=='rare'||taken['silver-visit']===day))return
    const stage=npc?.st.forestAct
    const event={name,duration,...props,actors:[...cast,...(npc?[npc]:[]),...(dog?[pip]:[])],
      valid:()=>cast.every(a=>visible(a)&&near(p,a.n,2.85))&&
        (!npc||resting(npc)&&npc.st.forestAct===stage&&near(p,npc.n,2.8))&&(!dog||family.pip===pip&&near(dog.n,pip,1.25))&&
        (!check||check()),
      start(){
        if(silver)taken['silver-visit']=day
        if(npc)npc.st.woodCue=event
        for(const a of cast)if(actions[a.i]&&a.active)family.partnerCue(a,...actions[a.i],duration+.1)
        begin?.()
      },
      end(){
        if(npc)delete npc.st.woodCue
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
        solo('moonleaf','leaf',null,{duration:7})
        solo('observer',a.guardian?'contemplate':'listen',p,{duration:8})
      }else{
        solo('mischief','leaf',null)
        solo('passenger','listen',null,{duration:6})
      }
      for(const b of monkeys){
        if(b.i>=a.i||!near(a.n,b.n,1.05)||!unobstructed(a.n,b.n))continue
        add('groom',[a,b],{[a.i]:['groom',b.n],[b.i]:['scratch',a.n]})
        if(silver)continue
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
      if(squirrel&&near(a.n,squirrel.n,1.6))solo('acorn','forage',squirrel.n,{check:()=>life.visit===squirrel,duration:3})
      for(const b of rabbits)if(near(a.n,b.n,1.2)&&unobstructed(a.n,b.n))
        add('curious',[a,b],{[a.i]:['peek',b.n]},{begin(){b.watch=a.n},done(){b.watch=null}})
      if(still&&near(a.n,p,1.25)){
        if(player.marketSeat?.forest)solo('company','contemplate',p,{duration:7,check:()=>!!player.marketSeat?.forest})
        else if(a.trust>=2)solo('hello','wave',p,{begin(){family.approach(a,p,'wave')},check:()=>player.move<.1})
        else solo('imitate','copycat',p,{check:()=>player.move<.1})
      }
    }
    if((cross||silver)&&pip&&near(pip,a.n,.92)&&unobstructed(a.n,pip)){
      const play=!silver&&a.i%2
      solo(silver?'quiet':play?'bow':'standoff',silver?'listen':play?'forage':'peek',pip,{dog:a})
    }
    for(const npc of npcs)if(resting(npc)&&near(npc.n,a.n,1.45)){
      if(cross&&['toddler','big sister'].includes(npc.key)&&['acorn','bug','flowers','carving'].includes(npc.st.forestAct))
        solo('copycat','copycat',npc.n,{npc,target:a.n})
      if((cross&&npc.key==='scholar')||(silver&&npc.key==='grandpa'))
        solo(silver?'meditate':'sketch','contemplate',npc.n,{npc,target:a.n,duration:8})
    }
  }
  if(local){
    for(const a of rabbits)
      add('zoom',[a],{},{duration:4,begin(){a.zoom=true},done(){a.zoom=false}})
    add('wind',[],{},{duration:7,anchor:p.clone()})
  }
  if(cross){
    for(const npc of npcs)if(resting(npc)&&near(p,npc.n,2.4)){
      if(['admire','watchInsects','showInsect','lens','bug'].includes(npc.st.forestAct))
        add('basket',[],{},{npc,wing:npc.n})
      if(npc.key==='old lady'&&['gather','lens'].includes(npc.st.forestAct)&&squirrel&&near(npc.n,squirrel.n,2.25))
        add('notice',[],{},{npc,target:squirrel.n,check:()=>life.visit===squirrel})
    }
    if(squirrel)for(const bird of birds)if(near(bird.n,squirrel.n,1.8))
      add('call',[bird],{},{target:squirrel.n,check:()=>life.visit===squirrel})
    if(pip){
      for(const a of rabbits)if(near(pip,a.n,.83)&&unobstructed(pip,a.n))
        add('sniff',[a],{},{dog:a,duration:3,begin(){a.watch=pip},done(){a.watch=null}})
      const nose={n:p}
      add('sneeze',[],{},{dog:nose,wing:pip,duration:3})
      if(life.visit&&near(pip,life.visit.site.base,1.1)){
        const tree=life.visit.site.tree
        add('scent',[],{},{dog:{n:life.visit.site.base},duration:3,target:tree.n})
      }
    }
  }
  if(kind==='rare')add('trail',[],{},{duration:8,wing:p.clone()})
  return list
}
