import { nearNorthWalk } from './world/northWood.js'
import {deckLevel} from './world/harbourPlan.js'
import { outsideKeeperRocks } from './world/keeperLayout.js'
// layered edge vegetation (lazy chunk, mounted in an idle slot after the first frame)
import * as THREE from 'three'
import React, { useMemo } from 'react'
import { R, rnd, place, randDir, around, pathDir, streamDir, streamHalf, windify } from './world.js'
import { C, toon, Instanced } from './common.jsx'
import { VEG_OLD } from './world/vegFlag.js'
import { foliage, fernGeo, tallGrassGeo, shrubGeo, shrubLo } from './scenery.js'
const _ev = new THREE.Vector3()
export default function EdgeVeg({ W }) {
  const { TREES, FIRS, HOUSES, onHouse, vergeOK, outsideHomeYard, outsideMarket, busy, DENS, TOUCH } = W
  const S = useMemo(() => {
    const ferns = [], shrubs = [], tall = [], fc = C('#7fb86a'), sc = ['#6fa860', '#86b86a', '#5f9a5a'].map(C), gc = C('#9ccf72')
    const put = (arr, n, s, c, lift = -0.005) => { if (vergeOK(n)) { const item = { ...place(n, lift, rnd() * 6.28), s, c }; if (VEG_OLD) arr.push(item) } }
    // the mossy boulders are gone; each one still takes its three draws
    const retiredRock = (n) => { rnd(); rnd(); if (vergeOK(n)) rnd() }
    for (const t of [...TREES, ...FIRS]) { if (rnd() < 0.35) continue; const k = 1 + Math.floor(rnd() * 3); for (let j = 0; j < k; j++) put(ferns, around(t.n, (0.12 + rnd() * 0.2) / R, rnd() * 6.28), 0.75 + rnd() * 0.6, fc.clone().multiplyScalar(0.85 + rnd() * 0.3)) }
    HOUSES.forEach((h, i) => { if (W.catalog?.[i]) return; const w = 0.55 + (i % 3) * 0.1; for (const [x, z] of [[-w / 2 - 0.07, -0.18], [w / 2 + 0.07, 0.12], [-w / 2 - 0.06, 0.15], [w / 2 + 0.08, -0.2], [-0.24, -0.33], [0.2, -0.32], [w / 2 - 0.05, 0.36]]) { if (rnd() < 0.25) continue; const n = onHouse(i, x, z); shrubs.push({ ...place(n, -0.01, rnd() * 6.28), s: 0.7 + rnd() * 0.5, c: sc[Math.floor(rnd() * 3)].clone() }) } })
    for (let i = 0; i < 1300 * DENS * (TOUCH ? 0.42 : 1); i++) { const t = rnd() * Math.PI * 2, fn = rnd() < 0.62 ? pathDir : streamDir, c = fn(t).normalize(); const f = fn(t + 0.01).normalize().sub(c), side = _ev.crossVectors(c, f).normalize(), off = (rnd() < 0.5 ? -1 : 1) * ((fn === streamDir ? streamHalf(t) + 0.05 : 0.2) + rnd() * 0.22) / R
      const n = c.clone().addScaledVector(side, off).normalize(); const r = rnd(); if (r < 0.62) put(tall, n, 0.7 + rnd() * 0.7, gc.clone().multiplyScalar(0.85 + rnd() * 0.25)); else if (r < 0.8) put(shrubs, n, 0.6 + rnd() * 0.5, sc[Math.floor(rnd() * 3)].clone()); else if (r < 0.88) retiredRock(n) }
    for (let i = 0; i < 260 * DENS; i++) { const n = randDir(); if (busy(n)) continue; retiredRock(n); if (rnd() < 0.5) put(ferns, around(n, 0.12 / R, rnd() * 6), 0.7 + rnd() * 0.4, fc.clone()) }
    const clear = ({ n }) => deckLevel(n,-.14)===null && outsideHomeYard(n) && outsideMarket(n) && outsideKeeperRocks(n) && !nearNorthWalk(n, .22) // off the north wood's paths
    return { ferns: ferns.filter(clear), shrubs: shrubs.filter(clear), tall: tall.filter(clear) }
  }, [])
  // ferns, tall grass and shrubs now come from the vegetation layer; their layout still runs (shared rnd stream)
  return VEG_OLD ? <OldPlants S={S} touch={TOUCH} /> : null
}
function OldPlants({ S, touch }) {
  const G_ = useMemo(() => ({ fern: fernGeo(6), fernLo: fernGeo(4), tall: tallGrassGeo(7), tallLo: tallGrassGeo(3), shrub: shrubGeo(), shrubLo: shrubLo() }), [])
  const M_ = useMemo(() => ({ leaf: windify(toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), 4, 0), shrub: foliage(toon('#ffffff', { vertexColors: true }), 1.5, 0.02) }), [])
  return <>
    <Instanced items={S.ferns} geo={touch ? G_.fernLo : G_.fern} lo={G_.fernLo} mat={M_.leaf} />
    <Instanced items={S.tall} geo={G_.tall} lo={G_.tallLo} mat={M_.leaf} />
    <Instanced items={S.shrubs} geo={G_.shrub} lo={G_.shrubLo} mat={M_.shrub} />
  </>
}
