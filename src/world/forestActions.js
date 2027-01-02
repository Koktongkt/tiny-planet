import {registerMonkeyPrompts} from './monkeyPrompts.js'
import {ACT,POSES,startAct} from '../act.js'
import {G,add,count,take,toast,emit,available,markTaken} from '../game/store.js'
import {ITEMS} from '../game/items.js'
import {NEAR} from '../game/near.js'
import {atPlanet} from '../game/prompt/anchors.js'
import {TALK} from '../talk/state.js'
import {place,R} from '../world.js'
import {planting,basin} from './forestLayout.js'
import {caps,beds,counter,requestFor,pendingRemedy} from './forestStops.js'

function crouch(B,mix,st,t,w){
  B.root.position.y-=.054*w
  for(const k of ['L','R']){
    mix(B['th'+k],'x',-1.14)
    mix(B['sh'+k+'n'],'x',1.87)
    mix(B['ft'+k],'x',-.73)
  }
  mix(B.chest,'x',.47)
  mix(B.head,'x',.31)
  mix(B.upR,'x',st.act==='pluck' ? -.68 : -.27)
  mix(B.foR,'x',-.41-.2*Math.sin(4*st.actT))
}
function trace(B,mix,st){
  mix(B.chest,'x',.19)
  mix(B.head,'x',-.26)
  mix(B.upR,'x',-1.54+.21*Math.cos(st.actT*3))
  mix(B.upR,'z',.32*Math.sin(st.actT*3))
  mix(B.foR,'x',-.55)
}
const sites=[planting.n,basin.n,...caps,...beds.map(b=>b.n),counter]
const positions=sites.map(n=>place(n).pos)
function offer({P,consider,night,focus}){
  if(P.n.distanceToSquared(basin.n)>.95||ACT.kind||P.marketSeat||P.h>.04||P.rowing||P.sailing||P.moveTrolley||TALK.open||G.ui.lock||window.__bike?.shown?.()||window.__scRide?.riding)return
  function show(i,verb,name,reach,kind,done,item){
    const pos=positions[i],d=P.n.distanceTo(sites[i])*R
    if(item&&(focus?.item===item||focus?.item==='remedy'))focus.offer(pos)
    if(d>reach)return
    const radius=i===1?.46:i===0?.22:0
    consider({kind:'ext',id:'wood-'+i,verb,name,icon:item||{Trace:'hand',Read:'note',Leave:'gift'}[verb]||'look',at:atPlanet(pos.clone(),i===0?.51:.21),act(){
      if(ACT.kind||P.marketSeat)return
      P.target=G.autoAct=null
      if(d>.012){
        P.fwd.copy(pos).projectOnPlane(P.n).normalize()
        P.face.copy(P.fwd)
      }
      if(item)return G.gatherAt(item,pos,done)
      startAct(kind,{dur:2.65,sound:false})
      done?.()
    }},Math.max(0,d-radius),reach-radius)
  }
  show(0,'Trace','the Planting Stones',.68,'woodTrace',()=>window.__tpAudio?.fx?.('planting_stones',{source:planting.n,range:3.5}))
  show(1,'Look into','the Rain Basin',.86,'woodStudy',()=>window.__tpAudio?.fx?.('rain_basin',{source:basin.n,range:3.5}))
  if(night)caps.forEach((_,j)=>show(2+j,'Admire','the glowing mushrooms',.39,'woodStudy'))
  const start=2+caps.length
  beds.forEach(({id},j)=>{
    if(available(id))show(start+j,'Gather',ITEMS[id].name,.29,'pluck',()=>{
      if(available(id)){markTaken(id);add(id,1,'pickup');G.fieldHarvest?.('remedy')}
    },id)
  })
  const id=requestFor(G.s.day)
  if(!id||!available('ume-bench')||pendingRemedy(G.s.taken)||night)return
  const name=ITEMS[id].name
  show(start+beds.length,count(id)?'Leave':'Read',count(id)?name+' for Ume':"Ume’s note",.41,'woodTrace',()=>{
    if(!count(id))return toast('Could you leave one '+name+' at my workbench? — Ume',id)
    if(!available('ume-bench'))return
    take(id);markTaken('ume-bench')
    emit()
  })
}
export function registerForest(){
  Object.assign(POSES,{woodTrace:trace,woodStudy:crouch,pluck:crouch})
  NEAR.add(offer)
  return ()=>{NEAR.delete(offer);delete POSES.woodTrace;delete POSES.woodStudy;delete POSES.pluck}
}

export const monkeyPrompts=family=>registerMonkeyPrompts(family,atPlanet)
