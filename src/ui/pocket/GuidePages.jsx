import React from 'react'
import { newFind, openFind } from '../bag/records.js'
import { SUMMER_ONLY } from '../../systems/seasonMode.js'
import { catalogue, species } from '../../collections/catalogue.js'
import { FISH_TEXT } from '../../game/itemsC.js'
import { fieldGuide, info, known, name, discovered, relatedTo, section } from '../bag/inventory.js'
import { isSaved } from '../bag/bookmarks.js'
import { TrackControls } from './TrackControls.jsx'
import { Art, Chip, Face, Find, Hero, Mark, Rail, Rows, Switch, Title, Tool, brief, firstName, turn } from './parts.jsx'

const kinds = [['Flora & field', 'flower'], ['Fungi', 'mushroom'], ['Wildlife', 'firefly'], ['Fish', 'koi'], ['Minerals', 'crystal'], ['Shoreline', 'shell'], ['Seasonal', 'maple_leaf'], ['Relics', 'relic_mask']]
const fish = Object.fromEntries(species.map(f => [f.id, f]))
const sightings = ['Silver monkey', 'Moonlit rabbits', 'Duck family']
const cap = x => x[0].toUpperCase() + x.slice(1)
/** ['summer','autumn'] -> "Summer and autumn" */
const list = (x, any, or = 'and') => {
  const words = x === 'any' ? [] : [x].flat()
  return words.length ? cap(words.length > 1 ? words.slice(0, -1).join(', ') + ' ' + or + ' ' + words.at(-1) : words[0]) : any
}
const fishSeason = f => SUMMER_ONLY ? 'All year' : list(f.season, 'All year')
const fishWeather = f => f.weather === 'rain' && f.time.includes('night') ? 'During or after rain' : list(f.weather)
const swims = f => [['Where', list(f.spots, 'Anywhere', 'or')], ['Season', fishSeason(f)], ['Time', list(f.time, 'Any time')], f.weather !== 'any' && ['Weather', fishWeather(f)]]
const rarity = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', legend: 'Legendary' }
const seasons = when => when === 'All seasons' ? 'All year' : when

/** Searching looks through every kind, but only at what she has found, so it never gives a name away. */
function entries(s, view) {
  const words = view.query?.trim().toLowerCase()
  if (words != null) return fieldGuide.filter(id => known(s, id) && name(id).toLowerCase().includes(words))
  return fieldGuide.filter(id => section(id) === view.kind && (view.found === 'All' || known(s, id) === (view.found === 'Found')))
}
export const guideRows = ({ s, view }) => entries(s, view).map(id => ({ sec: 'guide', page: 'entry', id }))
export function GuideList({ s, view, look, pick, roomy, here, update }) {
  const all = fieldGuide.filter(id => section(id) === view.kind), { notes } = s.satchel, shown = entries(s, view)
  return <>
    {view.query != null ? <Find hint="Search what you have found" value={view.query} onChange={query => look({ query })}/> : <>
      <div className="pp-bar"><Rail label="Kinds" items={kinds} value={view.kind} onChange={kind => look({ kind })}/><Tool k="search" label="Search" onClick={() => look({ query: '' })}/></div>
      <div className="pp-line"><Title>{view.kind} <small>{all.filter(id => known(s, id)).length} of {all.length}</small></Title>
        {roomy && <Switch label="Show" items={['All', 'Found', 'Missing']} value={view.found} onChange={found => look({ found })}/>}</div></>}
    <div className="pk-scroll">
      {!shown.length && <p className="pp-none">{view.query != null ? 'Nothing found by that name.' : view.found === 'Missing' ? 'You have found them all!' : 'Nothing found here yet.'}</p>}
      <div className="pk-grid pp-finds">{shown.map((id, i) => {
        const seen = known(s, id), label = seen ? brief(id) : 'Not found yet'
        return <button className="pk-item" key={id} style={turn(i, roomy ? 6 : 5)} data-id={id} title={label} aria-label={label} aria-current={roomy && here.id === id || undefined} aria-description={seen && newFind(s, id) ? 'Just found' : undefined}
          onClick={() => { openFind(s, id); pick({ sec: 'guide', page: 'entry', id }) }}>
          {isSaved(s, 'item:' + id) && <i className="pp-pack-pin" title="Bookmarked"><Mark k="bookmark"/></i>}
          <Art id={id} hidden={!seen}/>{seen && newFind(s, id) && <i className="pp-new" title="Just found"/>}
        </button>
      })}</div>
      {view.query == null && view.kind === 'Wildlife' && <div className="pp-seen"><b>Have you seen them?</b>{sightings.map(n => <button key={n} aria-pressed={notes[n] != null}
        onClick={() => { if (notes[n] != null) delete notes[n]; else notes[n] = s.day; update() }}>{n}{notes[n] != null && <small>Day {notes[n] + 1}</small>}</button>)}</div>}
    </div>
  </>
}

export function GuidePage({ here: { id }, s, go, roomy, update }) {
  const tracking = <TrackControls s={s} goalKey={'item:' + id} update={update}/>
  const item = info(id), f = fish[id], catches = s.fish[id], day = discovered(s, id)
  if (!known(s, id)) return <div className="pk-scroll pp-sheet">
    <Hero><Art id={id} hidden/></Hero><Title>Still a mystery</Title><p>Here is where to look for it.</p>
    {tracking}
    <Rows rows={f ? swims(f) : [['Where', item.where], ['When', seasons(item.when) || 'Any time']]}/>
  </div>
  const makes = relatedTo(id), fans = catalogue[id]?.lovedBy || []
  const shown = !!catches?.count || s.museum?.donated[id] != null || !!s.unlocked?.['exhibit:' + id]
  return <div className="pk-scroll pp-sheet">
    <Hero><Art id={id}/></Hero><Title>{brief(id)}</Title>
    {tracking}
    <p>{FISH_TEXT[id]?.desc || item.text}</p>
    {roomy ? <Rows rows={[...(f ? [...swims(f), ['Kind', rarity[f.rarity]]] : [['Where', item.where], ['When', seasons(item.when)]]), !catches && day != null && ['First found', 'Day ' + (day + 1)], shown && ['On show', 'In the museum']]}/> :
    <div className="pp-chips"><Chip>{f ? list(f.spots, '', 'or') : item.where}</Chip>{f ? <Chip>{fishSeason(f)}</Chip> : item.when && <Chip>{seasons(item.when)}</Chip>}
      {!catches && day != null && <Chip>Found on day {day + 1}</Chip>}{shown && <Chip>In the museum</Chip>}</div>}
    {catches && <div className="pp-pair three"><div className="pp-stat"><b>{catches.count}</b>Caught</div><div className="pp-stat"><b>{catches.best} cm</b>Biggest</div><div className="pp-stat"><b>Day {catches.firstDay + 1}</b>First one</div></div>}
    {(fans.length > 0 || makes.length > 0) && <div className="pp-pair">
      {fans.length > 0 && <button className="pp-box" onClick={() => go({ sec: 'journal', page: 'neighbour', id: fans[0] })}><b>Loved by</b><span><Face id={fans[0]}/></span>
        <small>{firstName(fans[0])}{fans.length > 1 && ' and ' + (fans.length - 1) + ' more'}</small></button>}
      {makes.length > 0 && <button className="pp-box" onClick={() => go({ sec: 'recipes', page: 'uses', id })}><b>Used to make</b><span>{makes.slice(0, fans.length ? 2 : 4).map(r => <Art key={r.id} id={r.icon}/>)}</span>
        <small>{makes.length > 1 ? 'See ' + makes.length + ' recipes' : makes[0].name}</small></button>}
    </div>}
  </div>
}
