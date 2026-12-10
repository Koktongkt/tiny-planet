// Sachi's handcart while it is away from the yard (App.jsx Walker, beside her): rolled in front of her while she
// pushes it (st.cart 'push': its grips steer her hands), or left standing where she let go of it ('left', e.g. in the
// square while she carries the bales to the stalls). At home it is the parked cart in world/RiceCrop.jsx instead.
import React, {useMemo, useRef} from 'react'
import * as THREE from 'three'
import {useFrame} from '@react-three/fiber'
import {R, height} from '../world.js'
import {buildCart} from './FarmCart.js'
import {CART_REACH} from './farmYard.js'

const IDENT = new THREE.Quaternion(), _p = new THREE.Vector3(), _d = new THREE.Vector3()
export default function CartRig({st}) {
  const cart = useMemo(buildCart, []), anchor = useRef(), last = useMemo(() => ({p: new THREE.Vector3(), ok: false}), [])
  useFrame((_, dt) => {
    const a = anchor.current, c = cart.group, walker = a?.parent, planet = walker?.parent
    if (!planet) return
    const mode = st.cart
    c.visible = !!mode
    cart.load(st.cartBales || 0)
    if (mode === 'push') {
      if (c.parent !== a) a.attach(c)
      const k = Math.min(1, dt * 5)
      c.position.x += -c.position.x * k; c.position.z += (CART_REACH - c.position.z) * k
      c.quaternion.slerp(IDENT, k)
      // keep the wheels on the ground under the cart (her own feet set her height)
      c.updateWorldMatrix(true, false); _p.setFromMatrixPosition(c.matrixWorld); planet.worldToLocal(_p)
      const lift = R + height(_d.copy(_p).normalize()) - _p.length()
      c.position.y += Math.max(-.05, Math.min(.05, lift)) * Math.min(1, dt * 12)
      st.cartGrips = cart.grips
    } else {
      if (mode === 'left' && c.parent === a) planet.attach(c)
      if (!mode && c.parent !== a) { a.attach(c); c.position.set(0, 0, CART_REACH); c.quaternion.identity() }
      st.cartGrips = null
    }
    c.getWorldPosition(_p)
    if (last.ok && mode === 'push') cart.roll(Math.min(.05, _p.distanceTo(last.p)))
    last.p.copy(_p); last.ok = true
  })
  return <group ref={anchor}><primitive object={cart.group}/></group>
}
