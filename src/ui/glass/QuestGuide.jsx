// The quest guide: one small card with what to do next, who it is for, and a pointer that shows the way. It follows the
// story or favour she last took up, or the one she tracks in the journal; the number turns to the next one. It
// is one line that opens when she taps or clicks it, and by itself for a few seconds when a story begins or has moved on
// (QuestNews.jsx). What it says: quest.js and stories/guide.js.
import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { planetRef, VIEW, subscribeView } from '../../common.jsx'
import { G, emit } from '../../game/store.js'
import { ITEMS } from '../../game/craft.js'
import { STEPS } from '../../systems/tutorial.js'
import { HOME } from '../../home/state.js'
import { PROFILES } from '../../talk/profiles.js'
import { TOUCH } from '../../touch.jsx'
import { Face } from '../pocket/Face.jsx'
import { quests } from './quest.js'
import { done, news, shown } from './questNews.js'
import { QuestNews } from './QuestNews.jsx'
import { TALK } from '../../talk/state.js'
import { GL } from './glyphs.js'
import './questGuide.css'

const itemName = id => (ITEMS[id] || ITEMS[id.replace(/_perfect$/, '')] || { name: id }).name + (id.endsWith('_perfect') ? ' ✦' : '')
const npcName = id => PROFILES[id]?.name || id
const names = { itemName, npcName }
const HERE = .17 // radians: close enough to see them, so the pointer rests
const t = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3(), q = new THREE.Quaternion()
/** which way that is on the screen, clockwise from straight ahead, or null when she is there */
function bearing(n) {
  const P = window.__player, cam = window.__camera, planet = planetRef.current
  if (!n || !P || !cam || !planet || P.n.angleTo(n) < HERE) return null
  planet.getWorldQuaternion(q); up.copy(P.n).applyQuaternion(q); t.copy(n).applyQuaternion(q).addScaledVector(up, -t.dot(up))
  right.setFromMatrixColumn(cam.matrixWorld, 0)
  const x = t.dot(right), z = t.dot(up.cross(right))
  return Math.atan2(x, z)
}
const nearest = goal => { const P = window.__player; let best = null, d = Infinity
  for (const g of goal || []) { const at = G.whereIs?.(g), a = at && P ? P.n.angleTo(at.n) : Infinity; if (a < d) { d = a; best = at } }
  return best }

/** nothing else is going on, so the card can tell her its news */
const calm = view => !(TALK.open || G.ui.panel || G.ui.fish || G.ui.place || G.ui.lock || G.ui.cook || HOME.fade || view === 'orbit' || G.watching?.())

export function QuestGuide({ open, toggle }) {
  const [, tick] = useState(0), [view, setView] = useState(VIEW.mode), needle = useRef(null), seen = useRef(null)
  useEffect(() => subscribeView(setView), [])
  const all = quests(G.s, { steps: STEPS, ...names, touch: TOUCH, stories: G.storyGuide?.(names) }), track = G.s.errands?.track
  const at = Math.max(0, all.findIndex(x => x.id === track)), quest = all[at]
  // Keep progress in the slip. Only a tap opens or closes its details.
  const now = all.map(x => x.kind === 'story' || x.kind === 'errand' ? [x.id, x.id + x.progress + x.lines[0].text] : null).filter(Boolean)
  const fresh = seen.current && now.find(([id, mark]) => seen.current.get(id) !== mark)?.[0]
  useEffect(() => { seen.current = new Map(now)
    if (!fresh) return
    if (G.s.errands) G.s.errands.track = fresh
    emit() })
  const told = calm(view) ? news() : null, telling = useRef(null); telling.current = told
  useEffect(() => { let n = 0, last = performance.now()
    const id = setInterval(() => { const el = needle.current, t = performance.now(), x = telling.current
      if (x ? shown(x, Math.min(.5, (t - last) / 1000)) : news() && calm(VIEW.mode)) tick(x => x + 1)
      last = t
      if (el) { const a = bearing(nearest(goal.current)?.n); el.style.opacity = a == null ? 0 : 1; if (a != null) el.style.transform = `rotate(${a}rad)` }
      if (++n % 15 === 0) tick(x => x + 1) }, 100) // people move, and the evening comes
    return () => clearInterval(id) }, [])
  const goal = useRef(null); goal.current = quest?.goal
  if (told) { const about = all.find(x => x.id === told.id), line = about?.lines.find(l => l.state === 'now') || about?.lines[0]
    return <QuestNews key={told.id + told.kind} n={told} line={told.line || line?.text} still={!!G.s.settings.reduceMotion} onClick={() => { done(told); if (!open) toggle(); else tick(x => x + 1) }} /> }
  if (!quest || HOME.alt || TOUCH && (quest.kind === 'tutorial' || quest.kind === 'board' || view === 'orbit' || G.ui.panel)) return null
  const next = () => { const x = all[(at + 1) % all.length]; if (G.s.errands) G.s.errands.track = x.id; emit() }
  const spot = nearest(quest.goal), place = quest.wait || quest.hint || spot?.place, line = quest.lines.find(l => l.state === 'now') || quest.lines[0]
  const parts = quest.lines.length > 1 && quest.lines.slice(1).every(l => l.count) // the first line asks, the others count
  const face = <span className="qg-who">{quest.who ? <Face id={quest.who} /> : <i className="g-svg g-scroll" aria-hidden="true" dangerouslySetInnerHTML={{ __html: GL.scroll }} />}
    {!!quest.goal?.length && <i className="qg-way" ref={needle} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 1.500 19 13.500Q12 9.500 5 13.500Z" /></svg></i>}</span>
  return <div className={'g-quest is-' + quest.kind + (open ? '' : ' slip')} role="status" aria-label={'Quest: ' + quest.title}>
    <button type="button" className="qg-main" aria-expanded={open} onClick={toggle}>
      {face}<span className="qg-title">{open ? <><b>{quest.title}</b>{quest.progress && <em>{quest.progress}</em>}</> : <b>{line.text}</b>}</span></button>
    {open && <ul>{quest.lines.map((l, i) => <li key={i} className={l.state + (parts && !l.count ? ' say' : '')}><span>{l.text}</span>{l.count && <em>{l.count}</em>}</li>)}</ul>}
    {open && (place || all.length > 1) && <div className="qg-foot">{place && <p className={quest.wait ? 'qg-when' : 'qg-where'}><svg viewBox="0 0 24 24" aria-hidden="true">{quest.wait ? <><circle cx="12" cy="12" r="8.500" /><path d="M12 7v5l3.500 2" /></> : quest.hint ? <><path d="M9 17.500h6M10 20.500h4M12 3.500a6 6 0 0 1 3.500 10.900q-.5.4-.5 1.100H9q0-.7-.5-1.100A6 6 0 0 1 12 3.500Z" /></> : <><path d="M12 21q-7-7-7-11a7 7 0 0 1 14 0q0 4-7 11Z" /><circle cx="12" cy="10" r="2.200" /></>}</svg>{place}</p>}
      {all.length > 1 && <button type="button" className="qg-next" onClick={next} aria-label={`Show the next one, ${at + 1} of ${all.length}`}>{at + 1} of {all.length}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m4 2 4 4-4 4" /></svg></button>}</div>}
  </div>
}
