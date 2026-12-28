// Draws what stands and sways on the sandy coast: the bent pines, beach grass and sea holly (duneFlora.js). The ground mesh paints the sand
// (sandyCoast.js), BeachPlay.jsx is what she does here, and the driftwood, fences and beach toys are part of the coast's own stretches (coastLife.js).
import React from 'react'
import { Instanced } from '../common.jsx'
import { TOUCH } from '../touch.jsx'
import { place } from '../world.js'
import '../props/items/dunes.js'
import '../art/trees/dunePine.js'
import { plantGeo, worldPlantMaterials } from '../art/vegetation/kit.js'
import { TreeSet } from './TreeSet.jsx'
import { BeachPlay } from './BeachPlay.jsx'
import { dunePines } from './coastFinds.js'
import { HOME_S } from './site.js'
import { duneFlora } from './duneFlora.js'

const items = (list, sink) => list.map(p => ({ ...place(p.n, -sink, p.spin), s: p.s / HOME_S })) // the kits' shapes already carry HOME_S
const { marram, holly } = duneFlora()
const PINES = items(dunePines, .02)
const PLANTS = [
  ...[false, true].map(ears => ['marram', items(marram.filter(p => p.ears === ears), .004), 1.3, { ears }]), ['seaHolly', items(holly, .004), .5],
]
function Plants({ id, items, sway, opts }) {
  const near = TOUCH ? 1 : 0, g = t => plantGeo(id, t, opts), { body, outline } = worldPlantMaterials(sway, false, 'dune'), ink = g(near).outline // phones: one detail step coarser, like the lawn
  return <Instanced items={items} geo={g(near).body} lo={g(Math.min(2, near + 1)).body} lo2={g(2).body} mat={body} hull={ink ? { geo: ink, mat: outline } : undefined} minCluster={1} coarseClusters />
}
export default function DuneCoast() {
  return <>
    <TreeSet id="treeDunePine" items={PINES} />
    {PLANTS.map(([id, list, sway, opts], i) => <Plants key={i} id={id} items={list} sway={sway} opts={opts} />)}
    <BeachPlay />
  </>
}
