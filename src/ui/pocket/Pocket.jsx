// The satchel, field guide, recipes and journal in one soft panel ("Cloud pocket", KT's pick, 25 Dec 2026).
// One panel stays up and changes colour; pages stack, so Back always returns to where she came from. From an item in
// the satchel she can hop straight to its guide page or to the recipes that use it.
// Phones show one page at a time. Roomier screens keep the list open on the left with the picked page in a card beside it.
import React, { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { Sources } from './Sources.jsx'
import { Bookmarks } from './Bookmarks.jsx'
import { Art, Mark } from './parts.jsx'
import { SatchelList, ItemPage, ItemMenu, Options, satchelRows } from './SatchelPages.jsx'
import { GuideList, GuidePage, guideRows } from './GuidePages.jsx'
import { RecipeList, ItemRecipes, RecipePage, recipeRows, shelfOf } from './RecipePages.jsx'
import { JournalList, NeighbourPage, PhotoPage, QuestPage, journalRows, news } from './JournalPages.jsx'
import { carried, section } from '../bag/inventory.js'
import { usePocket } from './fits.js'
import { tapSound } from './taps.js'
import './pocket.css'
import './pages.css'
import './cloud.css'

const styles = { A: 'Soft Cloud', B: 'Watercolour', C: 'Storybook' }

const sections = [['satchel', 'Satchel', 'satchel'], ['guide', 'Guide', 'relic_lens'], ['recipes', 'Recipes', 'noodles'], ['journal', 'Journal', 'album']]
const lists = { satchel: SatchelList, guide: GuideList, recipes: RecipeList, journal: JournalList }
const pages = { sources: Sources, bookmarks: Bookmarks, item: ItemPage, options: Options, entry: GuidePage, uses: ItemRecipes, recipe: RecipePage, neighbour: NeighbourPage, photo: PhotoPage, quest: QuestPage }
// What each list holds right now, first thing first: the card opens on that when nothing is picked.
const rows = { satchel: satchelRows, guide: guideRows, recipes: recipeRows, journal: journalRows }
const fresh = roomy => ({ filter: 'All', sort: 'As packed', stars: false, query: null, kind: 'Flora & field', found: 'All', making: 'Cooking', recipeFilter: 'All', shelf: roomy ? 'Quests' : 'Photos', group: 'All' })
/** a page reached by a shortcut brings its own list along, so the card always belongs to what is beside it */
const beside = to => to.page === 'entry' ? { kind: section(to.id), found: 'All', query: null } : to.page === 'recipe' || to.page === 'uses' ? { ...shelfOf(to), query: null, recipeFilter: 'All' }
  : to.page === 'neighbour' ? { shelf: 'Neighbours' } : to.sec === 'satchel' ? { query: null } : {}

export default function Pocket({ start = 'satchel', close: exit, change, ...game }) {
  const roomy = !usePocket()
  const [cloud, chooseCloud] = useState(game.compare ? 'B' : undefined)
  const [trail, walk] = useState(start === 'bookmarks' ? [{ sec: 'satchel' }, { sec: 'satchel', page: 'bookmarks' }] : [{ sec: start === 'photos' ? 'journal' : start }])
  const [view, set] = useReducer((a, b) => ({ ...a, ...b }), roomy, r => ({ ...fresh(r), ...(start === 'photos' && { shelf: 'Photos' }) }))
  const [menu, setMenu] = useState(null), [msg, tell] = useState('')
  const [, redraw] = useReducer(n => n + 1, 0)
  const root = useRef(null), back = useRef(null), scrolls = useRef({}), drawn = useRef(null)
  // While a gift is handed over (play.js) the menu holds still, even if that was the last one.
  const giving = () => root.current?.dataset.giving != null
  const close = () => { if (!giving()) exit() }
  let here = trail[trail.length - 1]
  const before = trail[trail.length - 2], sec = here.sec
  const saved = here.page === 'bookmarks'
  const home = before?.sec === 'satchel' && before.page !== 'bookmarks' && sec !== 'satchel'
  const deep = !!before && (!roomy || trail.length > 2 || saved || !!here.previousView || before.page === 'bookmarks' || before.sec !== sec || !!here.filter)

  const shut = () => { setMenu(null); tell('') }
  const go = to => {
    shut()
    if (to.filter) set({ filter: to.filter, stars: false, query: null })
    else if (to.making) set({ making: to.making, group: 'All', query: null, recipeFilter: 'All' })
    else if (saved && !to.page) set({ query: null })
    else if (roomy) set(beside(to))
    walk(t => [...t, { ...to, previousView: view }])
  }
  /** choose a thing in the list: its own page on a phone, the card beside the list where there is room */
  const pick = to => { if (!roomy) return go(to); shut(); walk(t => {
    const last = t[t.length - 1]
    return last.page ? [...t.slice(0, -1), { ...to, previousView: last.previousView }] : [...t, to]
  }) }
  const leave = () => {
    shut()
    const last = trail[trail.length - 1]
    if (last.previousView) set(last.previousView)
    else if (roomy && before) set(beside(before))
    walk(t => t.length > 1 ? t.slice(0, -1) : t)
  }
  const look = patch => {
    if (sec === 'recipes' && patch.query != null) root.current.querySelector('.pp-view .pk-scroll')?.scrollTo(0, 0)
    set(patch)
    if (roomy && Object.keys(patch).length) { shut(); walk(t => t[t.length - 1].page ? [{ sec }] : t) }
  }
  const update = () => { redraw(); change() }
  back.current = () => giving() ? null : menu?.id ? shut() : menu ? setMenu(null) : deep ? leave() : view.query != null ? look({ query: null }) : close()

  useEffect(() => {
    root.current?.focus({ preventScroll: true })
    const key = e => { if (e.code === 'Escape') { e.stopImmediatePropagation(); back.current() } }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [])

  const ctx = { ...game, root, view, look, menu, setMenu, go, pick, leave, update, tell, msg, close, roomy }
  if (roomy) {
    if (here.page === 'item' && !carried(game.s, here.id)) here = { sec }
    if (here.page === 'uses') here = { ...recipeRows({ ...ctx, here })[0] || here, uses: here.id }
    if (!here.page) here = rows[sec]({ ...ctx, here })[0] || here
  }
  ctx.here = here
  const shelf = saved ? 'bookmarks' : ({ satchel: view.filter, guide: view.kind, recipes: (view.query != null ? 'search' : view.making + view.group) + view.recipeFilter + (here.uses || ''), journal: view.shelf })[sec]
  const place = here.page && !roomy ? here.page + ':' + here.id : sec + ':' + shelf
  useLayoutEffect(() => {
    const pane = root.current.querySelector('.pk-scroll')
    if (pane) pane.scrollTop = here.page && !roomy ? 0 : scrolls.current[place] || 0
  }, [place, roomy || trail.length])
  useLayoutEffect(() => { if (roomy && here.page) root.current.querySelector('.pp-view [aria-current=true]')?.scrollIntoView({ block: 'nearest' }) }, [roomy, here.page, here.id])

  if (giving()) return drawn.current
  const List = lists[sec], Page = pages[here.page]
  return drawn.current = <div className="pk pp" ref={root} data-food={cloud && sec === 'satchel' && view.filter === 'Food' || undefined} data-craft={cloud && sec === 'recipes' && view.making === 'Crafting' || undefined} data-cloud={cloud} data-sec={sec} data-roomy={roomy || undefined} role="dialog" aria-modal="true" aria-label={sections.find(x => x[0] === sec)[1]} tabIndex={-1} onClickCapture={tapSound}
    onKeyDown={e => { if (!roomy || e.key === 'Tab' || e.target.matches('input')) e.stopPropagation() }}
    onPointerDown={e => {
      if (menu && !e.target.closest('.pk-menu,.pk-item,.pp-more,.pp-tool,.cloud-picker')) shut()
      else if (e.target === e.currentTarget) close()
    }}>
    <div className="pk-stage">
      {cloud && <div className="cloud-picker" role="group" aria-label="Cloud Pocket style">
        {Object.entries(styles).map(([key, label]) => <button key={key} aria-label={key + ' ' + label}
          aria-pressed={cloud === key} onClick={() => chooseCloud(key)}>{key}<span>{label}</span></button>)}
      </div>}
      {deep ? <button className={'pk-x pp-back' + (home ? ' home' : '')} aria-label={home ? 'Back to satchel' : 'Back'} onClick={leave}><Mark k="back"/>{home && <Art id="satchel"/>}</button>
        : sec === 'satchel' && <button className="pk-x pp-back pp-more" aria-label="Satchel options" aria-expanded={!!menu?.more} onClick={() => { if (roomy) return pick({ sec, page: 'options' }); tell(''); setMenu(menu?.more ? null : { more: true }) }}><Mark k="more"/></button>}
      {sec !== 'journal' && !saved && !msg && <button className="pk-x pp-saved" aria-label="Bookmarks" title="Bookmarks"
        data-filled={!!game.s.satchel.bookmarks.length || undefined} onClick={() => go({ sec: 'satchel', page: 'bookmarks' })}><Mark k="bookmark"/></button>}
      <button className="pk-x" aria-label="Close" onClick={close}><Mark k="close"/></button>
      <section className="pk-page">
        <div className="pp-view" key={roomy ? place : place + trail.length} data-deep={!roomy && trail.length > 1 || undefined} onScrollCapture={e => { if ((roomy || !here.page) && e.target.classList.contains('pk-scroll')) { scrolls.current[place] = e.target.scrollTop; if (menu?.id) shut() } }}>
          {(roomy && !saved) || !Page ? <List {...ctx}/> : <Page {...ctx}/>}
        </div>
        {roomy && !saved && Page && <aside className="pp-side" key={here.page + ':' + here.id}><Page {...ctx}/></aside>}
      </section>
      {menu && sec === 'satchel' && !roomy && !here.page && <ItemMenu {...ctx} key={menu.id || 'more'}/>}
      {msg && <p className="pp-say" role="status">{msg}</p>}
      <nav className="pk-dock" aria-label="Sections">{sections.map(([k, label, art]) =>
        <button key={k} title={label} aria-pressed={k === sec} onClick={() => { shut(); set({ query: null }); walk([{ sec: k }]) }}><Art id={art}/><span>{label}</span>{k === 'journal' && sec !== k && news(game.s) && <i className="pp-new"/>}</button>)}</nav>
    </div>
  </div>
}
