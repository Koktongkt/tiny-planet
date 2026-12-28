import { spatial } from './spatial.js'

// Nearby interactions only. Keep following the calico while a call or the
// purr tail is audible, even if she has stopped leaning into the player's hand.
export function marketCat(voice, pan, radius, enabled) {
  function near(L, cat) {
    if (!cat?.ready || !cat.n || !L || L.inside || L.mode === 'orbit' || L.loc === 'train' || !enabled()) return 0
    const p = spatial(L.n, cat.n, L.right, radius, 3.2)
    if (p.gain > 0) pan.move(p.pan)
    return p.gain
  }
  function say(kind, L, cat) {
    const gain = near(L, cat)
    if (!gain) return false
    if (kind === 'mew' && cat.petTime > 0) return voice.play(kind, { vol: gain })
    if (kind === 'meow' && cat.mode === 'perch' && !(cat.petTime > 0))
      return voice.play(kind, { vol: .75 * gain })
    return false
  }
  function tick(L, cat, now) {
    if (!voice.active && !cat?.purr) return
    const gain = near(L, cat)
    if (!gain) return voice.silence()
    voice.purring(cat.purr || 0, gain, now)
  }
  return { say, tick, silence: voice.silence }
}
