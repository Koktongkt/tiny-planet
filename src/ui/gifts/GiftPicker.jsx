// <GiftPicker items={{id,count}[]} onPick={(itemId)=>{ who, pleased, after() } | null} onClose /> (Stage B contract)
// Optional (visual only, not in the contract): npcName, hearts (shows the badge in the header), prefs
// ({ [itemId]: 'love'|'like'|'neutral'|'dislike' } = reactions she has already seen; unknown items show no hint),
// giftedToday (greys the Give button with a note), defaultSelected (item id pre-chosen).
// Tap an item to choose it, then "Give". Double-tap / Enter gives straight away. Esc or the veil closes.
// onPick gives it (gifts/thanks.js): the card shows `who` with a heart at the thing's top right, then calls after().
import React, { useEffect, useRef, useState } from 'react'
import { IconDefs } from '../../game/icons.jsx'
import { itemName } from '../../game/itemsB.js'
import { HeartsBadge } from './Hearts.jsx'
import { Card } from '../pocket/Card.jsx'
import { Art } from '../pocket/parts.jsx'
import { handOver } from '../pocket/play.js'
import { tapSound } from '../pocket/taps.js'
import './gifts.css'
export const PREF_ICON = { love: '♥♥', like: '♥', neutral: '·', dislike: '✕' }
const plainOf = (id) => typeof id === 'string' && id.endsWith('_perfect') ? id.slice(0, -8) : id
const PREF_TXT = { love: 'Loves this', like: 'Likes this', neutral: 'Not fussed', dislike: 'Not keen' }
export function GiftPicker({ items = [], onPick, onClose, npcName, hearts, prefs = {}, giftedToday = false, defaultSelected = null }) {
  // While a gift is handed over (pocket/play.js) the card holds still, even if that was the last one.
  const giving = useRef(false), drawn = useRef(null), shut = () => { if (!giving.current) onClose?.() }
  const list = items.filter(it => it.count > 0)
  const [sel, setSel] = useState(defaultSelected)
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') shut(); if (e.key === 'Enter' && sel) give(sel) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [sel, giftedToday, onPick, onClose])
  const give = (id) => {
    if (giving.current || giftedToday || !id || !onPick) return
    const art = document.querySelector('.tpg-item[aria-pressed=true] .pk-art'), r = onPick(id)
    if (!r) return
    giving.current = true
    handOver(art, r.who, r.pleased).then(r.after)
  }
  const plain = plainOf(sel)
  if (giving.current) return drawn.current
  return drawn.current = <Card className="tpg-picker" label={npcName ? `Choose a gift for ${npcName}` : 'Choose a gift'} close={shut}
    title={npcName ? `A gift for ${npcName}` : 'Choose a gift'} extra={hearts != null && <HeartsBadge hearts={hearts} size={20} />}
    note={giftedToday ? 'You\u2019ve already given a gift today.' : null}
    foot={<>
      <span className="tpg-sel">{sel ? <>{itemName(sel)}{prefs[plain] && <small>{PREF_TXT[prefs[plain]]}</small>}</> : list.length > 0 && 'Pick something from your satchel'}</span>
      <button className="pk-pill" disabled={!sel || giftedToday} onClick={() => give(sel)}>Give</button></>}>
    <IconDefs />
    {list.length === 0 ? <p className="tpg-empty">Your satchel is empty. Gather something first, then come back.</p> :
      <div className="tpg-grid" onClickCapture={tapSound}>{list.map(({ id, count }) => { const p = prefs[plainOf(id)]
        return <button key={id} data-id={id} className="tpg-item" aria-pressed={sel === id} aria-label={`${itemName(id)}, ${count}${p ? ', ' + PREF_TXT[p] : ''}`} onClick={() => setSel(id)} onDoubleClick={() => give(id)}>
          <span className="tpg-ic"><Art id={id} />{count > 1 && <i className="pk-num">{count}</i>}{p && <i className={'pref p-' + p} title={PREF_TXT[p]}>{PREF_ICON[p]}</i>}</span>
          <span className="nm">{itemName(id)}</span>
        </button> })}</div>}
  </Card>
}
export default GiftPicker
