import React from 'react'
import { newFind, openFind } from '../bag/records.js'
import { clue } from '../bag/guidance.js'
import './guidance.css'
import { catalogue, species } from '../../collections/catalogue.js'
import { fieldGuide, info, known, name, discovered, relatedTo, section } from '../bag/inventory.js'
import { goalMark } from '../bag/bookmarks.js'
import { GoalMark, TrackControls } from './TrackControls.jsx'
import { Art, Chip, Face, Find, Hero, Rail, Title, Tool, brief, firstName, turn } from './parts.jsx'

const kinds = [['Flora & field', 'flower'], ['Fungi', 'mushroom'], ['Wildlife', 'firefly'], ['Fish', 'koi'], ['Minerals', 'crystal'], ['Shoreline', 'shell'], ['Seasonal', 'maple_leaf'], ['Relics', 'relic_mask']]
const fish = Object.fromEntries(species.map(f => [f.id, f]))
const sightings = ['Silver monkey', 'Moonlit rabbits', 'Duck family']
const rarity = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', legend: 'Legendary' }

/** Searching looks through every kind, but only at what she has found, so it never gives a name away. */
function entries(s, view) {
  const words = view.query?.trim().toLowerCase()
  if (words != null) return fieldGuide.filter(id => known(s, id) && name(id).toLowerCase().includes(words))
  return fieldGuide.filter(id => section(id) === view.kind)
}
export const guideRows = ({ s, view }) => entries(s, view).map(id => ({ sec: 'guide', page: 'entry', id }))
export function GuideList({ s, view, look, pick, roomy, here, update }) {
  const all = fieldGuide.filter(id => section(id) === view.kind), { notes } = s.satchel, shown = entries(s, view)
  const found = all.filter(id => known(s, id)).length
  return <>
    {view.query != null ? <Find hint="Search what you have found" value={view.query} onChange={query => look({ query })}/> : <>
      <div className="pp-bar"><Rail label="Kinds" items={kinds} value={view.kind} onChange={kind => look({ kind })}/><Tool k="search" label="Search" onClick={() => look({ query: '' })}/></div>
      <div className="pp-field-title">
        <Title>{view.kind}</Title>
        <span aria-label={found + ' of ' + all.length + ' discovered'}>{found} of {all.length}</span>
        <svg viewBox="0 0 76 24" aria-hidden="true">
          <path d="M3 17 Q30 22 65 10" fill="none" stroke="#c6dcb0" strokeWidth="3" strokeLinecap="round"/>
          <path d="M3 17 Q30 22 65 10" fill="none" stroke="#709c53" strokeWidth="3" strokeLinecap="round"
            pathLength="100" strokeDasharray={100 * found / all.length + ' 100'}/>
          {[0, 1, 2, 3].map(i => <path key={i} fill={found > i * all.length / 4 ? '#709c53' : '#c6dcb0'}
            transform={`translate(${11 + i * 14} ${18 - i * i / 2})`} d="M0 0Q-10-2-9-10Q0-10 0 0"/>)}
          {found === all.length && <g fill="#f1b341">{[0,72,144,216,288].map(a => <circle key={a} transform={`rotate(${a} 65 10)`} cx="65" cy="5" r="4"/>)}<circle cx="65" cy="10" r="3" fill="#fffaf0"/></g>}
        </svg>
      </div></>}
    <div className="pk-scroll">
      {!shown.length && <p className="pp-none">{view.query != null ? 'Nothing found by that name.' : 'Nothing found here yet.'}</p>}
      <div className="pk-grid pp-finds">{shown.map((id, i) => {
        const seen = known(s, id), label = seen ? brief(id) : 'Not found yet'
        return <button className="pk-item" key={id} style={turn(i, roomy ? 6 : 5)} data-id={id} title={label} aria-label={label} aria-current={roomy && here.id === id || undefined} aria-description={seen && newFind(s, id) ? 'Just found' : undefined}
          onClick={() => { const reveal = seen && newFind(s, id); openFind(s, id); pick({ sec: 'guide', page: 'entry', id, reveal }) }}>
          <GoalMark mark={goalMark(s, 'item:' + id)}/>
          <Art id={id} hidden={!seen}/>{seen && newFind(s, id) && <i className="pp-new" title="Just found"/>}
        </button>
      })}</div>
      {view.query == null && view.kind === 'Wildlife' && <div className="pp-seen"><b>Have you seen them?</b>{sightings.map(n => <button key={n} aria-pressed={notes[n] != null}
        onClick={() => { if (notes[n] != null) delete notes[n]; else notes[n] = s.day; update() }}>{n}{notes[n] != null && <small>Day {notes[n] + 1}</small>}</button>)}</div>}
    </div>
  </>
}

function GuideHint({ id, reveal, s, update, guidanceEnv }) {
  const hint = clue(s, id, guidanceEnv)
  return <>
    <div className="pp-guide-lead" data-reveal={reveal || undefined}>
      <Hero><Art id={id} hidden={hint.hidden}/></Hero><Title>{hint.hidden ? 'Still a mystery' : brief(id)}</Title>
    </div>
    <TrackControls s={s} goalKey={'item:' + id} update={update}/>
    <div className="pp-clue" aria-live="polite">
      <b>{hint.place}</b>{hint.action && <span>{hint.action}</span>}
      {hint.when && <small>{hint.when}</small>}
      {hint.availability && <small data-wait={hint.depleted || undefined}>{hint.availability}</small>}
    </div>
  </>
}

export function GuidePage({ here: { id, reveal }, s, go, update, guidanceEnv }) {
  const hint = <GuideHint reveal={reveal} id={id} s={s} update={update} guidanceEnv={guidanceEnv}/>
  if (!known(s, id)) return <div className="pk-scroll pp-sheet">{hint}</div>
  const item = info(id), f = fish[id], catches = s.fish[id], day = discovered(s, id)
  const makes = relatedTo(id), fans = catalogue[id]?.lovedBy || []
  const shown = !!catches?.count || s.museum?.donated[id] != null || !!s.unlocked?.['exhibit:' + id]
  return <div className="pk-scroll pp-sheet">
    {hint}
    {item.text && <p>{item.text}</p>}
    {(f || day != null || shown) && <div className="pp-chips">
      {f && <Chip>{rarity[f.rarity]}</Chip>}{!catches && day != null && <Chip>Found on day {day + 1}</Chip>}
      {shown && <Chip>In the museum</Chip>}
    </div>}
    {catches && <div className="pp-pair three"><div className="pp-stat"><b>{catches.count}</b>Caught</div><div className="pp-stat"><b>{catches.best} cm</b>Biggest</div><div className="pp-stat"><b>Day {catches.firstDay + 1}</b>First one</div></div>}
    {(fans.length > 0 || makes.length > 0) && <div className="pp-pair">
      {fans.length > 0 && <button className="pp-box" onClick={() => go({ sec: 'journal', page: 'neighbour', id: fans[0] })}><b>Loved by</b><span><Face id={fans[0]}/></span>
        <small>{firstName(fans[0])}{fans.length > 1 && ' and ' + (fans.length - 1) + ' more'}</small></button>}
      {makes.length > 0 && <button className="pp-box" onClick={() => go({ sec: 'recipes', page: 'uses', id })}><b>Used to make</b><span>{makes.slice(0, fans.length ? 2 : 4).map(r => <Art key={r.id} id={r.icon}/>)}</span>
        <small>{makes.length > 1 ? 'See ' + makes.length + ' recipes' : makes[0].name}</small></button>}
    </div>}
  </div>
}
