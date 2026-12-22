// Times are game minutes from midnight. Action durations are real seconds.
export const OPEN=360,CLOSE=1140,RETIRE=1260
export const outdoorMinutes=Math.round((CLOSE-OPEN)*.35)
export const minuteAt=phase=>((720+phase*720/Math.PI)%1440+1440)%1440
const mix=(day,i)=>((Math.imul(day+17,2654435761)>>>0)>>>i)%17-8
export function makeStoreDay(day){
  const shift=mix(day,0),lunch=mix(day,6),visit=mix(day,12)
  const list=[]
  function add(start,len,spot){list.push({start,end:start+len,spot})}
  add(425+shift,40,'sweep')
  add(570+visit,40+shift,'front')
  add(697+lunch,32,'daikichi')
  add(729+lunch,46,day%3?'bench':'front')
  add(845-shift,45-shift,day%4===2?'fuku':day%2?'kiko':'board')
  add(957+visit,35,day%4===3?'tea':day%2?'board':'kiko')
  add(1062+lunch,outdoorMinutes-list.reduce((sum,b)=>sum+b.end-b.start,0),'watch')
  add(CLOSE,57,day%2?'watch':'bench')
  add(CLOSE+57,39,'board')
  add(RETIRE-24,24,'home')
  return list
}
// Net distance to cover before the window ends, after allowing for the
// outbound aisle. Consecutive lunch stops share a single return journey.
const returnDistance={tea:2.1,fuku:4.05,sweep:1,front:.65,bench:1,board:3,kiko:3.4,watch:.65}
export function duty(list,m,wet=false,minutesPerUnit=0){
  if(m<OPEN&&m>=OPEN-30)return 'arrival'
  if(m<OPEN||m>=RETIRE)return 'sleep'
  if(wet)return m>=CLOSE?'home':'counter'
  for(let i=0;i<list.length;i++){
    const block=list[i]
    if(m<block.start||m>=block.end)continue
    if(m<CLOSE&&list[i+1]?.start!==block.end&&m>=block.end-minutesPerUnit*returnDistance[block.spot])return 'counter'
    return block.spot
  }
  return 'counter'
}

const morning=['restock','straighten','inventory','ledger']
const trade=['inventory','wrap','straighten','ledger','restock']
const afternoon=['delivery','wrap','inventory','straighten','ledger']
const evening=['straighten','inventory','ledger']
const indoor=['look','glasses','pockets','content','look']
export function keeperTasks(random=Math.random){
  let last='',opened=false,closed=false,quiet=false,pencilAt=0
  return (m,now,wet,wind)=>{
    if(!opened){opened=true;if(m<420)return 'opening'}
    if(m>=1128&&!closed){closed=true;return 'closing'}
    if(m>=1128)return 'look'
    if(quiet){
      quiet=false
      if(!wet&&now>pencilAt&&random()<.07){pencilAt=now+300;return 'pencil'}
      return wet?'look':indoor[Math.floor(random()*indoor.length)]
    }
    quiet=true
    const pool=wind||wet?evening:m<540?morning:m<900?trade:m<1020?afternoon:evening
    let index=Math.floor(random()*pool.length)
    if(pool[index]===last)index=(index+1)%pool.length
    return last=pool[index]
  }
}

// A visitor gets one acknowledgement per approach. Preserve the work clock,
// including which hand owns a tool, and release it even if they stay nearby.
export function attention(){
  let ready=true,left=0,away=0
  return (dt,near,talking=false)=>{
    away=near?0:away+dt
    if(away>4)ready=true
    if(near&&ready){left=2.4;ready=false}
    left=talking?0:Math.max(0,left-dt)
    return left?Math.min(1,left/.4,(2.4-left)/.38):0
  }
}
