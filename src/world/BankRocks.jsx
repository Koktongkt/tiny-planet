// Draws the river's mossy rocks (bankRocks.js) as one body and one ink outline.
import React, { useEffect, useMemo } from 'react'
import { bankRocks } from './bankRocks.js'

export default function BankRocks() {
  const rocks = useMemo(bankRocks, [])
  useEffect(() => () => rocks.traverse(o => o.isMesh && o.geometry.dispose()), [rocks])
  return <primitive object={rocks} />
}
