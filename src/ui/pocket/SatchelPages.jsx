import React, { useLayoutEffect, useRef, useState } from 'react'
import { FOOD, BUFFS } from '../../systems/buffs.js'
import { carried, discovered, fieldGuide, foodKind, group, info, name, relatedTo } from '../bag/inventory.js'
import { Art, Find, Hero, Mark, Rail, Rows, Switch, Title, Tool, brief, turn } from './parts.jsx'
import { handOver, munch } from './play.js'
import { nextHint, stepText } from '../bag/focus.js'
import { goalPage, trackedPlan } from '../bag/tracking.js'
import { IngredientRows } from './RecipePages.jsx'
import { TrackControls } from './TrackControls.jsx'
import './trackedPages.css'

const groups = [['All', 'satchel'], ['Food', 'soup'], ['Foraging', 'mushroom'], ['Materials', 'wood'], ['Ingredients', 'rice'], ['Fish', 'koi'], ['Tools', 'net'], ['Furniture', 'table'], ['Keepsakes', 'wreath']]
const inGuide = new Set(fieldGuide)
const packed = s => Object.keys({ ...s.inv, ...s.tools }).filter(id => carried(s, id))
const starred = (s, id) => s.satchel.favourites.includes(id)
const sorts = {
  'As packed': null, 'Newest first': s => (a, b) => (s.satchel.last[b] || 0) - (s.satchel.last[a] || 0), 'Most first': s => (a, b) => carried(s, b) - carried(s, a),
  'By kind': () => (a, b) => group(a).localeCompare(group(b)), 'By name': () => (a, b) => name(a).localeCompare(name(b)),
}
// Apply every constraint to the same list. Searching a category must never widen it.
function inside(s, view, plan = view.filter === 'Goal' && trackedPlan(s), all = packed(s)) {
  const words = view.query?.trim().toLowerCase()
  const items = all.filter(id => {
    if (view.stars && !starred(s, id) || words && !name(id).toLowerCase().includes(words)) return false
    if (view.filter === 'Goal') return !plan || plan.relevant.has(id)
    if (view.filter === 'Food') {
      const kind = foodKind(id)
      return kind && (!view.food || view.food === 'All' || view.food === kind)
    }
    return view.filter === 'All' || group(id) === view.filter
  })
  return sorts[view.sort] ? items.sort(sorts[view.sort](s)) : items
}
// What she has already tapped since it was last gained. Kept while the game is open; the save does not need it.
const met = new Map()
const isNew = ({ last, seq }, id) => last[id] > seq - 4 && met.get(id) !== last[id]
export const satchelRows = ({ s, view }) => inside(s, view).map(id => ({ sec: 'satchel', page: 'item', id }))

const plainName = n => n.replace(/^(Grandma|Grandpa|Granny|Professor|Mr\.) /, '')
/** the shortcuts an item has: only the ones that lead somewhere */
export const hops = id => ({ guide: inGuide.has(id), recipes: relatedTo(id).length })

/** What can be done with an item now, the likeliest first. A favourite, a rare thing or a gift asks once more. */
function useActions({ s, eat, buff, place, release, gift, neighbour, tell, update, setMenu, root }, id) {
  const [pending, ask] = useState('')
  const item = info(id), careful = starred(s, id) || item.rare
  const run = (k, fn, always) => () => {
    if ((careful || always) && pending !== k) { ask(k); if (!always) tell('You are keeping this. Tap again to be sure.'); return }
    ask(''); tell(''); fn(); update()
  }
  const has = !!s.inv[id], shown = () => root.current.querySelector('.pp-hero .pk-art,.pk-item[aria-pressed=true] .pk-art')
  const consume = foodKind(id) === 'Drinks' ? 'Drink' : 'Eat'
  const food = FOOD[id.replace(/_perfect$/, '')], effect = food && BUFFS[food[0]]
  return [
    has && buff(id) && { k: consume, run: run(consume, () => { if (!eat(id)) return; munch(shown(), id, root.current); if (!s.inv[id]) setMenu(null); tell('Yum! ' + (effect ? effect.name + ': ' + effect.desc : brief(id))) }) },
    carried(s, id) && item.actions.includes('place') && { k: 'Place', run: run('Place', () => place(id)) },
    has && release && item.actions.includes('release') && { k: 'Release', run: run('Release', () => release(id)) },
    has && { k: 'Give', away: !neighbour, to: neighbour,
      run: neighbour ? run('Give', () => { const art = shown(), r = gift(id); if (r) handOver(art, r.who, r.pleased).then(r.after); else tell('Try another day') }, true) : () => tell('Walk up to a neighbour to give this') },
  ].filter(Boolean).map(a => ({ ...a, label: pending !== a.k ? a.k : a.to ? 'To ' + a.to + '?' : 'Yes, ' + a.k.toLowerCase() }))
}

function GoalSummary({ s, plan, show, filterByGoal, go, guidanceEnv }) {
  const step = stepText(plan.step, nextHint(s, plan, guidanceEnv))
  const target = goalPage(s, plan)
  const packedCount = plan.rows.filter(x => x.have >= x.need).length
  const note = plan.ready || plan.owned || plan.locked ? step.hint
    : plan.type === 'item' ? step.place : packedCount + ' of ' + plan.rows.length + ' packed'
  const open = show ? target && (() => go(target)) : filterByGoal
  const Row = open ? 'button' : 'div'
  return <Row className="pp-pack-goal" onClick={open}>
    <Art id={plan.icon} hidden={plan.hidden}/>
    <span>{!show && 'For '}{plan.title}<small>{note}</small></span>
    <Mark k="bookmark"/>
  </Row>
}

export function SatchelList({ s, guidanceEnv, view, look, menu, setMenu, tell, roomy, pick, here, go }) {
  const plan = trackedPlan(s), all = packed(s)
  const filter = view.filter === 'Goal' && !plan ? 'All' : view.filter
  const food = filter === 'Food', forGoal = filter === 'Goal'
  const rail = groups.filter(([k]) => k === 'All' || k === 'Food' || k === filter || all.some(id => group(id) === k))
  if (plan) rail.splice(2, 0, ['Goal', plan.icon, 'For ' + plan.title, plan.hidden])
  const items = inside(s, view, plan, all)
  const change = patch => { setMenu(null); tell(''); look(patch) }
  const choose = filter => change({ filter, query: null, food: 'All', stars: false })
  const clear = () => change({ query: null, stars: false, food: 'All' })
  const emptyFood = food && !all.some(foodKind)
  const missing = forGoal && !plan.owned ? plan.rows.filter(x => x.have < x.need) : []
  const refined = view.stars || view.query?.trim() || (food && view.food && view.food !== 'All')
  return <>
    <div className="pp-bar pp-bag-bar">
      <Rail label="Kinds" items={rail} value={filter} onChange={choose}/>
      {roomy && <Tool k="star" label="Favourites only" aria-pressed={view.stars} onClick={() => change({ stars: !view.stars })}/>}
      <Tool k="search" label={roomy ? 'Search' : 'Search satchel'} aria-expanded={view.query != null} onClick={() => change({ query: view.query == null ? '' : null })}/>
      {roomy && <><Tool k="sort" label="Sort" aria-expanded={!!menu?.sort} aria-pressed={view.sort !== 'As packed'} onClick={() => setMenu(menu?.sort ? null : { sort: true })}/>
        {menu?.sort && <div className="pk-menu pp-sorts" role="group" aria-label="Sort">{Object.keys(sorts).map(k => <button key={k} className={k === view.sort ? 'go' : ''} aria-pressed={k === view.sort} onClick={() => look({ sort: k })}>{k}</button>)}</div>}</>}
    </div>
    {view.query != null && <Find hint={food ? 'Find a dish or drink' : forGoal ? 'Find a goal item' : 'Find an item'} value={view.query} onChange={query => change({ query })}/>}
    {food ? <Switch label="Food type" items={['All', 'Meals & snacks', 'Drinks']} value={view.food || 'All'} onChange={food => change({ food })}/> :
      !roomy && !forGoal && view.query == null && (filter !== 'All' || view.stars) && <Title>{view.stars ? 'Favourites' : filter}</Title>}
    <div className="pk-scroll">
      {plan && (forGoal || filter === 'All' && !refined) && <GoalSummary s={s} guidanceEnv={guidanceEnv} plan={plan} show={forGoal} filterByGoal={() => choose('Goal')} go={go}/>}
      {!!items.length && <div className="pk-grid pp-grid">
        {items.map((id, i) => <button className="pk-item" key={id} style={turn(i, roomy ? 7 : 5)} data-id={id} title={name(id)} aria-label={name(id) + ', ' + carried(s, id)}
          aria-description={plan?.relevant.has(id) ? 'For ' + plan.title : undefined} aria-pressed={roomy ? undefined : menu?.id === id} aria-current={roomy && here.id === id || undefined}
          onClick={() => { met.set(id, s.satchel.last[id]); if (roomy) return pick({ sec: 'satchel', page: 'item', id }); tell(''); setMenu(menu?.id === id ? null : { id }) }}>
          <Art id={id}/><em className="pk-num">{carried(s, id)}</em>
          {plan?.relevant.has(id) && <i className="pp-pack-pin" title={'For ' + plan.title}><Mark k="bookmark"/></i>}
          {starred(s, id) ? <Mark k="star"/> : isNew(s.satchel, id) ? <i className="pp-new" title="Just found"/> : null}</button>)}
        {!roomy && !forGoal && !food && Array.from({ length: Math.max(0, 25 - items.length, -items.length % 5 + 5) }, (_, i) => <i className="pp-dot" key={i} aria-hidden="true"/>)}
      </div>}
      {emptyFood ? <div className="pp-none"><Art id="soup"/><b>No food packed</b>
        <button className="pk-pill soft" onClick={() => go({ sec: 'recipes', making: 'Cooking' })}>Cooking recipes</button></div>
        : !items.length && (refined || !forGoal) && <p className="pp-none">{refined || filter !== 'All' ? 'Nothing like that in here.' : 'Your satchel is empty. Flowers, shells and fallen branches are all waiting outside.'}
          {refined ? <button className="pk-pill soft" onClick={clear}>Clear filters</button> : filter !== 'All' && <button className="pk-pill soft" onClick={() => choose('All')}>Show everything</button>}</p>}
      {forGoal && !refined && !plan.owned && (missing.length > 0 || plan.type === 'recipe') && <div className="pp-shortages">
        <h3>{missing.length ? 'Still needed' : 'All packed'}</h3>
        {!!missing.length && <IngredientRows s={s} go={go} guidanceEnv={guidanceEnv} rows={missing}/>}
      </div>}
    </div>
  </>
}

function Hops({ id, go, className = '' }) {
  const { guide, recipes } = hops(id)
  if (!guide && !recipes) return null
  return <div className={'pp-hops ' + className}>
    {guide && <button data-hop="guide" onClick={() => go({ sec: 'guide', page: 'entry', id })}><Art id="relic_lens"/><span>Guide</span></button>}
    {recipes > 0 && <button data-hop="recipes" onClick={() => go({ sec: 'recipes', page: 'uses', id })}><Art id="noodles"/><span>{className ? 'Recipes' : recipes === 1 ? '1 recipe' : recipes + ' recipes'}</span></button>}
  </div>
}

/** The little menu under a tapped item, or behind the "…" button. */
export function ItemMenu(ctx) {
  const { menu, s, view, look, setMenu, go } = ctx, box = useRef(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el || menu.more) return // the last one was just eaten, or it hangs from its button (pages.css)
    const stage = el.parentElement
    const tile = stage.querySelector('.pk-item[aria-pressed=true]')
    if (!tile) return
    const a = stage.getBoundingClientRect(), b = tile.getBoundingClientRect(), list = el.querySelector('.pk-menu'), tip = el.querySelector('.pk-tip')
    const w = list.offsetWidth, h = list.offsetHeight, x = b.left - a.left + b.width / 2, top = b.top - a.top, bottom = b.bottom - a.top
    const under = bottom + 6 + h <= a.height + 60 || top < h + 12
    list.style.left = Math.max(0, Math.min(a.width - w, x - w / 2)) + 'px'
    list.style.top = (under ? Math.min(bottom + 6, a.height + 96 - h) : top - h - 6) + 'px'
    tip.style.left = Math.max(0, Math.min(a.width - tip.offsetWidth, x - tip.offsetWidth / 2)) + 'px'
    tip.style.top = (under ? top - tip.offsetHeight - 3 : bottom + 3) + 'px'
  })
  if (menu.more) {
    const set = patch => { look(patch); setMenu(null) }
    return <div className="pp-pop more" ref={box}><div className="pk-menu" role="group" aria-label="Satchel options">
      <button onClick={() => set({ query: '' })}>Search</button>
      <button className={view.sort === 'Newest first' ? 'go' : ''} aria-pressed={view.sort === 'Newest first'} onClick={() => set({ sort: view.sort === 'Newest first' ? 'As packed' : 'Newest first' })}>Newest first</button>
      <button className={view.stars ? 'go' : ''} aria-pressed={view.stars} onClick={() => set({ stars: !view.stars })}>Favourites only</button>
      <button onClick={() => go({ sec: 'satchel', page: 'options' })}>Settings</button>
    </div></div>
  }
  if (!carried(s, menu.id)) return null
  return <Choices {...ctx} box={box} id={menu.id}/>
}
function Choices({ box, id, ...ctx }) {
  const acts = useActions(ctx, id)
  return <div className="pp-pop" ref={box}>
    <span className="pk-tip">{brief(id)}</span>
    <div className="pk-menu" role="group" aria-label={name(id)}>
      {acts.map((a, i) => <button key={a.k} className={i || a.away ? '' : 'go'} data-away={a.away || undefined} onClick={a.run}>{a.label}</button>)}
      <button onClick={() => ctx.go({ sec: 'satchel', page: 'item', id })}>Look closer</button>
      <Hops id={id} go={ctx.go} className="small"/>
    </div>
  </div>
}

export function ItemPage(ctx) {
  const { here: { id }, s, update, go } = ctx, acts = useActions(ctx, id), item = info(id)
  const food = FOOD[id.replace(/_perfect$/, '')], effect = food && BUFFS[food[0]]
  const star = () => { const b = s.satchel; b.favourites = starred(s, id) ? b.favourites.filter(x => x !== id) : [...b.favourites, id]; update() }
  const keep = <button className="pp-star" aria-label="Favourite" aria-pressed={starred(s, id)} onClick={star}><Mark k="star"/></button>
  const tracking = <TrackControls s={s} goalKey={'item:' + id} update={update}/>
  if (ctx.roomy) {
    const { guide, recipes } = hops(id), day = discovered(s, id), best = s.fish[id]
    return <>
      <div className="pk-scroll pp-sheet">
        {keep}
        <Hero><Art id={id}/></Hero><Title>{brief(id)}</Title>
        {tracking}
        {item.text && <p>{item.text}</p>}
        <p className="pp-note">{carried(s, id)} in your satchel</p>
        <Rows rows={[effect && [effect.name, effect.desc], item.loved.length && ['Loved by', item.loved.map(plainName).join(', ')], ['At home', s.personal.drawer[id] || 0],
          best && ['Biggest', best.best + ' cm'], day != null && ['First found', 'Day ' + (day + 1)], ['From', item.where]]}/>
      </div>
      <div className="pp-acts">
        {acts.map((a, i) => <button key={a.k} className={'pk-pill' + (i || a.away ? ' pale' : ' main')} data-away={a.away || undefined} onClick={a.run}>{a.label}</button>)}
        {guide && <button className="pk-pill pale" onClick={() => go({ sec: 'guide', page: 'entry', id })}>Guide</button>}
        {recipes > 0 && <button className="pk-pill pale" onClick={() => go({ sec: 'recipes', page: 'uses', id })}>Recipes</button>}
      </div>
    </>
  }
  return <div className="pk-scroll pp-sheet">
    <Hero><Art id={id}/></Hero><Title>{brief(id)}</Title>
    {item.text && <p>{item.text}</p>}
    {effect && <p className="pp-note">{effect.name}: {effect.desc}</p>}
    <div className="pp-pair"><div className="pp-stat"><b>{carried(s, id)}</b>In your satchel</div><div className="pp-stat"><b>{s.personal.drawer[id] || 0}</b>At home</div></div>
    {tracking}
    <Hops id={id} go={go}/>
    <div className="pp-acts">
      {acts.map((a, i) => <button key={a.k} className={'pk-pill' + (i || a.away ? ' pale' : '')} data-away={a.away || undefined} onClick={a.run}>{a.label}</button>)}
      {keep}
    </div>
  </div>
}

export function Options({ preferences, reset }) {
  return <div className="pk-scroll pp-sheet">
    <Hero><Art id="lantern"/></Hero><Title>Settings</Title>
    <p>Stars mark favourites. Green bookmarks mark items for your goal. A sparkle marks a new find until you tap it.</p>
    <button className="pk-pill wide" onClick={preferences}>Sound, camera and more</button>
    <button className="pk-pill soft wide" onClick={reset}>Start over…</button>
  </div>
}
