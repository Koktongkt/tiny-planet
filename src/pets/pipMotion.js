// Motion inputs in rig units. Both controllers retain their own navigation.
const clamp = (x,m) => Math.max(-m,Math.min(m,x))
const smooth = x => { x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x) }
// The next ground frame must start from the current pose, never from a
// suspended stride. Keep the rig, expression clock and glance cooldown.
export function leaveGround(st, actor) {
  if (!st.loco) return
  st.loco = false
  st.feet = st.spr = st.ps = null
  st.pawWasDown = undefined
  st.prevSpeed = st.look = st.a = st.w = 0
  actor.gz = null
}

// Use one forepaw from the planted-feet solver. Reacquiring the rig or
// shuffling a foot into a resting pose does not count as a stride.
export function pawContact(st) {
  const down = st.feet?.legs[0].stance
  const hit = st.pawWasDown === false && down && st.speed > .28
  st.pawWasDown = down
  return !!hit
}

export function drivePip(st, turn, dt) {
  const time = Math.max(.001,dt)
  st.loco = true
  st.w = clamp(turn/time,5)
  st.a = clamp((st.speed-(st.prevSpeed || 0))/time,6)
  st.prevSpeed = st.speed
  const lead = st.speed>.04 ? .072*st.w : 0
  st.look = (st.look || 0) + (lead-(st.look || 0))*Math.min(1,dt*10)
}

export function scent(g,t) {
  const k=t%2.6
  const sample=smooth(k/.24)*(1-smooth((k-1.95)/.55))
  g.sniff=.58+.42*sample
  g.headYaw=-.27+.61*smooth((k-.55)/.55)-.61*smooth((k-1.74)/.86)
  g.headPitch=.075*sample*Math.sin(15*t)
  g.crouch=.14*sample
  g.earBack=-.22*(1-sample)
}

export function dig(g,t) {
  const k=t%1.36, burst=smooth(k/.15)*(1-smooth((k-.93)/.21))
  const stroke=Math.sin(k*15)*burst
  g.crouch=.32+.26*burst
  g.sniff=.78-.23*burst
  g.bodyYaw=.13*stroke
  g.pawL=Math.max(0,stroke)*.85
  g.pawR=Math.max(0,-stroke)*.85
  return burst>.5
}

export function rub(g,k) {
  const back=smooth((k-.12)/.23)*(1-smooth((k-.66)/.23))
  g.lie=1-smooth((k-.78)/.22)
  g.roll=back*(.92+.08*Math.sin(29*k))
  g.bodyYaw=.21*Math.sin(25*k)*back
  g.headTilt=.23*Math.sin(25*k-.7)*back
  g.pawL=.27*back*(1+Math.sin(32*k))
  g.pawR=.54*back-g.pawL
}

export function shake(g,t,duration) {
  const power=smooth(t/.12)*(1-smooth((t/duration-.63)/.37))
  g.headTilt=.85*Math.sin(t*23)*power
  g.bodyYaw=.46*Math.sin(t*23-1.1)*power
  g.earBack=.5*power
  g.crouch=.16*power
}

export function greet(g,t) {
  const bounce=Math.max(0,Math.sin((t-.12)*8))
  g.hop=bounce*(t<.6 ? .062 : .026)*Math.max(0,1-t*.65)
  g.crouch=.26*Math.max(0,1-t*6)
  g.pawL=4*g.hop
  g.headTilt=.18*smooth((t-.75)/.4)
}
export function fuss(g,t) {
  const lean=smooth(t/.32)*(1-smooth((t-1.82)/.65))
  g.headPitch=-.14-.22*lean
  g.headTilt=(.26+.11*Math.sin(t*6))*lean
  g.bodyYaw=-.09*lean
  g.eyes=1-.91*lean
  g.tailWag=1.36-.74*smooth((t-1.2)/1.3)
  g.tailSpeed=17-8*smooth((t-1)/1.5)
}
