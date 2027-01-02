// The row opens its details. Only its pin changes the active goal.
import React from 'react'
import { savedKeys, track } from '../bag/bookmarks.js'
import { ingredientPage, Lesson } from './Sources.jsx'
import { goalPage, trackedPlan } from '../bag/tracking.js'
import { nextHint, rowHint, stepText } from '../bag/focus.js'
import { Art, Title, Tool } from './parts.jsx'

function OpenRow({ to, go, children }) {
  return to ? <button className="pp-goal-row" onClick={() => go(to)}>{children}</button>
    : <div className="pp-goal-row">{children}</div>
}

function Entry({ plan, active, s, update, go, guidanceEnv, root }) {
  const { key, type, icon, hidden, title, rows } = plan
  const pinned = active && !s.satchel.hideTracked
  const step = stepText(plan.step, nextHint(s, plan, guidanceEnv))
  const needs = active && type === 'recipe' && !plan.owned && !plan.lesson
    ? rows.filter(row => row.have < row.need) : []
  const note = plan.owned ? 'Owned' : plan.ready && type === 'recipe' ? 'Ready · ' + step.place : step.place
  function pin() {
    track(s, pinned ? '' : key)
    root.current.querySelector('.pp-bookmarks').scrollTop = 0
    update()
  }
  return <>
    <div className="pp-goal-head">
      <OpenRow to={goalPage(s, plan)} go={go}>
        <Art id={icon} hidden={hidden}/>
        <span><b>{title}</b><small>{type === 'recipe' ? 'Recipe' : 'Item'}{!needs.length && !plan.lesson && ' · ' + note}</small></span>
      </OpenRow>
      <Tool k="pin" aria-pressed={pinned} label={(pinned ? 'Stop tracking ' : 'Track ') + title} onClick={pin}/>
    </div>
    {active && step.lesson && <Lesson lesson={step.lesson} go={go}/>}
    {needs.map(row => <OpenRow key={row.label} to={ingredientPage(s, row)} go={go}>
      <Art id={row.id} hidden={row.hidden}/>
      <span>{row.label}<small>{rowHint(s, row, guidanceEnv)}{row.stored > 0 && ' · ' + row.stored + ' at home'}</small></span>
      <b className="pp-goal-qty">{row.have}/{row.need}</b>
    </OpenRow>)}
  </>
}

export function Bookmarks(ctx) {
  const { s, go } = ctx
  const active = !s.satchel.hideTracked && trackedPlan(s)
  const others = savedKeys(s).filter(key => key !== active?.key).map(key => trackedPlan(s, key)).filter(Boolean)
  return <div className="pk-scroll pp-bookmarks">
    <Title>Bookmarks</Title>
    {active && <section className="pp-active-goal" aria-label="Tracking">
      <h3>Tracking</h3><Entry {...ctx} plan={active} active/>
    </section>}
    {!!others.length && <p>Saved for later</p>}
    {others.map(plan => <Entry key={plan.key} {...ctx} plan={plan} active={false}/>)}
    {!active && !others.length && <div className="pp-save-first">
      <Art id="satchel"/><p>Bookmark an item or recipe to save it here. Tap a pin to follow it.</p>
      <div className="pp-goal-actions">
        <button onClick={() => go({ sec: 'guide' })}>Guide</button>
        <button onClick={() => go({ sec: 'recipes' })}>Recipes</button>
      </div>
    </div>}
  </div>
}
