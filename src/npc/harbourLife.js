// The harbour shares the town's walkers, fish handoff and fishing gear.
// Stops are stable objects: changing a gesture must never restart navigation.
import {R,dir,pathDir} from '../world.js'
import {east,west,stalls,boats,cottages,overlook,marketBench,beacon,coastGarden,harbourPath,crossing,deckLevel} from '../world/harbourPlan.js'
import {entranceRoad,SLOTS} from '../world/square.js'
import {landing,forward as dockForward} from '../world/lakeRide.js'
import {TRAIN} from '../world/village.js'
import {railDir,TRESTLE} from '../world/railway.js'
const e=east.at,w=west.at
const sea=dir(-1.08,1.56),track=railDir(TRESTLE?.lonC??1.5)
const net=coastGarden[1].n
const stop=(n,at,stage,extra)=>({n,at,stage,act:'look',...extra})
const home=(n,i)=>stop(n,cottages[i].n,'indoors',{indoors:true})
const chair=(seat,x=0)=>stop(seat.n.clone().addScaledVector(seat.n.clone().cross(seat.fwd),x/R).normalize(),
 seat.n.clone().addScaledVector(seat.fwd,1/R).normalize(),'rest',{act:'sit',bench:seat.n})
const pair=(a,b,one,two)=>[stop(a,b,one,{partner:two}),stop(b,a,two,{partner:one})]
const [give,receive]=pair(e(.20,-.22),e(.20,.06),'catchExchange','catchExchange')
give.exchange=receive.exchange=true
const [mend,hold]=[stop(e(-1.55,.81),net,'mendNet',{partner:'holdNet'}),stop(e(-1.55,1.21),net,'holdNet',{partner:'mendNet'})]
const [lunch,offer]=pair(e(1.20,-.13),e(1.18,.13),'lunch','offerLunch')
const [lesson,tryKnot]=pair(w(.25,-.19),w(.28,.18),'knotLesson','tryKnot')
const [admire,show]=pair(w(.29,.19),w(.27,-.19),'admireShell','showShell')
const [remind,listen]=pair(e(-.66,-.15),e(-.66,.17),'remind','listen')
// Merchants stand on the shore side of the counters, facing the boats.
const supply=stop(e(-.56,1.29),stalls[0].n,'tackleShop')
const seafood=stop(e(.68,1.206),stalls[1].n,'fishShop')
export const merchants=[
 {key:'nagi',rig:'Nagi',height:.578,work:supply,door:home(e(-.123,1.715),2)},
 {key:'mio',rig:'Mio',height:.57,work:seafood,door:home(e(.567,1.82),2)}
]
const [tease,shrug]=pair(e(.46,.17),e(.43,-.165),'tease','shrug')
const [teach,learn]=pair(e(-1.55,1.20),e(-1.56,.81),'teach','learn')
const [watchSkip,skipTogether]=[stop(w(.36,-.18),sea,'watchSkip'),stop(w(.51,.16),sea,'skip')]

export const stops={
 give,receive,mend,soloMend:stop(mend.n,net,'mendNet'),hold,lunch,offer,lesson,tryKnot,admire,show,remind,listen,tease,shrug,teach,learn,watchSkip,skipTogether,
 depart:stop(e(1.17,-.245),boats[1].n,'embark'),
 moor:stop(e(1.295,-.28),e(1.53,-.28),'moor'),
 unload:stop(e(.78,-.27),boats[1].n,'unload'),
 sort:stop(e(1.39,.11),e(1.39,.43),'sort'),
 fish:stop(e(1.665,.065),e(2.94,.15),'fish',{act:'fish'}),
 snack:stop(e(1.20,-.13),sea,'snack',{act:'eat'}),
 stretch:stop(e(.13,-.16),sea,'stretch',{act:'stretch'}),
 horizon:stop(e(1.63,.075),sea,'horizon'),
 inspect:stop(e(.71,.30),stalls[1].n,'inspectCatch'),
 counter:stop(e(.71,.30),stalls[1].n,'fishCounter',{act:'sell',harbour:true}),
 rinse:stop(e(1.26,.96),e(1.20,1.22),'wipe'),
 fix:stop(e(-1.56,1.2),net,'mendNet'),
 knots:stop(w(.48,.07),sea,'knot'),
 breeze:stop(w(.52,-.13),sea,'breeze'),
 supply,seafood,
 westCast:stop(w(.53,.085),w(1.72,.35),'seaCast',{act:'fish'}),
 eastCast:stop(e(1.665,.065),e(2.94,.15),'seaCast',{act:'fish'}),
 gear:stop(e(-.54,.18),stalls[0].n,'browse'),
 beam:stop(dir(-.864,1.303),beacon.n,'beacon'),
 sky:stop(w(.50,.15),sea,'stars'),
 sit:chair(overlook),coupleA:chair(marketBench,-.134),coupleB:chair(marketBench,.134),

 shell:stop(w(.45,.16),sea,'shell'),
 skip:stop(w(.50,.125),sea,'skip'),
 steer:stop(e(-.23,-.295),boats[0].n,'steer'),
 fetch:stop(e(.96,.127),e(1.01,.37),'fetch'),
 deliver:stop(e(-.385,.18),stalls[0].n,'deliver'),
 balance:stop(e(-.76,-.15),e(-.16,-.15),'balance'),
 train:stop(e(-.91,-.15),track,'train'),
 lookout:stop(w(-.27,-.14),track,'train'),
 gHome:home(e(.015,1.86),2),oHome:home(e(.31,1.85),2),
 mHome:home(dir(-.751,1.229),0),kHome:home(dir(-.781,1.055),1),
 dryG:stop(e(-.53,.275),stalls[0].n,'shelter'),
 dryO:stop(e(.63,.28),stalls[1].n,'shelter')
}
const s=stops
const tideHigh=a=>Math.cos(a)**2>.62
export const harbourKeys=new Set(['fisherman','fishwife','sailor girl','dock boy','angler',...merchants.map(m=>m.key)])
// Use the same four period boundaries as periodAt. Fraction is monotonic across noon.
export function fraction(a,per){
 const p=((a%(2*Math.PI))+2*Math.PI)%(2*Math.PI)
 if(per==='morning')return (p-4.3)/1.3
 if(per==='day')return ((p<1.25?p+2*Math.PI:p)-5.6)/(2*Math.PI+1.25-5.6)
 return per==='evening'?(p-1.25)/.7:(p-1.95)/2.35
}
// Null delegates to the existing town schedule. No second actor or independent timer.
export function harbourStop(key,per,day,a,rain){
 const f=fraction(a,per),g=key==='fisherman',o=key==='fishwife',m=key==='sailor girl'
 if(!harbourKeys.has(key))return null
 if(key==='angler'){
   if(per!=='day'||rain>.08)return null
   // Reserve the west boards before the knot lesson and the east tip
   // between Gonta's two casts. Leave a buffer for the walk off the pier.
   if(day%4===0 && f>=.015 && f<.225)return s.westCast
   if(day%4===2 && f>=.39 && f<.45)return s.gear
   if(day%4===2 && f>=.145 && f<.39)return s.eastCast
   return null
 }
 const merchant=merchants.find(v=>v.key===key)
 if(merchant){
   const closed=per==='night'||rain>.7||(per==='morning'&&f<(key==='mio'?.105:.045))||
     (per==='evening'&&f>(key==='mio'?.42:.63))
   return closed?merchant.door:merchant.work
 }
 if(per==='night' && f<.035 && day%3===0 && (g||o) && rain<.2)return g?s.coupleA:s.coupleB
 if(per==='night')return g?s.gHome:o?s.oHome:m?(day%2===0&&f<.12&&rain<.2?s.sky:s.mHome):s.kHome
 // Oharu always opens her square stall. Keep the existing third-evening delivery.
 if(o && (per==='day'||(per==='morning'&&f>=.54)))return null
 if(per==='evening' && day%3===1 && (g||o) && f<.97)return null
 if(rain>.24){
   if(rain>.7)return g?s.gHome:o?s.oHome:m?s.mHome:s.kHome
   return g?s.dryG:o?s.dryO:m?s.mHome:s.kHome
 }
 if(per==='morning'){
   if(g)return f<.06?s.moor:f<.12?s.unload:f<.23?s.give:f<.32?s.sort:f<.36?s.shrug:f<.48?s.sort:f<.75?s.soloMend:s.fish
   if(o)return f<.12?s.rinse:f<.23?s.receive:f<.32?s.counter:f<.36?s.tease:f<.405?s.rinse:f<.48?s.counter:s.fix
   if(m)return f<.18?s.mHome:f<.42?s.knots:f<.55?s.gear:f<.74?s.breeze:s.lookout
   return f<.25?s.kHome:f<.30?s.fetch:f<.355?s.deliver:f<.56?s.balance:f<.78?s.steer:s.train
 }
 if(per==='day'){
   // The delivery, Mina's visit and Jiro's return occupy different windows.
   if(g && f>=.31 && f<.34)return s.gear
   if(g && f>=.65 && f<.71)return s.inspect
   if(g)return f<.12?s.fish:f<.20?s.teach:f<.31?s.soloMend:f<.36?s.stretch:f<.43?s.snack:f<.61?s.fish:f<.72?s.sort:tideHigh(a)?s.moor:s.horizon
   if(m)return f<.11?(day%4===0?s.lookout:s.knots):f<.20?s.learn:f<.265?s.gear:f<.36?s.lesson:f<.49?s.sit:f<.56?s.admire:f<.64?s.watchSkip:f<.80?s.breeze:f<.87?s.remind:s.lookout
   return f<.11?s.fetch:f<.20?s.deliver:f<.265?s.train:f<.36?s.tryKnot:f<.49?(tideHigh(a)?s.train:s.shell):f<.56?s.show:f<.64?s.skipTogether:f<.8?s.steer:f<.87?s.listen:s.train
 }
 if(g||o){
   if(f<.76)return g?s.moor:null
   if(f<.84)return g?s.lunch:s.offer
   if(f<.93)return g?s.mend:s.hold
   if(day%3===0)return g?s.coupleA:s.coupleB
   return g?s.gHome:s.oHome
 }
 if(m)return f<.20?s.breeze:f<.44?s.beam:f<.63?s.lookout:f<.87?s.breeze:s.mHome
 return f<.19?s.shell:f<.40?s.skip:f<.62?s.train:s.kHome
}

export function trainNear(){
 const p=TRAIN.cars?.[0]?.position
 return !!p && p.dot(track)>p.length()*.984
}
export function availableSeat(stop,player){
 if(!stop?.bench)return stop
 if(player.marketSeat?.bench===stop.bench || player.n?.distanceToSquared(stop.bench)<(.56/R)**2)
   return stop===s.sit?s.breeze:stop===s.coupleA?s.gHome:s.oHome
 return stop
}

// Split inter-district travel into short local navigation legs. Use the
// village entrance, the village and outlet bridges, then the house platform.
const road=[SLOTS.gate.n,entranceRoad,...Array.from({length:76},(_,i)=>pathDir(-.15+i*.024)),pathDir(1.666),pathDir(1.688),pathDir(1.71),pathDir(1.73),west.at(-.94),west.root,west.at(.32),harbourPath[0]]
const westGate=harbourPath[0],eastGate=e(.135,.035)
const onEast=n=>n.z<-.13 && n.x>.39 && n.y<-.43
const village=n=>n.z>.65 && n.y>-.42
// Opposing traffic passes on separate sides of the footbridge.
const lane=sign=>[west.at(.32),...crossing.map(p=>p.n.clone().addScaledVector(p.side,sign*.112/R).normalize()),eastGate]
const eastbound=lane(1),westbound=lane(-1)
function nearest(list,n){
 let best=0
 for(let i=1;i<list.length;i++)if(n.distanceToSquared(list[i])<n.distanceToSquared(list[best]))best=i
 return best
}
// The default hour-long day leaves about five minutes for a 40-unit trip.
// A brisk road cadence keeps the fitted stride and the local walking pace.
export const coastPace=(speed,commuting)=>commuting?Math.max(speed,.15):speed
// The first leg is on Jiro's own lake pier. Preserve its planar height
// until his feet reach the bank, then use the same road as the market walkers.
export function onLakePier(n){
 const d=n.dot(dockForward)*R
 return n.distanceToSquared(landing)<(1.12/R)**2 && d>=-.01 &&
   Math.abs(n.dot(lakeSide))*R<.17
}
const lakeSide=landing.clone().cross(dockForward)
const lakeRoad=[landing,...road.slice(71)]
export function anglerRoute(from,to,nav){
 const back=onLakePier(to)
 const i=nearest(lakeRoad,from)
 const onRoad=from.distanceToSquared(lakeRoad[i])<(.6/R)**2 || onLakePier(from)
 if(!back&&!onRoad)return harbourRoute(from,to,nav)
 const points=back&&!onRoad?harbourRoute(from,westGate,nav):[]
 let last=points.at(-1)??from
 const go=n=>{
   if(last.distanceToSquared(n)>1e-10)points.push(...nav(last,n))
   last=n
 }
 if(!back || !onLakePier(from)){
   for(let j=onRoad?i:lakeRoad.length-1;j>=0 && j<lakeRoad.length;j+=back?-1:1)go(lakeRoad[j])
 }
 if(back)go(to)
 else points.push(...harbourRoute(last,to,nav))
 return points.length?points:[to]
}
export function harbourRoute(from,to,nav){
 const points=[]
 let start=from
 function go(n){
   if(start.distanceToSquared(n)>1e-10)points.push(...nav(start,n))
   start=n
 }
 const towardTown=village(to)
 const i=nearest(road,from)
 const travelling=i>0 && i<road.length-1 && from.distanceToSquared(road[i])<(.52/R)**2
 if(!towardTown && (village(from)||travelling)){
   for(let j=travelling?i:0;j<road.length;j++)go(road[j])
 }
 const bridgePoints=onEast(to)?eastbound:westbound
 const mid=nearest(bridgePoints,start)
 const onBridge=mid>0&&mid<bridgePoints.length-1&&start.distanceToSquared(bridgePoints[mid])<(.28/R)**2
 if(onBridge || onEast(start)!==onEast(to)){
   const right=onEast(to)
   if(!onBridge && right && start.distanceToSquared(west.n)>(.87/R)**2)go(westGate)
   const first=onBridge?mid:right?0:bridgePoints.length-1
   go(bridgePoints[first])
   for(let j=first+(right?1:-1);j>=0&&j<bridgePoints.length;j+=right?1:-1)points.push(bridgePoints[j])
   start=points.at(-1)??start
   if(!right)go(westGate)
 }
 if(towardTown && (!village(from)||travelling)){
   for(let j=travelling?i:road.length-1;j>=0;j--)go(road[j])
 }
 // A time jump can send a walker straight from the outer boards to
 // the beacon. Leave via the grass-side ramp, clear of the bay rim.
 const keeperDeck=n=>n.distanceToSquared(west.n)<(.90/R)**2 && deckLevel(n)!==null
 if(!onEast(start)&&!onEast(to)&&keeperDeck(start)!==keeperDeck(to))go(westGate)
 go(to)
 return points.length?points:[to]
}

// Resolve a paired performance only after both walkers have arrived.
// Use the shared world time for a common start even on throttled mobile frames.
export function quayActivity(npc,stop,people,now,active){
 const st=npc.st
 npc.quayReady=active?stop:null
 let job=active?stop.stage:null
 if(active && stop.partner && !stop.exchange){
   const other=people.find(o=>o!==npc && o.quayReady?.stage===stop.partner && o.ready &&
     !o.w.talking && o.n && o.n.distanceToSquared(npc.n)<(.67/R)**2)
   if(!other)job=null
   else if(st.quayJob!==job){
     // Start both sides on the later arrival, including after an interruption.
     other.st.quayStart=now
     other.st.quayTime=0
   }
 }
 // The later arrival starts one exchange. An occupied bench, rain or chat
 // cancels it without introducing a second seat reservation or a new route.
 if(job==='rest' && (stop===s.coupleA||stop===s.coupleB)){
   const partner=stop===s.coupleA?s.coupleB:s.coupleA
   if(people.some(o=>o!==npc && o.quayReady===partner && o.ready && !o.w.talking))
     job=stop===s.coupleA?'sunsetGonta':'sunsetOharu'
 }
 if(job==='train'){
   if(trainNear())st.trainUntil=now+2.5
   job=now<st.trainUntil?(npc.key==='dock boy'?'waveTrain':'watchTrain'):null
 }
 if(st.quayJob!==job){
   st.quayStart=now;st.quayJob=job;st.release=null
   st.shooAt=st.companionAt=undefined
   st.gullVisit=false
 }
 st.quayTime=job?now-st.quayStart:0
}
