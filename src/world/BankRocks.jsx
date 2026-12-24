// Draws the river's mossy rocks (bankRocks.js) and the reeds beside them (bankPlants.js) as one body and one ink outline.
import React, { useEffect, useMemo } from 'react'
import { composeStatic } from '../props/kit.js'
import { addBankRocks } from './bankRocks.js'
import { addReeds, bankPockets } from './bankPlants.js'

export const bankProps = () => composeStatic(k => { addBankRocks(k); addReeds(k, bankPockets().reeds) })
export default function BankRocks() {
  const props = useMemo(bankProps, [])
  useEffect(() => () => props.traverse(o => o.isMesh && o.geometry.dispose()), [props])
  return <primitive object={props} />
}
