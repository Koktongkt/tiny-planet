import React, { useState } from 'react'
import { PROFILES } from '../../talk/profiles.js'
import { PREFS, familyLine } from '../../systems/friendship.js'
import { giftShelves, people } from '../../systems/journalPages.js'
import { Art, Face, Hero, Mark, Switch, Title, brief, firstName } from './parts.jsx'

const half = n => Math.round(n * 2) / 2

function Photo({ p }) {
  return p.src ? <img src={p.src} alt={'Photo from day ' + (p.day + 1)}/> : <i className="pp-faded">faded</i>
}
export function JournalList({ s, view, look, go, photos }) {
  const album = view.shelf === 'Photos' ? photos() : [], folk = people(s, PROFILES)
  return <>
    <Switch label="Journal" items={['Photos', 'Neighbours']} value={view.shelf} onChange={shelf => look({ shelf })}/>
    <div className="pk-scroll">
      {view.shelf === 'Photos' ? album.length ? <div className="pp-album">{album.map((p, i) => <button key={p.id} style={{ '--tilt': [-2, 2, 1, -1][i % 4] + 'deg' }} onClick={() => go({ sec: 'journal', page: 'photo', id: p.id })}><Photo p={p}/><b>Day {p.day + 1}</b></button>)}</div>
        : <p className="pp-none">No photos yet. Open Photo from the menu and find a nice view.</p>
      : <><div className="pp-folk">{[...folk.rows].sort((a, b) => (b.metDay != null) - (a.metDay != null) || b.hearts - a.hearts).map(p => { const met = p.metDay != null
        return <button key={p.id} data-id={p.id} aria-label={met ? p.name + ', ' + half(p.hearts) + ' of 5 hearts' : 'Not met'} onClick={() => go({ sec: 'journal', page: 'neighbour', id: p.id })}>
          <Face id={p.id} unmet={!met}/><b>{met ? firstName(p.id) : 'Not met'}</b>{met && <small><Mark k="heart"/>{half(p.hearts)}</small>}</button> })}</div>
        <p className="pp-note">{familyLine(s.friends)}</p></>}
    </div>
  </>
}

export function NeighbourPage({ here: { id }, s }) {
  const p = people(s, PROFILES).rows.find(x => x.id === id)
  if (p.metDay == null) return <div className="pk-scroll pp-sheet"><Hero><Face unmet/></Hero><Title>Not met yet</Title><p>Someone you have not said hello to. Walk up to them for a chat.</p></div>
  const shelf = giftShelves({ seen: p.seen }, PREFS[id])
  const row = k => <div className="pp-box"><b>{k === 'love' ? 'Loves' : 'Likes'}</b><span>{shelf[k].slice(0, 4).map(x => <i key={x} title={brief(x)}><Art id={x}/></i>)}
    {Array.from({ length: Math.min(shelf.left[k], Math.max(0, 2 - shelf[k].length)) }, (_, i) => <i className="pp-ask" key={i}>?</i>)}</span></div>
  return <div className="pk-scroll pp-sheet">
    <Hero><Face id={id}/></Hero><Title>{p.name}</Title>
    <div className="pp-hearts" role="img" aria-label={half(p.hearts) + ' of 5 hearts'}>{[0, 1, 2, 3, 4].map(i => <span key={i} style={{ '--full': Math.max(0, Math.min(1, half(p.hearts) - i)) * 100 + '%' }}><Mark k="heart"/><i><Mark k="heart"/></i></span>)}</div>
    <div className="pp-pair">{row('love')}{row('like')}</div>
    <p className="pp-strip">{p.giftedToday ? 'Gifted today' : 'No gift yet today'}</p>
  </div>
}

export function PhotoPage({ here: { id }, photos, removePhoto, leave }) {
  const [sure, ask] = useState(false), p = photos().find(x => x.id === id)
  if (!p) return null
  return <div className="pk-scroll pp-sheet pp-big"><div><Photo p={p}/><b>Day {p.day + 1}</b></div>
    <button className={'pk-pill' + (sure ? '' : ' pale')} onClick={() => { if (!sure) return ask(true); removePhoto(id); leave() }}>{sure ? 'Yes, remove it' : 'Remove'}</button></div>
}
