import {snackPose} from './forestSnack.js'
// A short response to Momo's actual gesture. Times are seconds after his cue.
export const reactionLength = { help: 1.65, hop: 2.15, discover: 2.6 }
export function siblingCue(fid, k, fumble) {
  if (fid === 'toss' && fumble && k >= .56) return 'help'
  if (fid === 'hops' && k >= .88) return 'hop'
  if ((fid === 'inspect' || fid === 'bug') && k >= .69) return 'discover'
  return null
}

function ease(x) {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}
function gesture(t, start, peak, hold, end) {
  return ease((t - start) / (peak - start)) * (1 - ease((t - hold) / (end - hold)))
}

export function natsuActs(L, B, st) {
  if(st.woodCue?.name==='copycat'){
    const u=st.woodCue.u,w=Math.sin(Math.PI*u)
    B.head.rotation.y+=.34*w*(1-2*ease((u-.31)/.19))
    B.head.rotation.x+=.19*w;B.upL.rotation.x-=.52*w;B.foL.rotation.x-=.3*w
  }
  const action = st.sisterAct
  const eating=action==='family' && st.move<.15 && st.act==='look'
  snackPose(L,B,eating,st.forestTime)
  if (action==='family')return
  if (!action || st.move > .3 || st.act === 'chat' || st.act === 'wave') return
  const t = st.sisterTime
  let dip = 0
  if (action === 'think') {
    const watch = gesture(t, 0, .7, 3.75, 4.7)
    const clasp = gesture(t, .35, 1.15, 3.7, 4.75)
    const toes = gesture(t, 1.65, 2.6, 2.8, 3.75)
    const drift = Math.cos(Math.PI * ease((t - .65) / 2.8)) * watch
    L.gx += .58 * drift
    L.gy += .55 * watch
    B.head.rotation.x -= .17 * watch
    B.head.rotation.y += .26 * drift
    B.upL.rotation.x += .56 * clasp
    B.upR.rotation.x += .56 * clasp
    B.upL.rotation.z += .20 * clasp
    B.upR.rotation.z -= .20 * clasp
    B.foL.rotation.x -= .25 * clasp
    B.foR.rotation.x -= .25 * clasp
    B.root.position.y += .008 * toes
    B.ftL.rotation.x += .43 * toes
    B.ftR.rotation.x += .43 * toes
    return
  }
  if (action === 'flowers') {
    dip = gesture(t,0,.9,3.2,4.3)
    B.head.rotation.x += .27*dip
    B.upR.rotation.x -= (.42+.15*Math.sin(4*t))*dip
    B.foR.rotation.x -= .36*dip
    L.gy -= .63*dip
  } else if (action === 'dust') {
    const reach=gesture(t,.3,1,2.7,3.5)
    dip=.54*reach
    B.head.rotation.x+=.21*reach
    B.upR.rotation.x-=reach*(1.12+.16*Math.sin(9*t))
    B.foR.rotation.x-=reach*.37
    B.foR.rotation.z+=reach*.22*Math.sin(9*t)
    L.gy-=.52*reach
  } else if (action === 'help') {
    const reach = gesture(t, 0, .28, .62, 1.1)
    dip = .58 * reach
    B.upR.rotation.x -= .95 * reach
    B.foR.rotation.x -= .42 * reach
    B.head.rotation.x += .21 * gesture(t, .9, 1.19, 1.26, 1.62)
    L.gy -= .48 * reach
  } else if (action === 'discover') {
    dip = gesture(t, 0, .48, 1.73, 2.55)
    B.foL.rotation.x -= .38 * dip
    B.foR.rotation.x -= .38 * dip
    B.head.rotation.z += .20 * gesture(t, .45, .85, 1.8, 2.45)
    L.gy -= .60 * gesture(t, 0, .22, .82, 1.25)
  } else if (action === 'hop') {
    B.head.rotation.y += .32 * gesture(t, 0, .22, .32, .56)
    dip = .53 * gesture(t, .42, .60, .63, .77) + .42 * gesture(t, 1.03, 1.13, 1.17, 1.37)
    const u = Math.min(1, Math.max(0, (t - .70) / .40))
    const air = 4 * u * (1 - u)
    B.root.position.y += .037 * air
    B.upL.rotation.z -= .24 * air
    B.upR.rotation.z += .24 * air
    const smooth = gesture(t, 1.32, 1.6, 1.78, 2.12)
    B.upL.rotation.x -= .32 * smooth
    B.upR.rotation.x -= .32 * smooth
    B.head.rotation.x += .16 * smooth
  } else {
    // Browse for two seconds, then turn back toward Momo (the walker sets facing).
    const browse = gesture(t, 0, .52, 1.34, 2.05)
    B.head.rotation.z += .12 * browse
    B.chest.rotation.x += .13 * browse
    B.upR.rotation.x -= (action === 'seedlings' ? .87 : .38) * browse
    B.foR.rotation.x -= (action === 'bread' ? .95 : .45) * browse
    L.gy -= .3 * browse
  }
  B.root.position.y -= .029 * dip
  B.chest.rotation.x += .19 * dip
  for (const side of ['L', 'R']) {
    B['th' + side].rotation.x -= .66 * dip
    B['sh' + side + 'n'].rotation.x += .87 * dip
  }
}
