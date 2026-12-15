import React, { useEffect, useRef, useState } from 'react'
import { G, emit, setPanel, save } from '../game/store.js'
import { startPlace } from '../game/World.jsx'
import { Icon } from '../game/icons.jsx'
import { DECOR, ITEMS } from '../game/items.js'
import { books, outfits, transfer, storable, noteLimit } from './personal.js'
import './cottage.css'

const titles = {
  outfits: ['Wardrobe', 'bag'], books: ['Bookshelf', 'book'], drawer: ['Bedside drawer', 'basket'],
  desk: ['Writing desk', 'book'], decor: ['Decorate', 'wreath'],
}
const close = () => setPanel(null)
function Diary() {
  const { pages } = G.s.personal
  const [day, select] = useState(G.s.day)
  const days = [...new Set([...Object.keys(pages).map(Number), G.s.day, day])].sort((a, b) => b - a)
  const text = pages[day] ?? ''
  return <>
    <label>Journal · <select aria-label="Journal day" value={day} onChange={e => select(Number(e.target.value))}>
      {days.map(d => <option key={d} value={d}>Day {d + 1}{d === G.s.day ? ' · Today' : ''}</option>)}
    </select></label>
    <textarea aria-label="Journal entry" maxLength={noteLimit} value={text} placeholder="What do you want to remember?" onChange={e => {
      if (e.target.value) pages[day] = e.target.value
      else delete pages[day]
      emit()
    }} />
    <small>{text.length} / {noteLimit} · Saves with your game</small>
  </>
}

function Drawer() {
  const [deposit, direction] = useState(true)
  const items = Object.entries(deposit ? G.s.inv : G.s.personal.drawer).filter(([id, n]) => storable(id) && n > 0)
  return <>
    <div className="cottage-tabs">{[true, false].map(d =>
      <button key={String(d)} aria-pressed={deposit === d} onClick={() => direction(d)}>{d ? 'From bag' : 'From drawer'}</button>)}</div>
    {!items.length && <p>{deposit ? 'Gather flowers or wood to store here.' : 'The drawer is empty.'}</p>}
    {items.map(([id, n]) => <button key={id} onClick={() => { if (transfer(G.s, id, deposit)) emit() }}>
      <Icon id={id} size={32} /><span>{ITEMS[id].name} × {n}</span><b>{deposit ? 'Store 1' : 'Take 1'}</b>
    </button>)}
  </>
}

function Decor() {
  const owned = DECOR.filter(id => G.s.inv[id] > 0)
  return <>
    <p>Choose a decoration, then turn and place it in the room.</p>
    {!owned.length && <p>Craft a wreath, basket, lamp or chime at the bench. Pick up a placed decoration to move it.</p>}
    {owned.map(id => <button key={id} onClick={() => startPlace(id)}><Icon id={id} size={36} />
      <span>{ITEMS[id].name} × {G.s.inv[id]}</span><b>Place</b></button>)}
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
  return <dialog className="cottage paper" aria-label={title} ref={ref}
    onKeyDown={e => e.stopPropagation()} onCancel={close} onClick={e => {
      if (e.target !== ref.current) return
      const r = ref.current.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
    }}>
    <div className="tp-head"><Icon id={icon} size={38} /><h3>{title}</h3>
      <button className="tp-x" onClick={close} aria-label="Close"><Icon id="close" size={28} /></button></div>
    <div className="tp-scroll">
      {mode === 'outfits' && Object.entries(outfits).map(([id, o]) =>
        <button key={id} aria-pressed={s.outfit === id} onClick={() => { s.outfit = id; emit() }}>
          <i>{[o.scarf, o.top, o.bottom].map(c => <em key={c} style={{ background: c }} />)}</i>
          <span>{o.name}</span>{s.outfit === id && <b>Worn</b>}
        </button>)}
      {mode === 'books' && <>
        <p>Pick a book for your next read in the armchair.</p>
        {Object.entries(books).map(([id, [name]]) =>
          <button key={id} aria-pressed={s.book === id} onClick={() => { s.book = id; emit() }}>
            <Icon id="book" size={28} /><span>{name}</span>{s.book === id && <b>Picked</b>}
          </button>)}
        <button onClick={() => { s.book = null; emit() }} aria-pressed={!s.book}>Surprise me</button>
      </>}
      {mode === 'drawer' && <Drawer />}
      {mode === 'desk' && <Diary />}
      {mode === 'decor' && <Decor />}
    </div>
  </dialog>
}
