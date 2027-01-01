// One moving owner, one short detail at a time. These are cuts from the
// shared banks, not seam-edited loops. Never repeat a tail after stopping.
const release = phase => Math.floor((phase - Math.PI / 2) / (2 * Math.PI))
export function travelDetail(ctx, bus, take, ground) {
  let owner, voice, previous, lastTime, distance = 0, turning = false
  let lastTurn = -Infinity
  function stop() {
    if (!voice) return
    const { s, g } = voice
    g.gain.setTargetAtTime(0, ctx.currentTime, .008)
    s.stop(ctx.currentTime + .045)
    voice = null
  }
  function contact(name, gain, rate) {
    if (voice) return
    const clip = take?.(name)
    if (!clip) return
    const s = ctx.createBufferSource(), g = ctx.createGain()
    s.buffer = clip.buffer
    s.playbackRate.value = rate
    g.gain.value = gain
    s.connect(g)
    g.connect(bus)
    voice = { s, g }
    s.onended = () => {
      if (voice?.s === s) voice = null
      s.disconnect()
      g.disconnect()
      s.onended = null
    }
    s.start(ctx.currentTime, clip.offset, clip.duration)
  }
  function tick(p, bike) {
    const row = p?.rowing, skiff = p?.sailing && p.skiff
    const cart = p?.moveTrolley && p.cartGrips
    const next = row || skiff || cart || (p && bike?.mounted && bike)
    const now = ctx.currentTime
    // Read the same travel and angle clocks as the rendered mechanisms.
    const clock = row ? row.phase : skiff ? skiff.elapsed : cart ? cart.spin : bike?.distance
    const dt = now - lastTime, delta = clock - previous
    lastTime = now
    previous = clock
    const turn = skiff?.mode === 'helm' && Math.abs(skiff.yaw) > .48 && Math.abs(skiff.v) > .17
    const fresh = owner !== next || !(dt > 0 && dt < .4) || !Number.isFinite(delta)
    owner = next
    if (!next || fresh || !delta || (!row && !skiff && (p.groundClearance ?? p.h) > .035)) {
      if (fresh) lastTurn = -Infinity
      turning = turn
      distance = 0
      return stop()
    }

    if (row) {
      if (row.castOff !== 1 || row.fold >= .2 || row.power < .15) return stop()
      // Water falls off at the blade's recovery, half a turn after entry.
      if (delta > 0 && delta < 1.7 && release(clock) !== release(clock - delta))
        contact('drip', .085 * row.power, 1.05)
      return
    }
    if (skiff) {
      const speed = Math.abs(skiff.v)
      if (turn && !turning && now - lastTurn > 2.4) {
        // The skiff carries a cloth canopy and a pennant.
        lastTurn = now
        contact('sail', .105, .94)
      }
      turning = turn
      if (skiff.mode !== 'helm' || speed < .12) {
        distance = 0
        return stop()
      }
      distance += speed * dt
      if (distance > 2.3) {
        distance = 0
        contact('wake', .115 * speed, .87)
      }
      return
    }

    const travel = Math.abs(delta) * (cart ? .102 : 1)
    const speed = travel / dt
    if (speed < .055 || speed > (cart ? 1.8 : 5)) return stop()
    distance += travel
    if (distance < (cart ? .57 : 1.3)) return
    distance = 0
    // The trolley rattles on the cobbles, with a softer roll off the paving.
    if (cart) {
      const hard = ['stone', 'gravel', 'bridge'].includes(ground?.(p.n))
      contact('cart', hard ? .115 : .06, .77 + .29 * Math.min(1, speed))
    } else {
      // Freewheel is clearer as the pedal effort drops.
      contact('bicycle', p.move < .58 ? .096 : .052, .84 + .13 * Math.min(2.4, speed))
    }
  }
  return { tick, stop() { owner = previous = lastTime = undefined; stop() } }
}
