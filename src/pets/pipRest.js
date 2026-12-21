// Pip's indoor and outdoor rigs own separate clocks. Goals still come from
// the existing brains. In particular a blink is not a request to go to sleep.
const clamp = x => Math.max(0, Math.min(1, x))
const smooth = x => { x = clamp(x); return x*x*(3-2*x) }
const mix = (a,b,t) => a+(b-a)*t
const pulse = x => Math.abs(x)<1 ? .5+.5*Math.cos(Math.PI*x) : 0

export function newRestPose() {
  return { asleep:false, down:0, fromSit:0, sleep:0, age:0, fold:0, chin:0, breath:0, dream:0, shift:0, phase:0 }
}

export function stepRest(r, g, speed, dt, bypass=false) {
  const blocked = bypass || g.roll || g.hop
  const lying = !blocked && g.lie>.5
  const asleep = lying && g.eyes<.45 && !g.pant && !(g.mouth>.25)
  r.asleep = asleep
  const fast = speed>.12 || g.stretch>0 || g.sit>0
  r.down = blocked ? 0 : clamp(r.down + dt*(lying ? 1/.78 : -1/(fast ? .24 : .54)))
  r.sleep = asleep ? clamp(r.sleep+dt/1.25) : Math.max(0,r.sleep-dt/.34)
  if (asleep) r.age += dt
  else if (!r.sleep || !r.down) r.age = 0
  r.fold = smooth(r.down)
  r.chin = smooth(r.sleep)*r.fold
  r.phase += dt*(3.1-1.24*r.chin-.45*(r.fold-r.chin)+(g.pant || 0)*8)
  // Longer exhale, a quiet pause, then a small double twitch on one paw.
  const wave = Math.sin(r.phase)
  const sigh = pulse((r.age-1.7)/.87)
  r.breath = (wave-.21*Math.cos(2*r.phase))*(1+.3*sigh)
  const beat = r.age%16
  r.dream = r.chin*(pulse((beat-5.3)/.19) + .62*pulse((beat-5.69)/.14))
  r.shift = smooth((r.age-2.4)/1.6)
  if (!r.down) r.sleep = r.fromSit = 0
  return r
}

// Two independent bends in the continuous leg surface. Both the coat and
// ink use the same vertices. Only upload on entry/exit, never per breath.
export function bendLeg(geo, source, front, fold) {
  if (geo.userData.fold === fold) return
  const src = source.attributes.position, dst = geo.attributes.position
  for (let i=0; i<src.count; i++) {
    const t=clamp(-src.getY(i))
    const joint = Math.sin(Math.PI*t)
    const offset = front ? -.47*joint : .54*joint - .32*Math.sin(2*Math.PI*t)
    dst.setZ(i,src.getZ(i)+fold*offset)
  }
  geo.userData.fold = fold
  dst.needsUpdate = true
  geo.computeVertexNormals()
}

// Support in the rig's local floor frame, before the planet/room transform.
// Solve against the rounded sole including its forward toe and folded hock.
function plant(body, leg, amount, lift) {
  const surface = leg.children[0]
  const pos = surface.children[0].geometry.attributes.position
  const {x,y,z} = surface.scale
  leg.updateMatrix()
  const b = body.matrix.elements, l = leg.matrix.elements
  const ax = (b[1]*l[0]+b[5]*l[1]+b[9]*l[2])*x
  const ay = (b[1]*l[4]+b[5]*l[5]+b[9]*l[6])*y
  const az = (b[1]*l[8]+b[5]*l[9]+b[9]*l[10])*z
  let low = Infinity
  for (let i=0;i<pos.count;i++) low=Math.min(low,ax*pos.getX(i)+ay*pos.getY(i)+az*pos.getZ(i))
  const floor = b[13]+b[1]*l[12]+b[5]*l[13]+b[9]*l[14]+low
  leg.position.y += amount*(lift-floor)/b[5]
}

const limbs = ['legFL','legFR','legRL','legRR']
export function poseRest(r, rig, c, skin, source, pose=null) {
  const {fold:k, chin, breath, dream, shift} = r
  const sit = pose ? clamp(pose.sit)*(1-k)*(1-clamp(pose.roll)) : 0
  if (!k && !skin.front.userData.fold && !sit && !r.seated) return
  r.seated = sit>.001
  const [bw,bh,bl] = c.body
  const {body,torso,head,curl} = rig
  bendLeg(skin.front,source,true,k)
  bendLeg(skin.hind,source,false,k)
  // Reset the extra offsets even on the first frame after an interruption.
  curl.position.y = -.014*k
  curl.position.z = -.012*k
  head.position.z = .009*k
  torso.rotation.x = -.039*breath*k
  torso.position.y = .0016*breath*k
  torso.position.x = .0035*shift*chin
  body.position.y += .012*k
  body.rotation.x += .105*Math.sin(Math.PI*k)
  body.rotation.z += .047*shift*chin
  torso.scale.y = mix(torso.scale.y,bh*(.858+.021*breath),k)
  torso.scale.x = mix(torso.scale.x,bw*(1.026+.032*breath),k)
  head.position.y += (.004+.003*breath)*k - (.027+.002*breath)*chin
  head.rotation.x -= .29*k - .045*chin + .027*breath*k
  head.rotation.z += .065*k + .082*shift*chin
  head.rotation.y -= .17*shift*chin
  // Transfer weight back, then adjust the near forepaw once as he settles.
  const adjust = Math.sin(Math.PI*smooth((sit-.25)/.72))
  body.position.z -= .007*adjust
  body.rotation.z += .036*adjust + .022*sit*Math.sin(r.phase*.48)
  body.updateMatrix()
  for (let i=0;i<4;i++) {
    const leg=rig[limbs[i]], front=i<2, side=i%2 ? -1 : 1
    const reach = smooth((r.down-(i===1 ? .09 : 0))/.88)
    const twitch = i===0 ? dream : 0
    leg.position.set(side*bw*(front ? .5 : .54),-bh*.35,bl*(front ? .52 : -.5))
    if (front && sit && pose.pawL<.05 && pose.pawR<.05 && pose.hop<.001) {
      leg.position.z += sit*(.009+side*.002)
      plant(body,leg,sit,i===0 ? .007*adjust : 0)
    }
    if (!k) continue
    if (front) {
      leg.position.z += .009*reach + side*.003*k
      leg.rotation.x -= .118*reach + .14*twitch
      leg.rotation.y += side*.075*k
      leg.scale.y += .36*reach - .102*chin - .08*twitch
    } else {
      leg.rotation.z += side*.19*k
      leg.rotation.y += side*.39*k
      leg.scale.y -= .015*k
    }
    plant(body,leg,smooth(k*2),twitch*.007)
  }
}
