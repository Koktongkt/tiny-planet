// One clock drives both spouses. A missed rendezvous can resume when dialogue ends.
export function handoffClock(session, token, present, time) {
  if(session.token!==token){session.token=token; session.done=false; session.start=null}
  if(session.done)return 4
  if(!present){session.start=null; return 0}
  session.start??=time
  const elapsed=Math.min(4,Math.max(0,time-session.start))
  if(elapsed===4)session.done=true
  return elapsed
}

export function stallAction(state, dt, visitor) {
  state.time=(state.time??0)+dt
  state.rest=(state.rest??3)-dt
  if(visitor && visitor!==state.visitor){
    state.act='fishWelcome'; state.time=0
  }else if(state.act && state.time>=(state.act==='fishWelcome'?2.6:4.4)){
    state.act=null; state.rest=11; state.time=0
  }else if(!visitor && !state.act && state.rest<=0){
    state.act='fishStraighten'; state.time=0
  }
  state.visitor=visitor
  return state.act
}
