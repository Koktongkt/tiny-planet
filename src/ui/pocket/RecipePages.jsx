import React, { useState } from 'react'
import { newPlan, openPlan } from '../../collections/fieldLessons.js'
import { book, checklist, foodKind, name, recipeById, relatedTo, unlock } from '../bag/inventory.js'
import { isSaved, isTracking } from '../bag/bookmarks.js'
import { targetPage, trackedPlan } from '../bag/tracking.js'
import { TrackControls } from './TrackControls.jsx'
import { worksite } from '../../making/projects.js'
import { standing } from '../../making/ready.js'
import { perfected } from '../../systems/perfectLog.js'
import { Batch } from '../../making/Batch.jsx'
import { Art, Find, Hero, Mark, Rail, Switch, Title, Tool, brief } from './parts.jsx'

const isMeal = r => !!foodKind(r.id)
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
    {r === tracked ? <em className="pk-tick" title="Tracking">✓</em>
      : isSaved(s, r.id) && <i className="pp-pack-pin" title="Bookmarked"><Mark k="bookmark"/></i>}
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
          <Tool k="search" label="Search" onClick={() => look({ query: '' })}/></div>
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

/** The same ingredient opens the same source in a recipe or a satchel shortage. */
export function IngredientRows({ s, rows, go, amount = 1 }) {
  return <div className="pp-ingredients">{rows.map(x => {
    const to = targetPage(s, x.id), need = x.need * amount, short = x.have < need
    const detail = (short ? x.hint : 'Packed') + (x.stored > 0 ? ' · ' + x.stored + ' at home' : '')
    const Row = to ? 'button' : 'div'
    return <Row key={x.label} data-short={short || undefined}
      aria-label={to ? `${x.label}, ${x.have} of ${need}` : undefined} aria-description={to ? detail : undefined} onClick={to ? () => go(to) : undefined}>
      <Art id={x.id} hidden={x.hidden}/>
      <span>{x.label}<small>{detail}</small></span>
      <b>{x.have} / {need}</b>
    </Row>
  })}</div>
}

export function RecipePage({ here: { id }, s, go, making, update, roomy }) {
  const [wanted, amount] = useState(1)
  const r = recipeById(id), j = judge(s, r, making), plan = trackedPlan(s, r.id)
  const n = j.ready ? Math.max(1, Math.min(wanted, j.max || 1)) : 1, first = plan.rows.find(x => x.have < x.need)
  const seek = first && targetPage(s, first.id)
  const lesson = r.study || r.quest || r.gift ? plan.step.hint : unlock(r)
  const place = isMeal(r) ? 'the stove' : worksite(r.station)
  const act = <div className="pp-acts">
      {j.ready && j.here ? <>{j.max > 1 && !j.single && <Batch value={n} max={j.max} onChange={amount} noun={isMeal(r) ? 'portions' : 'to make'}/>}<button className="pk-pill main" onClick={() => making.make(r.id, n)}>{verb(r)}</button></>
        : <>{seek && !j.locked && !j.owned && <button className="pk-pill leaf main" onClick={() => go(seek)}>Find {brief(first.id).toLowerCase()}</button>}
          {making && (j.ready || roomy) && <button className="pk-pill pale" onClick={() => making.make(r.id)}>{isMeal(r) ? 'Cookbook' : 'Workshop'}</button>}</>}
    </div>
  return <><div className="pk-scroll pp-sheet">
    <div className="pp-recipe-head">
      <Hero><Art id={r.icon}/></Hero>
      <div><Title>{r.name}</Title><small>{verb(r)} at {place}</small></div>
    </div>
    {perfected(s, r.icon) && <p className="pp-note">✦ Cooked perfectly</p>}
    <p>{j.locked ? lesson : j.owned ? 'You already have one.' : r.purpose}</p>
    <IngredientRows s={s} go={go} rows={plan.rows} amount={n}/>
    {j.ready && <p className="pp-note">{j.here ? 'Ready here' : 'All packed'}</p>}
    <div className="pp-pack-actions">
      <TrackControls s={s} goalKey={r.id} update={() => { openPlan(s, r.id); update() }}/>
      {isTracking(s, r.id) && <button className="pp-in-bag" onClick={() => go({ sec: 'satchel', filter: 'Goal' })}><Art id="satchel"/>In bag</button>}
    </div>
    {!roomy && act}
  </div>{roomy && act}</>
}
