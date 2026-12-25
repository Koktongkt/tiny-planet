// The phone's satchel, field guide, recipes and journal in one soft panel ("Cloud pocket", KT's pick, 25 Dec 2026).
// One panel stays up and changes colour; pages stack, so Back always returns to where she came from. From an item in
// the satchel she can hop straight to its guide page or to the recipes that use it.
import React, { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { Art, Mark } from './parts.jsx'
import { SatchelList, ItemPage, ItemMenu, Options } from './SatchelPages.jsx'
import { GuideList, GuidePage } from './GuidePages.jsx'
import { RecipeList, ItemRecipes, RecipePage } from './RecipePages.jsx'
import { JournalList, NeighbourPage, PhotoPage } from './JournalPages.jsx'
import './pocket.css'
import './pages.css'

const sections = [['satchel', 'Satchel', 'satchel'], ['guide', 'Guide', 'relic_lens'], ['recipes', 'Recipes', 'noodles'], ['journal', 'Journal', 'album']]
const lists = { satchel: SatchelList, guide: GuideList, recipes: RecipeList, journal: JournalList }
const pages = { item: ItemPage, options: Options, entry: GuidePage, uses: ItemRecipes, recipe: RecipePage, neighbour: NeighbourPage, photo: PhotoPage }

export default function Pocket({ start = 'satchel', close, change, ...game }) {
  const [trail, walk] = useState([{ sec: start }])
  const [view, look] = useReducer((a, b) => ({ ...a, ...b }), { filter: 'All', newest: false, stars: false, query: null, kind: 'Flora & field', making: 'Cooking', shelf: 'Photos' })
  const [menu, setMenu] = useState(null), [msg, tell] = useState('')
  const [, redraw] = useReducer(n => n + 1, 0)
  const root = useRef(null), back = useRef(null), scrolls = useRef({})
  const here = trail[trail.length - 1], before = trail[trail.length - 2]
  const home = before?.sec === 'satchel' && here.sec !== 'satchel'

  const shut = () => { setMenu(null); tell('') }
  const go = to => { shut(); walk(t => [...t, to]) }
  const leave = () => { shut(); walk(t => t.length > 1 ? t.slice(0, -1) : t) }
  const update = () => { redraw(); change() }
  back.current = () => menu?.id ? shut() : menu ? setMenu(null) : trail.length > 1 ? leave() : view.query != null && here.sec === 'satchel' ? look({ query: null }) : close()

  useEffect(() => {
    root.current?.focus({ preventScroll: true })
    const exit = e => { if (e.code === 'Escape') { e.stopImmediatePropagation(); back.current() } }
    window.addEventListener('keydown', exit, true)
    return () => window.removeEventListener('keydown', exit, true)
  }, [])

  const place = here.page ? here.page + ':' + here.id : here.sec + ':' + ({ satchel: view.filter, guide: view.kind, recipes: view.making, journal: view.shelf })[here.sec]
  useLayoutEffect(() => {
    const pane = root.current.querySelector('.pk-scroll')
    if (pane) pane.scrollTop = here.page ? 0 : scrolls.current[place] || 0
  }, [place, trail.length])

  const Page = here.page ? pages[here.page] : lists[here.sec]
  const ctx = { ...game, here, view, look, menu, setMenu, go, leave, update, tell, msg, close }
  return <div className="pk pp" ref={root} data-sec={here.sec} role="dialog" aria-modal="true" aria-label={sections.find(x => x[0] === here.sec)[1]} tabIndex={-1}
    onKeyDown={e => e.stopPropagation()}
    onPointerDown={e => {
      if (menu && !e.target.closest('.pk-menu,.pk-item,.pp-more')) shut()
      else if (e.target === e.currentTarget) close()
    }}>
    <div className="pk-stage">
      {trail.length > 1 ? <button className={'pk-x pp-back' + (home ? ' home' : '')} aria-label={home ? 'Back to satchel' : 'Back'} onClick={leave}><Mark k="back"/>{home && <Art id="satchel"/>}</button>
        : here.sec === 'satchel' && <button className="pk-x pp-back pp-more" aria-label="Satchel options" aria-expanded={!!menu?.more} onClick={() => { tell(''); setMenu(menu?.more ? null : { more: true }) }}><Mark k="more"/></button>}
      <button className="pk-x" aria-label="Close" onClick={close}><Mark k="close"/></button>
      <section className="pk-page">
        <div className="pp-view" key={place + trail.length} data-deep={trail.length > 1 || undefined} onScrollCapture={e => { if (!here.page && e.target.classList.contains('pk-scroll')) { scrolls.current[place] = e.target.scrollTop; if (menu?.id) shut() } }}>
          <Page {...ctx}/>
        </div>
      </section>
      {menu && here.sec === 'satchel' && !here.page && <ItemMenu {...ctx} key={menu.id || 'more'}/>}
      {msg && <p className="pp-say" role="status">{msg}</p>}
      <nav className="pk-dock" aria-label="Sections">{sections.map(([k, label, art]) =>
        <button key={k} title={label} aria-pressed={k === here.sec} onClick={() => { shut(); walk([{ sec: k }]) }}><Art id={art}/><span>{label}</span></button>)}</nav>
    </div>
  </div>
}
