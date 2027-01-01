import React, { useState } from 'react'
import { newPlan, openPlan } from '../../collections/fieldLessons.js'
import { book, checklist, name, fieldGuide, recipeById, relatedTo, unlock } from '../bag/inventory.js'
import { worksite } from '../../making/projects.js'
import { standing } from '../../making/ready.js'
import { perfected } from '../../systems/perfectLog.js'
import { Batch } from '../../making/Batch.jsx'
import { Art, Find, Hero, Mark, Rail, Switch, Title, Tool, brief } from './parts.jsx'

const meals = ['Meals & snacks', 'Drinks'], isMeal = r => meals.includes(r.category)
const verb = r => isMeal(r) ? 'Cook' : 'Make'
const missing = (s, r) => checklist(s, r).filter(x => x.have < x.need)
const short = rows => rows.reduce((n, x) => n + x.need - x.have, 0)

function judge(s, r, making) {
  const at = making?.standing(r.id) || standing(s, r.id) || {}, gaps = missing(s, r)
  return { ...at, gaps, ready: !at.locked && !at.owned && !gaps.length }
}
const rank = j => j.owned ? 4 : j.locked ? 3 : j.ready ? 0 : 1

/** the tracked one first, then what she could make now, then what is closest */
function sorted(s, rows, making) {
  const tracked = recipeById(s.satchel.tracked)
  return rows.map(r => ({ r, j: judge(s, r, making) })).sort((a, b) => (b.r === tracked) - (a.r === tracked) || rank(a.j) - rank(b.j) || (rank(a.j) === 1 ? short(a.j.gaps) - short(b.j.gaps) : 0))
}
function Cards({ s, rows, making, pick, roomy, here, uses }) {
  const tracked = recipeById(s.satchel.tracked), list = sorted(s, rows, making)
  const best = !roomy && making && list.find(x => x.j.ready && x.j.here)
  return <div className="pp-cards">{list.map(({ r, j }) => <div className="pp-card" key={r.id} data-best={best?.r === r || undefined} data-locked={j.locked || undefined}>
    <button className="pp-open" data-id={r.id} aria-label={r.name} aria-description={newPlan(s, r.id) ? 'New recipe' : undefined} aria-current={roomy && here.id === r.id || undefined}
      onClick={() => { openPlan(s, r.id); pick({ sec: 'recipes', page: 'recipe', id: r.id, uses }) }}>
      <Art id={r.icon}/>{newPlan(s, r.id) && <i className="pp-new" title="New recipe"/>}{perfected(s, r.icon) && <i className="pp-perfect" title="Cooked perfectly">✦</i>}<b>{r.name}</b>
      {best?.r !== r && <small data-ready={j.ready || undefined}>{j.owned ? 'You have it' : j.locked ? 'Not learned yet' : j.ready ? 'Ready to make' : short(j.gaps) + ' more to find'}</small>}</button>
    {best?.r === r && <button className="pk-pill" onClick={() => making.make(r.id, 1)}>{verb(r)}</button>}
    {r === tracked && <em className="pk-tick" title="Tracking">✓</em>}
  </div>)}</div>
}

const shelves = { Cooking: [['All', 'noodles'], ['Meals & snacks', 'soup'], ['Drinks', 'cup']],
  Crafting: [['All', 'bench'], ['Processing', 'flour'], ['Tools & equipment', 'sickle'], ['Furniture & decor', 'terrarium'], ['Wearables & keepsakes', 'scarf'], ['Gardening', 'sapling'], ['Construction', 'post']] }
function shelved(view, uses) {
  const words = view.query?.trim().toLowerCase()
  if (uses) return relatedTo(uses)
  if (words != null) return book.filter(r => (r.name + ' ' + r.station + ' ' + r.needs.flatMap(([ids]) => ids).map(name).join(' ')).toLowerCase().includes(words))
  return book.filter(r => isMeal(r) === (view.making === 'Cooking') && (view.group === 'All' || r.category === view.group))
}
/** the shelf a recipe stands on */
export const shelfOf = ({ page, id }) => { const r = page === 'recipe' && recipeById(id); return r ? { making: isMeal(r) ? 'Cooking' : 'Crafting', group: 'All' } : {} }
const usesOf = here => here.uses || (here.page === 'uses' ? here.id : undefined)
export const recipeRows = ({ s, view, here, making }) => sorted(s, shelved(view, usesOf(here)), making).map(({ r }) => ({ sec: 'recipes', page: 'recipe', id: r.id }))

export function RecipeList(ctx) {
  const { view, look, roomy, here, go } = ctx, uses = usesOf(here), rows = shelved(view, uses)
  return <>
    {uses ? <button className="pp-only" aria-label={brief(uses) + ' recipes. Show every recipe'} onClick={() => go({ sec: 'recipes' })}><Art id={uses}/><b>{brief(uses)} recipes</b><Mark k="close"/></button> :
      view.query != null ? <Find hint="Find a recipe or an ingredient" value={view.query} onChange={query => look({ query })}/> : <>
        <div className="pp-line"><Switch label="Recipes" items={['Cooking', 'Crafting']} value={view.making} onChange={making => look({ making, group: 'All' })}/>
          {roomy && <Tool k="search" label="Search" onClick={() => look({ query: '' })}/>}</div>
        {roomy && <Rail label="Kinds" items={shelves[view.making]} value={view.group} onChange={group => look({ group })}/>}</>}
    <div className="pk-scroll"><Cards {...ctx} rows={rows} uses={uses}/>{!rows.length && <p className="pp-none">No recipe like that.</p>}</div>
  </>
}

/** Every recipe one item belongs to, reached from the satchel or its guide page. */
export function ItemRecipes(ctx) {
  const { id } = ctx.here
  return <div className="pk-scroll pp-sheet">
    <Hero><Art id={id}/></Hero><Title>{brief(id)} recipes</Title>
    <Cards {...ctx} rows={relatedTo(id)}/>
  </div>
}

export function RecipePage({ here: { id }, s, go, making, update, roomy }) {
  const [wanted, amount] = useState(1)
  const r = recipeById(id), j = judge(s, r, making), tracked = recipeById(s.satchel.tracked) === r
  const n = j.ready ? Math.max(1, Math.min(wanted, j.max || 1)) : 1, first = j.gaps[0]
  const seek = k => fieldGuide.includes(k) ? { sec: 'guide', page: 'entry', id: k } : book.some(x => x !== r && x.icon === k) ? { sec: 'recipes', page: 'recipe', id: k } : relatedTo(k).some(x => x !== r) ? { sec: 'recipes', page: 'uses', id: k } : null
  const track = () => { openPlan(s, r.id); s.satchel.tracked = tracked ? '' : r.id; update() }
  const place = isMeal(r) ? 'the stove' : worksite(r.station)
  const act = <div className="pp-acts">
      {j.ready && j.here ? <>{j.max > 1 && !j.single && <Batch value={n} max={j.max} onChange={amount} noun={isMeal(r) ? 'portions' : 'to make'}/>}<button className="pk-pill main" onClick={() => making.make(r.id, n)}>{verb(r)}</button></>
        : <>{first && !j.locked && !j.owned && seek(first.id) && <button className="pk-pill leaf main" onClick={() => go(seek(first.id))}>Find {brief(first.id).toLowerCase()}</button>}
          {!j.owned && <button className={'pk-pill ' + (tracked ? 'on' : 'pale')} aria-pressed={tracked} onClick={track}>{tracked ? 'Tracking' : 'Track'}</button>}
          {making && (j.ready || roomy) && <button className="pk-pill pale" onClick={() => making.make(r.id)}>{isMeal(r) ? 'Cookbook' : 'Workshop'}</button>}</>}
    </div>
  return <><div className="pk-scroll pp-sheet">
    <Hero><Art id={r.icon}/></Hero><Title>{r.name}</Title>
    {perfected(s, r.icon) && <p className="pp-note">✦ Cooked perfectly</p>}
    <p>{j.locked ? unlock(r) : j.owned ? 'You already have one.' : j.gaps.length === 1 ? 'Just the ' + brief(first.id).toLowerCase() + ' to go.' : r.purpose}</p>
    <div className="pp-needs">{checklist(s, r).map(x => { const to = seek(x.id)
      return <button key={x.label} title={x.label} aria-label={`${x.label}, ${x.have} of ${x.need * n}`} data-short={x.have < x.need * n || undefined} disabled={!to} onClick={() => go(to)}><span><Art id={x.id}/></span><b>{x.have} / {x.need * n}</b>{x.stored > 0 && <small>{x.stored} at home</small>}</button> })}</div>
    {j.ready && !j.here && making && <p className="pp-note">You have everything. {verb(r)} it at {place}.</p>}
    {!roomy && act}
  </div>{roomy && act}</>
}
