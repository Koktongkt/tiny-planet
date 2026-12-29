import {frogPads} from "./shoreWildlife.js"
import {bankPads} from './lakeMargin.js'
// Look A water caps (lake, pool, harbour) and the lake's lily pads, split out of zones.jsx so they load after startup.
import React, { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Outlines } from '@react-three/drei'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { R, LAKE_W, place } from '../world.js'
import { T, toon, INK } from '../common.jsx'
import { WATER_DROP } from './shoreSetting.js'
import {rot} from '../time/clock.js'
import {G} from '../game/store.js'
import {wind} from './wind.js'
import {goldenHour} from './lookoutEvents.js'
import {moonPath,cycle,envelope} from './lakeEvents.js'
import { berth, forward, waterRadius } from './lakeRide.js'
import { useLook } from './useLook.js'

// look A water: shallows to deep by distance from shore, ripple rings (src/world/waterLook.js)
export function ShapedWaterCap(props) { const L = useLook(); return L ? <ShapedWaterCapL L={L} {...props} /> : null }
function ShapedWaterCapL({ L, c, r, level, segs = [72, 14] }) {
  const { shoreWater, bakeShore } = L
  const mat = useMemo(() => shoreWater({ flow: false, centre: c }), [])
  const geo = useMemo(() => { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().normalize())
    const g = new THREE.SphereGeometry(R + level - WATER_DROP, segs[0], segs[1], 0, Math.PI * 2, 0, r); g.applyQuaternion(q); return bakeShore(g) }, [])
  useFrame(() => {
    const u=mat.uniforms
    u.uN.value=T.night
    u.uD.value=T.dusk
    if(u.uRain)u.uRain.value=T.rain||0
    if(u.uBoat){
      const day=G.s.day,rain=T.rain||0
      u.uSunset.value=goldenHour(rot.a,rain)
      u.uMoon.value=moonPath(day,T.night,rain) && (u.uEcho.value<0 || u.uEcho.value>7) ? T.night : 0
      const shoalClock=wind.time.value+day*13+49
      u.uShoal.value=envelope(cycle(shoalClock,0,71,22))*T.day*(1-rain)
      u.uShoalSide.value=Math.floor(shoalClock/71)%2 ? 1 : -1
      const p=window.__player
      const n=p?.rowing ? p.n : berth
      u.uBoat.value.copy(n).multiplyScalar(waterRadius)
      u.uHeading.value.copy(p?.rowing ? p.rowing.bow || p.fwd : forward).projectOnPlane(n).normalize()
    }
  })
  return <mesh geometry={geo} material={mat} />
}
// lily pads (look A): merged into one vertex-coloured mesh with one outline
export function LilyPads() { const L = useLook(); return L ? <LilyPadsL pads={L.LILY_PADS} /> : null }
function LilyPadsL({ pads }) {
  const geo = useMemo(() => { const parts = []
    for (const p of [...pads,...bankPads,...frogPads]) { const pl = place(p.n, 0, p.spin), m = new THREE.Matrix4().compose(p.n.clone().multiplyScalar(R + LAKE_W - WATER_DROP + 0.012), pl.q, new THREE.Vector3(1, 1, 1))
      const pad = new THREE.CylinderGeometry(p.s, p.s, 0.018, 18, 1, false, 0.35, Math.PI * 2 - 0.5); pad.deleteAttribute('uv'); parts.push([pad.applyMatrix4(m), p.white?'#80b956':'#63a857'])
      if (p.flower) {
        for(let i=0;i<10;i++){
          const petal=new THREE.SphereGeometry(1,6,4)
          petal.deleteAttribute('uv')
          petal.scale(.017,.012,.038).rotateX(i<5?-.39:-.89).translate(0,.031,.021).rotateY((i%5)*Math.PI*.4+(i<5?0:.63))
          parts.push([petal.applyMatrix4(m),p.white?(i<5?'#fffce8':'#fff3cc'):(i<5?'#ffd1de':'#ffa8c5')])
        }
        const heart=new THREE.SphereGeometry(.016,7,5).translate(0,.049,0)
        heart.deleteAttribute('uv')
        parts.push([heart.applyMatrix4(m),'#ffcf55'])
      } }
    return mergeGeometries(parts.map(([g, h]) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(h), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g })) }, [])
  return <mesh geometry={geo} material={useMemo(() => toon('#ffffff', { vertexColors: true }), [])}><Outlines thickness={0.006} color={INK} /></mesh>
}
