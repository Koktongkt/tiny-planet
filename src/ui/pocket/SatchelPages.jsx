import React, { useLayoutEffect, useRef, useState } from 'react'
import { FOOD, BUFFS } from '../../systems/buffs.js'
import { carried, fieldGuide, group, info, name, relatedTo } from '../bag/inventory.js'
import { Art, Hero, Mark, Rail, Title, brief } from './parts.jsx'

const groups = [['All', 'satchel'], ['Food', 'soup'], ['Foraging', 'mushroom'], ['Materials', 'wood'], ['Ingredients', 'rice'], ['Fish', 'koi'], ['Tools', 'net'], ['Furniture', 'table'], ['Keepsakes', 'wreath']]
const inGuide = new Set(fieldGuide)
const packed = s => Object.keys({ ...s.inv, ...s.tools }).filter(id => carried(s, id))
const starred = (s, id) => s.satchel.favourites.includes(id)

/** the shortcuts an item has: only the ones that lead somewhere */
export const hops = id => ({ guide: inGuide.has(id), recipes: relatedTo(id).length })

/** What can be done with an item now, the likeliest first. A favourite, a rare thing or a gift asks once more. */
function useActions({ s, eat, buff, place, release, gift, neighbour, tell, update }, id) {
  const [pending, ask] = useState('')
  const item = info(id), careful = starred(s, id) || item.rare
  const run = (k, fn, always) => () => {
    if ((careful || always) && pending !== k) { ask(k); if (!always) tell('You are keeping this. Tap again to be sure.'); return }
    ask(''); tell(''); fn(); update()
  }
  const has = !!s.inv[id]
  const food = FOOD[id.replace(/_perfect$/, '')], effect = food && BUFFS[food[0]]
  return [
    has && buff(id) && { k: 'Eat', run: run('Eat', () => { if (eat(id)) tell('Yum! ' + (effect ? effect.name + ': ' + effect.desc : brief(id))) }) },
    carried(s, id) && item.actions.includes('place') && { k: 'Place', run: run('Place', () => place(id)) },
    has && release && item.actions.includes('release') && { k: 'Release', run: run('Release', () => release(id)) },
    has && id !== 'bridgekit' && { k: 'Give', away: !neighbour, to: neighbour,
      run: neighbour ? run('Give', () => { if (!gift(id)) tell('Try another day') }, true) : () => tell('Walk up to a neighbour to give this') },
  ].filter(Boolean).map(a => ({ ...a, label: pending !== a.k ? a.k : a.to ? 'To ' + a.to + '?' : 'Yes, ' + a.k.toLowerCase() }))
}

export function SatchelList({ s, view, look, menu, setMenu, tell }) {
  const all = packed(s), rail = groups.filter(([k]) => k === 'All' || k === view.filter || all.some(id => group(id) === k))
  const words = view.query?.trim().toLowerCase()
  const items = all.filter(id => (!view.stars || starred(s, id)) && (words != null ? name(id).toLowerCase().includes(words) : view.filter === 'All' || group(id) === view.filter))
  const { last, seq } = s.satchel
  if (view.newest) items.sort((a, b) => (last[b] || 0) - (last[a] || 0))
  const narrowed = view.stars || words || view.filter !== 'All'
  return <>
    {view.query == null ? <Rail label="Kinds" items={rail} value={view.filter} onChange={filter => { setMenu(null); look({ filter }) }}/> :
      <label className="pp-find"><input type="search" autoFocus placeholder="Find an item" aria-label="Search" value={view.query} onChange={e => { setMenu(null); look({ query: e.target.value }) }}/>
        <button aria-label="Stop searching" onClick={() => look({ query: null })}><Mark k="close"/></button></label>}
    {view.query == null && (view.filter !== 'All' || view.stars) && <Title>{view.stars ? 'Favourites' : view.filter}</Title>}
    <div className="pk-scroll">
      <div className="pk-grid pp-grid">
        {items.map(id => <button className="pk-item" key={id} data-id={id} title={name(id)} aria-label={name(id) + ', ' + carried(s, id)} aria-pressed={menu?.id === id}
          onClick={() => { tell(''); setMenu(menu?.id === id ? null : { id }) }}>
          <Art id={id}/><em className="pk-num">{carried(s, id)}</em>
          {starred(s, id) ? <Mark k="star"/> : last[id] && last[id] > seq - 4 ? <i className="pp-new" title="Just found"/> : null}</button>)}
        {Array.from({ length: Math.max(0, 25 - items.length, items.length ? -items.length % 5 + 5 : 0) }, (_, i) => <i className="pp-dot" key={i} aria-hidden="true"/>)}
      </div>
      {!items.length && <p className="pp-none">{narrowed ? 'Nothing like that in here.' : 'Your satchel is empty. Flowers, shells and fallen branches are all waiting outside.'}
        {narrowed && <button className="pk-pill soft" onClick={() => look({ filter: 'All', stars: false, query: null })}>Show everything</button>}</p>}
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
    const el = box.current, stage = el.parentElement
    if (menu.more) return void Object.assign(el.style, { left: '0px', top: '-8px' })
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
    return <div className="pp-pop" ref={box}><div className="pk-menu" role="group" aria-label="Satchel options">
      <button onClick={() => set({ query: '' })}>Search</button>
      <button className={view.newest ? 'go' : ''} aria-pressed={view.newest} onClick={() => set({ newest: !view.newest })}>Newest first</button>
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
  return <div className="pk-scroll pp-sheet">
    <Hero><Art id={id}/></Hero><Title>{brief(id)}</Title>
    {item.text && <p>{item.text}</p>}
    {effect && <p className="pp-note">{effect.name}: {effect.desc}</p>}
    <div className="pp-pair"><div className="pp-stat"><b>{carried(s, id)}</b>In your satchel</div><div className="pp-stat"><b>{s.personal.drawer[id] || 0}</b>At home</div></div>
    <Hops id={id} go={go}/>
    <div className="pp-acts">
      {acts.map((a, i) => <button key={a.k} className={'pk-pill' + (i || a.away ? ' pale' : '')} data-away={a.away || undefined} onClick={a.run}>{a.label}</button>)}
      <button className="pp-star" aria-label="Favourite" aria-pressed={starred(s, id)} onClick={star}><Mark k="star"/></button>
    </div>
  </div>
}

export function Options({ preferences, reset }) {
  return <div className="pk-scroll pp-sheet">
    <Hero><Art id="lantern"/></Hero><Title>Settings</Title>
    <p>A star marks your favourites. A green dot marks something you just found.</p>
    <button className="pk-pill wide" onClick={preferences}>Sound, camera and more</button>
    <button className="pk-pill soft wide" onClick={reset}>Start over…</button>
  </div>
}
