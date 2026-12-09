// Preserve the existing three-day market trips. The elders alternate on the free day.
export const teaVisitDays = {
  scholar: {visitEvery: 3, visitOn: 0},
  'farm wife': {visitEvery: 3, visitOn: 1},
  grandpa: {visitEvery: 6, visitOn: 2},
  grandma: {visitEvery: 6, visitOn: 5},
}

// Latch arrivals. A guest who stays for the conversation receives a single service.
export function teaHostAction(state,dt,playerNear,guestSeated,playerSeated,talking) {
  if ((playerNear && !state.playerNear) || (guestSeated && !state.guestSeated)) state.welcome=true
  if ((guestSeated && !state.guestSeated) || (playerSeated && !state.playerSeated)) state.pour=true
  if (talking && !state.talking) state.laugh=true
  state.playerNear=playerNear; state.playerSeated=playerSeated
  state.guestSeated=guestSeated; state.talking=talking
  if (!guestSeated && !playerSeated) state.pour=false
  if (!playerNear && !guestSeated) state.welcome=false
  state.elapsed=(state.elapsed||0)+dt
  if (state.elapsed >= (state.duration||0)) {
    if (state.action==='teaPour' && (guestSeated || playerSeated)) state.laugh=true
    state.elapsed=0
    if (state.welcome) {state.welcome=false;state.action='teaWelcome';state.duration=2.8}
    else if (state.pour) {state.pour=false;state.action='teaPour';state.duration=4.4}
    else if (state.laugh) {state.laugh=false;state.action='teaLaugh';state.duration=2.6}
    else {state.action='teaIdle';state.duration=0}
  }
  return state.action
}
