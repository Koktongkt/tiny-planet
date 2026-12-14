import { Vector3 } from 'three'
import { spec } from '../src/GhibliPerson.jsx'
import { reachHand } from '../src/art/chibi/cartGrip.js'
import { harbourProp } from '../src/art/chibi/ChibiHarbour.jsx'
import { pathProp } from '../src/art/chibi/ChibiPath.jsx'
import { tackle } from '../src/art/chibi/ChibiLakeside.jsx'
import { batch } from '../src/art/chibi/wardrobe.js'

// Grip points are in prop space, so moving a prop moves all supporting hands.
function gripSpec(name, S, level) {
  const high = level === 2,
    t = S.bellyY
  switch (name) {
    case 'Ren':
      return {
        item: pathProp('ren'),
        at: [0, t + (high ? 0.045 : 0.017), 0.115],
        hands: { L: [-0.065, 0, 0.012], R: [0.065, 0, 0.012] },
      }
    case 'Mina':
      return {
        item: harbourProp(false),
        at: [0.022, t + (high ? 0.066 : 0.042), 0.094],
        angle: high ? -0.59 : -0.96,
        hands: { L: [0, -0.05, 0], R: [0, 0.027, 0] },
      }
    case 'Sota':
      return {
        item: pathProp('sota'),
        at: high ? [0, t + 0.027, 0.109] : [0.079, t + 0.023, 0.066],
        hands: high ? { L: [-0.039, -0.016, 0.019], R: [0.039, -0.016, 0.019] } : { R: [0.034, -0.02, 0.029] },
      }
    case 'Jiro':
      return {
        item: batch(tackle()),
        at: [0.145, t + (high ? 0.04 : 0.008), 0.098],
        angle: high ? -0.135 : -0.245,
        hands: { R: [0, 0, 0] },
      }
    case 'Ume':
      return {
        item: pathProp('ume'),
        at: [high ? -0.009 : -0.095, 0.192, high ? 0.096 : 0.091],
        hands: high ? { L: [0, 0, 0], R: [0.013, 0.016, 0.011] } : { L: [0, 0.002, 0] },
      }
  }
}
export function gripSetup(name, cfg, level) {
  const S = spec(cfg.body)
  const tool = gripSpec(name, S, level)
  if (!tool) {
    return {
      pose(B, st) {
        cfg.ext.life(B, st)
        B.upL.rotation.z += level === 2 ? -0.32 : -0.05
        B.foL.rotation.x -= level === 2 ? 0.3 : 0.09
      },
    }
  }
  const { item, at, angle = 0, hands } = tool
  item.position.fromArray(at)
  item.rotation.z = angle
  const grips = Object.entries(hands).map(([side, pos]) => ({
    side,
    point: new Vector3(...pos),
    target: new Vector3(),
  }))
  return {
    item,
    pose(B, st) {
      if (name === 'Ren') st.secondary?.basket(item,at[1])
      if (name === "Ume"  && level === 1) {
        const pitch = Math.asin((st.tipZ || 0) / .191)
        item.rotation.x = pitch
        item.position.y = .001 + .191 * Math.cos(pitch) + (st.tipY || 0)
      }
      for (const { side, point, target } of grips) {
        B['up' + side].rotation.set(-0.26, 0, side === 'L' ? -0.12 : 0.12)
        B['fo' + side].rotation.set(-1.12, 0, side === 'L' ? 0.46 : -0.46)
        item.localToWorld(target.copy(point))
        for (let i = 0; i < 3; i++) reachHand(B, S, side, target)
      }
    },
  }
}
