// One action owns both arms. Shop time is local to the current visit.
export function atShop(work,other,player,radius){
 if(!player)return false
 const d=player.distanceToSquared(work.n)
 // The shared edge of the two greeting areas belongs to one counter only.
 return d<radius*radius && d<player.distanceToSquared(other.n)
}
const tasks={
 mio:{
  open:['ice','arrange','wipe'],morning:['weigh','arrange','call','present','ice'],
  noon:['present','call','weigh','arrange','ice','rest'],
  late:['wipe','arrange','ice','present','rest'],sunset:['rest','wipe','arrange'],close:['pack','wipe']
 },
 nagi:{
  open:['sort','rod','wind'],morning:['rod','wind','tie','cap','sort'],
  noon:['float','wind','rod','tie','polish','rest'],
  late:['sort','polish','cap','tie','rest'],sunset:['rest','wind','float'],close:['pack','sort']
 }
}
export function shopPeriod(key,per,f){
 if(per==='morning')return f<(key==='mio'?.21:.16)?'open':'morning'
 if(per==='evening')return f>(key==='mio'?.34:.55)?'close':'sunset'
 return f<.28?'morning':f<.64?'noon':'late'
}
function choose(state,key,period,day){
 const choices=tasks[key][period]
 if(!state.bag?.length||state.period!==period||state.day!==day){
   state.bag=choices.slice()
   state.period=period
   state.day=day
   state.seed??=(day+13)*(key==='mio'?213:503)
 }
 state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0
 let i=state.seed%state.bag.length
 if(state.bag[i]===state.previous&&state.bag.length>1)i=(i+1)%state.bag.length
 return state.previous=state.bag.splice(i,1)[0]
}
export function shopStep(state,key,now,period,day,guest,weather,peer,shoo){
 const fish=key==='mio'
 const start=(name,length)=>{state.action=name;state.start=now;state.length=length;state.peerReturn=false}
 // Put held stock back before waving. Finish the current return arc
 // quickly on a customer change, without teleporting the item across the tray.
 if(shoo>=1.9&&guest!==(state.guest??null)&&state.action&&state.action!=='shoo'&&state.u>.08&&state.u<.98){
   if(!state.returning){
     state.returning=true
     state.length=1.04
     state.start=now-Math.max(state.u,1-state.u)*state.length
   }
   state.u=Math.min(1,(now-state.start)/state.length)
   if(state.u<.98)return state
 }
 state.returning=false
 if(guest!==(state.guest??null)){
   state.arrival=now
   state.guest=guest
   state.demo=false
   state.served=false
   start(guest?'welcome':'bye',2)
 }
 if(shoo>=0&&shoo<1.9){
   state.action='shoo';state.start=now-shoo;state.length=1.9
 }else if(!state.action||now-state.start>=state.length||now<state.start){
   if(guest&&!state.served){
     state.served=true
     start('point',2.2)
     state.demo=true
   }else if(guest&&state.demo){
     state.demo=false
     start(fish?(guest==='fisherman'?'weigh':'present'):guest==='fisherman'?'polish':guest==='angler'?'rod':'float',5)
   }else if(guest&&now-state.arrival<16){
     start('talk',3)
   }else if(weather&&now-(state.lastWeather??-50)>35){
     state.lastWeather=now
     start(weather,4)
   }else{
     start(choose(state,key,period,day),fish?5.8:6.45)
   }
 }
 // A shared clock lets the two sellers turn in sequence across the aisle.
 if(!guest&&peer&&period!=='close'&&shoo>=1.9){
   const offset=(now+day*31)%109-52-(fish?0:.72)
   if(offset>=0&&offset<.65&&state.action!=='neighbour'){
     if(state.u>.12&&state.u<.92&&!state.peerReturn){
       state.peerReturn=true
       state.length=.76
       state.start=now-Math.max(state.u,1-state.u)*state.length
     }else if(!state.peerReturn || state.u>=.92)start('neighbour',3.5)
   }
 }
 state.elapsed=now-state.start
 state.u=Math.min(1,state.elapsed/state.length)
 return state
}
