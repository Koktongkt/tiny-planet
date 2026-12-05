import React, {useMemo} from 'react'
import {makeProp} from '../props/kit.js'
import '../props/items/marketBench.js'

export default function MarketBench() {
  const bench = useMemo(() => makeProp('market-bench'), [])
  return <primitive object={bench} />
}
