import React, { useEffect, useRef, useState } from 'react'
import { G, emit, setPanel, save } from '../game/store.js'
import { startPlace } from '../game/World.jsx'
import { Icon } from '../game/icons.jsx'
import { DECOR, ITEMS } from '../game/items.js'
import { books, outfits, noteLimit } from './personal.js'
import { Card } from '../ui/pocket/Card.jsx'
import { Art } from '../ui/pocket/parts.jsx'
import Drawer from './Drawer.jsx'
import './cottage.css'

const titles = {
  outfits: ['Wardrobe', 'outfit'], books: ['Bookshelf', 'book'], drawer: ['Bedside drawer', 'basket'],
  desk: ['Writing desk', 'write'], decor: ['Decorate', 'wreath'],
}
const close = () => setPanel(null)
function Diary() {
  const { pages } = G.s.personal
  const [day, select] = useState(G.s.day)
  const days = [...new Set([...Object.keys(pages).map(Number), G.s.day, day])].sort((a, b) => b - a)
  const text = pages[day] ?? ''
  return <>
    <label className="cottage-day">Page <select aria-label="Journal day" value={day} onChange={e => select(Number(e.target.value))}>
      {days.map(d => <option key={d} value={d}>Day {d + 1}{d === G.s.day ? ' · Today' : ''}</option>)}
    </select></label>
    <textarea aria-label="Journal entry" maxLength={noteLimit} value={text} placeholder="What do you want to remember?" onChange={e => {
      if (e.target.value) pages[day] = e.target.value
      else delete pages[day]
      emit()
    }} />
    <p className="pc-tip">{text.length} / {noteLimit} · Saves with your game</p>
  </>
}

import {furnishings} from '../systems/museumGoods.js'
function Decor() {
  const owned = [...DECOR,...Object.keys(furnishings)].filter(id => G.s.inv[id] > 0)
  return <>
    <p className="pc-tip">Choose a decoration, then turn and place it in the room.</p>
    {!owned.length && <p className="pc-tip">Craft a wreath, basket, lamp or chime at the bench. Pick up a placed decoration to move it.</p>}
    {owned.map(id => <button className="pc-row" key={id} onClick={() => startPlace(id)}><Art id={id} />
      <span>{(furnishings[id]||ITEMS[id]).name} × {G.s.inv[id]}</span><b>Place</b></button>)}
  </>
}

export default function CottagePanel() {
  const ref = useRef(null)
  const mode = G.ui.furniture
  const [title, icon] = titles[mode] ?? titles.outfits
  const s = G.s.personal
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => { dialog.close(); save() }
  }, [])
  return <Card as="dialog" side hold={ref} className="cottage" label={title} title={title} icon={<Icon id={icon} size={34} />} close={close}
    onKeyDown={e => e.stopPropagation()} onCancel={close}>
    {mode === 'outfits' && Object.entries(outfits).filter(([id,o])=>!o.prize||G.s.unlocked['prize:'+id]).map(([id, o]) =>
      <button className="pc-row" key={id} aria-pressed={s.outfit === id} onClick={() => { s.outfit = id; emit() }}>
        <i className="cottage-cloth">{[o.scarf, o.top, o.bottom].map((c, i) => <em key={i} style={{ background: c }} />)}</i>
        <span>{o.name}</span>{s.outfit === id && <b>Worn</b>}
      </button>)}
    {mode === 'books' && <>
      <p className="pc-tip">Pick a book for your next read in the armchair.</p>
      {Object.entries(books).map(([id, [name]]) =>
        <button className="pc-row" key={id} aria-pressed={s.book === id} onClick={() => { s.book = id; emit() }}>
          <Icon id="book" size={28} /><span>{name}</span>{s.book === id && <b>Picked</b>}
        </button>)}
      <button className="pc-row" onClick={() => { s.book = null; emit() }} aria-pressed={!s.book}><Icon id="gift" size={28} /><span>Surprise me</span></button>
    </>}
    {mode === 'drawer' && <Drawer s={G.s} change={emit} />}
    {mode === 'desk' && <Diary />}
    {mode === 'decor' && <Decor />}
  </Card>
}
