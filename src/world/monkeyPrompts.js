import {ACT,POSES,startAct} from '../act.js'
import {G,count,take,emit} from '../game/store.js'
import {NEAR} from '../game/near.js'
import {TALK} from '../talk/state.js'
import {place,R} from '../world.js'

export function registerMonkeyPrompts(family,atPlanet){
  function offer({P,consider}){
    if(ACT.kind||TALK.open||P.h>.04||P.marketSeat||P.rowing||P.sailing||P.moveTrolley||G.ui.lock||window.__bike?.shown?.()||window.__scRide?.riding)return
    for(const a of family.monkeys){
      if(!a.active||a.cd||a.social||a.partner||(a.air?!a.air.name:!a.rest))continue
      const d=P.n.distanceTo(a.n)*R
      // up on a bough she calls to it from below: only one that knows her, or a bold one, comes down for fruit
      const far=a.air?.95:.67,tempted=!a.air||a.trust>0||[0,1,5].includes(a.i)
      if(d>far||P.fwd.dot(a.n)<0)continue
      const pos=a.air?a.pos.clone():place(a.n).pos
      const returnable=()=>!a.air&&count('monkey_cache')>0&&!G.s.satchel.favourites.includes('monkey_cache')&&G.fieldBook&&!G.fieldBook.known.has('badge')
      function action(feed,returning=false){
        return {kind:'ext',id:'monkey-'+a.i+(returning?'-return':feed?'-fruit':''),verb:returning?'Return lost charm':feed?'Offer a persimmon':'Wave to',
          name:feed||returning?'':a.i===4?'the silver monkey':'the capuchin',icon:returning?'monkey_cache':feed?'persimmon':'hand',
          at:atPlanet(pos,a.air?.02:.28),chip:true,act(){
            if((returning&&!returnable())||ACT.kind||TALK.open||G.ui.panel||P.marketSeat||(a.air?!a.air.name:!a.rest)||P.fwd.dot(a.n)<0||P.n.distanceTo(a.n)*R>far||(feed&&!count('persimmon'))||!family.greet(a,feed))return
            P.target=G.autoAct=null
            P.fwd.copy(a.n).projectOnPlane(P.n).normalize()
            P.face.copy(P.fwd)
            if(returning){take('monkey_cache');G.fieldBook.study('monkey_cache');emit()}
            if(feed){take('persimmon');emit()}
            startAct(feed?'feed':'monkeyWave',{dur:feed?1.4:2,sound:false})
          }}
      }
      const wave=action(false)
      if(returnable())wave.alt=action(false,true)
      else if(tempted&&count('persimmon'))wave.alt=action(true)
      consider(wave,d,far)
    }
  }
  POSES.monkeyWave=(B,mix,st)=>{
    mix(B.upR,'x',-1.9);mix(B.upR,'z',.38)
    mix(B.foR,'x',-.68);mix(B.foR,'z',.42*Math.sin(st.actT*9))
  }
  NEAR.add(offer)
  return ()=>{NEAR.delete(offer);delete POSES.monkeyWave}
}
