import React, { useState } from 'react'
import { book, checklist, fieldGuide, recipeById, relatedTo, unlock } from '../bag/inventory.js'
import { standing } from '../../making/ready.js'
import { perfected } from '../../systems/perfectLog.js'
import { Batch } from '../../making/Batch.jsx'
import { Art, Hero, Switch, Title, brief } from './parts.jsx'

const meals = ['Meals & snacks', 'Drinks'], isMeal = r => meals.includes(r.category)
const verb = r => isMeal(r) ? 'Cook' : 'Make'
const missing = (s, r) => checklist(s, r).filter(x => x.have < x.need)
const short = rows => rows.reduce((n, x) => n + x.need - x.have, 0)

function judge(s, r, making) {
  const at = making?.standing(r.id) || standing(s, r.id) || {}, gaps = missing(s, r)
  return { ...at, gaps, ready: !at.locked && !at.owned && !gaps.length }
}
const rank = j => j.owned ? 4 : j.locked ? 3 : j.ready ? 0 : 1

function Cards({ s, rows, making, go }) {
  const tracked = recipeById(s.satchel.tracked)
  const list = rows.map(r => ({ r, j: judge(s, r, making) }))
  list.sort((a, b) => (b.r === tracked) - (a.r === tracked) || rank(a.j) - rank(b.j) || (rank(a.j) === 1 ? short(a.j.gaps) - short(b.j.gaps) : 0))
  const best = making && list.find(x => x.j.ready && x.j.here)
  return <div className="pp-cards">{list.map(({ r, j }) => <div className="pp-card" key={r.id} data-best={best?.r === r || undefined} data-locked={j.locked || undefined}>
    <button className="pp-open" data-id={r.id} aria-label={r.name} onClick={() => go({ sec: 'recipes', page: 'recipe', id: r.id })}><Art id={r.icon}/>{perfected(s, r.icon) && <i className="pp-perfect" title="Cooked perfectly">✦</i>}<b>{r.name}</b>
      {best?.r !== r && <small data-ready={j.ready || undefined}>{j.owned ? 'You have it' : j.locked ? 'Not learned yet' : j.ready ? 'Ready to make' : short(j.gaps) + ' more to find'}</small>}</button>
    {best?.r === r && <button className="pk-pill" onClick={() => making.make(r.id, 1)}>{verb(r)}</button>}
    {r === tracked && <em className="pk-tick" title="Tracking">✓</em>}
  </div>)}</div>
}

export function RecipeList({ s, view, look, go, making }) {
  return <>
    <Switch label="Recipes" items={['Cooking', 'Crafting']} value={view.making} onChange={making => look({ making })}/>
    <div className="pk-scroll"><Cards s={s} making={making} go={go} rows={book.filter(r => isMeal(r) === (view.making === 'Cooking'))}/></div>
  </>
}

/** Every recipe one item belongs to, reached from the satchel or its guide page. */
export function ItemRecipes({ here: { id }, s, go, making }) {
  return <div className="pk-scroll pp-sheet">
    <Hero><Art id={id}/></Hero><Title>{brief(id)} recipes</Title>
    <Cards s={s} rows={relatedTo(id)} making={making} go={go}/>
  </div>
}

export function RecipePage({ here: { id }, s, go, making, update }) {
  const [wanted, amount] = useState(1)
  const r = recipeById(id), j = judge(s, r, making), tracked = recipeById(s.satchel.tracked) === r
  const n = j.ready ? Math.max(1, Math.min(wanted, j.max || 1)) : 1, first = j.gaps[0]
  const seek = k => fieldGuide.includes(k) ? { sec: 'guide', page: 'entry', id: k } : book.some(x => x !== r && x.icon === k) ? { sec: 'recipes', page: 'recipe', id: k } : relatedTo(k).some(x => x !== r) ? { sec: 'recipes', page: 'uses', id: k } : null
  const track = () => { s.satchel.tracked = tracked ? '' : r.id; update() }
  const place = isMeal(r) ? 'the stove' : r.station === 'Workbench' ? 'the bench by your home' : 'the ' + r.station.toLowerCase()
  return <div className="pk-scroll pp-sheet">
    <Hero><Art id={r.icon}/></Hero><Title>{r.name}</Title>
    {perfected(s, r.icon) && <p className="pp-note">✦ Cooked perfectly</p>}
    <p>{j.locked ? unlock(r) : j.owned ? 'You already have one.' : j.gaps.length === 1 ? 'Just the ' + brief(first.id).toLowerCase() + ' to go.' : r.purpose}</p>
    <div className="pp-needs">{checklist(s, r).map(x => { const to = seek(x.id)
      return <button key={x.label} title={x.label} aria-label={`${x.label}, ${x.have} of ${x.need * n}`} data-short={x.have < x.need * n || undefined} disabled={!to} onClick={() => go(to)}><span><Art id={x.id}/></span><b>{x.have} / {x.need * n}</b>{x.stored > 0 && <small>{x.stored} at home</small>}</button> })}</div>
    {j.ready && !j.here && making && <p className="pp-note">You have everything. {verb(r)} it at {place}.</p>}
    <div className="pp-acts">
      {j.ready && j.here ? <>{j.max > 1 && !j.single && <Batch value={n} max={j.max} onChange={amount} noun={isMeal(r) ? 'portions' : 'to make'}/>}<button className="pk-pill" onClick={() => making.make(r.id, n)}>{verb(r)}</button></>
        : <>{first && !j.locked && !j.owned && seek(first.id) && <button className="pk-pill leaf" onClick={() => go(seek(first.id))}>Find {brief(first.id).toLowerCase()}</button>}
          {!j.owned && <button className={'pk-pill ' + (tracked ? 'on' : 'pale')} aria-pressed={tracked} onClick={track}>{tracked ? 'Tracking' : 'Track'}</button>}
          {making && j.ready && <button className="pk-pill pale" onClick={() => making.make(r.id)}>{isMeal(r) ? 'Cookbook' : 'Workshop'}</button>}</>}
    </div>
  </div>
}
