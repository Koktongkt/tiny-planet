import React from 'react'
import { Find, Tool } from './parts.jsx'
import './recipeBrowse.css'

/** Search temporarily spans every category. The previous shelf is there when search closes. */
export function RecipeBrowse({ tabs, query, recipeFilter = 'All', look, children }) {
  const readyOnly = recipeFilter === 'Ready here'
  const stopSearch = e => {
    if (query == null || e.code !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    look({ query: null })
  }
  return <div className="pp-browse" onKeyDown={stopSearch}>
    <div className="pp-line">
      {query == null ? <>{tabs}<Tool k="search" label="Search" onClick={() => look({ query: '' })}/></>
        : <Find hint="Recipe, ingredient or station" value={query} autoFocus={!query} onChange={query => look({ query })}/>}
      <Tool k="tick" label='Ready here' aria-pressed={readyOnly} onClick={() => look({ recipeFilter: readyOnly ? 'All' : 'Ready here' })}/>
    </div>
    {query == null && <div className="pp-line pp-kinds">{children}</div>}
  </div>
}

export function NoRecipes({ clear }) {
  return <div className="pp-none">No matching recipes.<button className="pk-pill pale" onClick={clear}>Show everything</button></div>
}
