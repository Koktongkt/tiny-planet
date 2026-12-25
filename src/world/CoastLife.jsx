// Draws the sea coast's thrift, trailing greens and one-off sights (coastLife.js): one body and one ink outline for each near
// stretch, and a gull resting on the tallest post of each mooring line.
import React, { useLayoutEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { composeStatic } from '../props/kit.js'
import { Cull, Frame } from '../zones.jsx'
import { T as light } from '../common.jsx'
import { wind } from './wind.js'
import { coastStretches, COAST_WATER } from './coastLife.js'
import { postLines } from './coastFinds.js'
import { ownHarbourModels } from './harbourResources.js'
import { makeGull } from './gull.js'

function Gull({ post, phase }) {
  const bird = useMemo(makeGull, [])
  useFrame(() => { if (bird.root.parent?.parent?.visible) bird.pose(wind.time.value + phase, 0, 0, light.night > .5 ? 1 : 0, 0, 0) })
  return <Cull n={post.n} d={9}><Frame n={post.n} fwd={post.fwd.clone().applyAxisAngle(post.n, 2.4 + phase)} rad={COAST_WATER + post.h + .003}><primitive object={bird.root} /></Frame></Cull>
}
export default function CoastLife() {
  const stretches = useMemo(() => coastStretches().map(({ n, at, draw }) => { const model = composeStatic(draw); model.position.copy(at); return { n, model } }), [])
  useLayoutEffect(() => ownHarbourModels(stretches.map(s => s.model)), [stretches])
  return <>
    {stretches.map(({ n, model }, i) => <Cull key={i} n={n} d={11}><primitive object={model} /></Cull>)}
    {postLines.map((line, i) => <Gull key={i} post={line[0]} phase={i * 1.7} />)}
  </>
}
