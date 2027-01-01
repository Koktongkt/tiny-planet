import React, { useState } from 'react'
import { foodKind, withStock } from '../bag/inventory.js'
import { rowHint } from '../bag/focus.js'
import { clue } from '../bag/guidance.js'
import { ingredientRoutes, targetPage, trackedPlan } from '../bag/tracking.js'
import { Art, Mark, Title } from './parts.jsx'
import { TrackControls } from './TrackControls.jsx'
import './sources.css'

// A route is a way to fill one slot, not an extra requirement. Keep the parent on the page stack.
export function ingredientPage(s, row, count = 1) {
  if (!row.expandable) return targetPage(s, row.id)
  return { sec: 'recipes', page: 'sources', id: row.id, row: { ...row, need: row.need * count } }
}

export function Lesson({ lesson, go }) {
  if (!lesson) return null
  const jump = lesson.to && go, Row = jump ? 'button' : 'div'
  return <Row className="pp-lesson" onClick={jump ? () => go(lesson.to) : undefined}>
    <Art id={lesson.id} hidden={lesson.hidden}/>
    <span><b>{lesson.title} · {lesson.progress}</b><small>{lesson.hint}</small></span>
  </Row>
}

export function Sources({ s, here, go, update, guidanceEnv, station }) {
  const row = withStock(s, here.row)
  const routes = ingredientRoutes(s, row)
  return <div className="pk-scroll pp-sources">
    {station && <button className="pp-source-back" onClick={station.back}><Mark k="back"/>{station.parent}</button>}
    <Title>{row.fish ? 'Cooking fish' : row.label}</Title>
    <p>{row.have} packed · Need {row.need}{row.stored > 0 && ' · ' + row.stored + ' at home'}</p>
    {routes.length > 1 && <p>{row.fish ? 'Any of these · favourites kept' : 'Use any of these'}</p>}
    {!routes.length && <p>{row.fish ? 'Unstar a cooking fish to use it.' : row.hint}</p>}
    {routes.map(route => {
      const missing = route.rows.find(raw => raw.have < raw.need)
      const recipe = route.to?.page === 'recipe', key = recipe ? route.id : 'item:' + route.id
      const hint = !recipe && clue(s, route.id, guidanceEnv)
      const label = hint ? [hint.place, hint.when, hint.availability].filter(Boolean).join(' · ') : route.place
      const open = station ? recipe && station.canOpen(route.id) && (() => station.choose(route.id))
        : route.to && (() => go(route.to))
      const Link = open ? 'button' : 'div'
      return <section className="pp-source" key={route.id}>
        <Link className="pp-source-name" onClick={open || undefined}>
          <Art id={route.icon} hidden={route.hidden}/>
          <span><b>{route.title}</b><small>{label}</small></span>
          {open && <Mark k="back"/>}
        </Link>
        {route.lesson && <Lesson lesson={route.lesson} go={go}/>}
        {station && hint?.action && <small>{hint.action}</small>}
        {recipe && !route.lesson && <small>{route.ready ? 'Ingredients packed' : missing ? rowHint(s, missing, guidanceEnv) : route.hint}{route.amount > 1 && ' · ×' + route.amount}</small>}
        {route.rows.map(raw => {
          const to = !station && ingredientPage(s, raw), Child = to || station ? 'button' : 'div'
          return <Child className="pp-source-row" key={raw.label} data-short={raw.have < raw.need || undefined}
            onClick={station ? () => station.more(raw) : to ? () => go(to) : undefined}>
            <Art id={raw.id} hidden={raw.hidden}/><span>{raw.label}{raw.stored > 0 && <small>{raw.stored} at home</small>}</span>
            <b>{raw.have} / {raw.need}</b>
          </Child>
        })}
        {(!recipe && (route.have > 0 || route.stored > 0)) && <small>{route.have} packed{route.stored > 0 && ' · ' + route.stored + ' at home'}</small>}
        {(station || recipe) && <TrackControls s={s} goalKey={key} update={update}/>}
      </section>
    })}
  </div>
}

// Stations keep their own selected card and list filters while looking through a chain.
// For another technique, show where to go and allow tracking without starting a job.
export function useStationSources(s, recipe, batch, change, choose, inactive) {
  const [trail, set] = useState([])
  const [parents, remember] = useState([])
  const previous = parents.at(-1)
  function returnToParent() {
    choose(previous.id)
    remember(t => t.slice(0, -1))
    set(previous.trail)
  }
  const tip = trail.at(-1)
  const visible = tip?.parent === recipe.id && !inactive
  const plan = inactive && foodKind(recipe.id) ? null : trackedPlan(s, recipe.id)
  const back = () => set(t => t.slice(0, -1))
  const more = row => set(t => [...(visible ? t : []), { parent: recipe.id, row }])
  const needs = plan?.rows.map(row => ({ key: row.label, ...row, need: row.need * batch,
    open: () => more({ ...row, need: row.need * batch }) }))
  const station = { back, more, parent: trail.at(-2)?.row.label || recipe.name,
    canOpen: id => !!foodKind(id) === !!foodKind(recipe.id),
    choose: id => {
      remember(t => [...t, { id: recipe.id, trail }])
      set([])
      choose(id)
    } }
  return { needs, lesson: plan?.lesson, clear: () => { set([]); remember([]) },
    back: visible ? back : previous && !inactive && returnToParent,
    page: visible && <Sources key={trail.length} s={s} here={tip} station={station} update={change}/> }
}
