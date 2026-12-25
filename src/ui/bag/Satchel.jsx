import { createPortal } from 'react-dom'
import React, { useLayoutEffect, useRef, useReducer, useState, useSyncExternalStore } from 'react'
import { FOOD, BUFFS } from '../../systems/buffs.js'
import { Icon } from '../../game/icons.jsx'
import { FORAGE_IDS, RELICS } from '../../systems/collection.js'
import { seasonOf } from '../../systems/weather.js'
import { book, recipeById as byId, carried, checklist, discovered, fieldGuide as finds, group, info, known, name, section, unlock, uses, relatedTo } from './inventory.js'
import { artwork } from './artStyle.js'
import './bag.css'
import './trim.css'
import './phone.css'
import './insectIcons.jsx'
import { ITEMS } from '../../game/items.js'

const paths = {
  tick:'M4 12l5 5L20 6',
  Satchel:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  'Field guide':'M12 6Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 2v14M6 9l2 1m8 0 2-1',
  Recipes:'M2 12h20q-2 8-10 8T2 12ZM7 21h10M8 8q-2-2 0-4m5 4q-2-2 0-5m4 5q-1-1 0-3',
  star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  search:'M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0ZM15 15l6 6',
  gift:'M3 11h18v10H3zM2 7h20v4H2zM12 7v14M12 7C-2 7 7-5 12 7c14 0 5-12 0 0',
  pin:'M19 10q0 4-7 12-7-8-7-12a7 7 0 0 1 14 0ZM14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  close:'M6 6l12 12M6 18 18 6', leaf:'M21 3C21 17 11 22 5 16S8 4 21 3ZM3 21l11-11',
  Journal:'M6 3h13v18H6zM6 3q-2 0-2 2v14q0 2 2 2M9 3v18M12.500 8h3.500',
  sort:'M3 6h17M3 12h12M3 18h7',arrow:'M9 5l7 7-7 7'
}
function Mark({k,fill='none'}) {
  return <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[k]} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill={fill}/></svg>
}
// The frame and the two leaf motifs stay in place when long item text scrolls.
function PocketTrim(){
  return <svg className="sc-pocket-trim" aria-hidden="true" width="100%" height="100%">
    <rect width="100%" height="100%" rx="22" ry="22" pathLength="180" strokeDasharray=".54 .46" strokeLinecap="round" fill="none" stroke="#ae6e36" strokeWidth="3"/>
  </svg>
}
function Art({id,hidden}) {
  const art=artwork(id)
  return <span className={'sc-art'+(hidden?' sc-shadow':'')} aria-hidden="true" style={art}>
    {!art&&id&&<Icon id={id} size={74} wash={false}/>}
    {id?.endsWith('_perfect')&&<strong className="sc-perfect">✦</strong>}
  </span>
}
const tabs=['Satchel','Field guide','Recipes']
const groups=['All','Foraging','Materials','Ingredients','Fish','Food','Tools','Furniture','Keepsakes']
// The phone's own layout: a sheet with a wide grid, one card for the chosen item, and the sections along the bottom.
const small=matchMedia('(max-width:670px)')
const onResize=fn=>{small.addEventListener('change',fn);return ()=>small.removeEventListener('change',fn)}
const usePhone=()=>useSyncExternalStore(onResize,()=>small.matches)
const thumbGroups=['All','Food','Foraging','Materials','Ingredients','Fish','Tools','Furniture','Keepsakes']
// "Mushroom" is enough under a small tile. The card gives the full name.
const brief=id=>{const long=name(id),short=ITEMS[id]?.name;return short&&long.toLowerCase().includes(short.toLowerCase())?short:long}
const notes=['Silver monkey','Moonlit rabbits','Duck family']
const sorts=['Default','Recent','Quantity','Type','Name']
const shelves=[...new Set(book.map(r=>r.category))]
const sections=[...new Set(finds.map(section))]
const destination=r=>['Meals & snacks','Drinks'].includes(r.category)?'Kitchen':'Workshop'
function Picker({label,choices,value,onChange}){
  const anchor=useRef(null), list=useRef(null), uid=React.useId()
  const [shown,show]=useState(false),[cursor,point]=useState(0)
  const category=label==='Category'
  const title=x=>x||'All types'
  function reveal(){point(Math.max(0,choices.indexOf(value)));show(true)}
  function commit(i){onChange(choices[i]);show(false);anchor.current.focus({preventScroll:true})}
  useLayoutEffect(()=>{
    if(!shown)return
    const control=anchor.current, panel=list.current, frame=control.closest('.sc-case')
    function place(){
      const box=control.getBoundingClientRect(),bounds=frame.getBoundingClientRect()
      const scale=bounds.width/frame.offsetWidth
      const right=(box.right-bounds.left)/scale-frame.clientLeft
      const width=Math.min(Math.max(box.width/scale,category?213:156),frame.clientWidth-18)
      const top=(box.bottom-bounds.top)/scale-frame.clientTop+6
      const space=Math.min(frame.clientHeight-top-12,(innerHeight-box.bottom)/scale-12)
      const flip=space<160&&top>frame.clientHeight/2
      Object.assign(panel.style,{width:width+'px',left:Math.max(8,right-width)+'px',
        maxHeight:Math.min(315,flip?top-control.offsetHeight-25:space)+'px',
        top:flip?'auto':top+'px',bottom:flip?frame.clientHeight-top+control.offsetHeight+12+'px':'auto'})
    }
    function dismiss(e){if(!panel.contains(e.target)&&!control.contains(e.target))show(false)}
    place()
    window.addEventListener('resize',place)
    document.addEventListener('pointerdown',dismiss,true)
    document.addEventListener('focusin',dismiss,true)
    return ()=>{
      window.removeEventListener('resize',place)
      document.removeEventListener('pointerdown',dismiss,true)
      document.removeEventListener('focusin',dismiss,true)
    }
  },[shown])
  useLayoutEffect(()=>{
    if(!shown)return
    const pane=list.current, row=pane.children[cursor]
    if(row.offsetTop<pane.scrollTop)pane.scrollTop=row.offsetTop
    if(row.offsetTop+row.offsetHeight>pane.scrollTop+pane.clientHeight)pane.scrollTop=row.offsetTop+row.offsetHeight-pane.clientHeight
  },[cursor,shown])
  function keys(e){
    if(e.key==='Tab'){show(false);return}
    if(!shown&&!['ArrowDown','ArrowUp'].includes(e.key))return
    e.stopPropagation()
    e.preventDefault()
    if(!shown)return reveal()
    if(e.key==='Escape')show(false)
    else if(e.key==='Enter'||e.key===' ')commit(cursor)
    else if(e.key==='Home')point(0)
    else if(e.key==='End')point(choices.length-1)
    else if(e.key==='ArrowDown'||e.key==='ArrowUp')point((cursor+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length)
    else if(e.key.length===1){
      const i=choices.findIndex(x=>title(x).toLowerCase().startsWith(e.key.toLowerCase()))
      if(i>=0)point(i)
    }
  }
  return <>
    <button type="button" role="combobox" aria-haspopup="listbox" aria-label={label}
      aria-expanded={shown} aria-controls={shown?uid:undefined} aria-activedescendant={shown?uid+cursor:undefined}
      className={'pick '+(category?'by-type':'by-sort')} ref={anchor} onKeyDown={keys}
      onClick={()=>shown?show(false):reveal()} title={title(value)}>
      {!category&&<Mark k="sort"/>}<span>{title(value)}</span><Mark k="arrow"/>
    </button>
    {shown&&createPortal(<div className="pick-list" ref={list} role="listbox" aria-label={label} id={uid}>
      {choices.map((x,i)=><div key={x} id={uid+i} role="option" aria-selected={value===x}
        data-current={cursor===i} onPointerMove={e=>{if(e.pointerType==='mouse')point(i)}}
        onMouseDown={e=>e.preventDefault()} onClick={()=>commit(i)}>
        {title(x)}{value===x&&<Mark k="tick"/>}</div>)}
    </div>,anchor.current.closest('.sc-case'))}
  </>
}
function Gear(){
  return <svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true" fill="currentColor">
    {Array.from({length:8},(_,i)=><rect key={i} x="13.4" y="1" width="5.2" height="9" rx="1.4" transform={'rotate('+i*45+' 16 16)'}/>)}
    <circle cx="16" cy="16" r="8.5" fill="none" stroke="currentColor" strokeWidth="6"/>
  </svg>
}
function JournalButton({onClick}){
  return <button className="journal-link" onClick={onClick} title="Open journal" aria-label="Open journal">
    <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true" stroke="#532c1b" strokeWidth="1.6" strokeLinejoin="round">
      <g transform="rotate(-9 20 20)">
        <rect x="6" y="5" width="28" height="32" rx="4" fill="#794022"/>
        <rect x="8" y="27" width="24" height="7" rx="2" fill="#fff0c6"/>
        <path d="M22 32v7l3-2 3 2v-7" fill="#dd7042" strokeWidth="1"/>
        <rect x="6" y="2" width="28" height="29" rx="4" fill="#a65334"/>
        <path d="M11 3v27" stroke="#62351f"/><rect x="14" y="5" width="17" height="22" rx="2" fill="none" stroke="#ffd992" strokeWidth="1"/>
        <path d="M22 9l2 5 5 .5-4 3.5 1 5-4-3-4 3 1-5-4-3.5 5-.5Z" fill="#ffdb7a" stroke="none"/>
      </g>
    </svg>Journal
  </button>
}
function Progress({s,r}) {
  return checklist(s,r).map(({id,label,need,have,stored})=><div key={label} className="sc-need">
    <Art id={id}/><span>{label}{stored>0&&<small> · {stored} at home</small>}</span>
    <b className={have>=need?'done':''}>{have} / {need}</b></div>)
}
export default function Satchel({s,change,close,kitchen,workshop,reset,eat,buff,place,neighbour,gift,recipes,journal,release,preferences}) {
  const phone=usePhone()
  const [finding,find]=useState(false)
  const frame = useRef(null)
  useLayoutEffect(() => {
    const el = frame.current
    function fit() {
      const scale = Math.min((innerWidth - 12) / 1400, (innerHeight - 4) / 934, 1.6)
      el.style.setProperty('--bag-fit', scale)
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  const [,redraw]=useReducer(n=>n+1,0)
  const scroll=useRef(null)
  const [tab,setTab]=useState(0),[filter,setFilter]=useState('All'),[query,search]=useState('')
  const [sort,setSort]=useState(sorts[0]),[pick,select]=useState(''),[expanded,expand]=useState(false)
  const [ingredient,focus]=useState(''),[stars,starOnly]=useState(false)
  const [category,setCategory]=useState('')
  const [options,settings]=useState(false)
  const gear=useRef(null)
  function dismiss(){settings(false);gear.current?.focus({preventScroll:true})}
  const [confirmation,ask]=useState(''),[msg,tell]=useState('')
  const bag=s.satchel, drawer=s.personal.drawer, fav=id=>bag.favourites.includes(id)
  const guide=tab===1, cooking=tab===2
  const tracked=byId(bag.tracked)
  useLayoutEffect(()=>{
    if(pick&&scroll.current){
      const active=scroll.current.querySelector('[aria-pressed=true]')
      if(active){
        const list=scroll.current, bounds=list.getBoundingClientRect(), rect=active.getBoundingClientRect()
        const scale=bounds.height/list.offsetHeight
        if(rect.top<bounds.top+3*scale)list.scrollTop-=(bounds.top-rect.top)/scale+4
        else if(rect.bottom>bounds.bottom-3*scale)list.scrollTop+=(rect.bottom-bounds.bottom)/scale+4
      }
    }
  },[pick,tab])
  function update(){redraw();change()}
  function choose(id,show=true){select(id);expand(show);ask('');tell('')}
  function open(i,id='',use=''){find(false);setTab(i);setCategory('');setFilter('All');search('');focus(use);starOnly(false);choose(id,!!id)}
  const packed=Object.keys({...s.inv,...s.tools}).filter(id=>carried(s,id))
  const filters=guide?['All','Found','Missing']:cooking?['All','Workshop','Kitchen']:phone?thumbGroups:groups
  const amount=id=>carried(s,id)
  const match=text=>text.toLowerCase().includes(query.trim().toLowerCase())
  const entries=cooking?book.filter(r=>(!ingredient||relatedTo(ingredient).includes(r))&&
    (!category||r.category===category)&&(filter==='All'||destination(r)===filter)&&match(r.name+' '+r.station)).map(r=>r.id)
    :(guide?finds:packed).filter(id=>(!stars||fav(id))&&(!category||section(id)===category)&&
      (filter==='All'||(guide?(filter==='Found'?known(s,id):filter==='Missing'?!known(s,id):section(id)===filter):group(id)===filter))&&
      match((guide&&!known(s,id)?'':name(id))+' '+info(id).where))
  if(!cooking)entries.sort((a,b)=>sort==='Recent'?(bag.last[b]||0)-(bag.last[a]||0):sort==='Quantity'?amount(b)-amount(a):
    sort==='Type'?group(a).localeCompare(group(b)):sort==='Name'?name(a).localeCompare(name(b)):0)
  const id=entries.includes(pick)?pick:entries[0], r=cooking&&byId(id)
  const item=id&&!cooking&&info(id), hidden=guide&&!known(s,id), count=carried(s,id)
  const day=discovered(s,id), found=finds.filter(k=>known(s,k)).length
  const pending=confirmation?.id===id?confirmation.label:''
  const protect=item&&(fav(id)||item.rare)
  const related=item?relatedTo(id):[]
  const purposes=[...new Set(related.filter(x=>uses(x,id)).map(x=>x.name.toLowerCase()))].slice(0,2).join(' · ')
  const description=item?.text || related.find(x=>x.purpose)?.purpose
  const journalSection=RELICS.includes(id)?'relics':FORAGE_IDS.includes(id)?'forage':s.fish[id]?'fish':null
  const hero=r?.icon || id
  const meal=id&&!r&&!hidden&&FOOD[id.replace(/_perfect$/,'')]
  const benefit=meal&&BUFFS[meal[0]]
  function act(label,fn){
    if((protect||label==='Gift')&&pending!==label){ask({id,label});return}
    ask('');fn();update()
  }
  const toggleStar=()=>{bag.favourites=fav(id)?bag.favourites.filter(x=>x!==id):[...bag.favourites,id];ask('');update()}
  const releasable=!!s.inv[id]&&!!release&&!!item?.actions?.includes('release')
  const edible=!!s.inv[id]&&!r&&!hidden&&buff(id)
  const placeable=!!count&&!hidden&&!!item?.actions?.includes('place')
  const giftable=!!s.inv[id]&&!r&&!hidden&&id!=='bridgekit'
  const send=()=>act('Gift',()=>tell(gift(id)?'Gift given':'Try another day'))
  const track=()=>{bag.tracked=tracked===r?'':r.id;update()}
  const makes=r&&(destination(r)==='Kitchen'?kitchen:workshop)
  // What the card can do, the likeliest first. Only the first is filled in.
  const quick=!id?[]:r?[
    makes&&{k:destination(r)==='Kitchen'?'Cook':'Make',run:()=>makes(r.id)},
    {k:tracked===r?'Untrack':'Track',run:track},
  ].filter(Boolean):[
    edible&&{k:'Eat',run:()=>act('Eat',()=>eat(id))},
    placeable&&{k:'Place',run:()=>act('Place',()=>place(id))},
    releasable&&{k:'Release',run:()=>act('Release',()=>release(id))},
    !hidden&&related.length>0&&!edible&&!placeable&&!releasable&&{k:'Recipes',run:()=>open(2,'',id)},
    giftable&&{k:'Gift',off:!neighbour,run:()=>neighbour?send():tell('Walk up to a neighbour to give this')},
  ].filter(Boolean)
  const made=r&&checklist(s,r)
  const line=pending==='Gift'?'Tap again to give it to '+neighbour:pending?'You are keeping this. Tap again to confirm':msg||
    (r?r.station+' · '+made.filter(x=>x.have>=x.need).length+' of '+made.length+' ready':hidden?'Look around: '+item?.where:
      benefit?benefit.name+': '+benefit.desc:item?.where)
  const title=r?r.name:hidden?'Undiscovered':id?name(id):'Nothing here'
  const footer=<footer><button onClick={()=>open(1)}><Mark k="Field guide"/>{found} / {finds.length} found</button>
            {tracked?<button className="sc-track" onClick={()=>open(2,tracked.id)}><Mark k="pin"/><span>{tracked.name}</span> · {checklist(s,tracked).filter(x=>x.have>=x.need).length}/{tracked.needs.length}<Mark k="arrow"/></button>:
              <button onClick={()=>open(2)}>Track recipe <Mark k="arrow"/></button>}</footer>
  return <div className="sc-veil sb-veil" data-look="A" onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div ref={frame} className={'sc-case'+(phone?' sc-phone':'')} data-page={tab} role="dialog" aria-label="Satchel" aria-modal="true">
      <div className="sc-leather" aria-hidden="true"/><div className="sc-sides" aria-hidden="true"><i/></div>
      {phone?<header>
        {finding?<label className="sc-find"><Mark k="search"/><input type="search" autoFocus placeholder={cooking?'Search recipes':'Find an item'} aria-label="Search" value={query} onChange={e=>{search(e.target.value);choose('',false)}}/></label>:
          <h1>{tabs[tab]}</h1>}
        <button className="sc-icon" aria-label={finding?'Stop searching':'Search'} aria-pressed={finding} onClick={()=>{find(!finding);search('')}}><Mark k={finding?'arrow':'search'}/></button>
        {!cooking&&!finding&&<Picker label="Sort" choices={sorts} value={sort} onChange={v=>{setSort(v);choose('',false)}}/>}
        <button className="sc-x" aria-label="Close satchel" onClick={close}><Mark k="close"/></button>
      </header>:<header>
        <div className="clasp" aria-hidden="true"><Mark k="star" fill="#ffc94f"/></div>
        <nav aria-label="Satchel sections">{tabs.slice(0,3).map((t,i)=><button key={t} aria-pressed={tab===i} onClick={()=>open(i)}><Mark k={t}/>{t}</button>)}</nav>
        <button className="sc-x" aria-label="Close satchel" onClick={close}><Mark k="close"/></button></header>}
      <div className="sc-paper" key={tab}>

        <main>
          {!phone&&<div className="sc-tools">
            <label><Mark k="search"/><input type="search" placeholder={cooking?'Search recipes':'Find an item'} aria-label="Search" value={query} onChange={e=>{search(e.target.value);choose('',false)}}/></label>
            {!cooking&&<><Picker label="Sort" choices={sorts} value={sort} onChange={v=>{setSort(v);choose('',false)}}/>
            <button aria-label="Favourites only" aria-pressed={stars} onClick={()=>{starOnly(!stars);choose('',false)}}><Mark k="star" fill={stars?'#fdd16a':'none'}/></button></>}
            {cooking&&<button onClick={()=>workshop?workshop():recipes()}>{workshop?'Workshop':'Recipe book'}</button>}
          </div>}
          <div className={'sc-filters'+(guide||cooking?' sc-refine':'')} key={tab} onWheel={e=>{if(!e.deltaX)e.currentTarget.scrollLeft+=e.deltaY}}>

            {phone&&!cooking&&<button className="sb-tb sc-stars" aria-label="Favourites only" aria-pressed={stars} onClick={()=>{starOnly(!stars);choose('',false)}}><Mark k="star" fill={stars?'#fdd16a':'none'}/></button>}
            {filters.map(f=><button className="sb-tb" key={f} aria-pressed={f===filter} onClick={()=>{setFilter(f);choose('',false)}}>{f}</button>)}
            {(guide||cooking)&&<Picker label="Category" choices={['',...(guide?sections:shelves)]} value={category} onChange={v=>{setCategory(v);choose('',false)}}/>}
          </div>
          {ingredient&&<button className="sc-clear" onClick={()=>open(2)}>{name(ingredient)} <Mark k="close"/></button>}
          <div ref={scroll} className="sc-scroll" key={tab+category+filter+query+sort+stars+ingredient}>
            {guide&&category==='Wildlife'&&<details><summary>Wildlife notes · {Object.keys(bag.notes).length} / 3</summary>
              <p>Check off a sighting after observing or photographing it.</p>
              {notes.map(n=><label key={n}><input type="checkbox" checked={bag.notes[n]!=null} onChange={()=>{if(bag.notes[n]!=null)delete bag.notes[n];else bag.notes[n]=s.day;update()}}/>{n} {bag.notes[n]!=null&&'· Day '+(bag.notes[n]+1)}</label>)}</details>}

            <div className={'sc-grid'+(cooking?' sc-list':'')}>
              {entries.map(k=>{
                const unknown=guide&&!known(s,k), recipe=cooking&&byId(k)
                const label=recipe?recipe.name:unknown?'Unknown · '+info(k).where:name(k)
                return <button className="sb-t" key={k} aria-pressed={k===id} title={label} onClick={()=>choose(k,!phone)}>
                  <Art id={recipe?recipe.icon:k} hidden={unknown}/>
                  {recipe?<span>{label}<small>{[...new Set([destination(recipe),recipe.station])].join(' · ')}</small></span>:<>
                    {!guide&&<b>{phone?'':'×'}{amount(k)}</b>}{guide&&unknown&&<b>?</b>}
                    {fav(k)?<i>★</i>:bag.last[k]&&bag.last[k]>bag.seq-4?<i className="sc-new" title="Recently collected"/>:null}
                    <span>{unknown?'???':phone?brief(k):label}</span></>}
                </button>
              })}
            </div>
            {!entries.length&&<div className="sc-empty"><Mark k="leaf"/><p>{category||query||stars||filter!=='All'?'No matching items':'Your satchel is empty'}</p>
              {category||query||stars||filter!=='All'?<button onClick={()=>open(tab)}>Clear filters</button>:<button onClick={()=>open(1)}>Explore field guide</button>}</div>}
            {phone&&!guide&&footer}
          </div>
          {!phone&&footer}
        </main>
        <aside key={tab+':'+id} className={expanded&&id?'sc-open':''}>
          <PocketTrim/>
          {!id&&<div className="sc-blank"><Mark k="Field guide"/>Select an item to see its details.</div>}
          {phone&&id&&!expanded&&<div className="sc-card" role="group" aria-label={title}>
            <div className="sc-card-top"><Art id={hero} hidden={hidden}/><div><h2>{title}</h2><p role="status">{line}</p></div>
              {!r&&!hidden&&<button className="sc-fav" aria-label="Favourite" aria-pressed={fav(id)} onClick={toggleStar}><Mark k="star" fill={fav(id)?'#ffc547':'none'}/></button>}</div>
            <div className="sc-card-acts">{quick.map(({k,run,off},i)=><button key={k} className={(i?'':'sc-go ')+(k==='Eat'?'sb-bt':'')} aria-disabled={off||undefined} onClick={run}>{pending===k?'Confirm':k}</button>)}
              <button onClick={()=>{ask('');expand(true)}}>Info</button></div>
          </div>}
          {id&&(!phone||expanded)&&<button className="sc-mini" onClick={()=>{ask('');expand(!expanded)}}><Art id={hero} hidden={hidden}/><span>{title}<small>{expanded?'Back to items':'View details'}</small></span><Mark k="arrow"/></button>}
          {id&&<div className={'sc-detail'+(guide?' sc-page':'')}>
            <div className="sc-top"><span>{r?destination(r):guide?section(id):group(id)}</span>
              {!r&&!hidden&&<button aria-label="Favourite" aria-pressed={fav(id)} onClick={toggleStar}><Mark k="star" fill={fav(id)?'#ffc547':'none'}/></button>}</div>
            <div className="sc-hero"><Art id={hero} hidden={hidden}/></div>
            <h2>{title}</h2>
            {r?<><div className="sc-origin">{r.station}</div><p>{r.purpose}</p>
              <Progress s={s} r={r}/><p>{s.unlocked['plan:'+r.id]?'Learned · '+r.name:'Unlock · '+unlock(r)}</p>
              <button className="sc-primary" onClick={track}>{tracked===r?'Stop tracking':'Track recipe'}</button>
              {kitchen&&destination(r)==='Kitchen'&&<button className="sc-link" onClick={()=>kitchen(r.id)}>Open cookbook <Mark k="arrow"/></button>}
              {workshop&&destination(r)==='Workshop'&&<button className="sc-link" onClick={()=>workshop(r.id)}>Open workshop <Mark k="arrow"/></button>}
            </>:<>
              <div className="sc-origin"><Mark k={item.where==='Crafted'?'Recipes':'pin'}/>{item.where}</div>
              <p>{hidden?'Look here to complete this page.':description}</p>
              {benefit&&<div className="sc-benefit"><b>{benefit.name} · {meal[1]} game min</b><small>{benefit.desc}</small></div>}
              <div className="sc-facts">
                {item.when&&<div><span>When</span><b>{item.when}</b></div>}
                {!hidden&&<><div><span>{item.where==='Crafted'?'First packed':'First found'}</span><b>{day!=null?'Day '+(day+1):'Unrecorded'}</b></div>
                  <div><span>Satchel · Home</span><b>{count} · {drawer[id]||0}</b></div>
                  {s.fish[id]&&<div><span>Caught · Best</span><b>{s.fish[id].count} · {s.fish[id].best} cm</b></div>}
                  {!!purposes&&<div><span>Used in</span><b className="sc-use">{purposes}</b></div>}
                  {!!item.loved.length&&<div><span>Loved by</span><b>{item.loved.join(', ')}</b></div>}
                </>}
              </div>
              {!hidden&&<>
                {related.length>0&&<button className="sc-primary" onClick={()=>open(2,'',id)}><Mark k="Recipes"/> View recipes <Mark k="arrow"/></button>}
                <div className="sc-actions">
                  {edible&&<button className="sb-bt" onClick={()=>act('Eat',()=>eat(id))}>{pending==='Eat'?'Confirm':'Eat'}</button>}
                  {releasable&&<button onClick={()=>act('Release',()=>release(id))}>{pending==='Release'?'Confirm':'Release'}</button>}
                  {placeable&&<button onClick={()=>act('Place',()=>place(id))}>{pending==='Place'?'Confirm':'Place'}</button>}
                  {giftable&&<button disabled={!neighbour} title={neighbour||'Approach a neighbour to gift'} onClick={send}><Mark k="gift"/>{pending==='Gift'?'Give to '+neighbour+'?':'Gift'}</button>}
                  {!guide&&finds.includes(id)?<button onClick={()=>open(1,id)}><Mark k="Field guide"/>Guide</button>:
                    journalSection&&<button onClick={()=>journal(journalSection,id)}><Mark k="Field guide"/>Entry</button>}
                </div>
                {protect&&pending&&<small>Protected item · tap again to confirm</small>}
                {msg&&<small role="status">{msg}</small>}
              </>}
            </>}
          </div>}
        </aside>
      </div>
      {phone?<nav className="sc-dock" aria-label="Satchel sections">
        {tabs.map((t,i)=><button key={t} aria-pressed={tab===i} onClick={()=>open(i)}><Mark k={t}/>{t}</button>)}
        <button onClick={()=>journal()}><Mark k="Journal"/>Journal</button>
        <button aria-expanded={options} ref={gear} onClick={()=>settings(!options)}><Gear/>Settings</button>
      </nav>:<div className="sc-base"><div className="day-line"><span>Day {s.day+1}</span><span className="season">{seasonOf(s.day)}</span></div>
        <JournalButton onClick={()=>journal()}/>
        <button className="brass" aria-label="Bag options" title="Bag options" aria-expanded={options} ref={gear} onClick={()=>settings(!options)}><Gear/></button>
      </div>}
      {options&&<div className="sc-options" onClick={dismiss} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();dismiss()}}}>
        <div role="dialog" aria-label="Bag options" onClick={e=>e.stopPropagation()}>
          <div className="opt-title"><Gear/>{phone?'Settings':'Bag options'}<button autoFocus onClick={dismiss} aria-label="Close options"><Mark k="close"/></button></div>
          <p>Stars mark favourites. Green dots mark recent finds.</p>
          <button onClick={()=>{setSort(sorts[0]);open(0);dismiss()}}>Clear filters and sorting</button>
          {preferences&&<button onClick={preferences}>Sound, camera and game settings</button>}
          <button onClick={()=>{dismiss();reset()}}>Reset save…</button>
        </div>
      </div>}
    </div>
  </div>
}
