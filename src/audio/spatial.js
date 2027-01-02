// Both positions are directions from the planet centre. Project camera right onto
// the listener's tangent plane so a camera tilt doesn't shift a centred sound.
export function spatial(listener, source, right, radius, range = Infinity) {
  if (!listener || !source || !(range > 0)) return { pan: 0, gain: 0 }
  const l = Math.hypot(listener.x, listener.y, listener.z)
  const s = Math.hypot(source.x, source.y, source.z)
  if (!l || !s) return { pan: 0, gain: 0 }
  const x = listener.x/l, y = listener.y/l, z = listener.z/l
  const cos = Math.max(-1, Math.min(1, (source.x*x + source.y*y + source.z*z)/s))
  const d = Math.acos(cos)*radius
  const gain = Math.max(0, 1 - d/range)
  if (!right || !gain) return { pan: 0, gain }
  const dot = right[0]*x + right[1]*y + right[2]*z
  const rx = right[0]-dot*x, ry = right[1]-dot*y, rz = right[2]-dot*z
  const len = Math.hypot(rx,ry,rz)
  const side = (source.x*rx + source.y*ry + source.z*rz)/s
  const pan = len > 1e-5 ? .82*side/(len*Math.max(.04, Math.sqrt(1-cos*cos))) : 0
  return { pan, gain }
}

export function directional(ctx, output) {
  if (!ctx.createStereoPanner) return { input: output, move() {} }
  const input = ctx.createStereoPanner()
  input.connect(output)
  let previous = 0
  return { input, move(pan) {
    if (!Number.isFinite(pan) || Math.abs(previous-pan) < .005) return
    previous = pan
    input.pan.setTargetAtTime(pan, ctx.currentTime, .06)
  } }
}

export function focus(dialogue, fishing) {
  return dialogue ? .55 : fishing ? .78 : 1
}

export function priority(name) {
  if (/^(bite|catch|talk|hmm|quest|story_|donate)/.test(name)) return 2
  return /^(step_|tree_rustle|mill_axle|wok_sizzle|paws|landing|branch_flex|fur|leaf_rustle|paddle)/.test(name) ? 0 : 1
}
export function victim(live, incoming) {
  let index = -1, lowest = priority(incoming)
  for (let i = 0; i < live.length; i++) {
    if (live[i].priority <= lowest) {
      index = i
      lowest = live[i].priority - 1
    }
  }
  return index
}

// Keep the nearby wheels present and leave a soft tail across the meadow.
export function trainField(u,cars,right,radius,riding){
  if(riding)return {train:1,trainPan:0}
  let train=0,trainPan=0
  for(const car of cars){
    const p=spatial(u,car?.position,right,radius,7.6)
    if(p.gain>train){train=p.gain;trainPan=p.pan}
  }
  return {train:Math.min(1,train*7.6/7)**2,trainPan:trainPan*.81}
}
