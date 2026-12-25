// <ErrandsBoard errands={Errand[]} inventory={Record<string,number>} onDeliver={(errandId)=>void} onClose /> (Stage B)
// The village errands in the Cloud pocket look: one row per neighbour with a face, what they want (have/need), the
// reward and one button. What she can hand over comes first, then what she has taken, then new requests, then done.
// Errand.accepted + onAccept(errandId): an errand with accepted=false shows "Take it" first (only when onAccept is
// passed; without it, rows go straight to delivery). npcId = talk/profiles.js key (e.g. 'fisherman').
// Optional extras: names ({npcId: 'Gonta'} override), day (header).
import React, { useEffect } from 'react'
import { Icon, IconDefs } from '../../game/icons.jsx'
import { itemName } from '../../game/itemsB.js'
import { PROFILES } from '../../talk/profiles.js'
import { Heart, HeartDefs } from '../gifts/Hearts.jsx'
import { Card } from '../pocket/Card.jsx'
import { Face } from '../pocket/Face.jsx'
import './errands.css'

export const errandState = (e, inv = {}) => e.done ? 'done' : e.wants.every(w => (inv[w.itemId] || 0) >= w.count) ? 'ready' : 'open'
const base = id => typeof id === 'string' && id.endsWith('_perfect') ? id.slice(0, -8) : id

function Reward({ coins, itemId, hearts }) {
  return <span className="tpe-reward" role="group" aria-label="Reward">
    {itemId && <span title={itemName(itemId)}><Icon id={itemId} size={26} wash={false} /><span className="tpe-sr">{itemName(itemId)}</span></span>}
    {coins ? <span><Icon id="coin" size={24} wash={false} />{coins}<span className="tpe-sr"> coins</span></span> : null}
    {hearts ? <span>{Array.from({ length: Math.ceil(hearts) }, (_, i) => <Heart key={i} size={18} fill={1} />)}<span className="tpe-sr">friendship</span></span> : null}
  </span>
}
function Row({ e, state, inv, name, onDeliver, onAccept }) {
  if (e.mention) return <li className="tpe-note s-mention"><Face id={e.npcId} /><b>{name}</b><p>{e.mention}</p></li>
  const left = e.wants.reduce((n, w) => n + Math.max(0, w.count - (inv[w.itemId] || 0)), 0)
  return <li className={'tpe-note s-' + state} data-errand={e.id}>
    <Face id={e.npcId} /><b>{name}</b>
    <ul className="tpe-wants">{e.wants.map(w => { const have = Math.min(w.count, inv[w.itemId] || 0), ok = e.done || have >= w.count
      return <li key={w.itemId} className={ok ? 'ok' : ''}><Icon id={base(w.itemId)} size={30} />{itemName(w.itemId)}{base(w.itemId) !== w.itemId && <span className="tpe-spark" aria-label="perfect">✦</span>} <i>{!e.done && `${have}/${w.count}`}{ok && ' ✓'}</i></li> })}</ul>
    <div className="tpe-act">
      {!e.done && <Reward {...e.reward} />}
      {state === 'done' ? <span className="tpe-thanks">Thank you!</span>
        : state === 'new' ? <button className="pc-do" onClick={() => onAccept(e.id)}>Take it</button>
          : state === 'ready' ? <button className="pk-pill" onClick={() => onDeliver && onDeliver(e.id)}>Hand over</button>
            : <span className="tpe-left">{left} to find</span>}
    </div>
  </li>
}
const ORDER = ['ready', 'open', 'new', 'done']
export function ErrandsBoard({ errands = [], inventory = {}, onDeliver, onClose, onAccept, names, day }) {
  useEffect(() => { const k = (ev) => { if (ev.key === 'Escape') onClose && onClose() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  const left = errands.filter(e => !e.done && !e.mention).length
  const rows = errands.map(e => ({ e, state: onAccept && !e.accepted && !e.done && !e.mention ? 'new' : errandState(e, inventory) }))
    .sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state))
  return <Card className="tpe-board" label="Village errands board" title="Village errands" close={() => onClose && onClose()}
    note={`${day != null ? `Day ${day} · ` : ''}${left ? `${left} to do` : errands.length ? 'all done' : 'nothing today'}`}>
    <IconDefs /><HeartDefs />
    {errands.length ? <ul className="tpe-notes">{rows.map(({ e, state }) => <Row key={e.id} e={e} state={state} inv={inventory} name={(names && names[e.npcId]) || PROFILES[e.npcId]?.name || e.npcId} onDeliver={onDeliver} onAccept={onAccept} />)}</ul>
      : <div className="tpe-empty"><Icon id="leaf" size={54} /><p>No requests today. Come back tomorrow morning.</p></div>}
  </Card>
}
export default ErrandsBoard
