// A reach is silent until contact. Reject timer callbacks from a different
// action, a stalled tab, or a scene that is already fading.
import {ACT} from '../act.js'

export function handContact(name, ms, source) {
  const {kind, t0} = ACT
  setTimeout(() => {
    const w = globalThis.window, h = w?.__home
    if (!kind || ACT.kind !== kind || ACT.t0 !== t0 || performance.now() - t0 > ms + 140) return
    if (h?.fade || h?.alt || w?.__museum?.busy || w?.__museum?.inside) return
    if (source) {
      if (!h?.inside) w?.__tpAudio?.fx?.(name, {source, range: 2.4})
    } else if (h?.inside) w?.__tpAudio?.fx?.(name)
  }, ms)
}

// The cup is set down at the end of either tea animation. The seated
// version may repeat without a change of furniture pose.
export function furnitureContact(p, play) {
  if (!p?.kind) return
  if ((p.kind === 'read' || p.kind === 'tableSit') && !p.seatedSound && p.sit > .91) {
    p.seatedSound = true
    if (p.time < .9) play('chair')
  }
  if (p.kind === 'tea' && !p.pouredSound && p.pour > .44) {
    p.pouredSound = true
    if (p.time < .65) play('tea')
  }
  if (p.kind === 'tea' || p.kind === 'tableSit') {
    if (p.lift > .8) p.cupRaised = true
    if (p.cupRaised && p.lift < .02) {
      p.cupRaised = false
      if (p.kind === 'tea' || p.drinking) play('ceramic')
    }
  }
  if (p.kind === 'bath' && !p.scoopedSound && p.scoop > .2) {
    p.scoopedSound = true
    if (p.time < 1.96) play('bath')
  }
}
