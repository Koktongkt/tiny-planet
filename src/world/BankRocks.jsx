// Draws the river's mossy rocks (bankRocks.js) and the reeds beside them (bankPlants.js) as one body and one ink outline.
import React, { useEffect, useMemo } from 'react'
import { Matrix4, Vector3 } from 'three'
import { R } from '../world.js'
import { composeStatic } from '../props/kit.js'
import { addBankRocks, bankRockSites } from './bankRocks.js'
import { addReeds, bankPockets } from './bankPlants.js'

// Drawn around the middle of the river, not the planet: ink fades by the distance to a mesh's origin (hull.js).
export const bankProps = () => {
  const reeds = bankPockets().reeds, at = bankRockSites().reduce((sum, { n }) => sum.add(n), new Vector3()).setLength(R)
  const props = composeStatic(k => k.within(new Matrix4().makeTranslation(-at.x, -at.y, -at.z), () => { addBankRocks(k); addReeds(k, reeds) }))
  props.position.copy(at)
  return props
}
export default function BankRocks() {
  const props = useMemo(bankProps, [])
  useEffect(() => () => props.traverse(o => o.isMesh && o.geometry.dispose()), [props])
  return <primitive object={props} />
}
