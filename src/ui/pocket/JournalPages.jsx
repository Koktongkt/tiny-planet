import React, { useState } from 'react'
import './journal.css'
import { PROFILES } from '../../talk/profiles.js'
import { PREFS, RETURN_GIFTS, familyLine } from '../../systems/friendship.js'
import { firsts, giftShelves, newDots, people, quests } from '../../systems/journalPages.js'
import { MAX } from '../../systems/photo.js'
import { TOUCH } from '../../touch.jsx'
import { G } from '../../game/store.js'
import { Art, Face, Hero, Mark, Rows, Switch, Title, brief, firstName, turn } from './parts.jsx'

const half = n => Math.round(n * 2) / 2

function Photo({ p }) {
  return p.src ? <img src={p.src} alt={'Photo from day ' + (p.day + 1)}/> : <i className="pp-faded">faded</i>
}
const names = { itemName: brief, npcName: id => PROFILES[id]?.name || id, touch: TOUCH, stories: () => G.storyPages?.(names) }
const byHearts = folk => [...folk.rows].sort((a, b) => (b.metDay != null) - (a.metDay != null) || b.hearts - a.hearts)
/** true while a new note waits on the village board */
export const news = s => newDots(s).quests
export function journalRows({ s, view, photos }) {
  const to = page => x => ({ sec: 'journal', page, id: x.id })
  return view.shelf === 'Quests' ? quests(s, names).map(to('quest')) : view.shelf === 'Neighbours' ? byHearts(people(s, PROFILES)).map(to('neighbour'))
    : view.shelf === 'Photos' ? photos().map(to('photo')).reverse() : []
}

const QuestFace = ({ q }) => q.npcId ? <Face id={q.npcId}/> : <Art id={q.kind === 'board' ? 'board' : 'book'}/>
function Quests({ s, pick, roomy, here }) {
  const rows = quests(s, names)
  if (!rows.length) return <p className="pp-none">Nothing to do right now. New notes go up on the village board each morning.</p>
  return <div className="pp-quests">{rows.map(q => <button key={q.id} data-id={q.id} data-state={q.state} aria-current={roomy && here.id === q.id || undefined} onClick={() => pick({ sec: 'journal', page: 'quest', id: q.id })}>
    <QuestFace q={q}/><span><b>{q.title}</b><small>{q.desc}</small></span>{q.state === 'done' ? <Mark k="tick"/> : q.id === s.errands?.track && <em className="pk-tick" title="Tracking">✓</em>}</button>)}</div>
}
function Diary({ s }) {
  const days = []
  for (const e of firsts(s, names)) { if (days.at(-1)?.day !== e.day) days.push({ day: e.day, list: [] }); days.at(-1).list.push(e) }
  if (!days.length) return <p className="pp-none">The diary fills in by itself as the days go by.</p>
  return <div className="pp-diary">{days.reverse().map(({ day, list }) => <section key={day}><h3>Day {day + 1}</h3>{list.map((e, i) =>
    <p key={i}>{['met', 'favour', 'hearts'].includes(e.kind) ? <Face id={e.id}/> : <Art id={e.id}/>}{e.text}</p>)}</section>)}</div>
}

export function JournalList(ctx) {
  const { s, view, look, pick, photos, roomy, here } = ctx, album = view.shelf === 'Photos' ? photos() : [], folk = people(s, PROFILES), rows = byHearts(folk)
  return <>
    <Switch label="Journal" items={['Quests', 'Neighbours', 'Photos', 'Diary']} value={view.shelf} onChange={shelf => look({ shelf })} news={news(s) ? 'Quests' : null}/>
    <div className="pk-scroll">
      {view.shelf === 'Quests' ? <Quests {...ctx}/> : view.shelf === 'Diary' ? <Diary s={s}/> : view.shelf === 'Photos' ? album.length ? <><div className="pp-album">{album.map((p, i) => <button key={p.id} data-id={p.id} aria-current={roomy && here.id === p.id || undefined} style={{ '--tilt': [-2, 2, 1, -1][i % 4] + 'deg' }} onClick={() => pick({ sec: 'journal', page: 'photo', id: p.id })}><Photo p={p}/><b>Day {p.day + 1}</b></button>)}</div>
          {G.painter?.wants() && <p className="pp-note">Ren would like one of these to paint.</p>}
          {roomy && <p className="pp-note">{album.length} of {MAX} photos</p>}</>
        : <p className="pp-none">No photos yet. Open Photo from the menu and find a nice view.</p>
      : <><div className="pp-folk">{rows.map((p, i) => { const met = p.metDay != null
        return <button key={p.id} data-id={p.id} data-met={met || undefined} style={turn(i, 4)} aria-label={met ? p.name + ', ' + half(p.hearts) + ' of 5 hearts' : 'Not met'} aria-current={roomy && here.id === p.id || undefined} onClick={() => pick({ sec: 'journal', page: 'neighbour', id: p.id })}>
          <Face id={p.id} unmet={!met}/><b>{met ? firstName(p.id) : 'Not met'}</b>{met && <small><Mark k="heart"/>{half(p.hearts)}</small>}</button> })}</div>
        <p className="pp-note">{roomy && folk.met + ' of ' + folk.total + ' met. '}{familyLine(s.friends)}</p></>}
    </div>
  </>
}

/** One favour or story: what it needs, what it earns, and whether the guide on the screen follows it. */
export function QuestPage({ here: { id }, s, update }) {
  const q = quests(s, names).find(x => x.id === id)
  if (!q) return null
  const r = q.reward || {}, live = q.kind === 'errand' || q.kind === 'story' && q.state === 'active', tracked = s.errands?.track === id, ready = q.kind === 'errand' && q.lines.slice(0, -1).every(x => x.ok)
  return <><div className="pk-scroll pp-sheet">
    <Hero><QuestFace q={q}/></Hero><Title>{q.title}</Title>
    <p>{q.kind === 'tutorial' ? names.npcName('grandma') + ' wrote you a little list for your first days here.' : q.kind === 'board' ? 'Neighbours have pinned up notes in the village. Walk over and read them.'
      : q.kind === 'notice' ? q.mention : q.kind === 'log' ? 'Finished on day ' + (q.day + 1) + '.' : q.kind === 'story' ? q.state === 'done' ? q.desc + '.' : q.wait : ready ? 'You have everything. Take it to ' + names.npcName(q.npcId) + '.' : null}</p>
    {q.lines && <ul className="pp-steps">{q.lines.map((x, i) => <li key={i} data-ok={q.kind === 'log' || x.ok || undefined}><i><Mark k="tick"/></i>{x.itemId && <Art id={x.itemId}/>}<span>{x.text}</span>{(x.count || x.need != null) && <b>{x.count || `${x.have} / ${x.need}`}</b>}</li>)}</ul>}
    {q.reward && <Rows rows={[r.coins && ['Coins', r.coins], r.hearts && ['Hearts', '+' + r.hearts], r.itemId && ['Gift', brief(r.itemId)]]}/>}
  </div>{live && <div className="pp-acts"><button className={'pk-pill main ' + (tracked ? 'on' : '')} aria-pressed={tracked} onClick={() => { s.errands.track = tracked ? null : id; update() }}>{tracked ? 'Tracking' : 'Track'}</button></div>}</>
}

export function NeighbourPage({ here: { id }, s, roomy }) {
  const p = people(s, PROFILES).rows.find(x => x.id === id)
  if (p.metDay == null) return <div className="pk-scroll pp-sheet"><Hero><Face unmet/></Hero><Title>Not met yet</Title><p>Someone you have not said hello to. Walk up to them for a chat.</p></div>
  const shelf = giftShelves({ seen: p.seen }, PREFS[id]), first = firstName(id)
  const row = k => <div className="pp-box"><b>{k === 'love' ? 'Loves' : 'Likes'}</b><span>{shelf[k].slice(0, 4).map(x => <i key={x} title={brief(x)}><Art id={x}/></i>)}
    {Array.from({ length: Math.min(shelf.left[k], Math.max(0, 2 - shelf[k].length)) }, (_, i) => <i className="pp-ask" key={i}>?</i>)}</span></div>
  return <div className="pk-scroll pp-sheet">
    <Hero><Face id={id}/></Hero><Title>{p.name}</Title>
    <div className="pp-hearts" role="img" aria-label={half(p.hearts) + ' of 5 hearts'}>{[0, 1, 2, 3, 4].map(i => <span key={i} style={{ '--full': Math.max(0, Math.min(1, half(p.hearts) - i)) * 100 + '%' }}><Mark k="heart"/><i><Mark k="heart"/></i></span>)}</div>
    <div className="pp-pair">{row('love')}{row('like')}</div>
    {roomy && <Rows rows={[p.role && ['Is a', p.role], ['Met on', 'Day ' + (p.metDay + 1)], shelf.dislike.length && ['Not keen on', shelf.dislike.map(brief).join(', ')],
      ...Object.entries(RETURN_GIFTS).map(([h, [k, n]]) => [h + ' hearts', p.hearts >= +h ? first + ' gave you ' + (n > 1 ? n + ' ' : 'a ') + brief(k).toLowerCase() : 'A present from ' + first])]}/>}
    <p className="pp-strip">{p.giftedToday ? 'Gifted today' : 'No gift yet today'}</p>
  </div>
}

/** Ren paints a photo for her wall, once the story by the lake is over (stories/Painting.jsx) */
function ForRen({ p }) {
  const [busy, set] = useState(false), ren = G.painter?.about(p.id)
  if (!ren) return null
  if (ren.note) return <div className="pp-strip pp-ren">{ren.src && <img src={ren.src} alt="Ren’s painting of this photo" draggable="false"/>}<span>{ren.note}</span></div>
  return p.src && <button className="pk-pill" disabled={busy} onClick={async () => { set(true); try { await G.painter.give(p) } finally { set(false) } }}>{busy ? 'One moment…' : 'Give it to Ren to paint'}</button>
}

export function PhotoPage({ here: { id }, photos, removePhoto, leave }) {
  const [sure, ask] = useState(false), p = photos().find(x => x.id === id)
  if (!p) return null
  return <div className="pk-scroll pp-sheet pp-big"><div><Photo p={p}/><b>Day {p.day + 1}</b></div>
    <ForRen key={id} p={p}/>
    <button className={'pk-pill' + (sure ? '' : ' pale')} onClick={() => { if (!sure) return ask(true); removePhoto(id); leave() }}>{sure ? 'Yes, remove it' : 'Remove'}</button></div>
}
