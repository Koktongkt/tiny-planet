import { MathUtils, Vector3 } from 'three'
import { reachHand } from '../../art/chibi/cartGrip.js'
const { sin, cos, PI } = Math
export const ease = MathUtils.smoothstep
export const hold = (t, a, b, c, d) => ease(t, a, b) - ease(t, c, d)

// Use the same dimensions for the standing pattern and seated deformation.
export const millWaist = (S, child) => S.bellyY + (child ? 0.034 : 0.0265)
export const millHem = (S, child) => (child ? S.knY + 0.018 : 0.101)

// Bend the front panel over the thighs. The pocket, embroidery and ink use
// exactly the same warp. The back and waistband stay attached to the hips.
export function seatedPoint(x, y, z, S, child) {
  const waist = millWaist(S, child),
    hem = millHem(S, child)
  const u = Math.max(0, (waist - y) / (waist - hem))
  const front = ease(z, -0.017, 0.063),
    lap = ease(u, 0.015, 0.55)
  const knee = ease(u, 0.61, 1.02)
  const dz = front * (0.043 * lap + 0.004 * knee)
  const dy = front * ((waist - hem) * 0.345 * lap - 0.02 * knee)
  return [x * (1 + 0.055 * lap * front), y + dy, z + dz]
}

export function drape(meshes, S, child, root, patterns) {
  const grip = root.getObjectByName('mill-grip')
  const panels = meshes.map(({ geometry: g }, panel) => {
    const pos = g.attributes.position,
      normal = g.attributes.normal
    // wearCloth expands the immutable sewing pattern to get flat normals.
    // Reuse that pattern for the standing pose and bend each vertex once.
    const pattern = patterns?.[panel].geometry
    const order = pattern?.index?.array
    const rest = pattern ? pattern.attributes.position.array : pos.array.slice()
    const restN = pattern ? pattern.attributes.normal.array : normal.array.slice()
    const seated = new Float32Array(rest.length)
    for (let i = 0; i < rest.length; i += 3) seated.set(seatedPoint(rest[i], rest[i + 1], rest[i + 2], S, child), i)
    for (let v = 0; v < pos.count; v++) {
      const i = order ? 3 * order[v] : 3 * v
      pos.setXYZ(v, seated[i], seated[i + 1], seated[i + 2])
    }
    g.computeVertexNormals()
    // A flat triangle has one normal repeated on its three corners.
    const stride = g.index ? 1 : 3
    const seatedN = new Float32Array(normal.array.length / stride)
    for (let v = 0; v < pos.count; v++) {
      const i = order ? 3 * order[v] : 3 * v
      if (v % stride === 0) {
        const n = 3 * v / stride
        seatedN[n] = normal.getX(v)
        seatedN[n + 1] = normal.getY(v)
        seatedN[n + 2] = normal.getZ(v)
      }
      pos.setXYZ(v, rest[i], rest[i + 1], rest[i + 2])
      normal.setXYZ(v, restN[i], restN[i + 1], restN[i + 2])
    }
    return (amount) => {
      for (let v = 0; v < pos.count; v++) {
        const i = order ? 3 * order[v] : 3 * v
        const n = 3 * Math.floor(v / stride)
        for (let c = 0; c < 3; c++) {
          pos.array[3 * v + c] = rest[i + c] + amount * (seated[i + c] - rest[i + c])
          normal.array[3 * v + c] = restN[i + c] + amount * (seatedN[n + c] - restN[i + c])
        }
      }
      pos.needsUpdate = normal.needsUpdate = true
    }
  })
  let last = 0
  return (st) => {
    const blend = st.act === 'sit' ? ease(st.actW || 0, 0, 0.85) : 0
    if (last !== blend) {
      for (const update of panels) update(blend)
      last = blend
    }
    if (grip) {
      grip.quaternion.identity()
      for (let b = grip.parent.parent; b?.isBone; b = b.parent) grip.quaternion.premultiply(b.quaternion)
      grip.quaternion.invert()
    }
  }
}

const target = new Vector3()
export function millPose(child, S) {
  return (a, B, mix, st, _, w) => {
    const t = st.millTime || 0,
      s = sin(3 * t)
    const head = (x) => mix(B.head, 'x', x)
    const arm = (side, x, z = -S.armA, el = -0.38) => {
      mix(B['up' + side], 'x', x)
      mix(B['up' + side], 'z', side === 'R' ? z : -z)
      mix(B['fo' + side], 'x', el)
    }
    const hand = (k, x, y, z) => {
      arm(k, -0.56, -S.armA, -0.74)
      target.set(x, y, z)
      B.root.parent.localToWorld(target)
      reachHand(B, S, k, target)
    }
    const both = (x, y, z) => {
      for (const k of ['R', 'L']) hand(k, k === 'R' ? x : -x, y, z)
    }
    const bend = (x) => {
      mix(B.chest, 'x', x)
      head(x * 0.5)
    }
    const tilt = (pitch, yaw, roll) => {
      head(pitch)
      mix(B.head, 'y', yaw)
      mix(B.head, 'z', roll)
    }
    const crouch = (amount) => {
      const angle = 0.76 * amount
      for (const side of ['R', 'L']) {
        mix(B['th' + side], 'x', -angle)
        mix(B['sh' + side + 'n'], 'x', 2 * angle)
        mix(B['ft' + side], 'x', -angle)
      }
      B.root.position.y -= (S.hipY - S.anY) * (1 - cos(angle)) * w
    }
    if (a === 'sit') {
      const glance = hold(t, child ? 1.3 : 2, child ? 2 : 2.85, 4, 5.2),
        settle = ease(t, 3.2, 6.1)
      for (const k of ['R', 'L']) {
        const swing = child ? 0.31 * sin(3 * t + (k === 'R' ? 0 : 2.8)) * (1 - 0.79 * settle) : 0
        mix(B['th' + k], 'x', -1.52 + 0.12 * swing)
        mix(B['sh' + k + 'n'], 'x', 1.43 + swing)
        mix(B['ft' + k], 'x', -0.24 * swing)
        arm(k, -0.67, -S.armA, -0.52)
      }
      mix(B.chest, 'z', (child ? -0.19 : 0.055) * settle)
      tilt(-0.092 + (child ? -0.14 : 0.24) * glance, (child ? 0.44 : -0.41) * glance, (child ? -0.12 : 0.045) * settle)
    } else if (a === 'scoop') {
      const { dip, across, tip } = scoopCycle(t)
      bend(0.16 + 0.15 * dip + 0.06 * tip)
      mix(B.chest, 'y', -0.28 + 0.36 * across)
      tilt(0.21 + 0.08 * dip, -0.12 + 0.22 * across, 0.035 * tip)
      hand('L', -0.078, 0.236, 0.135)
      hand('R', -0.041 + 0.103 * across, 0.295 - 0.074 * dip + 0.034 * across - 0.013 * tip, 0.102 + 0.011 * dip)
    } else if (a === 'stamp') {
      const u = t % 4,
        press = hold(u, 0.73, 1.07, 1.44, 2.04),
        inspect = hold(u, 1.6, 2.28, 2.86, 3.6)
      bend(0.035 + 0.08 * press + 0.045 * inspect)
      tilt(0.085 + 0.03 * press, -0.09 * inspect, 0.14 * inspect)
      hand('L', -0.018, 0.253, 0.112)
      hand('R', 0.06 + 0.025 * inspect, 0.343 - 0.038 * press - 0.011 * inspect, 0.125)
    } else if (a === 'nose') {
      const laugh = hold(t, child ? 4.36 : 4.88, child ? 4.95 : 5.46, 5.75, 6.65),
        chuckle = laugh * sin((t - (child ? 0 : 0.32)) * 8)
      mix(B.chest, 'x', 0.04 + 0.063 * laugh + 0.029 * chuckle)
      if (child) {
        const point = hold(t, 0.22, 0.82, 1.51, 2.04) + hold(t, 2.89, 3.34, 3.81, 4.36),
          shake = hold(t, 1.96, 2.28, 2.8, 3.13)
        tilt(-0.28 + 0.055 * chuckle, 0.34 * shake * sin(9 * (t - 2)), 0.115 * point - 0.09 * laugh)
        arm('R', -0.13 - 1.69 * point - 0.66 * laugh, -0.31, -0.34 - 0.95 * laugh)
        arm('L', -0.16 - 0.15 * laugh)
      } else {
        const wipe = hold(t, 0.76, 1.55, 4.07, 4.78),
          correct = ease(t, 2.88, 3.57),
          rub = hold(t, 1.48, 1.7, 1.93, 2.21) + hold(t, 3.55, 3.73, 4, 4.2)
        tilt(0.136 - 0.11 * wipe + 0.06 * chuckle, -0.078 * wipe, -0.133 * hold(t, 2, 2.4, 2.85, 3.38) + 0.073 * laugh)
        hand(
          'R',
          0.105 - 0.097 * correct * wipe + 0.017 * sin(12 * t) * rub,
          0.176 + wipe * (S.headC.y - 0.245 + 0.017 * correct),
          0.045 + 0.089 * wipe,
        )
        arm('L', -0.16 - 0.13 * laugh)
      }
    } else if (a === 'wind') {
      const guide = hold(t, 0.22, 1.7, 2.76, 4.42),
        smile = hold(t, 2.74, 3.42, 4.2, 5.41)
      if (child) {
        arm('R', -1.04 - 0.24 * smile, -0.43, -0.23)
        mix(B.chest, 'z', -0.085 * smile)
        tilt(0.09 - 0.36 * smile, 0.117 - 0.12 * smile, -0.13 * smile)
        arm('L', -0.11, 0.04 + 0.34 * smile)
      } else {
        crouch(0.87 * guide)
        bend(0.29 * guide)
        tilt(0.13 + 0.048 * guide + 0.095 * hold(t, 3.65, 4, 4.1, 4.51), -0.09 * guide, -0.05 * smile)
        arm('L', -0.17 - 1.16 * guide, -0.34, -0.28)
        arm('R', -0.23 - 0.27 * guide)
      }
    } else if (a === 'lift') {
      const { effort, moveAside, offer, receive, shoulder } = delivery(t)
      if (child) {
        const reach = hold(t, 2.95, 3.92, 4, 5.1)
        crouch(0.91 * effort)
        bend(0.13 + 0.32 * effort + 0.19 * reach)
        tilt(0.075 + 0.1 * effort - 0.29 * hold(t, 1.43, 2.22, 2.69, 3.63) - 0.31 * receive, 0, 0.08 * receive)
        both(0.064, 0.181 - 0.065 * effort + 0.021 * reach, 0.098 + 0.041 * effort + 0.063 * reach + 0.04 * receive)
      } else {
        const squat = hold(t, 1.12, 1.88, 2.6, 3.44) + hold(t, 4.01, 4.56, 4.69, 5.61)
        crouch(squat)
        bend(0.1 + 0.344 * squat + 0.25 * (offer - receive))
        tilt(0.1 + 0.051 * squat, 0.165 * moveAside - 0.32 * (offer - receive), -0.08 * shoulder)
        hand(
          'R',
          0.102 - 0.068 * effort + 0.041 * moveAside,
          0.186 - 0.053 * squat + 0.147 * shoulder,
          0.074 + 0.058 * squat,
        )
        hand(
          'L',
          -0.114 + 0.076 * offer - 0.062 * receive,
          0.173 - 0.053 * squat + 0.009 * (offer - receive),
          0.086 + 0.079 * (offer - receive),
        )
      }
    } else if (a === 'count') {
      tilt(-0.31, 0.14 * s, 0.05)
      arm('R', -1.91 + 0.14 * s, -0.34)
    } else if (a === 'dust') {
      bend(0.12)
      both(0.032 + 0.02 * s, 0.218, 0.137)
    } else if (a === 'chase') {
      tilt(-0.18, 0.34 * s, 0.1 * s)
      arm('R', -1.48 + 0.24 * s, -0.4)
      arm('L', -0.47, 0.45)
    } else if (st.millCarry) {
      switch (st.millCarry) {
        case 'pin':
          arm('R', -0.96, -0.16)
          break
        case 'can':
          arm('R', a === 'sprinkle' ? -1 : -0.48, -0.33)
          head(0.2)
          break
        case 'small':
          both(0.058, 0.184, 0.135)
          break
        case 'sack':
          hand('R', 0.147, 0.31, 0.09)
          mix(B.chest, 'z', 0.09)
          break
        case 'cart':
          both(0.09, 0.216, 0.083)
          break
      }
    } else if (a === 'grass') {
      mix(B.root, 'x', -PI / 2)
      B.root.position.y += 0.093 * w
      head(0.13)
    } else if (a === 'draw') {
      bend(0.19)
      both(0.08, 0.245 + 0.053 * s, 0.139)
    } else if (a === 'breeze') {
      tilt(-0.1, 0.16 * s, 0.03)
      if (!child) hand('R', 0.13, 0.49, 0.08)
    } else return false
    return true
  }
}

// Integrate a smooth acceleration from 1 to 10 rad/s. Using the shared
// clock keeps the sails in sync with Genji's gesture during pauses.
export function pinwheelAngle(t) {
  const u = MathUtils.clamp((t - 1.7) / 0.9, 0, 1)
  return t + 9 * (0.9 * u ** 3 * (1 - u / 2) + Math.max(0, t - 2.6))
}

export function scoopCycle(time) {
  const t = time % 4
  return {
    dip: hold(t, 0, 0.54, 0.75, 1.32),
    across: hold(t, 0.95, 1.92, 2.94, 4),
    tip: hold(t, 1.95, 2.35, 2.72, 3.12),
    full: hold(t, 0.48, 0.79, 2.21, 2.62),
  }
}
export function delivery(t) {
  return {
    effort: hold(t, 0.12, 0.75, 1.36, 1.99),
    moveAside: ease(t, 1.66, 2.51),
    offer: ease(t, 2.56, 3.84),
    receive: ease(t, 3.97, 4.94),
    shoulder: ease(t, 4.47, 5.94),
  }
}
