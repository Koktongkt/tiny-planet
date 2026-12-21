// Where Pip looks while he sits or lies about. Before round 10 he sat square-on and stared at her the whole time; now his
// attention wanders in short beats: a glance at her, something off to one side, a slow look round, sniffing the air, an
// ear cocked at a sound, a yawn, and (lying down) dozing off. She is only a small part of the mix, so he looks at her
// the way a relaxed dog does: often, briefly. Pure (no THREE), so tests can drive it.
const W = {
  sit: { her: 0.12, away: 0.28, scan: 0.16, sniff: 0.12, listen: 0.1, yawn: 0.06, doze: 0 },
  lie: { her: 0.08, away: 0.24, scan: 0.12, sniff: 0.08, listen: 0.1, yawn: 0.08, doze: 0.18 },
  pant: { her: 0.12, away: 0.34, scan: 0.2, sniff: 0, listen: 0.16, yawn: 0, doze: 0 },
}
const DUR = { her: [0.72, 1.1], away: [2.5, 5], scan: [3, 4.5], sniff: [1.4, 2.2], listen: [1.5, 2.6], yawn: [1.5, 1.5], doze: [4, 8] }
/** the next beat after `prev` for pose 'sit' | 'lie' | 'pant'; `drowsy` (lying a long while) makes dozing likelier */
export function nextGaze(prev, pose = 'sit', drowsy = false, rnd = Math.random) {
  const w = { ...(W[pose] || W.sit) }
  if (drowsy && w.doze) w.doze *= 2.5
  if (prev && prev !== 'away') w[prev] = 0 // never the same beat twice running (two different 'away' looks are fine)
  let sum = 0; for (const k in w) sum += w[k]
  let r = rnd() * sum, mode = 'away'; for (const k in w) { r -= w[k]; if (r <= 0 && w[k] > 0) { mode = k; break } }
  const [a, b] = DUR[mode], side = rnd() < 0.5 ? -1 : 1
  return { mode, t: 0, dur: a + (b - a) * rnd(), yaw: side * (0.35 + 0.55 * rnd()), pitch: -0.2 + 0.3 * rnd() }
}
const ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
/** apply the beat's head pose to goal `g`. herYaw: her bearing from his body's forward (radians, + = his left as the rig
 *  turns). Returns true when she is too far round for a head turn alone, indicating an unreachable target. */
export function gazePose(g, gz, t, herYaw) {
  const k = gz.dur > 0 ? Math.min(1, gz.t / gz.dur) : 1, inOut = ease(k * 4) * ease((1 - k) * 4) // ease in and out of each beat
  switch (gz.mode) {
    case 'her': {
      if (Math.abs(herYaw) > 1.15) return true
      g.headYaw = Math.max(-0.95, Math.min(0.95, herYaw)) * inOut; g.headPitch = -0.2 * inOut; g.headTilt = Math.sin(t * 1.1) * 0.12 * inOut
      g.tailWag += 0.3 * inOut; g.earBack = -0.1 * inOut; return false }
    case 'away': g.headYaw = gz.yaw * inOut; g.headPitch = gz.pitch * inOut; return false
    case 'scan': g.headYaw = Math.sin(k * Math.PI * 2) * 0.8 * ease(k * 6) * ease((1 - k) * 6); g.headPitch = -0.08; return false
    case 'sniff': g.headPitch = -0.42 * inOut; g.headYaw = (gz.yaw * 0.35 + Math.sin(t * 7) * 0.05) * inOut; g.earBack = -0.15 * inOut; return false
    case 'listen': g.headYaw = gz.yaw * 0.7 * inOut; g.headTilt = (gz.yaw > 0 ? 0.4 : -0.4) * inOut; g.earBack = -0.35 * inOut; return false
    case 'yawn': { const o = Math.sin(Math.PI * k) ** 1.5; g.mouth = Math.max(g.mouth, o); g.tongue = Math.max(g.tongue, 0.6 * o); g.eyes = 1 - 0.8 * o; g.headPitch = -0.35 * o; g.earBack = 0.45 * o; return false }
    case 'doze': { const d = ease(k * 5); g.eyes = 1 - 0.95 * d; g.headPitch = 0.3 * d; g.tailWag *= 1 - 0.85 * d; g.tongue *= 1 - d; g.mouth *= 1 - d; return false }
  }
  return false
}

// A glance remembers where she was. No turning a seated body to follow a
// passing player. Keep the cooldown across changes of posture and activity.
export function idleAttention(actor, g, pose, age, dt, bearing, rnd = Math.random) {
  let beat = actor.gz
  if (!beat || beat.t >= beat.dur) {
    const allowed = beat && !(actor.glanceCD > 0) && Math.abs(bearing) < 1.05
    beat = nextGaze(beat?.mode, pose, age > 25, rnd)
    if (beat.mode === 'her') {
      if (allowed) {
        beat.yaw = bearing
        actor.glanceCD = 9 + rnd()*5
      } else beat.mode = 'away'
    }
    actor.gz = beat
  }
  actor.glanceCD = Math.max(0,(actor.glanceCD || 0)-dt)
  beat.t += dt
  gazePose(g,beat,age,beat.yaw)
}
