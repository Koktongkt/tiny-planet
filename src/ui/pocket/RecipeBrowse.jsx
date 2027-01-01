import React from 'react'
import { Find, Mark, Tool } from './parts.jsx'
import './recipeBrowse.css'

const filters = [
  ['All'], ['Packed', 'Ingredients packed'], ['One left', 'One ingredient type missing'],
  ['Bookmarked', 'Tracked and bookmarked recipes'], ['To learn'],
]

/** Search temporarily spans every category. The previous shelf is there when search closes. */
export function RecipeBrowse({ tabs, query, recipeFilter = 'All', look, children }) {
  const choose = value => look({ recipeFilter: recipeFilter === value ? 'All' : value })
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
      <Tool k="tick" label="Ready here" aria-pressed={recipeFilter === 'Ready here'} onClick={() => choose('Ready here')}/>
    </div>
    {query == null && <div className="pp-line pp-kinds">{children}</div>}
    <div className="pp-status" role="group" aria-label="Recipe filters">
      {filters.map(([key, hint]) => <button key={key} type="button" title={hint || key} aria-label={key}
        aria-description={hint} aria-pressed={recipeFilter === key} onClick={() => choose(key)}>
        {key === 'Bookmarked' ? <Mark k="bookmark"/> : key}
      </button>)}
    </div>
  </div>
}

export function NoRecipes({ clear }) {
  return <div className="pp-none">No matching recipes.<button className="pk-pill pale" onClick={clear}>Show everything</button></div>
}
