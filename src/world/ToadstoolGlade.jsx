// Draws the toadstool glade (gladeLayout.js holds its layout; App.jsx registers its blockers): the small trees as swaying, seasonal
// instances, the toadstools, logs and stumps as one body and one outline, the flower drifts, and the ring's glow after dark.
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { R, place } from '../world.js'
import { composeStatic } from '../props/kit.js'
import { KINDS, shiningParts } from '../props/items/glade.js'
import { Cull } from '../zones.jsx'
import { TreeSet } from './TreeSet.jsx'
import { wildflowers, flowerDetail } from './MeadowField.jsx'
import { eveningGlow, softHalo } from './softGlow.js'
import { shine } from './gladeWork.js'
import { GladePlay } from './GladePlay.jsx'
import { GLADE, GLADE_TREES, HOME_S, LOGS, RING, RING_R, STUMPS, TOADSTOOLS } from './gladeLayout.js'
import { gladeFlowers } from './gladeFlora.js'

const SETS = Object.entries(GLADE_TREES.reduce((o, t) => { (o[t.id] ||= []).push({ ...place(t.n, -.02, t.spin), s: t.s }); return o }, {}))
const MIDDLE = GLADE.clone().multiplyScalar(R), PROP = { round: 'toadRound', parasol: 'toadParasol', button: 'toadButton' }
/** where a piece stands, around the glade's middle */
const frame = ({ n, spin, s }) => { const at = place(n, -.008, spin); return new THREE.Matrix4().compose(at.pos.sub(MIDDLE), at.q, new THREE.Vector3().setScalar(HOME_S * s)) }

/** everything that stands still, around the glade's middle (ink fades by the distance to a mesh's origin: hull.js) */
export function gladePieces() {
  const model = composeStatic(k => {
    for (const t of TOADSTOOLS) k.use(PROP[t.kind], frame(t), { c: t.c, lean: t.lean, tier: 1 })
    for (const l of LOGS) k.use('gladeLog', frame(l))
    for (const s of STUMPS) k.use('gladeStump', frame(s))
  })
  model.position.copy(MIDDLE)
  return model
}
const release = (o) => o.traverse(m => m.isMesh && m.geometry.dispose())

function Flowers() {
  const blooms = useMemo(() => { const items = gladeFlowers(); return wildflowers(items, items) }, [])
  useEffect(() => () => blooms.traverse(m => { if (m.isInstancedMesh) { m.userData.close.dispose(); m.userData.far?.dispose(); m.material.dispose(); m.dispose() } }), [blooms])
  useFrame(() => flowerDetail(blooms))
  return <primitive object={blooms} />
}

// ---- the ring at night: no lights, only shining caps, a pool on the grass under each, a soft halo and drifting specks ----
export const MINT = '#55dbbb', SPECKS = 26
const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }
/** the ring's caps, gills and spots as one shell; vertex colour is how strongly each part shines */
export function ringShell() {
  const bits = []
  for (const t of TOADSTOOLS.slice(0, RING.length)) for (const [geo, m, strength] of shiningParts({ kind: t.kind, tier: 1, lean: t.lean })) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(frame(t).multiply(m)); g.deleteAttribute('uv'); g.deleteAttribute('normal')
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(strength), 3)); bits.push(g)
  }
  const shell = mergeGeometries(bits); bits.forEach(g => g.dispose())
  return shell
}
function pools() {
  const bits = TOADSTOOLS.slice(0, RING.length).map(t => { const at = place(t.n, .03, 0); return new THREE.PlaneGeometry(.75, .75).rotateX(-Math.PI / 2).applyMatrix4(new THREE.Matrix4().compose(at.pos.sub(MIDDLE), at.q, new THREE.Vector3(1, 1, 1))) })
  const all = mergeGeometries(bits); bits.forEach(g => g.dispose())
  return all
}
const points = (list) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list, 3))
const specks = () => points(new Array(SPECKS * 3).fill(0)).setAttribute('color', new THREE.Float32BufferAttribute(new Array(SPECKS * 3).fill(0), 3)) // colour fades each one in and out
const _v = new THREE.Vector3()
function RingGlow() {
  const root = useRef(), near = useRef(0)
  const g = useMemo(() => {
    const map = softHalo(), mat = (C, o) => new C({ color: MINT, opacity: 0, ...additive, ...o })
    const tops = TOADSTOOLS.slice(0, RING.length).flatMap(t => { const K = KINDS[t.kind]; return _v.set(0, K.stem + K.h * .3, 0).applyMatrix4(frame(t)).toArray() })
    const up = GLADE, side = new THREE.Vector3(0, 1, 0).cross(up).normalize(), ahead = up.clone().cross(side)
    return {
      map, up, geos: [ringShell(), pools(), points(tops), specks()],
      mats: [mat(THREE.MeshBasicMaterial, { vertexColors: true }), mat(THREE.MeshBasicMaterial, { map }), mat(THREE.PointsMaterial, { map, size: .62 }), mat(THREE.PointsMaterial, { map, size: .07, color: '#a9f0da', vertexColors: true })],
      specks: Array.from({ length: SPECKS }, (_, i) => { const a = i * 2.39996, q = RING_R * (.25 + .85 * Math.sqrt((i * .618) % 1)); return { a, base: side.clone().multiplyScalar(Math.sin(a) * q).addScaledVector(ahead, Math.cos(a) * q), t: (i * .381) % 1, v: .09 + .05 * ((i * .73) % 1) } }), side, ahead,
    }
  }, [])
  useEffect(() => () => { g.geos.forEach(x => x.dispose()); g.mats.forEach(x => x.dispose()); g.map.dispose() }, [g])
  useFrame(({ clock }, dt) => {
    const evening = eveningGlow(), P = window.__player; root.current.visible = evening > .01
    if (!root.current.visible) return
    const inside = P && P.n.angleTo(GLADE) * R < RING_R ? 1 : 0, t = clock.elapsedTime
    near.current += (inside - near.current) * Math.min(1, dt * 2.2)
    const k = shine(evening, near.current) * (1 + .05 * Math.sin(t * 1.3)), [caps, pool, halo, speck] = g.mats
    caps.opacity = k; pool.opacity = .5 * k; halo.opacity = .36 * k; speck.opacity = evening * (.35 + .65 * near.current)
    const { position: pos, color: fade } = g.geos[3].attributes
    g.specks.forEach((s, i) => { // they rise from the lawn, swaying, and start again below
      const u = (s.t + t * s.v) % 1, sway = .05 * Math.sin(t * .8 + s.a)
      _v.copy(s.base).addScaledVector(g.up, .04 + .62 * u).addScaledVector(g.side, sway).addScaledVector(g.ahead, sway * Math.cos(s.a))
      const w = Math.sin(Math.PI * u); pos.setXYZ(i, _v.x, _v.y, _v.z); fade.setXYZ(i, w, w, w)
    })
    pos.needsUpdate = fade.needsUpdate = true
  })
  const quiet = { frustumCulled: false, raycast: () => null }
  return <group ref={root} position={MIDDLE} visible={false}>
    <mesh geometry={g.geos[1]} material={g.mats[1]} renderOrder={1} {...quiet} />
    <mesh geometry={g.geos[0]} material={g.mats[0]} renderOrder={2} {...quiet} />
    <points geometry={g.geos[2]} material={g.mats[2]} renderOrder={3} {...quiet} />
    <points geometry={g.geos[3]} material={g.mats[3]} renderOrder={3} {...quiet} />
  </group>
}
export default function ToadstoolGlade() {
  const pieces = useMemo(gladePieces, [])
  useEffect(() => () => release(pieces), [pieces])
  return <>
    {SETS.map(([id, items]) => <TreeSet key={id} id={id} items={items} />)}
    <GladePlay />
    <Cull n={GLADE} d={13}><primitive object={pieces} /><Flowers /><RingGlow /></Cull>
  </>
}
