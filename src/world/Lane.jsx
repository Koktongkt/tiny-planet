// The village lane pieces (lazy chunk; layout and blockers: world/lane.js): letterboxes, washing lines, path lanterns.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { R, around, height, wind } from '../world.js'
import { T } from '../common.jsx'
import { makeProp } from '../props/kit.js'
import { propInstances } from '../props/instances.js'
import { WASHING } from '../props/items/lane.js'
import '../props/items/market.js'
import { enableOutdoorShadows } from './outdoorLight.js'
import { eveningGlow, softHalo } from './softGlow.js'
import { LAMP_SCALE, LAMP_SPOTS, LETTERBOX_SPOTS, WASHING_SPOTS, standing } from './lane.js'

const stand = (g, at) => { at.decompose(g.position, g.quaternion, g.scale); return g }

function Letterboxes() {
  const boxes = useMemo(() => LETTERBOX_SPOTS.map(s => enableOutdoorShadows(stand(makeProp('letterbox-' + s.id), standing(s)))), [])
  return boxes.map((g, i) => <primitive key={i} object={g} />)
}

// the line and its posts stand still; the washing swings from the rope in the shared wind
function WashingLine({ spot, phase }) {
  const { line, cloth } = useMemo(() => {
    const line = stand(makeProp('washing-line', { load: spot.load, basket: spot.basket, part: 'line' }), standing(spot))
    const cloth = new THREE.Group(), load = makeProp('washing-line', { load: spot.load, part: 'cloth' })
    cloth.position.y = WASHING.rope; load.position.y = -WASHING.rope
    cloth.add(load); line.add(cloth)
    return { line: enableOutdoorShadows(line), cloth }
  }, [spot])
  useFrame(() => { const t = wind.time.value + phase; cloth.rotation.x = -.04 - .055 * Math.sin(2.6 * t) - .03 * Math.sin(1.37 * t + 1) })
  return <primitive object={line} />
}

// soft light on the grass round each lantern's foot: one mesh bent over the ground, no light source
const POOL_R = .78, RINGS = 6, SPOKES = 20
function poolGeo() {
  const pos = [], uv = [], index = []
  LAMP_SPOTS.forEach(({ n }, k) => {
    const first = k * (1 + RINGS * SPOKES)
    const put = (r, a) => { const p = r ? around(n, r * POOL_R / R, a) : n.clone(); pos.push(...p.multiplyScalar(R + height(p) + .014).toArray()); uv.push(.5 + Math.cos(a) * r / 2, .5 + Math.sin(a) * r / 2) }
    put(0, 0)
    for (let i = 1; i <= RINGS; i++) for (let j = 0; j < SPOKES; j++) put(i / RINGS, j / SPOKES * Math.PI * 2)
    for (let j = 0; j < SPOKES; j++) {
      const j1 = (j + 1) % SPOKES
      index.push(first, first + 1 + j, first + 1 + j1)
      for (let i = 0; i < RINGS - 1; i++) { const a = first + 1 + i * SPOKES, b = a + SPOKES; index.push(a + j, b + j, b + j1, a + j, b + j1, a + j1) }
    }
  })
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setIndex(index)
}
function Lanterns() {
  const { day, lit } = useMemo(() => {
    const at = LAMP_SPOTS.map(s => standing(s, LAMP_SCALE))
    const [day, lit] = [false, true].map(lit => enableOutdoorShadows(propInstances('market-streetlamp', { lit }, at, { cull: true })))
    lit.visible = false
    return { day, lit }
  }, [])
  const pool = useMemo(() => {
    const map = softHalo()
    return { map, geo: poolGeo(), mat: new THREE.MeshBasicMaterial({ map, color: '#ffa54a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }) }
  }, [])
  useEffect(() => () => { for (const g of [day, lit]) for (const m of g.children) if (m.isInstancedMesh) m.dispose(); pool.geo.dispose(); pool.mat.dispose(); pool.map.dispose() }, [day, lit, pool])
  const ground = useRef()
  useFrame(({ clock }) => {
    const on = T.night + T.dusk * .8 > .35, k = eveningGlow(), t = clock.elapsedTime // (the same dusk switch as the market's lamps)
    lit.visible = on; day.visible = !on
    ground.current.visible = k > .01
    pool.mat.opacity = .42 * k * (1 + .035 * Math.sin(t * 2.1) + .02 * Math.sin(t * 5.3))
  })
  return <><primitive object={day} /><primitive object={lit} /><mesh ref={ground} geometry={pool.geo} material={pool.mat} renderOrder={1} visible={false} raycast={() => null} /></>
}
export default function Lane() {
  return <><Letterboxes />{WASHING_SPOTS.map((s, i) => <WashingLine key={s.load} spot={s} phase={i * 1.9} />)}<Lanterns /></>
}
