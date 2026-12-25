import React, { useState } from 'react'
import { ITEMS } from '../game/items.js'
import { Icon } from '../game/icons.jsx'
import { info } from '../ui/bag/inventory.js'
import { transfer, storable, spare, storeAll } from './personal.js'

const rare = id => info(id).rare
export default function Drawer({s,change}) {
  const [deposit, direction] = useState(true)
  const items = Object.entries(deposit ? s.inv : s.personal.drawer).filter(([id, n]) => ITEMS[id] && storable(id) && n > 0)
  const move = (id, amount) => { if (transfer(s, id, deposit, amount)) change() }
  const ready = deposit && spare(s, rare).length, verb = deposit ? 'Store' : 'Take'
  return <>
    <div className="cottage-tabs">{[true, false].map(d =>
      <button key={String(d)} aria-pressed={deposit === d} onClick={() => direction(d)}>{d ? 'From bag' : 'From drawer'}</button>)}</div>
    {deposit && items.length > 0 && <>
      <button className="drawer-all" disabled={!ready} onClick={() => { if (storeAll(s, rare)) change() }}>Store all</button>
      <p className="drawer-tip">Favourites and rare finds stay in your bag.</p>
    </>}
    {!items.length && <p>{deposit ? 'Gather flowers or wood to store here.' : 'The drawer is empty.'}</p>}
    {items.map(([id, n]) => <div className="drawer-row" key={id}>
      <Icon id={id} size={32} /><span>{ITEMS[id].name} × {n}</span>
      <div><button aria-label={`${verb} 1 ${ITEMS[id].name}`} onClick={() => move(id, 1)}>{verb} 1</button>
        {n > 1 && <button aria-label={`${verb} all ${ITEMS[id].name}`} onClick={() => move(id, Infinity)}>All</button>}</div>
    </div>)}
  </>
}
