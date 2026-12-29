// <CatchCard fish size isNew isRecord where period weather vessel onClose onRelease? onDonate? onPhoto? given? /> (Stage C, art-c) — presentational.
// fish: species id or a FishSpecies object ({ id, rarity, ... } from game/fishTable.js). size in cm. where: 'lake'|'river'|'harbour'…
// period: 'morning'|'day'|'evening'|'night'; weather: 'clear'|'rain'. Text from game/itemsC.js (FISH_TEXT).
import React, { useEffect, useState } from 'react'
import { Icon, IconDefs } from '../../game/icons.jsx'
import { FISH_BY_ID } from '../../game/fishTable.js'
import { FISH_TEXT, RARITY_LABEL } from '../../game/itemsC.js'
import '../pocket/pocket.css'
import './fish.css'
const WHERE = { lake: 'at the lake', river: 'in the river', harbour: 'off the harbour pier', falls: 'below the falls', rocks: 'by the lighthouse', sea: 'on the open sea' }
const WHEN = { morning: 'one early morning', day: 'in the bright of day', evening: 'as the sun went down', night: 'under the stars' }
const STARS = { common: 1, uncommon: 2, rare: 3, legend: 4 }
// A small Cloud pocket: the fish, its name and size, and what to do with it. Its story shows the first time only; after that it is in the Guide. Tapping the water keeps it.
export function CatchCard({ fish, size, isNew = false, isRecord = false, where, period, weather, vessel, onClose, onRelease, onDonate, onPhoto, given = false }) {
  const f = typeof fish === 'string' ? FISH_BY_ID[fish] || { id: fish, rarity: 'common' } : fish, t = FISH_TEXT[f.id] || { name: f.id, desc: '' }
  useEffect(() => { const k = (e) => { if (!e.repeat && (e.code==='Escape'||!e.target?.closest?.('button')) && ['Escape', 'Enter', 'KeyE', 'Space'].includes(e.code)) { e.preventDefault(); onClose && onClose() } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  const n = STARS[f.rarity] || 1
  const line = [vessel === 'rowboat' ? 'from the lake rowboat' : vessel === 'skiff' ? 'from the sea skiff' : WHERE[where], WHEN[period]].filter(Boolean).join(', ') + (weather === 'rain' ? ', in the rain' : '')
  const [shot, setShot] = useState(false)
  return <div className={`pk tpf r-${f.rarity}`} onPointerDown={e => { if (e.target === e.currentTarget) onClose?.() }}>
    <IconDefs />
    <section className="tpf-card" role="dialog" aria-label={'You caught a ' + t.name}>
      <div className="tpf-art"><Icon id={f.id} size={160} wash={false} /></div>
      {(isNew || isRecord) && <b className={'tpf-tag' + (isNew ? '' : ' best')}>{isNew ? 'New!' : 'Best!'}</b>}
      <div className="tpf-text"><h2 className="tpf-name">{t.name}</h2>
        <p className="tpf-meta">{size != null && <span>{(+size).toFixed(size >= 100 ? 0 : 1)} cm</span>}
          <span className="tpf-stars" role="img" aria-label={RARITY_LABEL[f.rarity]}>{Array.from({ length: n }, (_, i) => <svg key={i} viewBox="0 0 20 20"><path d="M10 2 L12.4 7.4 L18 8 L13.8 11.8 L15 17.6 L10 14.6 L5 17.6 L6.2 11.8 L2 8 L7.6 7.4Z" /></svg>)}</span></p></div>
      {isNew && <><p className="tpf-desc">{t.desc}</p>{line && <p className="tpf-where">Caught {line}.</p>}</>}
      <div className="tpf-do">
        <button className="tpf-more" disabled={!onDonate} aria-label={given ? 'Already in the museum' : 'Give to the museum'} onClick={onDonate}><i><Icon id="gift" size={34} wash={false} /></i>{given ? 'Given' : 'Give'}</button>
        <div className="tpf-main"><button className="pk-pill" onClick={onClose}>Keep</button>
          {onRelease && <button className="pk-pill soft" onClick={onRelease}>Release</button>}</div>
        <button className={'tpf-more' + (shot ? ' done' : '')} disabled={shot || !onPhoto} onClick={() => { if (onPhoto()) setShot(true) }}><i><Icon id="camera" size={34} wash={false} /></i><span role="status">{shot ? 'Saved' : 'Photo'}</span></button>
      </div>
    </section>
  </div>
}
export default CatchCard
