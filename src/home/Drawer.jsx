import React, { useState } from 'react'
import { ITEMS } from '../game/items.js'
import { Icon } from '../game/icons.jsx'
import { transfer, storable } from './personal.js'

export default function Drawer({s,change}) {
  const [deposit, direction] = useState(true)
  const items = Object.entries(deposit ? s.inv : s.personal.drawer).filter(([id, n]) => storable(id) && n > 0)
  return <>
    <div className="cottage-tabs">{[true, false].map(d =>
      <button key={String(d)} aria-pressed={deposit === d} onClick={() => direction(d)}>{d ? 'From bag' : 'From drawer'}</button>)}</div>
    {!items.length && <p>{deposit ? 'Gather flowers or wood to store here.' : 'The drawer is empty.'}</p>}
    {items.map(([id, n]) => <button key={id} onClick={() => { if (transfer(s, id, deposit)) change() }}>
      <Icon id={id} size={32} /><span>{ITEMS[id].name} × {n}</span><b>{deposit ? 'Store 1' : 'Take 1'}</b>
    </button>)}
  </>
}
