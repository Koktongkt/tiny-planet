import {forestAwake} from '../animals/encounters.js'
import {mulberry32} from './scatter.js'

// Durable milestones use the game's existing id -> last day ledger. A wave
// followed by ten more waves on the same day is still one positive visit.
export function familiarity(taken,i){
  if(!taken||i===4)return 0
  const need=[3,2,3,5,0,2,4][i]
  let visits=0
  while(visits<need+2&&taken['cap-'+i+'-'+visits]!=null)visits++
  return visits===0?0:visits<need?1:visits<=need+1?2:3
}
export function remember(taken,i,day){
  if(!taken||i===4||familiarity(taken,i)===3)return
  for(let k=0;k<7;k++){
    const key='cap-'+i+'-'+k
    if(taken[key]===day)return
    if(taken[key]==null){taken[key]=day;return}
  }
}
export function forestWeather(sky){
  if(sky.kind==='storm')return 'quiet'
  if(sky.night>=.6)return 'sleep'
  if(sky.kind==='drizzle'||sky.kind==='rain'||sky.rain>.08)return 'shelter'
  return forestAwake(sky)?'dry':'quiet'
}

// Only opportunities, never appointments. An empty roll does not bank a
// future event. The cooldown follows the observer between clearings.
export function rhythm(seed){
  const random=mulberry32(77129+seed*127)
  let wait=35+random()*35,live=null,last='',now=0
  const locks=new WeakMap()
  function finish(){
    if(!live)return
    live.end?.()
    last=live.name
    wait=90+random()*70
    live=null
  }
  function available(o){return !o||!(locks.get(o)>now)}
  function tick(dt,eligible,offer){
    if(eligible)now+=dt
    if(live){
      if(!eligible||!live.valid()||(live.u+=dt/live.duration)>=1)finish()
      else live.step?.(live.u)
    }else if(eligible&&(wait-=dt)<=0){
      wait=22+random()*19
      // At most one in four opportunities. A busy clearing gets the same
      // roll as a quiet one, regardless of how many animals are present.
      const roll=random()
      if(roll<.75)return null
      const choices=offer(roll<.90?'local':roll<.97?'cross':'rare')
        .filter(e=>e.name!==last&&e.actors.every(available)&&e.valid())
      if(!choices.length)return null
      live=choices[Math.floor(random()*choices.length)]
      live.u=0
      for(const actor of live.actors)locks.set(actor,now+240)
      live.start?.()
    }
    return live
  }
  return {tick,finish,interrupt(){finish();wait=Math.max(wait,65)},get live(){return live}}
}
