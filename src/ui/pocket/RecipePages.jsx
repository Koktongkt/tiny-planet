import React, { useState } from 'react'
import { newPlan, openPlan } from '../../collections/fieldLessons.js'
import { book, recipeById, relatedTo, unlock } from '../bag/inventory.js'
import { goalMark } from '../bag/bookmarks.js'
import { ingredientPage, Lesson } from './Sources.jsx'
import { rowHint } from '../bag/focus.js'
import { trackedPlan } from '../bag/tracking.js'
import { GoalMark, TrackControls } from './TrackControls.jsx'
import { browseRecipes, craftKinds, destination, isMeal, recipeStatus } from '../../making/browse.js'
import { NoRecipes, RecipeBrowse } from './RecipeBrowse.jsx'
import { perfected } from '../../systems/perfectLog.js'
import { Batch } from '../../making/Batch.jsx'
import { Art, Hero, Mark, Rail, Switch, Title, brief } from './parts.jsx'

const verb = r => isMeal(r) ? 'Cook' : 'Make'
function Cards({ compare, s, list, making, pick, roomy, here, uses }) {
  const best = !roomy && making && list.find(x => x.j.ready && x.j.here)
  return <div className="pp-cards">{list.map(({ r, j }) => <div className="pp-card" key={r.id} data-best={best?.r === r || undefined} data-locked={j.locked || undefined}>
    <button className="pp-open" data-id={r.id} aria-label={r.name} aria-description={[newPlan(s, r.id) && 'New recipe', compare && j.note].filter(Boolean).join(', ') || undefined} aria-current={roomy && here.id === r.id || undefined}
      onClick={() => { openPlan(s, r.id); pick({ sec: 'recipes', page: 'recipe', id: r.id, uses }) }}>
      <Art id={r.icon}/>{newPlan(s, r.id) && <i className="pp-new" title="New recipe"/>}{perfected(s, r.icon) && <i className="pp-perfect" title="Cooked perfectly">✦</i>}<b>{r.name}</b>
       {compare && (j.locked || (j.ready && j.here)) && !newPlan(s, r.id) && !perfected(s, r.icon) && best?.r !== r &&
        <svg className={'cloud-status' + (j.ready ? ' ready' : '')} viewBox="0 0 22 22" aria-hidden="true">
          <title>{j.note}</title>
          {j.locked ? <path d="M4 2h14v18H4Q1 18 4 15H18H4Q2 15 2 13V5Q2 2 4 2ZM7 2v13"/> :
            <><path d="M3 19Q-1 3 20 2Q20 23 3 19Z"/><path d="m6 12 3 3 7-8" fill="none"/></>}
        </svg>}
      {best?.r !== r && j.note && !(compare && (j.locked || j.ready)) && <small data-ready={j.ready && j.here || undefined}>{j.note}</small>}</button>
    {best?.r === r && <button className="pk-pill" onClick={() => making.make(r.id, 1)}>{verb(r)}</button>}
    <GoalMark mark={goalMark(s, r.id)}/>
  </div>)}</div>
}

const shelves = { Cooking: [['All', 'noodles'], ['Meals & snacks', 'soup'], ['Drinks', 'cup']],
  Crafting: craftKinds }

function visible({ s, view, making }, uses) {
  if (uses) return browseRecipes(s, relatedTo(uses), { making })
  const rows = view.query != null ? book : book.filter(r =>
    isMeal(r) === (view.making === 'Cooking') && (view.group === 'All' || r.category === view.group))
  return browseRecipes(s, rows, { ...view, making })
}
/** the shelf a recipe stands on */
export const shelfOf = ({ page, id }) => { const r = page === 'recipe' && recipeById(id); return r ? { making: isMeal(r) ? 'Cooking' : 'Crafting', group: 'All' } : {} }
const usesOf = here => here.uses || (here.page === 'uses' ? here.id : undefined)
export const recipeRows = ctx => visible(ctx, usesOf(ctx.here)).map(({ r }) => ({ sec: 'recipes', page: 'recipe', id: r.id }))

export function RecipeList(ctx) {
  const { view, look, here, go } = ctx, uses = usesOf(here), list = visible(ctx, uses)
  const tabs = <Switch label="Recipes" items={['Cooking', 'Crafting']} value={view.making} onChange={making => look({ making, group: 'All' })}/>
  const clear = () => look({ group: 'All', query: null, recipeFilter: 'All' })
  return <>
    {uses ? <button className="pp-only" aria-label={brief(uses) + ' recipes. Show every recipe'} onClick={() => go({ sec: 'recipes' })}><Art id={uses}/><b>{brief(uses)} recipes</b><Mark k="close"/></button> :
      <RecipeBrowse tabs={tabs} query={view.query} recipeFilter={view.recipeFilter} look={look}>
        <Rail label="Kinds" items={shelves[view.making]} value={view.group} onChange={group => look({ group })}/>
      </RecipeBrowse>}
    <div className="pk-scroll"><Cards {...ctx} list={list} uses={uses}/>{!list.length && <NoRecipes clear={clear}/>}</div>
  </>
}

/** Every recipe one item belongs to, reached from the satchel or its guide page. */
export function ItemRecipes(ctx) {
  const { id } = ctx.here
  return <div className="pk-scroll pp-sheet">
    <Hero><Art id={id}/></Hero><Title>{brief(id)} recipes</Title>
    <Cards {...ctx} list={browseRecipes(ctx.s, relatedTo(id), { making: ctx.making })}/>
  </div>
}

/** The same ingredient opens the same source in a recipe or a satchel shortage. */
export function IngredientRows({ s, rows, go, amount = 1, guidanceEnv }) {
  return <div className="pp-ingredients">{rows.map(x => {
    const to = ingredientPage(s, x, amount), need = x.need * amount, short = x.have < need
    const detail = [short && rowHint(s, x, guidanceEnv), x.stored > 0 && x.stored + ' at home'].filter(Boolean).join(' · ')
    const Row = to ? 'button' : 'div'
    return <Row key={x.label} data-short={short || undefined}
      aria-label={to ? `${x.label}, ${x.have} of ${need}` : undefined} aria-description={to && detail || undefined} onClick={to ? () => go(to) : undefined}>
      <Art id={x.id} hidden={x.hidden}/>
      <span>{x.label}{detail && <small>{detail}</small>}</span>
      <b>{x.have} / {need}</b>
    </Row>
  })}</div>
}

export function RecipePage({ here: { id }, s, go, making, update, roomy, guidanceEnv }) {
  const [wanted, amount] = useState(1)
  const r = recipeById(id), j = recipeStatus(s, r, making), plan = trackedPlan(s, r.id)
  const n = j.ready ? Math.max(1, Math.min(wanted, j.max || 1)) : 1, first = plan.rows.find(x => x.have < x.need)
  const seek = first && ingredientPage(s, first)
  const lesson = plan.lesson || plan.step.lesson
  const place = destination(r)
  const act = <div className="pp-acts">
      {j.ready && j.here ? <>{j.max > 1 && !j.single && <Batch value={n} max={j.max} onChange={amount} noun={isMeal(r) ? 'portions' : 'to make'}/>}<button className="pk-pill main" onClick={() => making.make(r.id, n)}>{verb(r)}</button></>
        : <>{seek && !j.locked && !j.owned && <button className="pk-pill leaf main" onClick={() => go(seek)}>{first.fish ? 'Find cooking fish' : 'Find ' + brief(first.id).toLowerCase()}</button>}
          {making && (j.ready || roomy) && <button className="pk-pill pale" onClick={() => making.make(r.id)}>{isMeal(r) ? 'Cookbook' : 'Workshop'}</button>}</>}
    </div>
  return <><div className="pk-scroll pp-sheet">
    <div className="pp-recipe-head">
      <Hero><Art id={r.icon}/></Hero>
      <div><Title>{r.name}</Title><small>{verb(r)} at {place}</small></div>
    </div>
    {perfected(s, r.icon) && <p className="pp-note">✦ Cooked perfectly</p>}
    {lesson ? <Lesson lesson={lesson} go={go}/> : <p>{j.locked ? unlock(r) : j.owned ? 'You already have one.' : r.purpose}</p>}
    <IngredientRows s={s} go={go} guidanceEnv={guidanceEnv} rows={plan.rows} amount={n}/>
    {j.ready && j.here && <p className="pp-note">Ready here</p>}
    <div className="pp-pack-actions">
      <TrackControls s={s} goalKey={r.id} update={() => { openPlan(s, r.id); update() }}/>
    </div>
    {!roomy && act}
  </div>{roomy && act}</>
}
