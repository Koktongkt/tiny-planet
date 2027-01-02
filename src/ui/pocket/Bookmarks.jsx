// Bookmarks belong to the Satchel. Opening this page never changes the Journal selection.
import React from 'react'
import { savedKeys, toggleBookmark, track } from '../bag/bookmarks.js'
import { ingredientPage, Lesson } from './Sources.jsx'
import { goalPage, trackedPlan } from '../bag/tracking.js'
import { GuidanceControl } from './GuidanceControl.jsx'
import { focusFor, nextHint, stepText } from '../bag/focus.js'
import { Art, Mark, Title, Tool } from './parts.jsx'

function OpenRow({ to, go, children }) {
  return to ? <button className="pp-goal-row" onClick={() => go(to)}>{children}</button>
    : <div className="pp-goal-row">{children}</div>
}

function Active({ plan, s, go, update, close, guidanceEnv }) {
  const { type, icon, hidden, title, rows } = plan
  const hint = nextHint(s, plan, guidanceEnv)
  const step = stepText(plan.step, hint)
  const to = goalPage(s, plan)
  return <section className="pp-active-goal" aria-label="Tracking">
    <div className="pp-goal-head">
      <OpenRow to={to} go={go}>
        <Art id={icon} hidden={hidden}/><span><small>Tracking · {type === 'recipe' ? 'Recipe' : 'Item'}</small><b>{title}</b></span>
      </OpenRow>
      <Tool k="bookmark" label={'Remove bookmark for ' + title} aria-pressed="true" onClick={() => { toggleBookmark(s, plan.key); update() }}/>
    </div>
    {step.lesson ? <Lesson lesson={step.lesson} go={go}/> : <div className="pp-goal-next">
      <Art id={step.id} hidden={step.hidden}/><span><b>{step.place}</b>{step.hint && step.hint !== step.place && <small>{step.hint}</small>}</span>
      {step.count && <b>{step.count}</b>}
    </div>}
    {type === 'recipe' && rows.map(row => <OpenRow key={row.label} to={ingredientPage(s, row)} go={go}>
      <Art id={row.id} hidden={row.hidden}/><span>{row.label}{row.stored > 0 && <small>{row.stored} at home</small>}</span>
      <b className="pp-goal-qty" data-packed={row.have >= row.need}>{row.have} / {row.need}</b>
    </OpenRow>)}
    <div className="pp-goal-actions">
      <button onClick={() => go({ sec: 'satchel', filter: 'Goal' })}><Art id="satchel"/>In bag</button>
      <button onClick={() => { s.satchel.hideTracked = !s.satchel.hideTracked; update() }}>{s.satchel.hideTracked ? 'Show tracker' : 'Hide tracker'}</button>
      {focusFor(s, plan, guidanceEnv, hint) && <button onClick={() => {
        close()
        window.dispatchEvent(new Event('tp:focus-map'))
      }}>Open map</button>}
      <button onClick={() => { track(s, ''); update() }}>Stop tracking</button>
    </div>
  </section>
}

export function Bookmarks(ctx) {
  const { s, update, go } = ctx, active = trackedPlan(s)
  const others = savedKeys(s).filter(key => key !== active?.key).map(key => trackedPlan(s, key)).filter(Boolean)
  return <div className="pk-scroll pp-bookmarks">
    <Title>Bookmarks</Title>
    {active && <Active {...ctx} plan={active}/>}
    <GuidanceControl s={s} update={update}/>
    {!!others.length && <p>{active ? 'Saved for later' : 'Choose one to track'}</p>}
    {others.map(plan => <div key={plan.key} className="pp-goal-head">
      <button className="pp-goal-row" aria-label={'Track ' + plan.title + ' ' + plan.type} onClick={() => {
        track(s, plan.key)
        ctx.root.current.querySelector('.pp-bookmarks').scrollTop = 0
        update()
      }}>
        <Art id={plan.icon} hidden={plan.hidden}/><span><b>{plan.title}</b><small>{plan.type === 'recipe' ? 'Recipe' : 'Item'} · {stepText(plan.step, nextHint(s, plan, ctx.guidanceEnv)).place}</small></span>
        <Mark k="pin"/>
      </button>
      <Tool k="bookmark" label={'Remove bookmark for ' + plan.title} aria-pressed="true" onClick={() => { toggleBookmark(s, plan.key); update() }}/>
    </div>)}
    {!active && !others.length && <div className="pp-save-first">
      <Art id="satchel"/><p>Save bookmarks for later. Track one item or recipe to follow it while you play.</p>
      <div className="pp-goal-actions">
        <button onClick={() => go({ sec: 'guide' })}>Guide</button>
        <button onClick={() => go({ sec: 'recipes' })}>Recipes</button>
      </div>
    </div>}
  </div>
}
