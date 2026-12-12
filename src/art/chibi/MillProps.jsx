import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3, BoxGeometry, CylinderGeometry, SphereGeometry, Group } from 'three'
import { batch } from './ChibiNatsu.jsx'
import { scoopCycle, delivery, ease, pinwheelAngle } from './millPose.js'
const wood = '#a36339',
  dark = '#74482e',
  red = '#bf4529',
  linen = '#ffdda1',
  gold = '#e5a842',
  flour = '#fff8dc',
  blue = '#589a99'
const box = (x, y, z, w, h, d, c) => [new BoxGeometry(w, h, d).translate(x, y, z), c]
const oval = (x, y, z, w, h, d, c) => [new SphereGeometry(1, 14, 10).scale(w, h, d).translate(x, y, z), c]
const drum = (x, y, z, r, h, c, s = r) => [new CylinderGeometry(r, s, h, 14).translate(x, y, z), c]
function sack(x = 0, y = 0, z = 0, k = 1) {
  const parts = [
    oval(0, 0.066, 0, 0.069, 0.082, 0.057, linen),
    drum(0, 0.15, 0, 0.044, 0.032, linen, 0.025),
    drum(0, 0.132, 0, 0.034, 0.012, red),
    ...[-1, 1].map((i) => [new BoxGeometry(0.008, 0.058, 0.006).rotateZ(i * 0.75).translate(0, 0.076, 0.057), red, false]),
  ]
  for (const [g] of parts) g.scale(k, k, k).translate(x, y + 0.012 * k, z)
  return parts
}
export function MillTable() {
  const table = useMemo(() => {
    const parts = [
      box(0, 0.171, 0, 0.6, 0.038, 0.28, wood),
      drum(0.105, 0.219, 0.03, 0.079, 0.054, dark, 0.053),
      oval(0.105, 0.246, 0.03, 0.073, 0.016, 0.073, flour),
      ...sack(0.219, 0.19, 0.012, 0.78),
      box(-0.123, 0.199, -0.094, 0.135, 0.018, 0.09, linen),
      ...sack(-0.275, 0.003, 0.145, 1.13),
    ]
    for (const x of [-0.245, 0.245]) for (const z of [-0.092, 0.092]) parts.push(box(x, 0.078, z, 0.053, 0.156, 0.053, dark))
    for (let i = -3; i <= 3; i++) {
      const x = 0.342 + i * 0.008
      parts.push(
        drum(x, 0.122, 0.042, 0.004, 0.235, gold),
        oval(x, 0.24 + 0.019 * Math.sin(i), 0.042, 0.009, 0.037, 0.009, gold),
      )
    }
    parts.push(drum(0.342, 0.09, 0.042, 0.046, 0.154, wood))
    return batch(parts)
  }, [])
  return <primitive object={table} />
}

function equipment(child, held) {
  const root = new Group()
  function add(key, parts, parent = root) {
    const obj = batch(parts)
    obj.name = key
    parent.add(obj)
    return obj
  }
  if (held && child) {
    const pin = add('pin', [drum(0, 0.054, 0, 0.005, 0.19, wood)])
    const sails = add(
      'sails',
      ['#eb6954', '#96bd53', '#ffcc59', '#6caed5']
        .map((c, i) => [
          new CylinderGeometry(0.029, 0.004, 0.069, 3)
            .rotateZ(0.32)
            .translate(0, 0.04, 0)
            .rotateZ((i * Math.PI) / 2),
          c,
        ])
        .concat([oval(0, 0, 0.013, 0.014, 0.014, 0.014, gold)]),
      pin,
    )
    sails.position.set(0, 0.14, 0.012)
    pin.rotation.x = 0.16
    add('stamp', [drum(0, -0.011, 0, 0.012, 0.042, wood), box(0, -0.027, 0, 0.046, 0.012, 0.042, red)])
    add('can', [
      drum(0, -0.065, 0, 0.047, 0.071, blue),
      box(0, -0.027, 0, 0.009, 0.056, 0.01, blue),
      [new CylinderGeometry(0.013, 0.009, 0.092, 9).rotateX(0.97).translate(0, -0.05, 0.069), blue],
    ])
  } else if (held) {
    const scoop = add('scoop', [box(0, 0, 0.029, 0.014, 0.016, 0.103, wood), drum(0, 0, 0.093, 0.04, 0.03, wood, 0.024)])
    add('flour', [oval(0, 0.015, 0.093, 0.036, 0.012, 0.036, flour)], scoop)
  } else {
    add('small', sack(0, 0, 0, 0.68))
    if (child) {
      add(
        'butterfly',
        [-1, 1].map((i) => oval(i * 0.016, 0, 0, 0.015, 0.006, 0.023, gold)),
      )
    } else {
      add('sack', sack(0, 0, 0, 1.13))
      const cart = [box(0, 0.127, 0.37, 0.28, 0.034, 0.29, wood)]
      for (const i of [-1, 1]) {
        cart.push(
          box(0.09 * i, 0.207, 0.193, 0.02, 0.02, 0.26, dark),
          box(0.135 * i, 0.17, 0.37, 0.018, 0.09, 0.29, wood),
          ...sack(i * 0.065, 0.139, 0.37, 0.94),
          [new CylinderGeometry(0.088, 0.088, 0.03, 14).rotateZ(Math.PI / 2).translate(0.16 * i, 0.088, 0.37), dark],
        )
      }
      add('cart', cart)
    }
  }
  return root
}
export function Tools({ held, child, st }) {
  const ref = useRef()
  const contact = useMemo(() => new Vector3(), [])
  const root = useMemo(() => equipment(child, held), [held, child])
  useFrame((_, dt) => {
    const t = st.millTime || 0,
      a = st.act,
      lift = a === 'lift'
    for (const o of root.children) {
      const key = o.name
      o.visible =
        key === st.millCarry ||
        key === a ||
        (lift && (key === 'sack' || (key === 'small' && (child ? t >= 4 : t < 4)))) ||
        (key === 'butterfly' && a === 'chase')
      if (!o.visible) continue
      if (key === 'pin') {
        const sails = o.children.at(-1)
        if (a === 'wind') sails.rotation.z = -pinwheelAngle(t)
        else sails.rotation.z -= dt * 6
      }
      if (key === 'can') o.rotation.x = a === 'sprinkle' ? 0.82 + 0.12 * Math.sin(t * 3) : 0
      if (key === 'scoop') {
        const { tip, full } = scoopCycle(t)
        o.rotation.z = tip * 1.86
        o.children.at(-1).scale.y = full
        o.children.at(-1).visible = full > 0.05
      }
      if (key === 'butterfly') o.position.set(0.15 * Math.sin(3 * t), 0.34 + 0.07 * Math.cos(t * 4), 0.21)
      if (key === 'sack' || key === 'small') {
        // Keep the stitched mark facing the same way through the handoff.
        o.rotation.y = ((child ? -1 : 1) * Math.PI) / 2
        const { effort, moveAside, offer, receive, shoulder } = delivery(lift ? t : 6)
        if (key === 'sack')
          o.position.set(
            0.14 * moveAside - 0.013 * shoulder,
            0.004 + 0.009 * effort + 0.286 * shoulder,
            0.186 - 0.078 * moveAside - 0.071 * shoulder,
          )
        else if (child) o.position.set(0, 0.138 - 0.027 * receive, 0.16 - 0.033 * receive)
        else {
          o.position.set(-0.145 * (1 - offer), 0.004 + 0.119 * offer, 0.104 + 0.073 * offer)
          // Follow the lifting hand between the floor and the shared transfer point.
          if (t > 2.39 && t < 3.96) {
            const grip = ref.current.parent.getObjectByName('left-hand')
            if (grip) {
              root.worldToLocal(grip.getWorldPosition(contact))
              contact.y -= 0.097
              o.position.lerp(contact, ease(t, 2.39, 2.67) - ease(t, 3.59, 3.96))
            }
          }
        }
      }
    }
  })
  return (
    <group ref={ref} name={held ? 'mill-grip' : 'mill-cargo'}>
      <primitive object={root} />
    </group>
  )
}
