import React, { useState } from 'react'
import { ITEMS } from '../game/items.js'
import { Tabs } from '../ui/pocket/Card.jsx'
import { Art } from '../ui/pocket/parts.jsx'
import { info } from '../ui/bag/inventory.js'
import { transfer, storable, spare, storeAll } from './personal.js'

const rare = id => info(id).rare
export default function Drawer({s,change}) {
  const [deposit, direction] = useState(true)
  const items = Object.entries(deposit ? s.inv : s.personal.drawer).filter(([id, n]) => ITEMS[id] && storable(id) && n > 0)
  const move = (id, amount) => { if (transfer(s, id, deposit, amount)) change() }
  const ready = deposit && spare(s, rare).length, verb = deposit ? 'Store' : 'Take'
  return <>
    <Tabs label="Bag or drawer" items={[[true, 'From bag'], [false, 'From drawer']]} value={deposit} onChange={direction} />
    {deposit && items.length > 0 && <div className="cottage-all">
      <button className="pk-pill" disabled={!ready} onClick={() => { if (storeAll(s, rare)) change() }}>Store all</button>
      <p className="pc-tip">Favourites and rare finds stay in your bag.</p>
    </div>}
    {!items.length && <p className="pc-tip">{deposit ? 'Gather flowers or wood to store here.' : 'The drawer is empty.'}</p>}
    {items.map(([id, n]) => <div className="pc-row" key={id}>
      <Art id={id} /><span>{ITEMS[id].name} × {n}</span>
      <button className="pc-do" aria-label={`${verb} 1 ${ITEMS[id].name}`} onClick={() => move(id, 1)}>{verb} 1</button>
      {n > 1 && <button className="pc-do" aria-label={`${verb} all ${ITEMS[id].name}`} onClick={() => move(id, Infinity)}>All</button>}
    </div>)}
  </>
}
