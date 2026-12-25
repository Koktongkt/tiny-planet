import React from 'react'
import { catalogue, species } from '../../collections/catalogue.js'
import { FISH_TEXT } from '../../game/itemsC.js'
import { fieldGuide, info, known, discovered, relatedTo, section } from '../bag/inventory.js'
import { Art, Chip, Face, Hero, Rail, Title, brief, firstName } from './parts.jsx'

const kinds = [['Flora & field', 'flower'], ['Fungi', 'mushroom'], ['Wildlife', 'firefly'], ['Fish', 'koi'], ['Minerals', 'crystal'], ['Shoreline', 'shell'], ['Seasonal', 'maple_leaf'], ['Relics', 'relic_mask']]
const fish = Object.fromEntries(species.map(f => [f.id, f]))
const sightings = ['Silver monkey', 'Moonlit rabbits', 'Duck family']
const cap = x => x[0].toUpperCase() + x.slice(1)
/** ['summer','autumn'] -> "Summer and autumn" */
const list = (x, any, or = 'and') => {
  const words = x === 'any' ? [] : [x].flat()
  return words.length ? cap(words.length > 1 ? words.slice(0, -1).join(', ') + ' ' + or + ' ' + words.at(-1) : words[0]) : any
}
const seasons = when => when === 'All seasons' ? 'All year' : when

export function GuideList({ s, view, look, go }) {
  const all = fieldGuide.filter(id => section(id) === view.kind), { notes } = s.satchel
  return <>
    <Rail label="Kinds" items={kinds} value={view.kind} onChange={kind => look({ kind })}/>
    <Title>{view.kind} <small>{all.filter(id => known(s, id)).length} of {all.length}</small></Title>
    <div className="pk-scroll">
      <div className="pk-grid pp-finds">{all.map(id => {
        const seen = known(s, id), label = seen ? brief(id) : 'Not found yet'
        return <button className="pk-item" key={id} data-id={id} title={label} aria-label={label} onClick={() => go({ sec: 'guide', page: 'entry', id })}><Art id={id} hidden={!seen}/></button>
      })}</div>
      {view.kind === 'Wildlife' && <div className="pp-seen"><b>Have you seen them?</b>{sightings.map(n => <button key={n} aria-pressed={notes[n] != null}
        onClick={() => { if (notes[n] != null) delete notes[n]; else notes[n] = s.day; look({}) }}>{n}{notes[n] != null && <small>Day {notes[n] + 1}</small>}</button>)}</div>}
    </div>
  </>
}

export function GuidePage({ here: { id }, s, go }) {
  const item = info(id), f = fish[id], catches = s.fish[id], day = discovered(s, id)
  if (!known(s, id)) return <div className="pk-scroll pp-sheet">
    <Hero><Art id={id} hidden/></Hero><Title>Still a mystery</Title><p>Here is where to look for it.</p>
    <dl className="pp-rows">{(f ? [['Where', list(f.spots, 'Anywhere', 'or')], ['Season', list(f.season, 'All year')], ['Time', list(f.time, 'Any time')], f.weather !== 'any' && ['Weather', list(f.weather)]]
      : [['Where', item.where], ['When', seasons(item.when) || 'Any time']]).filter(Boolean).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
  </div>
  const makes = relatedTo(id), fans = catalogue[id]?.lovedBy || []
  const shown = s.museum?.donated[id] != null || !!s.unlocked?.['exhibit:' + id]
  return <div className="pk-scroll pp-sheet">
    <Hero><Art id={id}/></Hero><Title>{brief(id)}</Title>
    <p>{FISH_TEXT[id]?.desc || item.text}</p>
    <div className="pp-chips"><Chip>{f ? list(f.spots, '', 'or') : item.where}</Chip>{f ? <Chip>{list(f.season, 'All year')}</Chip> : item.when && <Chip>{seasons(item.when)}</Chip>}
      {!catches && day != null && <Chip>Found on day {day + 1}</Chip>}{shown && <Chip>In the museum</Chip>}</div>
    {catches && <div className="pp-pair three"><div className="pp-stat"><b>{catches.count}</b>Caught</div><div className="pp-stat"><b>{catches.best} cm</b>Biggest</div><div className="pp-stat"><b>Day {catches.firstDay + 1}</b>First one</div></div>}
    {(fans.length > 0 || makes.length > 0) && <div className="pp-pair">
      {fans.length > 0 && <button className="pp-box" onClick={() => go({ sec: 'journal', page: 'neighbour', id: fans[0] })}><b>Loved by</b><span><Face id={fans[0]}/></span>
        <small>{firstName(fans[0])}{fans.length > 1 && ' and ' + (fans.length - 1) + ' more'}</small></button>}
      {makes.length > 0 && <button className="pp-box" onClick={() => go({ sec: 'recipes', page: 'uses', id })}><b>Used to make</b><span>{makes.slice(0, fans.length ? 2 : 4).map(r => <Art key={r.id} id={r.icon}/>)}</span>
        <small>{makes.length > 1 ? 'See ' + makes.length + ' recipes' : makes[0].name}</small></button>}
    </div>}
  </div>
}
